/**
 * RegisterForm component — форма регистрации.
 */
export function renderRegisterForm() {
  return `
    <form id="registerForm" autocomplete="off">
      <div class="form-group">
        <label>Ваше имя</label>
        <input name="name" type="text" required autocomplete="name" placeholder="Алина" />
      </div>
      <div class="form-group">
        <label>Email</label>
        <input name="email" type="email" required autocomplete="email" placeholder="you@example.com" />
      </div>
      <div class="form-group">
        <label>Пароль</label>
        <input name="password" type="password" required minlength="8" autocomplete="new-password" placeholder="••••••••" />
      </div>
      <button class="button button-gold button-full" type="submit">Создать аккаунт <span>↗</span></button>
    </form>
  `;
}