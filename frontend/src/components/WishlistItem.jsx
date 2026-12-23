import React from "react";
import ProductImage from "./ProductImage.jsx";

function WishlistProductInfo({ product, productText, formatPrice }) {
  return (
    <div>
      <h4>{productText(product, "name")}</h4>
      <p>{formatPrice(product.price)}</p>
    </div>
  );
}

function WishlistActions({ id, translate }) {
  return (
    <>
      <button
        className="remove-item"
        data-action="favorite"
        data-id={id}
        aria-label={translate("remove")}
        type="button"
      >
        ×
      </button>
      <button className="button" data-action="details" data-id={id} type="button">
        {translate("quickView")} ↗
      </button>
    </>
  );
}

export default function WishlistItem({
  id,
  product,
  translate,
  productText,
  formatPrice,
  fallbackImage,
}) {
  return (
    <div className="wishlist-line">
      <ProductImage
        src={product.image}
        alt={productText(product, "name")}
        fallbackImage={fallbackImage}
      />
      <WishlistProductInfo
        product={product}
        productText={productText}
        formatPrice={formatPrice}
      />
      <WishlistActions id={id} translate={translate} />
    </div>
  );
}
