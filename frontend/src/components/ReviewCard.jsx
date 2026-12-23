import React from "react";
import Stars from "./Stars.jsx";
import ReviewAuthor from "./ReviewAuthor.jsx";

function ReviewDate({ date, locale }) {
  const formattedDate =
    date && Number.isFinite(Date.parse(date))
      ? new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
          new Date(date),
        )
      : "";
  return <time>{formattedDate}</time>;
}

export default function ReviewCard({
  productId,
  review,
  product,
  locale,
  translate,
  productText,
}) {
  return (
    <article className="review-card" key={`${productId}-${review.date}-${review.name}`}>
      <div className="review-card-top">
        <Stars rating={review.rating} />
        <ReviewDate date={review.date} locale={locale} />
      </div>
      <blockquote>{review.text.trim()}</blockquote>
      <ReviewAuthor
        name={review.name}
        productId={productId}
        product={product}
        translate={translate}
        productText={productText}
      />
    </article>
  );
}
