/**
 * AdminSidebar component — боковая навигация админки.
 */
export function renderAdminSidebar(opts = {}) {
  const { userName = 'Администраátor', sections = [] } = opts;

  const navHtml = sections
    .map(
      (s) =>
        `<button class="nav-item${s.active ? ' nav-item--active' : ''}" data-section="${s.id}">
          <span class="nav-icon">${s.icon}</span>
          ${s.label}
        </button>`
    )
    .join('');

  return `
    <aside class="sidebar" id="adminSidebar">
      <div class="sidebar-logo">VELVET <i>&</i> VOID</div>
      <div class="sidebar-user">
        <strong>${userName}</strong>
        <span>Администратор</span>
      </div>
      <nav class="sidebar-nav">${navHtml}</nav>
      <div class="sidebar-bottom">
        <button class="text-btn" id="adminLogoutBtn">✕ Выйти</button>
        <button class="theme-btn" id="adminThemeBtn">☼</button>
      </div>
    </aside>
  `;
}