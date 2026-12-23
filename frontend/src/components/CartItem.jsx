import React from "react";
import ProductImage from "./ProductImage.jsx";
import QuantityControls from "./QuantityControls.jsx";

function CartItemDetails({
  item,
  product,
  translate,
  productText,
  formatPrice,
  remaining,
  maxCartQuantity,
}) {
  return (
    <div>
      <h4>{productText(product, "name")}</h4>
      <p className="cart-size">
        {translate("chooseSize")}: {item.size}
      </p>
      <span className="cart-line-price">{formatPrice(product.price)}</span>
      <QuantityControls
        item={item}
        product={product}
        remaining={remaining}
        maxCartQuantity={maxCartQuantity}
      />
    </div>
  );
}

function CartRemoveButton({ item, translate }) {
  return (
    <button
      className="remove-item"
      data-action="remove-cart"
      data-id={item.id}
      data-size={item.size}
      aria-label={translate("remove")}
      type="button"
    >
      ×
    </button>
  );
}

export default function CartItem({
  item,
  product,
  translate,
  productText,
  formatPrice,
  fallbackImage,
  maxCartQuantity,
}) {
  const remaining = Number(product.stock?.[item.size]) || 0;

  return (
    <div className="cart-line">
      <ProductImage
        src={product.image}
        alt={productText(product, "name")}
        fallbackImage={fallbackImage}
      />
      <CartItemDetails
        item={item}
        product={product}
        translate={translate}
        productText={productText}
        formatPrice={formatPrice}
        remaining={remaining}
        maxCartQuantity={maxCartQuantity}
      />
      <CartRemoveButton item={item} translate={translate} />
    </div>
  );
}
