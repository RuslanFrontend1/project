from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("store", "0007_order_policy_acceptance"),
    ]

    operations = [
        migrations.AlterField(
            model_name="product",
            name="category",
            field=models.CharField(max_length=40),
        ),
    ]
