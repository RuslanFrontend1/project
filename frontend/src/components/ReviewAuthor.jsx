import React from "react";

function ReviewProductLink({ productId, product, translate, productText }) {
  if (!product) return null;
  return (
    <button
      className="review-product-link"
      data-action="details"
      data-id={productId}
      type="button"
    >
      {translate("reviewFor")}: {productText(product, "name")} ↗
    </button>
  );
}

export default function ReviewAuthor({ name, productId, product, translate, productText }) {
  const author = name || "V&V";
  return (
    <div className="review-author">
      <span className="review-avatar" aria-hidden="true">
        {author.trim().charAt(0).toUpperCase()}
      </span>
      <div>
        <strong>{author}</strong>
        <ReviewProductLink
          productId={productId}
          product={product}
          translate={translate}
          productText={productText}
        />
      </div>
    </div>
  );
}
