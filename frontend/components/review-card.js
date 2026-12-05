/**
 * ReviewCard component — карточка отзыва о товаре.
 */
export function renderReviewCard(opts = {}) {
  const { author, rating, text, date, productName } = opts;

  const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);

  return `
    <article class="review-card">
      <div class="review-card-top">
        <div class="review-stars">${stars}</div>
        <time class="review-date">${date}</time>
      </div>
      <blockquote class="review-text">${text}</blockquote>
      <div class="review-author">
        <div class="review-avatar">${author.charAt(0).toUpperCase()}</div>
        <div>
          <strong>${author}</strong>
          ${productName ? `<div class="review-product">${productName}</div>` : ''}
        </div>
      </div>
    </article>
  `;
}

export function renderReviewList(reviews = []) {
  return reviews.map((r) => renderReviewCard(r)).join('');
}