/**
 * Drawer component — выезжающая панель (корзина, избранное).
 */
export function renderDrawer(opts = {}) {
  const {
    id,
    title,
    closeLabel = 'Закрыть',
    children = '',
  } = opts;

  return `
    <aside class="drawer" id="${id}" aria-hidden="true">
      <div class="drawer-header">
        <div>
          <h2 class="drawer-title">${title}</h2>
        </div>
        <button class="drawer-close" data-close aria-label="${closeLabel}">×</button>
      </div>
      <div class="drawer-content">${children}</div>
    </aside>
  `;
}

export function initDrawer() {
  document.querySelectorAll('[data-open-drawer]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const drawerId = trigger.dataset.openDrawer;
      const drawer = document.getElementById(drawerId);
      if (drawer) drawer.classList.add('drawer--open');
    });
  });

  document.querySelectorAll('[data-close]').forEach((closeBtn) => {
    closeBtn.addEventListener('click', () => {
      const drawer = closeBtn.closest('.drawer');
      if (drawer) drawer.classList.remove('drawer--open');
    });
  });
}