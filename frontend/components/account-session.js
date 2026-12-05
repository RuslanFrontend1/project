/**
 * AccountSession component — информация о текущей сессии пользователя.
 */
export function renderAccountSession(opts = {}) {
  const { user = {} } = opts;

  return `
    <div class="account-session">
      <strong>Вход выполнен как:</strong>
      <p>${user.email || '—'}</p>
      <p>${user.name || '—'}</p>
      <button class="button button-full" data-action="logout">Выйти <span>↗</span></button>
    </div>
  `;
}