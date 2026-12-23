import React from "react";
import ReviewCard from "./ReviewCard.jsx";
import RatingSummary from "./RatingSummary.jsx";

function ReviewEmptyState({ translate }) {
  return (
    <div className="reviews-empty">
      <span aria-hidden="true">✳</span>
      <h3>{translate("reviewsEmptyTitle")}</h3>
      <p>{translate("reviewsEmptyText")}</p>
      <a className="text-link" href="/collection">
        {translate("reviewsExplore")} <span>↗</span>
      </a>
    </div>
  );
}

export default function CustomerReviews({
  entries,
  products,
  locale,
  translate,
  productText,
}) {
  if (!entries.length) {
    return <ReviewEmptyState translate={translate} />;
  }

  return (
    <>
      <RatingSummary entries={entries} locale={locale} />
      {entries.map(({ productId, review }) => (
        <ReviewCard
          key={`${productId}-${review.date}-${review.name}`}
          productId={productId}
          review={review}
          product={products.find((item) => item.id === productId)}
          locale={locale}
          translate={translate}
          productText={productText}
        />
      ))}
    </>
  );
}
