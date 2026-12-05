/**
 * AdminProductForm component — форма добавления/редактирования товара в админке.
 */
export function renderAdminProductForm(opts = {}) {
  const {
    isEdit = false,
    categories = ['outerwear', 'suits', 'knitwear'],
    badges = ['', 'new', 'sale'],
  } = opts;

  const categoryOptions = categories.map((c) => `<option value="${c}">${c}</option>`).join('');
  const badgeOptions = badges.map((b) => `<option value="${b}">${b || 'Без метки'}</option>`).join('');

  return `
    <div class="admin-card" id="adminProductFormCard">
      <div class="admin-card-title">${isEdit ? 'Редактировать изделие' : 'Добавить изделие'}</div>
      <form id="adminProductForm">
        <input type="hidden" id="adminEditProductId" />
        <div class="admin-form-row">
          <div class="admin-form-group">
            <label>Название (RU)</label>
            <input name="name" type="text" required placeholder="Пальто «Тихая сила»" />
          </div>
          <div class="admin-form-group">
            <label>Цена (сом)</label>
            <input name="price" type="number" required min="1" placeholder="24800" />
          </div>
        </div>
        <div class="admin-form-group">
          <label>Описание (RU)</label>
          <textarea name="description" required rows="3" placeholder="Описание изделия…"></textarea>
        </div>
        <div class="admin-form-row">
          <div class="admin-form-group">
            <label>Категория</label>
            <select name="category" required>${categoryOptions}</select>
          </div>
          <div class="admin-form-group">
            <label>Метка</label>
            <select name="badge">${badgeOptions}</select>
          </div>
        </div>
        <div class="admin-form-group">
          <label>URL изображения</label>
          <input name="image" type="url" required placeholder="https://..." />
        </div>
        <div class="admin-form-group">
          <label>Размеры</label>
          <div class="admin-sizes-check">
            <label><input type="checkbox" name="sizes" value="XS" checked> XS</label>
            <label><input type="checkbox" name="sizes" value="S" checked> S</label>
            <label><input type="checkbox" name="sizes" value="M" checked> M</label>
            <label><input type="checkbox" name="sizes" value="L" checked> L</label>
          </div>
        </div>
        <div style="display:flex;gap:12px;margin-top:12px">
          <button class="admin-btn" type="submit">${isEdit ? 'Сохранить' : 'Создать'} <span>↗</span></button>
          <button class="admin-btn admin-btn-outline" type="button" id="adminCancelProductEdit">Отмена</button>
        </div>
      </form>
    </div>
  `;
}