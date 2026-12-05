/**
 * ReviewForm component — форма оставления отзыва.
 */
export function renderReviewForm(opts = {}) {
  const { productId = '' } = opts;

  return `
    <form class="review-form" id="reviewForm">
      <div class="form-group">
        <label>Ваше имя</label>
        <input name="name" type="text" required placeholder="Алина" />
      </div>
      <div class="form-group">
        <label>Оценка</label>
        <select name="rating" required>
          <option value="5">5 звёзд</option>
          <option value="4">4 звезды</option>
          <option value="3">3 звезды</option>
          <option value="2">2 звезды</option>
          <option value="1">1 звезда</option>
        </select>
      </div>
      <div class="form-group">
        <label>Ваш отзыв</label>
        <textarea name="text" required rows="4" placeholder="Расскажите о своих впечатлениях…"></textarea>
      </div>
      <input type="hidden" name="productId" value="${productId}" />
      <button class="button button-gold button-full" type="submit">Опубликовать отзыв <span>↗</span></button>
    </form>
  `;
}