import React from "react";

export default function SizeButton({
  productId,
  name,
  size,
  quantity,
  remaining,
  available,
  maxCartQuantity,
  translate,
}) {
  return (
    <button
      className={`card-size-button${quantity ? " in-cart" : ""}`}
      type="button"
      data-action="quick-size"
      data-id={productId}
      data-size={size}
      aria-label={`${translate("addToCart")}: ${name} · ${size}`}
      aria-pressed={quantity > 0}
      disabled={!available || quantity >= Math.min(maxCartQuantity, remaining)}
    >
      {size}
      {quantity > 0 && <span aria-hidden="true">{quantity}</span>}
    </button>
  );
}
