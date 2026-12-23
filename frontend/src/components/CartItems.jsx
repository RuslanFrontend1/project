import React from "react";
import CartItem from "./CartItem.jsx";
import DrawerEmptyState from "./DrawerEmptyState.jsx";

export default function CartItems({
  items,
  getProduct,
  translate,
  productText,
  formatPrice,
  fallbackImage,
  maxCartQuantity,
}) {
  if (!items.length) {
    return (
      <DrawerEmptyState message={translate("emptyCart")} actionLabel={translate("continueShopping")} />
    );
  }

  return items.map((item) => (
    <CartItem
      key={`${item.id}-${item.size}`}
      item={item}
      product={getProduct(item.id)}
      translate={translate}
      productText={productText}
      formatPrice={formatPrice}
      fallbackImage={fallbackImage}
      maxCartQuantity={maxCartQuantity}
    />
  ));
}
