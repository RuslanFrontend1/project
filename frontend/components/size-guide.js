/**
 * SizeGuide component — таблица размеров.
 */
export function renderSizeGuide(opts = {}) {
  const { rows = [], title = 'Размерный гид' } = opts;

  const rowsHtml = rows
    .map(
      (row) =>
        `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`
    )
    .join('');

  return `
    <details class="size-guide">
      <summary>${title} <span aria-hidden="true">↗</span></summary>
      <div class="size-guide-content">
        <h3>${title}</h3>
        <table>
          <thead><tr>${rows[0]?.map(() => '<th></th>').join('')}</tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <p class="size-guide-note">Измеряйте параметры по телу мягкой лентой, не затягивая её.</p>
      </div>
    </details>
  `;
}