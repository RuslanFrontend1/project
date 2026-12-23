"""Receive anonymous, bounded Web Vitals measurements for Render logs."""
import json
import math

from rest_framework.decorators import api_view, authentication_classes, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle


THRESHOLDS = {
    "CLS": (0.1, 0.25), "INP": (200, 500), "LCP": (2500, 4000),
    "FCP": (1800, 3000), "TTFB": (800, 1800),
}
PAGES = {"/", "/collection", "/story", "/reviews", "/faq", "/atelier",
         "/terms", "/delivery", "/returns", "/privacy", "product", "other"}


class WebVitalsThrottle(AnonRateThrottle):
    scope = "web_vitals"
    rate = "1200/hour"


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
@throttle_classes([WebVitalsThrottle])
def web_vitals(request):
    data = request.data
    if not isinstance(data, dict):
        return Response(status=400)
    name, page, value = data.get("name"), data.get("page"), data.get("value")
    if (not isinstance(name, str) or name not in THRESHOLDS or
            not isinstance(page, str) or page not in PAGES or
            isinstance(value, bool) or not isinstance(value, (int, float)) or
            not 0 <= value <= 300000 or not math.isfinite(value)):
        return Response(status=400)
    good, poor = THRESHOLDS[name]
    rating = "good" if value <= good else "poor" if value > poor else "needs-improvement"
    print(json.dumps({"event": "web_vitals", "name": name, "page": page,
                      "value": round(value, 4), "rating": rating}), flush=True)
    return Response(status=204)
