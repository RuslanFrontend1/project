from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from store.models import PasswordResetCode, SecurityWindow
from store.views import expire_unpaid_orders


class Command(BaseCommand):
    help = "Expire unpaid manual orders and remove expired authentication records."

    def handle(self, *args, **options):
        expired = expire_unpaid_orders()
        cutoff = timezone.now() - timedelta(days=1)
        PasswordResetCode.objects.filter(created_at__lt=cutoff).delete()
        SecurityWindow.objects.filter(started_at__lt=cutoff).delete()
        self.stdout.write(f"Expired {expired} reservations; removed old authentication records.")
