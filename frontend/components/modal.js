/**
 * Modal component — модальное окно с закрытием по клику на оверлей/крестик.
 */
export function renderModal(opts = {}) {
  const {
    id,
    title,
    closeLabel = 'Закрыть',
    children = '',
    wide = false,
    scrollable = true,
  } = opts;

  return `
    <section
      class="modal ${wide ? 'modal--wide' : ''}${scrollable ? ' modal--scrollable' : ''}"
      id="${id}"
      role="dialog"
      aria-modal="true"
      aria-hidden="true"
      aria-label="${title}"
    >
      <button class="modal-close" data-close aria-label="${closeLabel}">×</button>
      ${title ? `<h2 class="modal-title">${title}</h2>` : ''}
      <div class="modal-body">${children}</div>
    </section>
  `;
}

export function initModal() {
  document.querySelectorAll('[data-open-modal]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const modalId = trigger.dataset.openModal;
      const modal = document.getElementById(modalId);
      if (modal) modal.classList.add('modal--open');
    });
  });

  document.querySelectorAll('[data-close]').forEach((closeBtn) => {
    closeBtn.addEventListener('click', () => {
      const modal = closeBtn.closest('.modal');
      if (modal) modal.classList.remove('modal--open');
    });
  });

  document.querySelectorAll('.modal').forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('modal--open');
    });
  });
}