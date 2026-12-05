/**
 * AnnouncementBar component — верхняя информационная полоска.
 */
export function renderAnnouncementBar(opts = {}) {
  const { text = 'Новая коллекция · Осень / Зима 2025', rightText = '', dot = '✦' } = opts;

  return `
    <div class="announcement">
      <span>${text}</span>
      <span class="announcement-dot">${dot}</span>
      ${rightText ? `<span>${rightText}</span>` : ''}
    </div>
  `;
}