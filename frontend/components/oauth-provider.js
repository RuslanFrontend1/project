/**
 * OAuthProvider component — кнопка входа через соцсеть.
 */
export function renderOAuthProvider(opts = {}) {
  const { provider = 'google', label = 'Google', icon = 'G' } = opts;

  return `
    <a class="button oauth-provider" href="/api/auth/oauth?provider=${provider}" data-oauth-provider="${provider}">
      <span class="oauth-icon">${icon}</span>
      <span>${label}</span>
    </a>
  `;
}