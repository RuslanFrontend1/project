import base64
import hashlib
import http.client
import json
import logging
import re
import secrets
import socket
import smtplib
import urllib.error
import urllib.request
import uuid
from datetime import date, timedelta
from decimal import Decimal
from email.message import EmailMessage
from email.policy import SMTP
from urllib.parse import quote, urlparse
from urllib.parse import urlencode
from xml.sax.saxutils import escape as xml_escape

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.core.validators import validate_email
from django.db import DatabaseError, IntegrityError, connection, transaction
from django.db.models import Avg, Count, Q, Sum
from django.http import Http404
from django.http import HttpResponse
from django.utils import timezone
from django.utils.crypto import salted_hmac
from django.views.decorators.csrf import csrf_exempt
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
import stripe

from .models import AuditEvent, Booking, Order, PasswordResetCode, Product, Review, SecurityWindow, Subscriber


logger = logging.getLogger(__name__)
User = get_user_model()
VALID_SIZE_PATTERN = re.compile(r"[A-Z0-9][A-Z0-9 /_-]{0,11}")
VISIT_TIMES = {"11:00", "12:30", "14:00", "15:30", "17:00", "18:30"}
FREE_SHIPPING_THRESHOLD = 20000
COURIER_SHIPPING = 300
ORDER_POLICY_VERSION = "2026-12-v1"


def api_error(message, http_status=status.HTTP_400_BAD_REQUEST):
    return Response({"error": message}, status=http_status)


def request_payload(request):
    return request.data if isinstance(request.data, dict) else {}


def user_payload(user):
    return {
        "id": user.pk,
        "email": user.email,
        "name": user.display_name or user.email,
        "role": "admin" if user.is_staff or user.is_superuser else "user",
    }


def token_payload(user):
    refresh_token = RefreshToken.for_user(user)
    return {
        "accessToken": str(refresh_token.access_token),
        "refreshToken": str(refresh_token),
        "user": user_payload(user),
    }


def product_payload(product):
    stock = product.stock if isinstance(product.stock, dict) else {}
    # Products created before inventory tracking was added have no stock map.
    # Preserve their previous orderable behavior until an admin sets real stock.
    legacy_untracked = not stock
    return {
        "id": product.pk,
        "category": product.category,
        "name": product.name,
        "description": product.description,
        "price": product.price,
        "image": product.image,
        "gallery": product.gallery,
        "sku": product.sku,
        "publication": product.publication,
        "sizes": product.sizes,
        "stock": stock,
        "inventory_tracked": bool(stock),
        "availability_status": (
            Product.Availability.AVAILABLE if legacy_untracked else product.availability_status
        ),
        "badge": product.badge,
        "rating": float(product.rating),
        "reviews": product.reviews_count,
        "created_at": product.created_at.isoformat(),
    }


def valid_product_data(data):
    if not isinstance(data, dict):
        return None, "Product data is invalid."
    name = data.get("name")
    description = data.get("description")
    raw_category = data.get("category")
    category = " ".join(raw_category.strip().split()) if isinstance(raw_category, str) else ""
    badge = data.get("badge", "")
    image = data.get("image")
    sizes = data.get("sizes")
    raw_price = data.get("price")
    if isinstance(raw_price, bool) or not (
        isinstance(raw_price, int)
        or isinstance(raw_price, str) and re.fullmatch(r"[1-9]\d*", raw_price.strip())
    ):
        return None, "Product price must be a positive whole number."
    price = int(raw_price)
    if price > 100000000:
        return None, "Product price is too large."
    image_url = urlparse(image if isinstance(image, str) else "")
    normalized_sizes = (
        list(dict.fromkeys(" ".join(size.upper().split()) for size in sizes if isinstance(size, str)))
        if isinstance(sizes, list)
        else []
    )
    raw_stock = data.get("stock")
    stock = {}
    if raw_stock is not None:
        if not isinstance(raw_stock, dict):
            return None, "Product stock data is invalid."
        if any(str(size).upper() not in normalized_sizes for size in raw_stock):
            return None, "Product stock data contains an unknown size."
        for size in normalized_sizes:
            quantity = raw_stock.get(size, raw_stock.get(size.lower(), 0))
            if (
                isinstance(quantity, bool)
                or not isinstance(quantity, int)
                or quantity < 0
                or quantity > 100000
            ):
                return None, "Product stock must contain non-negative whole numbers."
            stock[size] = quantity
    availability_status = data.get("availability_status")
    gallery = data.get("gallery", [])
    sku = data.get("sku", "")
    publication = data.get("publication", Product.Publication.PUBLISHED)
    if (
        not isinstance(gallery, list) or len(gallery) > 12
        or any(not isinstance(url, str) or len(url) > 1000 or urlparse(url).scheme != "https"
               or not urlparse(url).netloc for url in gallery)
        or not isinstance(sku, str) or len(sku.strip()) > 80
        or publication not in Product.Publication.values
    ):
        return None, "Product gallery, SKU or publication status is invalid."
    if (
        not category
        or len(category) > 40
        or any(ord(character) < 32 for character in category)
        or not isinstance(name, dict)
        or not isinstance(description, dict)
        or not isinstance(name.get("ru"), str)
        or not name["ru"].strip()
        or len(name["ru"].strip()) > 120
        or not isinstance(description.get("ru"), str)
        or not description["ru"].strip()
        or len(description["ru"].strip()) > 1500
        or price < 1
        or image_url.scheme != "https"
        or not image_url.netloc
        or not isinstance(sizes, list)
        or not 1 <= len(sizes) <= 20
        or any(
            not isinstance(size, str)
            or not VALID_SIZE_PATTERN.fullmatch(" ".join(size.upper().split()))
            for size in sizes
        )
        or not isinstance(badge, str)
        or badge not in {"", *Product.Badge.values}
        or availability_status is not None
        and availability_status not in Product.Availability.values
    ):
        return None, "Product data is invalid."
    values = {
        "category": category,
        "name": name,
        "description": description,
        "price": price,
        "image": image_url.geturl(),
        "sizes": normalized_sizes,
        "badge": badge,
    }
    if "gallery" in data:
        values["gallery"] = list(dict.fromkeys(gallery))
    if "sku" in data:
        values["sku"] = sku.strip()
    if "publication" in data:
        values["publication"] = publication
    if raw_stock is not None:
        values["stock"] = stock
    if availability_status is not None:
        values["availability_status"] = availability_status
    return values, None


def require_admin(request):
    return bool(request.user and request.user.is_authenticated and (request.user.is_staff or request.user.is_superuser))


def audit(request, action, subject):
    AuditEvent.objects.create(actor=request.user if request.user.is_authenticated else None,
                              action=action, subject=str(subject)[:100])


def reset_digest(user_id, code):
    return salted_hmac("store.password-reset", f"{user_id}:{code}", algorithm="sha256").hexdigest()


def auth_rate_allowed(scope, identity, limit=12):
    key = salted_hmac("store.security-window", f"{scope}:{identity}", algorithm="sha256").hexdigest()
    now = timezone.now()
    # Keep the persistent limiter bounded even when no scheduled maintenance job is available.
    if secrets.randbelow(64) == 0:
        SecurityWindow.objects.filter(started_at__lt=now - timedelta(days=1)).delete()
    with transaction.atomic():
        window, _ = SecurityWindow.objects.select_for_update().get_or_create(key=key, defaults={"started_at": now})
        if window.started_at <= now - timedelta(minutes=15):
            window.started_at, window.count = now, 0
        if window.count >= limit:
            return False
        window.count += 1
        window.save(update_fields=["started_at", "count"])
    return True


def valid_email(value):
    if not isinstance(value, str) or len(value) > 254:
        return False
    try:
        validate_email(value.strip())
    except ValidationError:
        return False
    return True


