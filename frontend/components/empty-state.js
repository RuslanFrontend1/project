/**
 * EmptyState component — состояние «ничего не найдено».
 */
export function renderEmptyState(opts = {}) {
  const {
    icon = '✳',
    title = 'Ничего не найдено',
    subtitle = 'Попробуйте изменить запрос или фильтры.',
    buttonText = 'Сбросить фильтры',
    buttonId,
  } = opts;

  return `
    <div class="empty-state">
      <span class="empty-icon">${icon}</span>
      <h3 class="empty-title">${title}</h3>
      <p class="empty-subtitle">${subtitle}</p>
      ${buttonText ? `<button class="text-button" id="${buttonId}" type="button">${buttonText}</button>` : ''}
    </div>
  `;
}