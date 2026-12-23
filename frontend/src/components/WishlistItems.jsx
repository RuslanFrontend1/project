import React from "react";
import WishlistItem from "./WishlistItem.jsx";
import DrawerEmptyState from "./DrawerEmptyState.jsx";

export default function WishlistItems({
  ids,
  getProduct,
  translate,
  productText,
  formatPrice,
  fallbackImage,
}) {
  if (!ids.length) {
    return (
      <DrawerEmptyState message={translate("emptyWishlist")} actionLabel={translate("continueShopping")} />
    );
  }

  return ids.map((id) => (
    <WishlistItem
      key={id}
      id={id}
      product={getProduct(id)}
      translate={translate}
      productText={productText}
      formatPrice={formatPrice}
      fallbackImage={fallbackImage}
    />
  ));
}
