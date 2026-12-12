from django.db import migrations


CATALOG_IMAGE_UPDATES = {
    "coat-11": "https://images.unsplash.com/photo-1566206091558-7f218b696731?auto=format&fit=crop&w=900&q=82",
    "coat-14": "https://images.unsplash.com/photo-1581044777550-4cfa60707c03?auto=format&fit=crop&w=900&q=82",
    "coat-16": "https://images.unsplash.com/photo-1543076447-215ad9ba6923?auto=format&fit=crop&w=900&q=82",
    "coat-10": "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=82",
    "knit-08": "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=82",
    "knit-09": "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=900&q=82",
    "knit-10": "https://images.unsplash.com/photo-1598554747436-c9293d6a588f?auto=format&fit=crop&w=900&q=82",
    "knit-16": "https://images.unsplash.com/photo-1564584217132-2271feaeb3c5?auto=format&fit=crop&w=900&q=82",
    "suit-09": "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=900&q=82",
    "suit-11": "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=900&q=82",
}


def refresh_catalog_images(apps, schema_editor):
    Product = apps.get_model("store", "Product")
    for product_id, image in CATALOG_IMAGE_UPDATES.items():
        Product.objects.filter(pk=product_id).update(image=image)


class Migration(migrations.Migration):

    dependencies = [
        ("store", "0003_order_payment_status_order_stock_released_and_more"),
    ]

    operations = [
        migrations.RunPython(refresh_catalog_images, migrations.RunPython.noop),
    ]