def gmail_api_configured():
    return bool(
        settings.EMAIL_HOST_USER
        and settings.GMAIL_API_CLIENT_ID
        and settings.GMAIL_API_CLIENT_SECRET
        and settings.GMAIL_API_REFRESH_TOKEN
    )


def send_gmail_api_email(recipient, subject, body):
    token_request = urllib.request.Request(
        "https://oauth2.googleapis.com/token",
        data=urlencode({
            "client_id": settings.GMAIL_API_CLIENT_ID,
            "client_secret": settings.GMAIL_API_CLIENT_SECRET,
            "refresh_token": settings.GMAIL_API_REFRESH_TOKEN,
            "grant_type": "refresh_token",
        }).encode("ascii"),
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(token_request, timeout=settings.EMAIL_TIMEOUT) as response:
            token_data = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        error.email_stage = "OAuth token refresh"
        raise
    access_token = token_data.get("access_token")
    if not isinstance(access_token, str) or not access_token:
        raise RuntimeError("Google OAuth response did not contain an access token.")

    email_message = EmailMessage()
    # Gmail sends as the OAuth account unless an authorized alias is configured.
    email_message["From"] = settings.EMAIL_HOST_USER
    email_message["To"] = recipient
    email_message["Subject"] = subject
    email_message.set_content(body)
    encoded_message = base64.urlsafe_b64encode(
        email_message.as_bytes(policy=SMTP)
    ).decode("ascii")
    send_request = urllib.request.Request(
        "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
        data=json.dumps({"raw": encoded_message}).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(send_request, timeout=settings.EMAIL_TIMEOUT) as response:
        if response.status != 200:
            raise RuntimeError(f"Gmail API returned HTTP {response.status}.")


def escape_html(value):
    return (
        str(value or "")
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
        .replace("'", "&#x27;")
    )


def _ipv4_create_connection(address, timeout, source_address):
    host, port = address
    records = socket.getaddrinfo(host, port, socket.AF_INET, socket.SOCK_STREAM)
    if not records:
        raise OSError(f"No IPv4 address for {host}")
    error = None
    for family, socktype, proto, _canon, sockaddr in records:
        sock = socket.socket(family, socktype, proto)
        try:
            if timeout is not None:
                sock.settimeout(timeout)
            if source_address:
                sock.bind(source_address)
            sock.connect(sockaddr)
            return sock
        except OSError as exc:
            error = exc
            sock.close()
    raise error


class _TelegramIPv4HTTPSConnection(http.client.HTTPSConnection):
    def _new_conn(self):
        return _ipv4_create_connection((self.host, self.port), self.timeout, self.source_address)


class _TelegramIPv4HTTPSHandler(urllib.request.HTTPSHandler):
    def https_open(self, req):
        context = getattr(self, "_context", None)
        check_hostname = getattr(self, "_check_hostname", None)
        kwargs = {}
        if context is not None:
            kwargs["context"] = context
        if check_hostname is not None:
            kwargs["check_hostname"] = check_hostname
        return self.do_open(_TelegramIPv4HTTPSConnection, req, **kwargs)


def _plain_telegram_text(message):
    text = re.sub(r"</?[^>]+>", "", message)
    return (
        text.replace("&quot;", '"')
        .replace("&#x27;", "'")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&amp;", "&")
    )


def _open_telegram(request, timeout):
    # Some hosts have a broken or unavailable IPv4 route to Telegram. Keep the
    # IPv4 path for platforms that need it, then let urllib choose its normal
    # address family if that connection cannot be established.
    opener = urllib.request.build_opener(_TelegramIPv4HTTPSHandler)
    try:
        return opener.open(request, timeout=timeout)
    except (urllib.error.URLError, TimeoutError, OSError):
        return urllib.request.urlopen(request, timeout=timeout)


def _send_telegram_payload(token, payload):
    request = urllib.request.Request(
        f"https://api.telegram.org/bot{token}/sendMessage",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with _open_telegram(request, timeout=8) as response:
            result = json.loads(response.read().decode("utf-8"))
        if not result.get("ok"):
            description = str(result.get("description", ""))[:300]
            logger.warning("Telegram notification was rejected by the API: %s", description)
            return False, description
        return True, ""
    except urllib.error.HTTPError as error:
        body = error.read().decode("utf-8", "replace")
        logger.warning("Telegram API rejected the message: HTTP %s %s", error.code, body[:300])
        return False, body
    except (urllib.error.URLError, TimeoutError, OSError, ValueError) as error:
        reason = getattr(error, "reason", error)
        logger.warning(
            "Telegram notification failed: %s",
            reason if isinstance(reason, str) else type(reason).__name__,
        )
        return False, ""


def notify_telegram(message):
    token = getattr(settings, "TELEGRAM_BOT_TOKEN", "")
    chat_id = str(getattr(settings, "TELEGRAM_CHAT_ID", "")).strip().strip("\"'")
    if not token or not chat_id:
        logger.error(
            "Telegram notification is not configured (missing %s).",
            "TELEGRAM_BOT_TOKEN" if not token else "TELEGRAM_CHAT_ID",
        )
        return {"configured": False, "sent": False}
    payload = {
        "chat_id": chat_id,
        "text": message,
        "parse_mode": "HTML",
        "disable_web_page_preview": True,
    }
    sent, detail = _send_telegram_payload(token, payload)
    if not sent and "can't parse entities" in detail:
        sent, _detail = _send_telegram_payload(token, {
            "chat_id": chat_id,
            "text": _plain_telegram_text(message),
            "disable_web_page_preview": True,
        })
    return {"configured": True, "sent": sent}


def email_service_configured():
    return bool(
        gmail_api_configured()
        or settings.EMAIL_HOST_USER and settings.EMAIL_HOST_PASSWORD
        or settings.RESEND_API_KEY
        or settings.BREVO_API_KEY
    )


def _email_providers():
    if settings.RESEND_API_KEY:
        yield "Resend"
    if gmail_api_configured():
        yield "Gmail API"
    if settings.BREVO_API_KEY:
        yield "Brevo"
    if settings.EMAIL_HOST_USER and settings.EMAIL_HOST_PASSWORD:
        yield "SMTP"


def _send_email_with_provider(provider, recipient, subject, body):
    if provider == "Gmail API":
        send_gmail_api_email(recipient, subject, body)
        return
    if provider == "SMTP":
        from django.core.mail import get_connection
        connection = get_connection(timeout=settings.EMAIL_TIMEOUT)
        if send_mail(subject, body, settings.EMAIL_HOST_USER, [recipient],
                     connection=connection, fail_silently=False) != 1:
            raise RuntimeError("SMTP did not accept the email.")
        return
    if provider == "Resend":
        url = "https://api.resend.com/emails"
        headers = {"Authorization": f"Bearer {settings.RESEND_API_KEY}"}
        payload = {"from": settings.DEFAULT_FROM_EMAIL, "to": [recipient],
                   "subject": subject, "text": body}
    else:
        url = "https://api.brevo.com/v3/smtp/email"
        headers = {"api-key": settings.BREVO_API_KEY, "accept": "application/json"}
        payload = {"sender": {"email": settings.DEFAULT_FROM_EMAIL, "name": "VELVET & VOID"},
                   "to": [{"email": recipient}], "subject": subject, "textContent": body}
    headers["Content-Type"] = "application/json"
    headers["User-Agent"] = "VelvetAndVoid/1.0"
    req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"),
                                 headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=settings.EMAIL_TIMEOUT) as response:
        response.read()
        if response.status not in (200, 201, 202):
            raise RuntimeError(f"{provider} returned an unexpected status.")


def _email_error_code(error):
    # Provider messages can contain addresses or credentials. Log only known codes.
    allowed = {
        "invalid_grant", "invalid_client", "invalid_request", "invalid_scope",
        "unauthorized_client", "access_denied", "invalid_api_key", "restricted_api_key",
        "validation_error", "missing_required_field", "invalid_from_address",
        "domain_not_verified", "rate_limit_exceeded", "unauthorized", "forbidden",
        "invalid_parameter", "not_found", "application_error",
    }
    try:
        payload = json.loads(error.read(8192).decode("utf-8", "replace"))
        if isinstance(payload, dict):
            for field in ("error", "name", "code"):
                value = payload.get(field)
                if isinstance(value, str) and value in allowed:
                    return value
    except (ValueError, OSError, http.client.HTTPException):
        pass
    return "unavailable"


def send_store_email(recipient, subject, body):
    providers = list(_email_providers())
    for provider in providers:
        try:
            _send_email_with_provider(provider, recipient, subject, body)
            return {"configured": True, "sent": True}
        except urllib.error.HTTPError as error:
            logger.warning("Email provider %s returned HTTP %s at %s (code %s).",
                           provider, error.code, getattr(error, "email_stage", "send"),
                           _email_error_code(error))
            # Only retry explicit rejections; timeouts and server errors may
            # mean the previous provider already accepted the message.
            if not 400 <= error.code < 500 or error.code == 408:
                break
        except (smtplib.SMTPAuthenticationError, smtplib.SMTPSenderRefused,
                smtplib.SMTPRecipientsRefused, smtplib.SMTPDataError):
            logger.warning("Email provider %s rejected the message.", provider)
        except (urllib.error.URLError, TimeoutError, OSError, ValueError,
                RuntimeError, smtplib.SMTPException, http.client.HTTPException):
            logger.warning("Email provider %s failed before confirmation.", provider)
            break
    return {"configured": bool(providers), "sent": False}


def stripe_is_configured():
    return bool(
        settings.STRIPE_ENABLED
        and settings.STRIPE_SECRET_KEY
        and settings.STRIPE_WEBHOOK_SECRET
        and (
            settings.STRIPE_SECRET_KEY.startswith("sk_test_")
            or settings.STRIPE_LIVE_PAYMENTS_ENABLED
        )
        and re.fullmatch(r"[a-z]{3}", settings.STRIPE_CURRENCY)
    )


def release_order_stock(order):
    if order.stock_released:
        return
    with transaction.atomic():
        locked_order = Order.objects.select_for_update().get(pk=order.pk)
        if locked_order.stock_released:
            return
        product_ids = {item["id"] for item in locked_order.items}
        products_by_id = {
            product.pk: product
            for product in Product.objects.select_for_update().filter(pk__in=product_ids)
        }
        changed_products = set()
        for item in locked_order.items:
            product = products_by_id.get(item["id"])
            if product is None:
                logger.warning(
                    "Unable to restore inventory for deleted product %s in order %s.",
                    item["id"],
                    locked_order.order_number,
                )
                continue
            stock = dict(product.stock) if isinstance(product.stock, dict) else {}
            if not stock:
                # Legacy catalog records predate inventory tracking. They remain
                # orderable, but do not acquire fabricated stock counts.
                continue
            size = item["size"]
            stock[size] = int(stock.get(size, 0)) + int(item["quantity"])
            product.stock = stock
            changed_products.add(product.pk)
        for product_id in changed_products:
            products_by_id[product_id].save(update_fields=["stock"])
        locked_order.stock_released = True
        locked_order.save(update_fields=["stock_released"])


def expire_unpaid_orders():
    """Release expired manual reservations. Stripe expiry is confirmed by its webhook."""
    ids = list(Order.objects.filter(expires_at__lte=timezone.now(), status=Order.Status.NEW,
                                    payment_status=Order.PaymentStatus.PENDING)
               .exclude(payment=Order.Payment.STRIPE).values_list("pk", flat=True)[:100])
    for pk in ids:
        with transaction.atomic():
            order = Order.objects.select_for_update().get(pk=pk)
            if order.status == Order.Status.NEW and order.payment_status == Order.PaymentStatus.PENDING:
                order.status = Order.Status.CANCELLED
                order.payment_status = Order.PaymentStatus.FAILED
                order.save(update_fields=["status", "payment_status"])
                release_order_stock(order)
    return len(ids)


def replay_order(order, request_hash):
    if not secrets.compare_digest(order.request_hash, request_hash):
        return api_error("This request key was used for a different order.", status.HTTP_409_CONFLICT)
    if order.status == Order.Status.CANCELLED or order.payment_status == Order.PaymentStatus.FAILED:
        return api_error("The previous checkout attempt was cancelled. Please submit the order again.", status.HTTP_409_CONFLICT)
    if order.payment == Order.Payment.STRIPE and not order.checkout_url:
        return api_error("Payment is being prepared. Please retry shortly.", status.HTTP_409_CONFLICT)
    return Response({"order": order_payload(order), "checkoutUrl": order.checkout_url or None})


def order_payload(order):
    return {
        "id": str(order.pk),
        "order_number": order.order_number,
        "user_id": order.user_id,
        "customer": order.customer,
        "email": order.email,
        "phone": order.phone,
        "address": order.address,
        "delivery": order.delivery,
        "payment": order.payment,
        "items": order.items,
        "subtotal": order.subtotal,
        "shipping": order.shipping,
        "total": order.total,
        "status": order.status,
        "payment_status": order.payment_status,
        "created_at": order.created_at.isoformat(),
    }


def review_payload(review):
    return {
        "id": review.pk,
        "product_id": review.product_id,
        "name": review.name,
        "rating": review.rating,
        "text": review.text,
        "created_at": review.created_at.isoformat(),
    }


@api_view(["GET"])
@permission_classes([AllowAny])
def config(request):
    return Response({
        "configured": True,
        "supabaseUrl": None,
        "supabaseAnonKey": None,
        "oauthProviders": [],
        "cloudinaryCloudName": getattr(settings, "CLOUDINARY_CLOUD_NAME", "") or None,
        "cloudinaryApiKey": getattr(settings, "CLOUDINARY_API_KEY", "") or None,
        "telegramConfigured": bool(
            getattr(settings, "TELEGRAM_BOT_TOKEN", "")
            and getattr(settings, "TELEGRAM_CHAT_ID", "")
        ),
        "emailConfigured": email_service_configured(),
        "stripeConfigured": stripe_is_configured(),
        "stripeCurrency": settings.STRIPE_CURRENCY.upper(),
        "mbankPaymentInstructions": settings.MBANK_PAYMENT_INSTRUCTIONS,
    })


@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    try:
        connection.ensure_connection()
    except DatabaseError:
        logger.exception("Database health check failed.")
        return Response(
            {"ok": False, "service": "velvet-void-api", "database": "unavailable"},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )
    return Response({"ok": True, "service": "velvet-void-api", "database": "ok"})


@api_view(["GET", "POST"])
@permission_classes([AllowAny])
def products(request):
    if request.method == "POST":
        if not require_admin(request):
            return api_error("Administrator access is required.", status.HTTP_403_FORBIDDEN)
        data = request_payload(request)
        values, error = valid_product_data(data)
        if error:
            return api_error(error)
        product_id = data.get("id")
        if product_id is not None:
            if (
                not isinstance(product_id, str)
                or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,79}", product_id.strip())
            ):
                return api_error("Product ID is invalid.")
            product_id = product_id.strip()
            if Product.objects.filter(pk=product_id).exists():
                return api_error("A product with this ID already exists.", status.HTTP_409_CONFLICT)
        else:
            product_id = f"vv-{uuid.uuid4()}"
        values.setdefault("stock", {size: 0 for size in values["sizes"]})
        values["id"] = product_id
        product = Product.objects.create(**values)
        audit(request, "product.created", product.pk)
        return Response(product_payload(product), status=status.HTTP_201_CREATED)

    expire_unpaid_orders()
    queryset = Product.objects.all()
    if request.query_params.get("include") != "all" or not require_admin(request):
        queryset = queryset.filter(publication=Product.Publication.PUBLISHED)
    category = request.query_params.get("category", "all")
    if category != "all":
        if not category.strip() or len(category) > 40 or any(ord(character) < 32 for character in category):
            return api_error("Product category is invalid.")
        queryset = queryset.filter(category=category)

    size = " ".join(request.query_params.get("size", "").upper().split())
    available = request.query_params.get("available", "")
    max_price = request.query_params.get("maxPrice", "")
    if size and not VALID_SIZE_PATTERN.fullmatch(size):
        return api_error("Product size is invalid.")
    if available not in ("", "1"):
        return api_error("Availability filter is invalid.")
    if max_price:
        if not re.fullmatch(r"[0-9]{1,9}", max_price) or int(max_price) < 1:
            return api_error("Maximum price is invalid.")
        queryset = queryset.filter(price__lte=int(max_price))
    if size or available:
        matching_ids = []
        for product in queryset.only("pk", "sizes", "stock", "availability_status").iterator(chunk_size=200):
            stock = product.stock if isinstance(product.stock, dict) else {}
            if not stock:
                if not size or size in product.sizes:
                    matching_ids.append(product.pk)
                continue
            if product.availability_status != Product.Availability.AVAILABLE:
                continue
            if size:
                if isinstance(stock.get(size), int) and stock[size] > 0:
                    matching_ids.append(product.pk)
            elif any(isinstance(quantity, int) and quantity > 0 for quantity in stock.values()):
                matching_ids.append(product.pk)
        queryset = queryset.filter(pk__in=matching_ids)

    search = request.query_params.get("search", "").strip()[:100]
    if search:
        query = Q()
        for language in ("ru", "en", "kg", "kz"):
            query |= Q(**{f"name__{language}__icontains": search})
            query |= Q(**{f"description__{language}__icontains": search})
        queryset = queryset.filter(query)

    sort = request.query_params.get("sort", "newest")
    if sort == "price-low":
        queryset = queryset.order_by("price", "id")
    elif sort == "price-high":
        queryset = queryset.order_by("-price", "id")
    elif sort == "popular":
        queryset = queryset.order_by("-rating", "-reviews_count", "id")
    elif sort == "newest":
        queryset = queryset.order_by("-created_at", "id")
    else:
        return api_error("Product sort option is invalid.")

    try:
        page = max(1, int(request.query_params.get("page", "1")))
        page_size = min(24, max(1, int(request.query_params.get("pageSize", "6"))))
    except ValueError:
        return api_error("Page and pageSize must be whole numbers.")
    total = queryset.count()
    page_count = max(1, (total + page_size - 1) // page_size)
    rows = queryset[(page - 1) * page_size:page * page_size]
    return Response({
        "products": [product_payload(product) for product in rows],
        "page": page,
        "pageSize": page_size,
        "total": total,
        "pages": page_count,
    })


@api_view(["GET", "PATCH", "DELETE"])
@permission_classes([AllowAny])
def product_detail(request, product_id):
    if request.method != "GET" and not require_admin(request):
        return api_error("Administrator access is required.", status.HTTP_403_FORBIDDEN)
    try:
        product = Product.objects.get(pk=product_id)
    except Product.DoesNotExist as error:
        raise Http404("Product not found.") from error

    if request.method == "GET":
        if product.publication != Product.Publication.PUBLISHED and not require_admin(request):
            raise Http404("Product not found.")
        return Response(product_payload(product))

    if request.method == "DELETE":
        product.publication = Product.Publication.ARCHIVED
        product.save(update_fields=["publication", "updated_at"])
        audit(request, "product.archived", product.pk)
        return Response({"deleted": True})

    values, error = valid_product_data(request_payload(request))
    if error:
        return api_error(error)
    for field, value in values.items():
        setattr(product, field, value)
    product.save(update_fields=list(values))
    audit(request, "product.updated", product.pk)
    return Response(product_payload(product))


def review_list(queryset):
    return [review_payload(review) for review in queryset.select_related("product")]


@api_view(["GET"])
@permission_classes([AllowAny])
def product_reviews(request, product_id):
    return Response(review_list(Review.objects.filter(product_id=product_id)))


@api_view(["GET", "POST"])
@permission_classes([AllowAny])
def reviews(request):
    if request.method == "GET":
        return Response(review_list(Review.objects.all()[:100]))
    data = request_payload(request)
    product_id = data.get("productId")
    name = data.get("name", "Guest")
    text = data.get("text")
    try:
        rating = int(data.get("rating"))
    except (TypeError, ValueError):
        return api_error("Review details are invalid.")
    if (
        not isinstance(product_id, str)
        or not isinstance(name, str)
        or not name.strip()
        or len(name.strip()) > 120
        or not isinstance(text, str)
        or not 2 <= len(text.strip()) <= 500
        or rating not in range(1, 6)
    ):
        return api_error("Review details are invalid.")
    try:
        product = Product.objects.get(pk=product_id)
    except Product.DoesNotExist:
        return api_error("Product not found.", status.HTTP_404_NOT_FOUND)
    review = Review.objects.create(
        product=product,
        user=request.user if request.user.is_authenticated else None,
        name=name.strip(),
        rating=rating,
        text=text.strip(),
    )
    stats = product.product_reviews.aggregate(average=Avg("rating"), count=Count("id"))
    product.rating = Decimal(str(stats["average"] or 0)).quantize(Decimal("0.1"))
    product.reviews_count = stats["count"]
    product.save(update_fields=["rating", "reviews_count"])
    return Response(review_payload(review), status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([AllowAny])
def orders(request):
    data = request_payload(request)
    customer = data.get("customer")
    email = data.get("email")
    phone = data.get("phone")
    address = data.get("address", "")
    delivery = data.get("delivery")
    payment = data.get("payment")
    raw_items = data.get("items")
    if data.get("policyConsent") is not True:
        return api_error("Please accept the store policies before placing the order.")
    if (
        not isinstance(customer, str)
        or not customer.strip()
        or len(customer.strip()) > 120
        or not valid_email(email)
        or not isinstance(phone, str)
        or not phone.strip()
        or len(phone.strip()) > 40
        or delivery not in Order.Delivery.values
        or payment not in Order.Payment.values
        or (delivery == Order.Delivery.COURIER and (
            not isinstance(address, str) or not address.strip() or len(address.strip()) > 300
        ))
        or not isinstance(raw_items, list)
        or not 1 <= len(raw_items) <= 30
    ):
        return api_error("Order data is invalid.")

    if payment == Order.Payment.STRIPE and not stripe_is_configured():
        return api_error(
            "Card payments are not configured for this store.",
            status.HTTP_503_SERVICE_UNAVAILABLE,
        )
    if payment == Order.Payment.MBANK and not settings.MBANK_PAYMENT_INSTRUCTIONS:
        return api_error(
            "Mobile wallet payments are not configured for this store.",
            status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    idempotency_key = request.headers.get("Idempotency-Key", "")
    if idempotency_key and not re.fullmatch(r"[A-Za-z0-9_-]{32,80}", idempotency_key):
        return api_error("Invalid request key.")
    request_hash = hashlib.sha256(json.dumps({
        "customer": customer, "email": email, "phone": phone, "address": address,
        "delivery": delivery, "payment": payment, "items": raw_items,
        "policyConsent": data.get("policyConsent") is True,
        "user": request.user.pk if request.user.is_authenticated else None,
    }, sort_keys=True, ensure_ascii=False).encode()).hexdigest() if idempotency_key else ""
    if idempotency_key:
        previous = Order.objects.filter(request_key=idempotency_key).first()
        if previous:
            return replay_order(previous, request_hash)
    expire_unpaid_orders()

    product_ids = [item.get("id") for item in raw_items if isinstance(item, dict)]
    if len(product_ids) != len(raw_items) or any(not isinstance(item, str) for item in product_ids):
        return api_error("Order items are invalid.")
    with transaction.atomic():
        catalog = {
            product.pk: product
            for product in Product.objects.select_for_update().filter(pk__in=product_ids)
        }
        if idempotency_key:
            previous = Order.objects.filter(request_key=idempotency_key).first()
            if previous:
                return replay_order(previous, request_hash)
        items = []
        reserved = {}
        for raw_item in raw_items:
            product = catalog.get(raw_item["id"])
            size = raw_item.get("size")
            quantity = raw_item.get("quantity")
            if (
                not product or product.publication != Product.Publication.PUBLISHED
                or size not in product.sizes
                or isinstance(quantity, bool)
                or not isinstance(quantity, int)
                or not 1 <= quantity <= 20
            ):
                return api_error("An item in this order is invalid.")

            inventory_key = (product.pk, size)
            requested_quantity = reserved.get(inventory_key, 0) + quantity
            stock = product.stock if isinstance(product.stock, dict) else {}
            if not stock:
                reserved[inventory_key] = requested_quantity
                items.append({
                    "id": product.pk,
                    "name": product.name,
                    "price": product.price,
                    "size": size,
                    "quantity": quantity,
                })
                continue
            if (
                product.availability_status != Product.Availability.AVAILABLE
                or not isinstance(stock.get(size, 0), int)
                or stock.get(size, 0) < requested_quantity
            ):
                return api_error(
                    "A selected size is unavailable in the requested quantity.",
                    status.HTTP_409_CONFLICT,
                )
            reserved[inventory_key] = requested_quantity
            items.append({
                "id": product.pk,
                "name": product.name,
                "price": product.price,
                "size": size,
                "quantity": quantity,
            })

        subtotal = sum(item["price"] * item["quantity"] for item in items)
        shipping = (
            0
            if delivery == Order.Delivery.PICKUP or subtotal >= FREE_SHIPPING_THRESHOLD
            else COURIER_SHIPPING
        )
        if subtotal + shipping > 2000000000:
            return api_error("Order total is too large.")
        order_number = f"VV-{uuid.uuid4().hex[:12].upper()}"
        try:
            with transaction.atomic():
                order = Order.objects.create(
                    order_number=order_number,
                    user=request.user if request.user.is_authenticated else None,
                    customer=customer.strip(),
                    email=email.strip().lower(),
                    phone=phone.strip(),
                    address=address.strip() if isinstance(address, str) else "",
                    delivery=delivery,
                    payment=payment,
                    items=items,
                    subtotal=subtotal,
                    shipping=shipping,
                    total=subtotal + shipping,
                    request_key=idempotency_key or None,
                    request_hash=request_hash,
                    expires_at=timezone.now() + timedelta(hours=24) if payment != Order.Payment.STRIPE else None,
                    policy_accepted_at=timezone.now(),
                    policy_version=ORDER_POLICY_VERSION,
                )
        except IntegrityError:
            if idempotency_key:
                previous = Order.objects.filter(request_key=idempotency_key).first()
                if previous:
                    return replay_order(previous, request_hash)
            raise
        for (product_id, size), quantity in reserved.items():
            product = catalog[product_id]
            stock = dict(product.stock) if isinstance(product.stock, dict) else {}
            if not stock:
                continue
            stock[size] = int(stock.get(size, 0)) - quantity
            product.stock = stock
            product.save(update_fields=["stock"])

    checkout_url = None
    if payment == Order.Payment.STRIPE:
        line_items = [
            {
                "quantity": item["quantity"],
                "price_data": {
                    "currency": settings.STRIPE_CURRENCY,
                    "unit_amount": item["price"] * 100,
                    "product_data": {
                        "name": item["name"].get("ru", item["id"])
                        if isinstance(item["name"], dict)
                        else item["id"],
                    },
                },
            }
            for item in items
        ]
        if shipping:
            line_items.append({
                "quantity": 1,
                "price_data": {
                    "currency": settings.STRIPE_CURRENCY,
                    "unit_amount": shipping * 100,
                    "product_data": {"name": "Courier delivery"},
                },
            })
        try:
            stripe_session = stripe.checkout.Session.create(
                api_key=settings.STRIPE_SECRET_KEY,
                idempotency_key=f"vv-checkout-{order.pk}",
                mode="payment",
                customer_email=order.email,
                client_reference_id=str(order.pk),
                success_url=settings.STRIPE_SUCCESS_URL,
                cancel_url=settings.STRIPE_CANCEL_URL,
                line_items=line_items,
                metadata={"order_id": str(order.pk)},
            )
        except stripe.StripeError:
            logger.exception("Could not create Stripe Checkout session for %s.", order.order_number)
            order.payment_status = Order.PaymentStatus.FAILED
            order.status = Order.Status.CANCELLED
            order.save(update_fields=["payment_status", "status"])
            release_order_stock(order)
            return api_error(
                "Card payment could not be started. Please try again or choose another method.",
                status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        if not stripe_session.url:
            logger.error("Stripe Checkout session %s did not provide a redirect URL.", stripe_session.id)
            order.payment_status = Order.PaymentStatus.FAILED
            order.status = Order.Status.CANCELLED
            order.save(update_fields=["payment_status", "status"])
            release_order_stock(order)
            return api_error(
                "Card payment could not be started. Please try again or choose another method.",
                status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        order.stripe_checkout_session_id = stripe_session.id
        order.checkout_url = stripe_session.url
        order.save(update_fields=["stripe_checkout_session_id", "checkout_url"])
        checkout_url = stripe_session.url

    item_lines = [
        f"• {escape_html(item['name'].get('ru') or item['id'])} — "
        f"{escape_html(item['size'])} × {item['quantity']}"
        for item in items
    ]
    notification_text = "\n".join([
        "<b>Новый заказ VELVET &amp; VOID</b>",
        f"Заказ: <code>{escape_html(order.order_number)}</code>",
        f"Покупатель: {escape_html(order.customer)}",
        f"Телефон: {escape_html(order.phone)}",
        f"Email: {escape_html(order.email)}",
        f"Получение: {'Самовывоз' if delivery == Order.Delivery.PICKUP else 'Курьерская доставка'}",
        f"Адрес: {escape_html(order.address)}" if order.address else "",
        f"Оплата: {escape_html(order.payment)}",
        "Состав заказа:",
        *item_lines,
        f"Итого: {order.total} сом",
    ])
    notification = notify_telegram(notification_text)
    email_notification = {"configured": False, "sent": False}
    if payment != Order.Payment.STRIPE:
        email_notification = send_store_email(
            order.email,
            f"Заказ {order.order_number} принят — VELVET & VOID",
            (
                f"Здравствуйте, {order.customer}!\n\n"
                f"Мы получили ваш заказ {order.order_number}.\n"
                f"Сумма: {order.total} сом.\n"
                "Мы сообщим вам об изменении статуса заказа."
            ),
        )
    return Response(
        {
            "order": {
                **order_payload(order),
                "notification": notification,
                "emailNotification": email_notification,
            },
            "checkoutUrl": checkout_url,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def order_payment_status(request):
    session_id = request.query_params.get("session_id", "")
    if not isinstance(session_id, str) or not 20 <= len(session_id) <= 255:
        return api_error("Payment session is invalid.", status.HTTP_400_BAD_REQUEST)
    order = Order.objects.filter(
        payment=Order.Payment.STRIPE,
        stripe_checkout_session_id=session_id,
    ).only("order_number", "status", "payment_status").first()
    if order is None:
        return api_error("Payment session was not found.", status.HTTP_404_NOT_FOUND)
    response = Response({
        "order_number": order.order_number,
        "status": order.status,
        "payment_status": order.payment_status,
    })
    response["Cache-Control"] = "no-store"
    return response


@api_view(["GET"])
@permission_classes([AllowAny])
def sitemap(request):
    base_url = settings.FRONTEND_BASE_URL.rstrip("/")
    paths = ("/", "/collection", "/story", "/reviews", "/faq", "/atelier")
    entries = [f"<url><loc>{xml_escape(base_url + path)}</loc></url>" for path in paths]
    products = Product.objects.filter(publication=Product.Publication.PUBLISHED).only("pk", "updated_at")
    for product in products.iterator(chunk_size=200):
        location = f"{base_url}/product/{quote(product.pk, safe='')}"
        entries.append(
            f"<url><loc>{xml_escape(location)}</loc>"
            f"<lastmod>{product.updated_at.date().isoformat()}</lastmod></url>"
        )
    body = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        + "".join(entries)
        + "</urlset>"
    )
    return HttpResponse(body, content_type="application/xml; charset=utf-8")


@csrf_exempt
@api_view(["POST"])
@permission_classes([AllowAny])
def stripe_webhook(request):
    if not settings.STRIPE_ENABLED or not settings.STRIPE_WEBHOOK_SECRET:
        return api_error("Stripe webhook is not configured.", status.HTTP_503_SERVICE_UNAVAILABLE)
    signature = request.headers.get("Stripe-Signature", "")
    try:
        event = stripe.Webhook.construct_event(
            request.body,
            signature,
            settings.STRIPE_WEBHOOK_SECRET,
        )
    except (ValueError, stripe.SignatureVerificationError):
        return api_error("Stripe webhook signature is invalid.", status.HTTP_400_BAD_REQUEST)

    event_type = event["type"]
    session_events = {
        "checkout.session.completed",
        "checkout.session.async_payment_succeeded",
        "checkout.session.async_payment_failed",
        "checkout.session.expired",
    }
    if event_type in session_events:
        checkout_session = event["data"]["object"]
        metadata = checkout_session.get("metadata") or {}
        order_id = metadata.get("order_id") or checkout_session.get("client_reference_id")
        if not order_id:
            logger.error("Stripe event %s has no order reference.", event_type)
            return Response({"received": True})
        try:
            order = Order.objects.get(pk=order_id)
        except (Order.DoesNotExist, ValueError):
            logger.error("Stripe event %s refers to an unknown order.", event_type)
            return Response({"received": True})

        if (
            order.payment != Order.Payment.STRIPE
            or not order.stripe_checkout_session_id
            or checkout_session.get("id") != order.stripe_checkout_session_id
            or checkout_session.get("amount_total") != order.total * 100
            or str(checkout_session.get("currency", "")).lower() != str(settings.STRIPE_CURRENCY).lower()
        ):
            if order.payment == Order.Payment.STRIPE and not order.stripe_checkout_session_id:
                logger.warning("Stripe webhook arrived before checkout session %s was saved.", order.order_number)
                return api_error("Checkout session is being saved. Please retry the event.", status.HTTP_503_SERVICE_UNAVAILABLE)
            logger.error("Stripe session does not match order %s; manual review required.", order.order_number)
            return api_error("Payment does not match the order.", status.HTTP_400_BAD_REQUEST)

        send_payment_email = False
        if event_type in {
            "checkout.session.completed",
            "checkout.session.async_payment_succeeded",
        } and checkout_session.get("payment_status") == "paid":
            with transaction.atomic():
                order = Order.objects.select_for_update().get(pk=order.pk)
                if order.stock_released or order.status == Order.Status.CANCELLED:
                    logger.error("Payment received for cancelled order %s; manual reconciliation required.", order.order_number)
                    return api_error("Cancelled order requires review.", status.HTTP_409_CONFLICT)
                if order.payment_status != Order.PaymentStatus.PAID:
                    order.payment_status = Order.PaymentStatus.PAID
                    payment_intent = checkout_session.get("payment_intent")
                    order.stripe_payment_intent_id = (
                        payment_intent.get("id")
                        if isinstance(payment_intent, dict)
                        else payment_intent or ""
                    )
                    order.save(
                        update_fields=["payment_status", "stripe_payment_intent_id"]
                    )
                    send_payment_email = True
            if send_payment_email:
                notification = send_store_email(
                    order.email,
                    f"Оплата заказа {order.order_number} подтверждена",
                    (
                        f"Здравствуйте, {order.customer}!\n\n"
                        f"Оплата заказа {order.order_number} на сумму "
                        f"{order.total} сом подтверждена. Текущий статус заказа: "
                        f"{order.get_status_display()}."
                    ),
                )
                if not notification["sent"]:
                    logger.error(
                        "Payment email for order %s was not sent (configured=%s).",
                        order.order_number,
                        notification["configured"],
                    )
        elif event_type in {
            "checkout.session.async_payment_failed",
            "checkout.session.expired",
        }:
            order_cancelled = False
            with transaction.atomic():
                order = Order.objects.select_for_update().get(pk=order.pk)
                if order.payment_status == Order.PaymentStatus.PENDING:
                    order.payment_status = Order.PaymentStatus.FAILED
                    order.status = Order.Status.CANCELLED
                    order.save(update_fields=["payment_status", "status"])
                    order_cancelled = True
            if order_cancelled:
                release_order_stock(order)
                notification = send_store_email(
                    order.email,
                    f"Оплата заказа {order.order_number} не завершена",
                    (
                        f"Здравствуйте, {order.customer}!\n\n"
                        f"Оплата заказа {order.order_number} не завершена. "
                        "Заказ отменён, зарезервированный товар снова доступен."
                    ),
                )
                if not notification["sent"]:
                    logger.error(
                        "Payment failure email for order %s was not sent (configured=%s).",
                        order.order_number,
                        notification["configured"],
                    )
    elif event_type == "charge.refunded":
        charge = event["data"]["object"]
        payment_intent = charge.get("payment_intent")
        if (
            payment_intent
            and charge.get("amount_refunded") >= charge.get("amount")
        ):
            Order.objects.filter(
                stripe_payment_intent_id=payment_intent,
                payment_status=Order.PaymentStatus.PAID,
            ).update(payment_status=Order.PaymentStatus.REFUNDED)

    return Response({"received": True})


@api_view(["POST"])
@permission_classes([AllowAny])
def bookings(request):
    data = request_payload(request)
    name = data.get("name")
    phone = data.get("phone")
    raw_date = data.get("date")
    visit_time = data.get("time")
    if (
        not isinstance(name, str)
        or not name.strip()
        or len(name.strip()) > 120
        or not isinstance(phone, str)
        or not phone.strip()
        or len(phone.strip()) > 40
        or not isinstance(raw_date, str)
        or not isinstance(visit_time, str)
        or visit_time not in VISIT_TIMES
    ):
        return api_error("Booking details are invalid.")
    try:
        visit_date = date.fromisoformat(raw_date)
    except ValueError:
        return api_error("Booking date must be a valid ISO date.")
    if visit_date < timezone.localdate():
        return api_error("Booking date cannot be in the past.")
    booking = Booking.objects.create(
        name=name.strip(),
        phone=phone.strip(),
        visit_date=visit_date,
        visit_time=visit_time,
    )
    notification = notify_telegram("\n".join([
        "<b>Новая запись в ателье VELVET &amp; VOID</b>",
        f"Имя: {escape_html(booking.name)}",
        f"Телефон: {escape_html(booking.phone)}",
        f"Дата: {booking.visit_date.isoformat()}",
        f"Время: {escape_html(booking.visit_time)}",
    ]))
    return Response({
        "booking": {
            "id": booking.pk,
            "name": booking.name,
            "phone": booking.phone,
            "visit_date": booking.visit_date.isoformat(),
            "visit_time": booking.visit_time,
            "created_at": booking.created_at.isoformat(),
        },
        "notification": notification,
    }, status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([AllowAny])
def newsletter(request):
    email = request_payload(request).get("email")
    if not valid_email(email):
        return api_error("Enter a valid email address.")
    Subscriber.objects.get_or_create(email=email.strip().lower())
    return Response({"subscribed": True}, status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([AllowAny])
def signup(request):
    data = request_payload(request)
    name = data.get("name")
    email = data.get("email")
    password = data.get("password")
    if (
        not isinstance(name, str)
        or not name.strip()
        or len(name.strip()) > 120
        or not valid_email(email)
        or not isinstance(password, str)
        or not 8 <= len(password) <= 128
    ):
        return api_error("Enter a valid name, email and password of at least 8 characters.")
    if User.objects.filter(email__iexact=email.strip()).exists():
        return api_error("An account with this email already exists.", status.HTTP_409_CONFLICT)
    try:
        validate_password(password, User(email=email.strip().lower(), display_name=name.strip()))
    except ValidationError as error:
        return api_error(" ".join(error.messages))
    try:
        user = User.objects.create_user(
            email=email.strip().lower(),
            password=password,
            display_name=name.strip(),
        )
    except IntegrityError:
        return api_error("An account with this email already exists.", status.HTTP_409_CONFLICT)
    return Response(token_payload(user), status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([AllowAny])
def login(request):
    data = request_payload(request)
    email = data.get("email")
    password = data.get("password")
    if not valid_email(email) or not isinstance(password, str):
        return api_error("Email and password are required.")
    if not auth_rate_allowed("login", email.strip().lower()):
        return api_error("Too many attempts. Try again in 15 minutes.", status.HTTP_429_TOO_MANY_REQUESTS)
    user = authenticate(request, email=email.strip().lower(), password=password)
    if user is None:
        return api_error("Email or password is incorrect.", status.HTTP_401_UNAUTHORIZED)
    if not user.is_active:
        return api_error("This account is disabled.", status.HTTP_403_FORBIDDEN)
    return Response(token_payload(user))


@api_view(["POST"])
@permission_classes([AllowAny])
def refresh(request):
    raw_token = request_payload(request).get("refreshToken")
    if not isinstance(raw_token, str) or not raw_token:
        return api_error("A refresh token is required.")
    try:
        with transaction.atomic():
            old_token = RefreshToken(raw_token)
            user = User.objects.get(pk=old_token["user_id"], is_active=True)
            old_token.blacklist()
            return Response(token_payload(user))
    except (TokenError, User.DoesNotExist, KeyError):
        return api_error("The refresh token is invalid or expired.", status.HTTP_401_UNAUTHORIZED)


@api_view(["POST"])
@permission_classes([AllowAny])
def logout(request):
    raw_token = request_payload(request).get("refreshToken")
    if isinstance(raw_token, str) and raw_token:
        try:
            RefreshToken(raw_token).blacklist()
        except TokenError:
            pass
    return Response({"loggedOut": True})


@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
def me(request):
    if request.method == "PATCH":
        name = request_payload(request).get("name")
        if not isinstance(name, str) or not name.strip() or len(name.strip()) > 120:
            return api_error("Enter a valid name.")
        request.user.display_name = name.strip()
        request.user.save(update_fields=["display_name"])
    return Response({"user": user_payload(request.user)})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def account_orders(request):
    orders = Order.objects.filter(user=request.user)[:100]
    return Response([order_payload(order) for order in orders])


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def admin_stats(request):
    if not require_admin(request):
        return api_error("Administrator access is required.", status.HTTP_403_FORBIDDEN)
    totals = Order.objects.aggregate(count=Count("id"), revenue=Sum("total", filter=Q(payment_status=Order.PaymentStatus.PAID)))
    return Response({
        "products": Product.objects.count(),
        "orders": totals["count"] or 0,
        "revenue": totals["revenue"] or 0,
        "recentOrders": [
            {"id": str(order.pk), "total": order.total, "status": order.status, "created_at": order.created_at.isoformat()}
            for order in Order.objects.all()[:10]
        ],
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def admin_orders(request):
    if not require_admin(request):
        return api_error("Administrator access is required.", status.HTTP_403_FORBIDDEN)
    return Response([order_payload(order) for order in Order.objects.all()[:100]])


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def admin_bookings(request):
    if not require_admin(request):
        return api_error("Administrator access is required.", status.HTTP_403_FORBIDDEN)
    return Response([
        {
            "id": booking.pk,
            "name": booking.name,
            "phone": booking.phone,
            "visit_date": booking.visit_date.isoformat(),
            "visit_time": booking.visit_time,
            "created_at": booking.created_at.isoformat(),
        }
        for booking in Booking.objects.all()[:100]
    ])


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def admin_cloudinary_signature(request):
    if not require_admin(request):
        return api_error("Administrator access is required.", status.HTTP_403_FORBIDDEN)
    if not settings.CLOUDINARY_CLOUD_NAME or not settings.CLOUDINARY_API_KEY or not settings.CLOUDINARY_API_SECRET:
        return api_error("Secure image uploads are not configured.", status.HTTP_503_SERVICE_UNAVAILABLE)
    if not auth_rate_allowed("cloudinary-upload", str(request.user.pk), limit=30):
        return api_error("Too many image uploads. Try again later.", status.HTTP_429_TOO_MANY_REQUESTS)

    timestamp = int(timezone.now().timestamp())
    folder = "velvet-void/products"
    public_id = uuid.uuid4().hex
    parameters = {
        "folder": folder,
        "overwrite": "false",
        "public_id": public_id,
        "timestamp": str(timestamp),
    }
    signature_string = "&".join(f"{key}={parameters[key]}" for key in sorted(parameters))
    signature = hashlib.sha256(
        f"{signature_string}{settings.CLOUDINARY_API_SECRET}".encode("utf-8")
    ).hexdigest()
    response = Response({
        "cloudName": settings.CLOUDINARY_CLOUD_NAME,
        "apiKey": settings.CLOUDINARY_API_KEY,
        "timestamp": timestamp,
        "signature": signature,
        "folder": folder,
        "publicId": public_id,
        "overwrite": "false",
    })
    response["Cache-Control"] = "no-store"
    return response


@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def admin_order_detail(request, order_id):
    if not require_admin(request):
        return api_error("Administrator access is required.", status.HTTP_403_FORBIDDEN)
    new_status = request_payload(request).get("status")
    if new_status not in Order.Status.values:
        return api_error("Order status is invalid.")
    try:
        order = Order.objects.get(pk=order_id)
    except Order.DoesNotExist as error:
        raise Http404("Order not found.") from error
    if order.status == Order.Status.CANCELLED and new_status != Order.Status.CANCELLED:
        return api_error("A cancelled order cannot be reopened.")
    if order.status == new_status:
        return Response({"id": str(order.pk), "status": order.status})
    if new_status == Order.Status.CANCELLED and order.payment_status == Order.PaymentStatus.PAID:
        return api_error("Record the refund before cancelling a paid order.", status.HTTP_409_CONFLICT)
    if order.payment == Order.Payment.STRIPE and order.payment_status == Order.PaymentStatus.PENDING:
        return api_error("Finish or cancel the active Stripe checkout before changing this order.", status.HTTP_409_CONFLICT)
    allowed_transitions = {
        Order.Status.NEW: {Order.Status.PROCESSING, Order.Status.CANCELLED},
        Order.Status.PROCESSING: {
            Order.Status.IN_TRANSIT, Order.Status.DELIVERED,
            Order.Status.COMPLETED, Order.Status.CANCELLED,
        },
        Order.Status.IN_TRANSIT: {Order.Status.DELIVERED},
        Order.Status.DELIVERED: {Order.Status.COMPLETED},
        Order.Status.COMPLETED: set(),
        Order.Status.CANCELLED: set(),
    }
    if new_status not in allowed_transitions.get(order.status, set()):
        return api_error("This order status change is not allowed.", status.HTTP_409_CONFLICT)
    order.status = new_status
    order.save(update_fields=["status"])
    if new_status == Order.Status.CANCELLED:
        release_order_stock(order)
    audit(request, "order.status", f"{order.order_number}:{new_status}")
    email_notification = send_store_email(
        order.email,
        f"Статус заказа {order.order_number} изменён",
        (
            f"Здравствуйте, {order.customer}!\n\n"
            f"Статус заказа {order.order_number} обновлён: "
            f"{order.get_status_display()}."
        ),
    )
    return Response({
        "id": str(order.pk),
        "status": order.status,
        "emailNotification": email_notification,
    })


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def admin_mark_paid(request, order_id):
    if not require_admin(request):
        return api_error("Administrator access is required.", status.HTTP_403_FORBIDDEN)
    with transaction.atomic():
        try:
            order = Order.objects.select_for_update().get(pk=order_id)
        except Order.DoesNotExist as error:
            raise Http404("Order not found.") from error
        if order.payment == Order.Payment.STRIPE or order.status == Order.Status.CANCELLED:
            return api_error("This payment cannot be marked manually.", status.HTTP_409_CONFLICT)
        if order.payment_status != Order.PaymentStatus.PENDING:
            return api_error("Payment is not pending.", status.HTTP_409_CONFLICT)
        order.payment_status = Order.PaymentStatus.PAID
        order.expires_at = None
        order.save(update_fields=["payment_status", "expires_at"])
        audit(request, "order.paid", order.order_number)
    return Response(order_payload(order))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def admin_mark_refunded(request, order_id):
    if not require_admin(request):
        return api_error("Administrator access is required.", status.HTTP_403_FORBIDDEN)
    with transaction.atomic():
        try:
            order = Order.objects.select_for_update().get(pk=order_id)
        except Order.DoesNotExist as error:
            raise Http404("Order not found.") from error
        if order.payment == Order.Payment.STRIPE:
            return api_error("Record Stripe refunds through Stripe so its webhook can confirm them.", status.HTTP_409_CONFLICT)
        if order.payment_status != Order.PaymentStatus.PAID:
            return api_error("Only a paid order can be marked refunded.", status.HTTP_409_CONFLICT)
        order.payment_status = Order.PaymentStatus.REFUNDED
        order.save(update_fields=["payment_status"])
        audit(request, "order.refunded", order.order_number)
    return Response(order_payload(order))


@api_view(["POST"])
@permission_classes([AllowAny])
def forgot_password(request):
    """Send a 6-digit reset code to the user's email."""
    data = request_payload(request)
    email = data.get("email", "")
    if not valid_email(email):
        return api_error("Enter a valid email address.")
    email = email.strip().lower()
    if not auth_rate_allowed("forgot", email, limit=3):
        return api_error("Too many attempts. Try again in 15 minutes.", status.HTTP_429_TOO_MANY_REQUESTS)
    if not settings.DEBUG and not email_service_configured():
        return api_error("Отправка почты не настроена. Обратитесь к администратору.",
                         status.HTTP_503_SERVICE_UNAVAILABLE)
    try:
        user = User.objects.get(email__iexact=email, is_active=True)
    except User.DoesNotExist:
        # Don't reveal whether email exists
        return Response({"sent": True})
    if not (user.is_staff or user.is_superuser):
        return Response({"sent": True})

    # Rate-limit: max 3 codes per 10 minutes
    cutoff = timezone.now() - timedelta(minutes=10)
    recent = PasswordResetCode.objects.filter(user=user, created_at__gte=cutoff).count()
    if recent >= 3:
        return api_error("Too many reset attempts. Please wait a few minutes.")

    gmail_api_ready = gmail_api_configured()
    smtp_configured = bool(settings.EMAIL_HOST_USER and settings.EMAIL_HOST_PASSWORD)
    resend_api_key = settings.RESEND_API_KEY.strip()
    brevo_api_key = settings.BREVO_API_KEY.strip()
    if not gmail_api_ready and not resend_api_key and not brevo_api_key and not smtp_configured:
        if settings.DEBUG:
            code = str(secrets.randbelow(900000) + 100000)
            PasswordResetCode.objects.create(user=user, code=reset_digest(user.pk, code))
            return Response({"sent": True, "dev_code": code})
        logger.error("Password reset email is not configured.")
        return api_error(
            "Отправка почты не настроена. Обратитесь к администратору.",
            status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    code = str(secrets.randbelow(900000) + 100000)
    reset_code = PasswordResetCode.objects.create(user=user, code=reset_digest(user.pk, code))
    message = (
        f"Ваш код подтверждения: {code}\n\n"
        "Код действителен 10 минут.\n"
        "Если вы не запрашивали вход — проигнорируйте это письмо."
    )
    delivery = send_store_email(user.email, "VELVET & VOID — код для входа", message)
    if not delivery["sent"]:
        reset_code.used = True
        reset_code.save(update_fields=["used"])
        logger.error("Recovery email delivery failed for user id %s.", user.pk)
    return Response({"sent": True})


@api_view(["POST"])
@permission_classes([AllowAny])
def forgot_password_verify(request):
    """Verify the email code, change the password and revoke refresh sessions."""
    data = request_payload(request)
    email = data.get("email", "")
    code = str(data.get("code", "")).strip()
    new_password = data.get("newPassword")
    if not valid_email(email) or not re.fullmatch(r"\d{6}", code):
        return api_error("Invalid email or code.")
    email = email.strip().lower()
    if not isinstance(new_password, str) or not 8 <= len(new_password) <= 128:
        return api_error("Choose a password between 8 and 128 characters.")
    if not auth_rate_allowed("verify", email, limit=30):
        return api_error("Too many attempts. Try again in 15 minutes.", status.HTTP_429_TOO_MANY_REQUESTS)
    cutoff = timezone.now() - timedelta(minutes=10)
    with transaction.atomic():
        try:
            user = User.objects.select_for_update().get(email__iexact=email, is_active=True)
        except User.DoesNotExist:
            return api_error("Invalid email or code.", status.HTTP_401_UNAUTHORIZED)
        if not (user.is_staff or user.is_superuser):
            return api_error("Invalid email or code.", status.HTTP_401_UNAUTHORIZED)
        try:
            validate_password(new_password, user)
        except ValidationError as error:
            return api_error(" ".join(error.messages))
        reset = (PasswordResetCode.objects.filter(user=user, created_at__gte=cutoff)
                 .order_by("-created_at", "-pk").first())
        if not reset or reset.used or reset.failed_attempts >= 5:
            return api_error("Invalid or expired code.", status.HTTP_401_UNAUTHORIZED)
        if not secrets.compare_digest(reset.code, reset_digest(user.pk, code)):
            reset.failed_attempts += 1
            reset.save(update_fields=["failed_attempts"])
            return api_error("Invalid or expired code.", status.HTTP_401_UNAUTHORIZED)
        user.set_password(new_password)
        user.save(update_fields=["password"])
        reset.used = True
        reset.save(update_fields=["used"])
        PasswordResetCode.objects.filter(user=user, used=False).update(used=True)
        for token in OutstandingToken.objects.filter(user=user):
            BlacklistedToken.objects.get_or_create(token=token)
        audit(request, "auth.password_reset", user.email)

    return Response({"passwordReset": True})
