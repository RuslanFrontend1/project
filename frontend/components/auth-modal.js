/**
 * AuthModal component — модальное окно входа/регистрации.
 */
export function renderAuthModal(opts = {}) {
  const { loginHtml = '', registerHtml = '' } = opts;

  return `
    <section class="modal auth-modal" id="authModal" role="dialog" aria-modal="true" aria-hidden="true">
      <button class="modal-close auth-close" data-close aria-label="Закрыть">×</button>
      <p class="auth-eyebrow">Ваш аккаунт</p>
      <h2 class="auth-title">Рады видеть.</h2>
      <div class="auth-tabs">
        <button class="auth-tab active" data-auth-mode="login">Войти</button>
        <button class="auth-tab" data-auth-mode="register">Создать аккаунт</button>
      </div>
      <form id="authForm">
        <div class="auth-name hidden">
          <label><span>Ваше имя</span><input name="name" type="text" required placeholder="Алина" /></label>
        </div>
        <div class="auth-form-group">
          <label><span>Email</span><input name="email" type="email" required placeholder="you@example.com" /></label>
        </div>
        <div class="auth-form-group">
          <label><span>Пароль</span><input name="password" type="password" required minlength="8" placeholder="••••••••" /></label>
        </div>
        <button class="button button-gold button-full" type="submit">Войти <span>↗</span></button>
      </form>
      <div class="oauth-actions" id="oauthActions">
        ${renderOAuthProvider({ provider: 'google', label: 'Google' })}
        ${renderOAuthProvider({ provider: 'github', label: 'GitHub' })}
      </div>
    </section>
  `;
}

export function renderAuthTabs() {
  return `
    <div class="auth-tabs">
      <button class="auth-tab active" data-auth-mode="login">Войти</button>
      <button class="auth-tab" data-auth-mode="register">Регистрация</button>
    </div>
  `;
}