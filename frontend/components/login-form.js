/**
 * LoginForm component — форма входа.
 */
export function renderLoginForm(opts = {}) {
  const { showNameField = false } = opts;

  return `
    <form id="loginForm" autocomplete="off">
      ${showNameField ? `
        <div class="form-group">
          <label>Ваше имя</label>
          <input name="name" type="text" required autocomplete="name" placeholder="Алина" />
        </div>
      ` : ''}
      <div class="form-group">
        <label>Email</label>
        <input name="email" type="email" required autocomplete="email" placeholder="you@example.com" />
      </div>
      <div class="form-group">
        <label>Пароль</label>
        <input name="password" type="password" required autocomplete="current-password" placeholder="••••••••" />
      </div>
      <button class="button button-gold button-full" type="submit">Войти <span>↗</span></button>
    </form>
  `;
}