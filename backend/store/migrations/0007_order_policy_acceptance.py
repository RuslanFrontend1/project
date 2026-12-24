from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("store", "0006_securitywindow_order_expires_at_order_request_hash_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="order",
            name="policy_accepted_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="order",
            name="policy_version",
            field=models.CharField(blank=True, max_length=32),
        ),
    ]
