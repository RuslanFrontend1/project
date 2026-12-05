/**
 * NewsletterForm component — форма подписки на рассылку.
 */
export function renderNewsletterForm(opts = {}) {
  const { placeholder = 'Ваш email', buttonLabel = 'Подписаться' } = opts;

  return `
    <form class="newsletter-form" id="newsletterForm">
      <label>Редкие письма о новых историях и специальных выпусках.</label>
      <div class="newsletter-input">
        <input name="email" type="email" required placeholder="${placeholder}" />
        <button type="submit" aria-label="${buttonLabel}">↗</button>
      </div>
      <small class="newsletter-note">Подписываясь, вы соглашаетесь получать письма. Отписаться можно в любой момент.</small>
    </form>
  `;
}