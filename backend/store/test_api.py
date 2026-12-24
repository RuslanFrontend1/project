import base64
import json
import re
import socket
from datetime import timedelta
from email.parser import BytesParser
from email.policy import default
from unittest.mock import MagicMock, patch
from urllib.parse import parse_qs

from django.core import mail
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Booking, Order, PasswordResetCode, Product, Review, Subscriber, User
from .views import _ipv4_create_connection, notify_telegram


@override_settings(
    RESEND_API_KEY="",
    BREVO_API_KEY="",
    EMAIL_HOST_USER="",
    EMAIL_HOST_PASSWORD="",
    GMAIL_API_CLIENT_ID="",
    GMAIL_API_CLIENT_SECRET="",
    GMAIL_API_REFRESH_TOKEN="",
)
class StoreApiTests(APITestCase):
    def setUp(self):
        self.product = Product.objects.create(
            id="coat-test",
            category=Product.Category.OUTERWEAR,
            name={"ru": "Пальто", "en": "Coat"},
            description={"ru": "Тёплое пальто", "en": "Warm coat"},
            price=7800,
            image="https://example.com/coat.jpg",
            sizes=["XS", "S", "M", "L"],
            stock={"XS": 5, "S": 5, "M": 5, "L": 5},
            availability_status=Product.Availability.AVAILABLE,
            rating=0,
            reviews_count=0,
        )

    @override_settings(
        BREVO_API_KEY="test-brevo-key",
        DEFAULT_FROM_EMAIL="noreply@example.com",
        EMAIL_HOST_PASSWORD="",
        EMAIL_HOST_USER="",
        GMAIL_API_CLIENT_ID="",
        GMAIL_API_CLIENT_SECRET="",
        GMAIL_API_REFRESH_TOKEN="",
        RESEND_API_KEY="",
    )
    def test_forgot_password_emails_six_digit_code_to_superuser(self):
        admin = User.objects.create_superuser(
            "admin@example.com",
            "Strong-password-123",
        )
        with patch("store.views.urllib.request.urlopen") as send:
            send.return_value.__enter__.return_value.status = 201
            send.return_value.__enter__.return_value.read.return_value = b"{}"
            response = self.client.post(
                "/api/auth/forgot",
                {"email": admin.email},
                format="json",
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, {"sent": True})
        request = send.call_args.args[0]
        payload = json.loads(request.data.decode("utf-8"))
        self.assertEqual(payload["to"], [{"email": admin.email}])
        reset_code = PasswordResetCode.objects.get(user=admin)
        code = re.search(r"\b\d{6}\b", payload["textContent"]).group()
        self.assertNotEqual(reset_code.code, code)

        verify = self.client.post(
            "/api/auth/forgot/verify",
            {"email": admin.email, "code": code, "newPassword": "New-strong-password-456"},
            format="json",
        )
        self.assertEqual(verify.status_code, 200)
        self.assertEqual(verify.data, {"passwordReset": True})
        admin.refresh_from_db()
        self.assertTrue(admin.check_password("New-strong-password-456"))
        reset_code.refresh_from_db()
        self.assertTrue(reset_code.used)

    @override_settings(
        BREVO_API_KEY="",
        DEFAULT_FROM_EMAIL="admin@example.com",
        EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
        EMAIL_HOST_PASSWORD="test app password",
        EMAIL_HOST_USER="admin@example.com",
        GMAIL_API_CLIENT_ID="",
        GMAIL_API_CLIENT_SECRET="",
        GMAIL_API_REFRESH_TOKEN="",
        RESEND_API_KEY="",
    )
    def test_forgot_password_prefers_configured_gmail_smtp(self):
        admin = User.objects.create_superuser(
            "admin@example.com",
            "Strong-password-123",
        )
        response = self.client.post(
            "/api/auth/forgot",
            {"email": admin.email},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, {"sent": True})
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, [admin.email])
        reset_code = PasswordResetCode.objects.get(user=admin)
        code = re.search(r"\b\d{6}\b", mail.outbox[0].body).group()
        self.assertNotEqual(reset_code.code, code)

    @override_settings(
        BREVO_API_KEY="test-brevo-key",
        DEFAULT_FROM_EMAIL="noreply@example.com",
        EMAIL_HOST_PASSWORD="test app password",
        EMAIL_HOST_USER="admin@example.com",
        GMAIL_API_CLIENT_ID="test-client-id",
        GMAIL_API_CLIENT_SECRET="test-client-secret",
        GMAIL_API_REFRESH_TOKEN="test-refresh-token",
        RESEND_API_KEY="test-resend-key",
    )
    def test_forgot_password_prefers_resend_when_configured(self):
        admin = User.objects.create_superuser(
            "admin@example.com",
            "Strong-password-123",
        )
        response_context = MagicMock()
        response_context.__enter__.return_value = response_context
        response_context.status = 200
        response_context.read.return_value = b'{"id":"sent-message"}'
        with patch(
            "store.views.urllib.request.urlopen",
            return_value=response_context,
        ) as send:
            response = self.client.post(
                "/api/auth/forgot",
                {"email": admin.email},
                format="json",
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, {"sent": True})
        self.assertEqual(send.call_count, 1)
        request = send.call_args.args[0]
        self.assertEqual(request.full_url, "https://api.resend.com/emails")
        self.assertEqual(request.get_header("Authorization"), "Bearer test-resend-key")
        payload = json.loads(request.data.decode("utf-8"))
        reset_code = PasswordResetCode.objects.get(user=admin)
        self.assertEqual(payload["from"], "noreply@example.com")
        self.assertEqual(payload["to"], [admin.email])
        self.assertNotEqual(reset_code.code, re.search(r"\b\d{6}\b", payload["text"]).group())

    @override_settings(
        BREVO_API_KEY="test-brevo-key",
        DEFAULT_FROM_EMAIL="admin@example.com",
        EMAIL_HOST_PASSWORD="test app password",
        EMAIL_HOST_USER="admin@example.com",
        RESEND_API_KEY="",
    )
    def test_forgot_password_prefers_brevo_over_smtp_when_configured(self):
        admin = User.objects.create_superuser(
            "admin@example.com",
            "Strong-password-123",
        )
        response_context = MagicMock()
        response_context.__enter__.return_value = response_context
        response_context.status = 201
        response_context.read.return_value = b"{}"
        with patch(
            "store.views.urllib.request.urlopen",
            return_value=response_context,
        ) as send:
            response = self.client.post(
                "/api/auth/forgot",
                {"email": admin.email},
                format="json",
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, {"sent": True})
        request = send.call_args.args[0]
        self.assertEqual(request.full_url, "https://api.brevo.com/v3/smtp/email")
        self.assertEqual(request.get_header("Api-key"), "test-brevo-key")

    @override_settings(
        BREVO_API_KEY="test-brevo-key",
        DEFAULT_FROM_EMAIL="admin@example.com",
        EMAIL_HOST_PASSWORD="test app password",
        EMAIL_HOST_USER="admin@example.com",
        GMAIL_API_CLIENT_ID="test-client-id",
        GMAIL_API_CLIENT_SECRET="test-client-secret",
        GMAIL_API_REFRESH_TOKEN="test-refresh-token",
        RESEND_API_KEY="",
    )
    def test_forgot_password_uses_gmail_api_before_smtp_or_brevo(self):
        admin = User.objects.create_superuser(
            "admin@example.com",
            "Strong-password-123",
        )
        token_response, send_response = MagicMock(), MagicMock()
        token_response.__enter__.return_value = token_response
        token_response.status = 200
        token_response.read.return_value = b'{"access_token":"test-access-token"}'
        send_response.__enter__.return_value = send_response
        send_response.status = 200
        send_response.read.return_value = b'{"id":"sent-message"}'
        with patch(
            "store.views.urllib.request.urlopen",
            side_effect=[token_response, send_response],
        ) as send:
            response = self.client.post(
                "/api/auth/forgot",
                {"email": admin.email},
                format="json",
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, {"sent": True})
        token_request, gmail_request = [call.args[0] for call in send.call_args_list]
        self.assertEqual(token_request.full_url, "https://oauth2.googleapis.com/token")
        self.assertEqual(
            parse_qs(token_request.data.decode("ascii"))["refresh_token"],
            ["test-refresh-token"],
        )
        self.assertEqual(
            gmail_request.full_url,
            "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
        )
        self.assertEqual(gmail_request.get_header("Authorization"), "Bearer test-access-token")
        payload = json.loads(gmail_request.data.decode("utf-8"))
        raw_message = base64.urlsafe_b64decode(payload["raw"])
        message = BytesParser(policy=default).parsebytes(raw_message)
        reset_code = PasswordResetCode.objects.get(user=admin)
        self.assertEqual(message["To"], admin.email)
        self.assertNotEqual(reset_code.code, re.search(r"\b\d{6}\b", message.get_content()).group())

    @override_settings(
        BREVO_API_KEY="",
        DEBUG=False,
        EMAIL_HOST_PASSWORD="",
        EMAIL_HOST_USER="",
        RESEND_API_KEY="",
    )
    def test_forgot_password_does_not_expose_code_without_email_in_production(self):
        admin = User.objects.create_superuser(
            "admin@example.com",
            "Strong-password-123",
        )
        response = self.client.post(
            "/api/auth/forgot",
            {"email": admin.email},
            format="json",
        )

        self.assertEqual(response.status_code, 503)
        self.assertNotIn("dev_code", response.data)
        self.assertFalse(PasswordResetCode.objects.filter(user=admin).exists())

    @override_settings(
        BREVO_API_KEY="",
        EMAIL_HOST_PASSWORD="",
        EMAIL_HOST_USER="admin@example.com",
        GMAIL_API_CLIENT_ID="test-client-id",
        GMAIL_API_CLIENT_SECRET="test-client-secret",
        GMAIL_API_REFRESH_TOKEN="test-refresh-token",
        RESEND_API_KEY="",
    )
    def test_config_reports_backend_ready_without_exposing_secrets(self):
        response = self.client.get("/api/config")

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["configured"])
        self.assertTrue(response.data["emailConfigured"])
        self.assertNotIn("TELEGRAM_BOT_TOKEN", response.data)

    @override_settings(
        BREVO_API_KEY="",
        EMAIL_HOST_PASSWORD="",
        EMAIL_HOST_USER="",
        GMAIL_API_CLIENT_ID="",
        GMAIL_API_CLIENT_SECRET="",
        GMAIL_API_REFRESH_TOKEN="",
        RESEND_API_KEY="test-resend-key",
    )
    def test_config_reports_email_ready_with_resend_without_exposing_secrets(self):
        response = self.client.get("/api/config")

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["emailConfigured"])
        self.assertNotIn("RESEND_API_KEY", response.data)

    @override_settings(CORS_ALLOWED_ORIGINS=["https://velvet-void.thexzeditorofficial.workers.dev"])
    def test_deployed_frontend_origin_is_allowed_by_cors(self):
        response = self.client.get(
            "/api/config",
            HTTP_ORIGIN="https://velvet-void.thexzeditorofficial.workers.dev",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response["Access-Control-Allow-Origin"],
            "https://velvet-void.thexzeditorofficial.workers.dev",
        )

    def test_products_support_search_sort_and_pagination(self):
        response = self.client.get("/api/products?page=1&pageSize=1&search=coat&sort=price-low")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total"], 1)
        self.assertEqual(response.data["products"][0]["id"], self.product.pk)

    def test_guest_order_is_saved_with_server_calculated_shipping(self):
        response = self.client.post("/api/orders", {
            "customer": "Test Customer",
            "email": "customer@example.com",
            "phone": "+996 555 000 000",
            "address": "Bishkek",
            "policyConsent": True,
            "delivery": "courier",
            "payment": "cash",
            "items": [{"id": self.product.pk, "size": "M", "quantity": 1}],
        }, format="json")

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["order"]["subtotal"], 7800)
        self.assertEqual(response.data["order"]["shipping"], 300)
        self.assertEqual(response.data["order"]["total"], 8100)
        self.assertEqual(Order.objects.count(), 1)

    def test_authenticated_order_is_saved_to_customer_account(self):
        user = User.objects.create_user("customer@example.com", "Strong-password-123")
        token = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

        response = self.client.post("/api/orders", {
            "customer": "Test Customer",
            "email": user.email,
            "phone": "+996 555 000 000",
            "address": "Bishkek",
            "policyConsent": True,
            "delivery": "courier",
            "payment": "cash",
            "items": [{"id": self.product.pk, "size": "M", "quantity": 1}],
        }, format="json")

        self.assertEqual(response.status_code, 201)
        self.assertEqual(Order.objects.get().user, user)

    def test_customer_order_history_is_private(self):
        customer = User.objects.create_user("customer@example.com", "Strong-password-123")
        other_customer = User.objects.create_user("other@example.com", "Strong-password-123")
        order_values = {
            "order_number": "VV-TEST-ORDER",
            "customer": "Test Customer",
            "email": "customer@example.com",
            "phone": "+996 555 000 000",
            "address": "Bishkek",
            "delivery": Order.Delivery.COURIER,
            "payment": Order.Payment.CASH,
            "items": [{"id": self.product.pk, "name": {"ru": "Пальто"}, "size": "M", "quantity": 1}],
            "subtotal": 7800,
            "shipping": 300,
            "total": 8100,
        }
        Order.objects.create(user=customer, **order_values)
        Order.objects.create(
            user=other_customer,
            **{**order_values, "order_number": "VV-OTHER-ORDER", "email": other_customer.email},
        )

        self.assertEqual(self.client.get("/api/auth/orders").status_code, 401)
        token = RefreshToken.for_user(customer).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        response = self.client.get("/api/auth/orders")

        self.assertEqual(response.status_code, 200)
        self.assertEqual([order["order_number"] for order in response.data], ["VV-TEST-ORDER"])

    def test_invalid_order_does_not_create_database_row(self):
        response = self.client.post("/api/orders", {
            "customer": "Test Customer",
            "email": "customer@example.com",
            "phone": "+996 555 000 000",
            "address": "Bishkek",
            "policyConsent": True,
            "delivery": "courier",
            "payment": "cash",
            "items": [{"id": self.product.pk, "size": "XXL", "quantity": 1}],
        }, format="json")

        self.assertEqual(response.status_code, 400)
        self.assertEqual(Order.objects.count(), 0)

    def test_order_cannot_exceed_available_inventory(self):
        response = self.client.post("/api/orders", {
            "customer": "Test Customer",
            "email": "customer@example.com",
            "phone": "+996 555 000 000",
            "address": "Bishkek",
            "policyConsent": True,
            "delivery": "courier",
            "payment": "cash",
            "items": [{"id": self.product.pk, "size": "M", "quantity": 6}],
        }, format="json")

        self.assertEqual(response.status_code, 409)
        self.assertEqual(Order.objects.count(), 0)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock["M"], 5)

    def test_order_rejects_zero_stock_and_non_available_products(self):
        order_data = {
            "customer": "Test Customer",
            "email": "customer@example.com",
            "phone": "+996 555 000 000",
            "address": "Bishkek",
            "policyConsent": True,
            "delivery": "courier",
            "payment": "cash",
            "items": [{"id": self.product.pk, "size": "M", "quantity": 1}],
        }
        cases = [
            (Product.Availability.AVAILABLE, 0),
            (Product.Availability.IN_TRANSIT, 5),
            (Product.Availability.UNAVAILABLE, 5),
        ]
        for availability, quantity in cases:
            with self.subTest(availability=availability, quantity=quantity):
                self.product.stock = {"XS": 5, "S": 5, "M": quantity, "L": 5}
                self.product.availability_status = availability
                self.product.save(update_fields=["stock", "availability_status"])
                response = self.client.post("/api/orders", order_data, format="json")
                self.assertEqual(response.status_code, 409)
                self.assertEqual(Order.objects.count(), 0)

    def test_cancelling_order_restores_inventory_once(self):
        order_response = self.client.post("/api/orders", {
            "customer": "Test Customer",
            "email": "customer@example.com",
            "phone": "+996 555 000 000",
            "address": "Bishkek",
            "policyConsent": True,
            "delivery": "courier",
            "payment": "cash",
            "items": [{"id": self.product.pk, "size": "M", "quantity": 2}],
        }, format="json")
        self.assertEqual(order_response.status_code, 201)
        order = Order.objects.get()
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock["M"], 3)

        admin = User.objects.create_superuser("admin@example.com", "Strong-password-123")
        token = RefreshToken.for_user(admin).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        endpoint = f"/api/admin/orders/{order.pk}/"
        first_cancel = self.client.patch(endpoint, {"status": "cancelled"}, format="json")
        second_cancel = self.client.patch(endpoint, {"status": "cancelled"}, format="json")

        self.assertEqual(first_cancel.status_code, 200)
        self.assertEqual(second_cancel.status_code, 200)
        self.product.refresh_from_db()
        order.refresh_from_db()
        self.assertEqual(self.product.stock["M"], 5)
        self.assertTrue(order.stock_released)

    @override_settings(
        STRIPE_ENABLED=False,
        STRIPE_SECRET_KEY="",
        STRIPE_WEBHOOK_SECRET="",
        STRIPE_LIVE_PAYMENTS_ENABLED=False,
        STRIPE_CURRENCY="kgs",
    )
    def test_stripe_checkout_is_rejected_when_disabled(self):
        response = self.client.post("/api/orders", {
            "customer": "Test Customer",
            "email": "customer@example.com",
            "phone": "+996 555 000 000",
            "address": "Bishkek",
            "policyConsent": True,
            "delivery": "courier",
            "payment": "stripe",
            "items": [{"id": self.product.pk, "size": "M", "quantity": 1}],
        }, format="json")

        self.assertEqual(response.status_code, 503)
        self.assertEqual(Order.objects.count(), 0)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock["M"], 5)

    @override_settings(MBANK_PAYMENT_INSTRUCTIONS="")
    def test_mobile_wallet_order_is_rejected_without_instructions(self):
        response = self.client.post("/api/orders", {
            "customer": "Test Customer",
            "email": "customer@example.com",
            "phone": "+996 555 000 000",
            "address": "Bishkek",
            "policyConsent": True,
            "delivery": "courier",
            "payment": "mbank",
            "items": [{"id": self.product.pk, "size": "M", "quantity": 1}],
        }, format="json")

        self.assertEqual(response.status_code, 503)
        self.assertEqual(Order.objects.count(), 0)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock["M"], 5)

    @override_settings(MBANK_PAYMENT_INSTRUCTIONS="MBANK: +996 700 000 000")
    def test_mobile_wallet_order_is_accepted_when_configured(self):
        response = self.client.post("/api/orders", {
            "customer": "Test Customer",
            "email": "customer@example.com",
            "phone": "+996 555 000 000",
            "address": "Bishkek",
            "policyConsent": True,
            "delivery": "courier",
            "payment": "mbank",
            "items": [{"id": self.product.pk, "size": "M", "quantity": 1}],
        }, format="json")

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["order"]["payment"], "mbank")

    @override_settings(
        STRIPE_ENABLED=True,
        STRIPE_SECRET_KEY="sk_test_example",
        STRIPE_WEBHOOK_SECRET="whsec_example",
        STRIPE_LIVE_PAYMENTS_ENABLED=False,
        STRIPE_CURRENCY="usd",
    )
    def test_stripe_webhook_rejects_invalid_signature(self):
        with patch("store.views.stripe.Webhook.construct_event", side_effect=ValueError):
            response = self.client.post(
                "/api/payments/stripe/webhook",
                data="{}",
                content_type="application/json",
                HTTP_STRIPE_SIGNATURE="invalid-signature",
            )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(Order.objects.count(), 0)

    @override_settings(
        STRIPE_ENABLED=True,
        STRIPE_SECRET_KEY="sk_test_example",
        STRIPE_WEBHOOK_SECRET="whsec_example",
        STRIPE_LIVE_PAYMENTS_ENABLED=False,
        STRIPE_CURRENCY="usd",
    )
    def test_stripe_payment_webhook_is_idempotent(self):
        session = MagicMock(id="cs_test_example", url="https://checkout.stripe.com/test")
        with patch("store.views.stripe.checkout.Session.create", return_value=session):
            response = self.client.post("/api/orders", {
                "customer": "Test Customer",
                "email": "customer@example.com",
                "phone": "+996 555 000 000",
                "address": "Bishkek",
                "policyConsent": True,
                "delivery": "courier",
                "payment": "stripe",
                "items": [{"id": self.product.pk, "size": "M", "quantity": 1}],
            }, format="json")

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["checkoutUrl"], session.url)
        order = Order.objects.get()
        event = {
            "type": "checkout.session.completed",
            "data": {"object": {
                "metadata": {"order_id": str(order.pk)},
                "client_reference_id": str(order.pk),
                "payment_status": "paid",
                "payment_intent": "pi_test_example",
                "id": "cs_test_example", "amount_total": order.total * 100, "currency": "usd",
            }},
        }
        expired_event = {
            "type": "checkout.session.expired",
            "data": {"object": {
                "metadata": {"order_id": str(order.pk)},
                "client_reference_id": str(order.pk),
                "id": "cs_test_example", "amount_total": order.total * 100, "currency": "usd",
            }},
        }
        with (
            patch(
                "store.views.stripe.Webhook.construct_event",
                side_effect=[event, event, expired_event],
            ),
            patch("store.views.send_store_email", return_value={"configured": True, "sent": True}) as send_email,
        ):
            first = self.client.post(
                "/api/payments/stripe/webhook",
                data="{}",
                content_type="application/json",
                HTTP_STRIPE_SIGNATURE="test-signature",
            )
            second = self.client.post(
                "/api/payments/stripe/webhook",
                data="{}",
                content_type="application/json",
                HTTP_STRIPE_SIGNATURE="test-signature",
            )
            late_expiration = self.client.post(
                "/api/payments/stripe/webhook",
                data="{}",
                content_type="application/json",
                HTTP_STRIPE_SIGNATURE="test-signature",
            )

        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(late_expiration.status_code, 200)
        order.refresh_from_db()
        self.assertEqual(order.payment_status, Order.PaymentStatus.PAID)
        self.assertEqual(order.stripe_payment_intent_id, "pi_test_example")
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock["M"], 4)
        send_email.assert_called_once()

    def test_private_admin_endpoint_rejects_regular_user(self):
        user = User.objects.create_user("customer@example.com", "Strong-password-123")
        token = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

        response = self.client.get("/api/admin/orders")

        self.assertEqual(response.status_code, 403)

    def test_signup_returns_tokens_and_me_returns_authenticated_user(self):
        signup = self.client.post("/api/auth/signup", {
            "name": "Test Customer",
            "email": "customer@example.com",
            "password": "Strong-password-123",
        }, format="json")

        self.assertEqual(signup.status_code, 201)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {signup.data['accessToken']}")
        me = self.client.get("/api/auth/me")
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.data["user"]["email"], "customer@example.com")
        self.assertEqual(me.data["user"]["role"], "user")

        updated = self.client.patch(
            "/api/auth/me",
            {"name": "Updated Customer"},
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data["user"]["name"], "Updated Customer")

    def test_booking_and_newsletter_are_persisted(self):
        future_date = (timezone.localdate() + timedelta(days=1)).isoformat()
        booking = self.client.post("/api/bookings", {
            "name": "Test Customer",
            "phone": "+996 555 000 000",
            "date": future_date,
            "time": "11:00",
        }, format="json")
        subscription = self.client.post("/api/newsletter", {
            "email": "customer@example.com",
        }, format="json")

        self.assertEqual(booking.status_code, 201)
        self.assertEqual(subscription.status_code, 201)
        self.assertEqual(Booking.objects.count(), 1)
        self.assertEqual(Subscriber.objects.count(), 1)

    @override_settings(TELEGRAM_BOT_TOKEN="123:test", TELEGRAM_CHAT_ID="'100'")
    def test_telegram_notification_reports_delivery(self):
        with patch("store.views._send_telegram_payload", return_value=(True, "")) as send:
            result = notify_telegram("<b>Новый заказ</b>")

        self.assertEqual(result, {"configured": True, "sent": True})
        self.assertEqual(send.call_args.args[1]["chat_id"], "100")
        self.assertEqual(send.call_args.args[1]["parse_mode"], "HTML")

    @override_settings(TELEGRAM_BOT_TOKEN="123:test", TELEGRAM_CHAT_ID="100")
    def test_telegram_notification_falls_back_when_html_is_rejected(self):
        with patch(
            "store.views._send_telegram_payload",
            side_effect=[(False, "Bad Request: can't parse entities"), (True, "")],
        ) as send:
            result = notify_telegram("<b>VELVET &amp; VOID</b>")

        self.assertTrue(result["sent"])
        self.assertEqual(send.call_args_list[1].args[1]["text"], "VELVET & VOID")
        self.assertNotIn("parse_mode", send.call_args_list[1].args[1])

    def test_telegram_connection_uses_ipv4(self):
        fake_socket = patch("store.views.socket.socket").start()
        self.addCleanup(patch.stopall)
        with patch(
            "store.views.socket.getaddrinfo",
            return_value=[(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("149.154.167.220", 443))],
        ) as resolve:
            _ipv4_create_connection(("api.telegram.org", 443), 1, None)

        resolve.assert_called_once_with(
            "api.telegram.org", 443, socket.AF_INET, socket.SOCK_STREAM
        )
        fake_socket.return_value.connect.assert_called_once_with(("149.154.167.220", 443))

    def test_review_updates_product_rating(self):
        response = self.client.post("/api/reviews", {
            "productId": self.product.pk,
            "name": "Guest",
            "rating": 5,
            "text": "Great quality",
        }, format="json")

        self.assertEqual(response.status_code, 201)
        self.assertEqual(Review.objects.count(), 1)
        self.product.refresh_from_db()
        self.assertEqual(float(self.product.rating), 5.0)
        self.assertEqual(self.product.reviews_count, 1)
