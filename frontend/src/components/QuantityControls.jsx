import React from "react";

function QuantityButton({ item, delta, disabled = false, children }) {
  const label = delta < 0 ? "Decrease quantity" : "Increase quantity";
  return (
    <button
      data-action="quantity"
      data-id={item.id}
      data-size={item.size}
      data-delta={delta}
      aria-label={label}
      disabled={disabled}
      type="button"
    >
      {children}
    </button>
  );
}

export default function QuantityControls({ item, product, remaining, maxCartQuantity }) {
  const cannotIncrease =
    product.availability_status !== "available" ||
    item.quantity >= Math.min(maxCartQuantity, remaining);

  return (
    <div className="quantity-controls">
      <QuantityButton item={item} delta="-1">
        −
      </QuantityButton>
      <span aria-live="polite">{item.quantity}</span>
      <QuantityButton item={item} delta="1" disabled={cannotIncrease}>
        +
      </QuantityButton>
    </div>
  );
}
