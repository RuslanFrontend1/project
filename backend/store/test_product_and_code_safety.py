from django.test import TestCase
from rest_framework.test import APIClient

from .models import PasswordResetCode, Product, User
from .views import reset_digest


class CodeVerificationTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser("admin@example.com", "Strong-password-123")
        self.reset = PasswordResetCode.objects.create(user=self.admin, code=reset_digest(self.admin.pk, "123456"))

    def verify(self, code):
        return self.client.post("/api/auth/forgot/verify", {
            "email": self.admin.email, "code": code, "newPassword": "New-strong-password-456",
        }, format="json")

    def test_code_is_single_use(self):
        self.assertEqual(self.verify("123456").status_code, 200)
        self.assertEqual(self.verify("123456").status_code, 401)

    def test_five_wrong_attempts_lock_code(self):
        for _ in range(5):
            self.assertEqual(self.verify("000000").status_code, 401)
        self.reset.refresh_from_db()
        self.assertEqual(self.reset.failed_attempts, 5)
        self.assertEqual(self.verify("123456").status_code, 401)

    def test_older_code_is_not_accepted_after_new_code(self):
        PasswordResetCode.objects.create(user=self.admin, code=reset_digest(self.admin.pk, "654321"))
        self.assertEqual(self.verify("123456").status_code, 401)
        self.assertEqual(self.verify("654321").status_code, 200)


class ProductEditorTests(TestCase):
    def test_catalog_filters_price_and_available_size(self):
        for id_, price, stock, availability in [
            ("one", 9000, {"S": 2}, "available"),
            ("two", 8000, {"S": 0, "M": 3}, "available"),
            ("three", 11000, {"S": 1}, "available"),
            ("four", 7000, {"S": 3}, "unavailable"),
        ]:
            Product.objects.create(
                id=id_, category="knitwear", name={"ru": id_}, description={"ru": "Описание"},
                price=price, image="https://example.com/item.jpg", sizes=["S", "M"],
                stock=stock, availability_status=availability,
            )
        response = self.client.get("/api/products", {"size": "S", "maxPrice": 10000})
        self.assertEqual(response.status_code, 200)
        self.assertEqual([p["id"] for p in response.json()["products"]], ["one"])
        response = self.client.get("/api/products", {"available": "1"})
        self.assertEqual({p["id"] for p in response.json()["products"]}, {"one", "two", "three"})
        Product.objects.create(
            id="custom-size", category="knitwear", name={"ru": "Костюм"},
            description={"ru": "Описание"}, price=12000,
            image="https://example.com/custom-size.jpg", sizes=["XXL"],
            stock={"XXL": 2}, availability_status="available",
        )
        custom_size = self.client.get("/api/products", {"size": "XXL"})
        self.assertEqual(custom_size.status_code, 200)
        self.assertEqual([product["id"] for product in custom_size.json()["products"]], ["custom-size"])

    def test_public_detail_and_admin_update_without_trailing_slash(self):
        admin = User.objects.create_superuser("admin@example.com", "Strong-password-123")
        product = Product.objects.create(
            id="test-coat", category="outerwear", name={"ru": "Пальто", "en": "Coat"},
            description={"ru": "Описание", "en": "Description"}, price=1200,
            image="https://example.com/coat.jpg", sizes=["S"], stock={"S": 2},
            availability_status="available",
        )
        self.assertEqual(self.client.get("/api/products/test-coat").status_code, 200)
        body = {
            "category": "outerwear", "name": {"ru": "Пальто", "en": "Coat"},
            "description": {"ru": "Описание", "en": "Description"}, "price": 1500,
            "image": "https://example.com/coat.jpg", "sizes": ["S"], "stock": {"S": 4},
            "availability_status": "available", "badge": "",
        }
        self.assertIn(self.client.patch("/api/products/test-coat", body, format="json").status_code, (401, 403))
        client = APIClient()
        client.force_authenticate(user=admin)
        response = client.patch("/api/products/test-coat", body, format="json")
        self.assertEqual(response.status_code, 200)
        product.refresh_from_db()
        self.assertEqual(product.stock, {"S": 4})
        self.assertEqual(product.name["en"], "Coat")
