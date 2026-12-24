import os

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction


class Command(BaseCommand):
    help = "Create the initial administrator if configured. Never changes an existing account."

    def handle(self, *args, **options):
        email = os.getenv("DJANGO_SUPERUSER_EMAIL", "").strip().lower()
        password = os.getenv("DJANGO_SUPERUSER_PASSWORD", "")
        if not email and not password:
            self.stdout.write("Administrator bootstrap not configured.")
            return
        if not email or not password:
            raise CommandError("Set both DJANGO_SUPERUSER_EMAIL and DJANGO_SUPERUSER_PASSWORD.")
        User = get_user_model()
        with transaction.atomic():
            existing = User.objects.filter(email__iexact=email).first()
            if existing:
                if not existing.is_staff:
                    raise CommandError("The configured email belongs to a non-administrator.")
                self.stdout.write("Administrator already exists; credentials unchanged.")
                return
            user = User(email=email)
            validate_password(password, user)
            User.objects.create_superuser(email=email, password=password)
        self.stdout.write(self.style.SUCCESS("Administrator created."))
