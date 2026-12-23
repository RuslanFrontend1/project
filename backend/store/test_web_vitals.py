import json
from unittest.mock import patch

from django.core.cache import cache
from django.test import SimpleTestCase
from rest_framework.test import APIClient


class WebVitalsTests(SimpleTestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()

    @patch("builtins.print")
    def test_logs_only_valid_anonymous_metrics(self, output):
        response = self.client.post("/api/metrics/web-vitals", {
            "name": "LCP", "value": 2800, "page": "product", "email": "ignored@example.com",
        }, format="json")
        self.assertEqual(response.status_code, 204)
        record = json.loads(output.call_args.args[0])
        self.assertEqual(record, {"event": "web_vitals", "name": "LCP", "page": "product",
                                  "value": 2800, "rating": "needs-improvement"})

    def test_rejects_unknown_pages_and_invalid_values(self):
        for data in ({"name": "LCP", "value": -1, "page": "/"},
                     {"name": "LCP", "value": True, "page": "/"},
                     {"name": "LCP", "value": 100, "page": "/private/user"}):
            self.assertEqual(self.client.post("/api/metrics/web-vitals", data, format="json").status_code, 400)
