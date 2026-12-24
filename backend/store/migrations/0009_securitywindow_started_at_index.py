from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("store", "0008_product_custom_category"),
    ]

    operations = [
        migrations.AlterField(
            model_name="securitywindow",
            name="started_at",
            field=models.DateTimeField(db_index=True),
        ),
    ]
