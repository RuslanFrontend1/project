import React from "react";

export default function ProductFlag({ badge, translate }) {
  if (!badge) return null;
  return <span className="product-flag">{translate(badge)}</span>;
}
