(() => {
  const languages = { en: 'English', kg: 'Кыргызча', kz: 'Қазақша' };

  function mount(form, getConfig, getUploadSignature) {
    const fields = form.querySelector('.editor-fields');
    const image = form.elements.image;
    const stock = form.elements.stock;
    const customSizes = form.elements.customSizes;
    const sizes = [...form.querySelectorAll('[name="sizes"]')];
    const stockGroup = stock.closest('.form-group');
    const stockGrid = document.createElement('div');
    stockGrid.className = 'editor-stock-grid';
    stockGroup.append(stockGrid);
    stock.type = 'hidden';
    const quantities = new Map();
    let uploading = false;
    let previewUrl = '';

    const translations = document.createElement('details');
    translations.className = 'editor-translations';
    translations.innerHTML = '<summary>Переводы товара</summary><p>Заполните переводы, если они готовы. Русское название и описание обязательны.</p>';
    for (const [lang, label] of Object.entries(languages)) {
      const group = document.createElement('div');
      group.className = 'form-group';
      group.innerHTML = '<label></label><input maxlength="120"><label>Описание</label><textarea rows="3" maxlength="1500"></textarea>';
      group.querySelector('label').textContent = 'Название · ' + label;
      group.querySelector('input').name = 'name_' + lang;
      group.querySelector('textarea').name = 'description_' + lang;
      translations.append(group);
    }
    form.elements.description.closest('.form-group').after(translations);

    const upload = document.createElement('div');
    upload.className = 'editor-upload';
    upload.innerHTML = '<label>Фотография с устройства <input type="file" accept="image/jpeg,image/png,image/webp"></label><button type="button" class="btn btn-sm btn-outline" disabled>Загрузить фото</button><small role="status">JPG, PNG или WebP, до 8 МБ. Можно также вставить HTTPS-ссылку.</small>';
    image.closest('.form-group').after(upload);
    const file = upload.querySelector('input');
    const uploadButton = upload.querySelector('button');
    const status = upload.querySelector('small');
    const preview = document.createElement('aside');
    preview.className = 'editor-preview';
    preview.innerHTML = '<p class="eyebrow">ПРЕДПРОСМОТР</p><div class="editor-preview-image"><span>Фото изделия</span><img alt="Предпросмотр изделия" hidden></div><strong></strong><p class="preview-price"></p><p class="preview-status"></p>';
    form.append(preview);
    const previewImage = preview.querySelector('img');

    function updatePreview() {
      const source = previewUrl || (/^https:\/\//i.test(image.value.trim()) ? image.value.trim() : '');
      if (source && previewImage.getAttribute('src') !== source) previewImage.src = source;
      if (!source) {
        previewImage.removeAttribute('src');
        previewImage.hidden = true;
      }
      preview.querySelector('strong').textContent = form.elements.name.value.trim() || 'Название изделия';
      const price = Number(form.elements.price.value);
      preview.querySelector('.preview-price').textContent = price > 0 ? new Intl.NumberFormat('ru-RU').format(price) + ' сом' : 'Цена не указана';
      const labels = { available: 'В наличии', in_transit: 'В пути', unavailable: 'Недоступен' };
      preview.querySelector('.preview-status').textContent = labels[form.elements.availability_status.value] || '';
    }
    previewImage.addEventListener('load', () => { previewImage.hidden = false; });
    previewImage.addEventListener('error', () => { previewImage.hidden = true; });

    function selectedSizes() {
      const standard = sizes.filter(size => size.checked).map(size => size.value);
      const custom = customSizes.value.split(',').map(size => size.trim().replace(/\s+/g, ' ').toUpperCase()).filter(Boolean);
      return [...new Set([...standard, ...custom])];
    }
    function syncStock() {
      stock.value = selectedSizes().map(size => size + ': ' + (quantities.get(size)?.value || 0)).join(', ');
    }
    function renderStock(values = {}) {
      const previous = new Map([...quantities].map(([size, input]) => [size, input.value]));
      quantities.clear();
      stockGrid.replaceChildren();
      for (const size of selectedSizes()) {
        const label = document.createElement('label');
        label.textContent = size;
        const input = document.createElement('input');
        input.type = 'number'; input.min = '0'; input.max = '100000'; input.step = '1'; input.required = true;
        input.value = String(values[size] ?? previous.get(size) ?? 0);
        input.setAttribute('aria-label', 'Остаток ' + size);
        input.addEventListener('input', syncStock);
        label.append(input); stockGrid.append(label); quantities.set(size, input);
      }
      if (!quantities.size) stockGrid.textContent = 'Выберите хотя бы один размер.';
      syncStock();
    }
    function setProduct(product = {}) {
      for (const lang of Object.keys(languages)) {
        form.elements['name_' + lang].value = product.name?.[lang] || '';
        form.elements['description_' + lang].value = product.description?.[lang] || '';
      }
      file.value = ''; uploadButton.disabled = true;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = '';
      renderStock(Object.fromEntries(selectedSizes().map(size => [size, Number(product.stock?.[size]) || 0])));
      updatePreview();
    }
    function localized() {
      const name = { ru: form.elements.name.value.trim() };
      const description = { ru: form.elements.description.value.trim() };
      for (const lang of Object.keys(languages)) {
        const n = form.elements['name_' + lang].value.trim();
        const d = form.elements['description_' + lang].value.trim();
        if (n) name[lang] = n;
        if (d) description[lang] = d;
      }
      return { name, description };
    }
    sizes.forEach(input => input.addEventListener('change', () => renderStock()));
    customSizes.addEventListener('input', () => renderStock());
    form.addEventListener('input', event => {
      if (event.target === image && previewUrl) { URL.revokeObjectURL(previewUrl); previewUrl = ''; }
      updatePreview();
    });
    form.addEventListener('change', updatePreview);
    form.addEventListener('reset', () => queueMicrotask(() => setProduct()));
    form.addEventListener('submit', event => {
      syncStock();
      if (uploading || file.files.length) {
        event.preventDefault(); event.stopImmediatePropagation();
        status.textContent = 'Сначала загрузите выбранное фото или очистите выбор файла.';
      }
    }, true);
    file.addEventListener('change', () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const selected = file.files[0];
      previewUrl = '';
      uploadButton.disabled = true;
      if (selected && (!['image/jpeg','image/png','image/webp'].includes(selected.type) || selected.size > 8 * 1024 * 1024)) {
        file.value = ''; status.textContent = 'Выберите JPG, PNG или WebP до 8 МБ.';
      } else if (selected) {
        previewUrl = URL.createObjectURL(selected); uploadButton.disabled = false;
        status.textContent = 'Фото выбрано. Нажмите «Загрузить фото».';
      }
      updatePreview();
    });
    uploadButton.addEventListener('click', async () => {
      if (!file.files[0] || uploading) return;
      uploading = true; uploadButton.disabled = true; status.textContent = 'Загружаем…';
      try {
        const config = await getConfig();
        if (!config.cloudinaryCloudName || !config.cloudinaryApiKey) throw new Error('Защищённая загрузка не настроена. Вставьте HTTPS-ссылку на фото.');
        const signed = await getUploadSignature();
        if (signed.cloudName !== config.cloudinaryCloudName || signed.apiKey !== config.cloudinaryApiKey) throw new Error('Параметры загрузки не совпадают.');
        const data = new FormData();
        data.append('file', file.files[0]);
        data.append('api_key', signed.apiKey); data.append('timestamp', String(signed.timestamp));
        data.append('signature', signed.signature); data.append('folder', signed.folder);
        data.append('public_id', signed.publicId); data.append('overwrite', signed.overwrite);
        const response = await fetch('https://api.cloudinary.com/v1_1/' + encodeURIComponent(signed.cloudName) + '/image/upload', { method: 'POST', body: data });
        const result = await response.json();
        if (!response.ok || !result.secure_url || !result.secure_url.startsWith('https://')) throw new Error('Cloudinary не принял фото.');
        image.value = result.secure_url; file.value = '';
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = ''; status.textContent = 'Фото загружено.'; updatePreview();
      } catch (error) { status.textContent = error.message; uploadButton.disabled = false; }
      finally { uploading = false; }
    });
    setProduct();
    return { setProduct, localized };
  }
  window.VVAdminEditor = { mount };
})();
