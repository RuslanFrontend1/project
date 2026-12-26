(() => {
  const API = String(window.VV_CONFIG?.apiBaseUrl ?? 'https://project-bj2y.onrender.com').replace(/\/+$/, '');
  const SESSION_KEY = 'vv-session-v1';

  // ── State ──
  let session = null;
  let allOrders = [];
  let allVisits = [];
  let allProducts = [];
  const parseTheme = value => {
    if (value === 'light' || value === 'dark') return value;
    try { return JSON.parse(value) === 'light' ? 'light' : 'dark'; }
    catch { return 'dark'; }
  };
  let theme = parseTheme(localStorage.getItem('vv-theme-v1'));
  let lang = localStorage.getItem('vv-language-v1') || 'ru';

  // ── i18n ──
  const i18n = {
    ru: { dashboard:'Dashboard', products:'Товары', orders:'Заказы', visits:'Записи в ателье',
          openSite:'Открыть сайт', logout:'Выйти', adminPanel:'ПАНЕЛЬ УПРАВЛЕНИЯ',
          productsMetric:'Товаров в каталоге', ordersMetric:'Заказов', revenueMetric:'Выручка',
          lastOrders:'Последние заказы', upcomingVisits:'Ближайшие визиты',
          catalog:'КАТАЛОГ', goodsTitle:'Товары.', addBtn:'+ Добавить', ordersTitle:'Заказы.',
          ordersSection:'ЗАКАЗЫ', visitsTitle:'Записи.', atelierSection:'АТЕЛЬЕ',
          visitsList:'Визиты в ателье', backToSite:'← Вернуться на сайт',
          themeLight:'Светлая тема', themeDark:'Тёмная тема' },
    en: { dashboard:'Dashboard', products:'Products', orders:'Orders', visits:'Atelier visits',
          openSite:'Open site', logout:'Sign out', adminPanel:'ADMIN PANEL',
          productsMetric:'Products in catalog', ordersMetric:'Orders', revenueMetric:'Revenue',
          lastOrders:'Recent orders', upcomingVisits:'Upcoming visits',
          catalog:'CATALOG', goodsTitle:'Products.', addBtn:'+ Add', ordersTitle:'Orders.',
          ordersSection:'ORDERS', visitsTitle:'Visits.', atelierSection:'ATELIER',
          visitsList:'Atelier appointments', backToSite:'← Back to site',
          themeLight:'Light theme', themeDark:'Dark theme' },
    kg: { dashboard:'Dashboard', products:'Буюмдар', orders:'Буйрутмалар', visits:'Ательеге жазылуулар',
          openSite:'Сайтты ачуу', logout:'Чыгуу', adminPanel:'БАШКАРУУ ПАНЕЛИ',
          productsMetric:'Каталогдогу буюмдар', ordersMetric:'Буйрутмалар', revenueMetric:'Киреше',
          lastOrders:'Акыркы буйрутмалар', upcomingVisits:'Жакынкы визиттер',
          catalog:'КАТАЛОГ', goodsTitle:'Буюмдар.', addBtn:'+ Кошуу', ordersTitle:'Буйрутмалар.',
          ordersSection:'БУЙРУТМАЛАР', visitsTitle:'Жазылуулар.', atelierSection:'АТЕЛЬЕ',
          visitsList:'Ательеге визиттер', backToSite:'← Сайтка кайтуу',
          themeLight:'Жарык тема', themeDark:'Күңүрт тема' },
    kz: { dashboard:'Dashboard', products:'Бұйымдар', orders:'Тапсырыстар', visits:'Ательеге жазылулар',
          openSite:'Сайтты ашу', logout:'Шығу', adminPanel:'БАСҚАРУ ПАНЕЛІ',
          productsMetric:'Каталогтағы бұйымдар', ordersMetric:'Тапсырыстар', revenueMetric:'Түсім',
          lastOrders:'Соңғы тапсырыстар', upcomingVisits:'Жақындағы визиттер',
          catalog:'КАТАЛОГ', goodsTitle:'Бұйымдар.', addBtn:'+ Қосу', ordersTitle:'Тапсырыстар.',
          ordersSection:'ТАПСЫРЫСТАР', visitsTitle:'Жазылулар.', atelierSection:'АТЕЛЬЕ',
          visitsList:'Ательеге визиттер', backToSite:'← Сайтқа оралу',
          themeLight:'Жарық тема', themeDark:'Күңгірт тема' }
  };
  const t = key => (i18n[lang] || i18n.ru)[key] || (i18n.ru[key] || key);

  // ── Theme ──
  function applyTheme() {
    document.body.classList.toggle('light', theme === 'light');
    document.getElementById('themeBtn').textContent = theme === 'light' ? '☾' : '☼';
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = theme === 'light' ? '#f5f2eb' : '#11110f';
  }
  document.getElementById('themeBtn').addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('vv-theme-v1', JSON.stringify(theme));
    applyTheme();
  });
  applyTheme();

  // ── Lang ──
  function applyLang() {
    // Sidebar nav
    document.querySelectorAll('.nav-item[data-section]').forEach(btn => {
      const icons = { dashboard:'◈', products:'◌', orders:'♧', visits:'⌖' };
      const key = btn.dataset.section;
      btn.innerHTML = `<span class="nav-icon">${icons[key]}</span>${t(key)}`;
    });
    // Sidebar bottom
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) logoutBtn.innerHTML = `✕ &nbsp;${t('logout')}`;
    const openSiteLink = document.querySelector('.nav-item[href]');
    if (openSiteLink) openSiteLink.innerHTML = `<span class="nav-icon">↗</span>${t('openSite')}`;
    // Topbar back link
    const backLink = document.querySelector('.back-link');
    if (backLink) backLink.textContent = t('backToSite');
    // Section headings
    const setLabel = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    setLabel('topbarLabel', 'VELVET & VOID · ' + t('adminPanel'));
  }

  // Listen for theme/lang changes from main site (other tab)
  window.addEventListener('storage', e => {
    if (e.key === 'vv-theme-v1') { theme = parseTheme(e.newValue); applyTheme(); }
    if (e.key === 'vv-language-v1') { lang = e.newValue || 'ru'; applyLang(); }
  });

  // ── Helpers ──
  const money = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
  const fmt = v => money.format(Number(v) || 0) + ' сом';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmtDate = s => { try { return new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(s)); } catch { return s || '—'; } };

  function toast(msg, type = '') {
    const el = document.createElement('div');
    el.className = 'toast' + (type ? ' ' + type : '');
    el.textContent = msg;
    document.getElementById('toasts').appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }

  // ── API ──
  let refreshFlight = null;
  async function api(path, opts = {}, retry = true) {
    const headers = { ...(opts.headers || {}) };
    if (session?.accessToken && !headers.Authorization) headers.Authorization = `Bearer ${session.accessToken}`;
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(`${API}/api/${path}`, {
      method: opts.method || 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && retry && session?.refreshToken && path !== 'auth/refresh') {
      try {
        if (!refreshFlight) {
          refreshFlight = api('auth/refresh', { method: 'POST', body: { refreshToken: session.refreshToken } }, false)
            .then(saveSession).finally(() => { refreshFlight = null; });
        }
        await refreshFlight;
        return api(path, opts, false);
      } catch {
        logout();
        throw new Error('Сессия истекла. Войдите снова.');
      }
    }
    if (!res.ok) throw new Error(data.error || `Ошибка ${res.status}`);
    return data;
  }

  // ── Session ──
  function saveSession(s) {
    session = { accessToken: s.accessToken, refreshToken: s.refreshToken, user: s.user };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
  function logout() {
    if (session?.refreshToken) {
      fetch(`${API}/api/auth/logout`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: session.refreshToken }), keepalive: true }).catch(() => {});
    }
    session = null;
    sessionStorage.removeItem(SESSION_KEY);
    showLogin();
  }

  // ── Login ──
  let pendingSession = null;
  let twoFaCode = null;
  let resendTimer = null;
  let forgotEmail = '';

  function showLogin() {
    document.getElementById('app').classList.remove('visible');
    document.getElementById('loginScreen').classList.remove('hidden');
    document.getElementById('loadScreen').classList.add('done');
    document.getElementById('loginEmail').value = '';
    document.getElementById('loginPassword').value = '';
    document.getElementById('loginError').textContent = '';
    showLoginStep('form');
  }

  function showLoginStep(step) {
    document.getElementById('loginForm').style.display      = step === 'form'      ? '' : 'none';
    document.getElementById('forgotForm').style.display     = step === 'forgot'    ? '' : 'none';
    document.getElementById('resetCodeForm').style.display  = step === 'code'      ? '' : 'none';
    const titles = {
      form:   ['Вход.',          'Доступ только для команды V&V.'],
      forgot: ['Забыли пароль?', 'Введите email — пришлём код.'],
      code:   ['Проверьте почту.','Введите 6-значный код из письма.'],
    };
    const [title, sub] = titles[step] || titles.form;
    document.getElementById('loginTitle').textContent    = title;
    document.getElementById('loginSubtitle').textContent = sub;
    if (step === 'code') {
      document.getElementById('resetCode').value = '';
      document.getElementById('newPassword').value = '';
      document.getElementById('confirmNewPassword').value = '';
      document.getElementById('resetCodeError').textContent = '';
      document.getElementById('resetCode').focus();
    }
  }

  function showApp() {
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('app').classList.add('visible');
    document.getElementById('loadScreen').classList.add('done');
    document.getElementById('sidebarName').textContent = session?.user?.name || session?.user?.email || 'Админ';
    applyLang();
    loadAll();
  }

  // ── Login form ──
  document.getElementById('loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const email    = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errEl    = document.getElementById('loginError');
    errEl.textContent = '';
    const btn = e.currentTarget.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const result = await api('auth/login', { method: 'POST', body: { email, password } }, false);
      if (result.user?.role !== 'admin') { errEl.textContent = 'Нет прав администратора.'; btn.disabled = false; return; }
      saveSession(result);
      showApp();
    } catch (err) {
      errEl.textContent = err.message;
      btn.disabled = false;
    }
  });

  // ── Show/hide password ──
  const togglePassword = document.getElementById('togglePassword');
  const passwordInput = document.getElementById('loginPassword');
  togglePassword.addEventListener('click', () => {
    const show = passwordInput.type === 'password';
    passwordInput.type = show ? 'text' : 'password';
    togglePassword.textContent = show ? '🙈' : '👁';
    togglePassword.setAttribute('aria-label', show ? 'Скрыть пароль' : 'Показать пароль');
    if (show) passwordInput.focus();
  });

  // ── Forgot: step 1 — enter email ──
  document.getElementById('forgotBtn').addEventListener('click', () => showLoginStep('forgot'));
  document.getElementById('backFromForgotBtn').addEventListener('click', () => showLoginStep('form'));

  document.getElementById('forgotForm').addEventListener('submit', async e => {
    e.preventDefault();
    const email = document.getElementById('forgotEmail').value.trim().toLowerCase();
    const errEl = document.getElementById('forgotError');
    errEl.textContent = '';
    const btn = document.getElementById('forgotSubmitBtn');
    const btnSpan = btn.querySelector('span');
    btn.disabled = true;
    btnSpan.textContent = 'Отправляем…';
    try {
      const res = await api('auth/forgot', { method: 'POST', body: { email } }, false);
      forgotEmail = email;
      document.getElementById('resetEmailDisplay').textContent = email;
      if (res.dev_code) {
        toast(`Режим разработки — код: ${res.dev_code}`, 'success');
      } else {
        toast('Если этот адрес связан с аккаунтом администратора, код придёт на почту. Проверьте папку «Спам».', 'success');
      }
      showLoginStep('code');
      startResendTimer();
    } catch (err) {
      errEl.textContent = err.message;
    } finally {
      btn.disabled = false;
      btnSpan.textContent = 'Отправить код';
    }
  });

  // ── Forgot: step 2 — enter code ──
  document.getElementById('backFromCodeBtn').addEventListener('click', () => showLoginStep('forgot'));

  document.getElementById('resetCodeForm').addEventListener('submit', async e => {
    e.preventDefault();
    const code  = document.getElementById('resetCode').value.trim();
    const newPassword = document.getElementById('newPassword').value;
    const confirmNewPassword = document.getElementById('confirmNewPassword').value;
    const errEl = document.getElementById('resetCodeError');
    errEl.textContent = '';
    const btn = e.currentTarget.querySelector('button[type="submit"]');
    btn.disabled = true;
    if (newPassword !== confirmNewPassword) {
      errEl.textContent = 'Пароли не совпадают.';
      btn.disabled = false;
      return;
    }
    try {
      await api('auth/forgot/verify', { method: 'POST', body: { email: forgotEmail, code, newPassword } }, false);
      showLogin();
      document.getElementById('loginEmail').value = forgotEmail;
      toast('Пароль изменён. Войдите с новым паролем.', 'success');
    } catch (err) {
      errEl.textContent = err.message;
      btn.disabled = false;
    }
  });

  // ── Resend timer ──
  function startResendTimer() {
    let secs = 60;
    const btn     = document.getElementById('resendCodeBtn');
    const timerEl = document.getElementById('resendTimer');
    btn.disabled  = true;
    clearInterval(resendTimer);
    resendTimer = setInterval(() => {
      secs--;
      timerEl.textContent = secs > 0 ? `(${secs}с)` : '';
      if (secs <= 0) { clearInterval(resendTimer); btn.disabled = false; timerEl.textContent = ''; }
    }, 1000);
  }

  document.getElementById('resendCodeBtn').addEventListener('click', async () => {
    if (!forgotEmail) return;
    try {
      const res = await api('auth/forgot', { method: 'POST', body: { email: forgotEmail } }, false);
      if (res.dev_code) toast(`Режим разработки: новый код ${res.dev_code}`, 'success');
      else toast('Новый код отправлен', 'success');
      startResendTimer();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  document.getElementById('logoutBtn').addEventListener('click', logout);

  // ── Navigation ──
  const sections = { dashboard: 'Dashboard', products: 'Товары', orders: 'Заказы', visits: 'Записи в ателье' };
  document.querySelectorAll('.nav-item[data-section]').forEach(btn => {
    btn.addEventListener('click', () => switchSection(btn.dataset.section));
  });
  function switchSection(id) {
    document.querySelectorAll('.nav-item[data-section]').forEach(b => b.classList.toggle('active', b.dataset.section === id));
    document.querySelectorAll('.section').forEach(s => s.classList.toggle('active', s.id === 'sec-' + id));
    document.getElementById('topbarTitle').textContent = sections[id] || id;
    document.getElementById('topbarLabel').textContent = 'VELVET & VOID · ПАНЕЛЬ';
    closeSidebar();
  }

  // ── Mobile sidebar ──
  document.getElementById('burgerBtn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('overlay').classList.toggle('visible');
  });
  document.getElementById('overlay').addEventListener('click', closeSidebar);
  function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('overlay').classList.remove('visible');
  }

  // ── Load all data ──
  async function loadAllProducts() {
    const first = await api('products?page=1&pageSize=24&include=all');
    const products = [...(first.products || [])];
    for (let page = 2; page <= (first.pages || 1); page++) {
      const next = await api('products?page=' + page + '&pageSize=24&include=all');
      products.push(...(next.products || []));
    }
    return { products };
  }

  async function loadAll() {
    try {
      const [stats, orders, visits, products] = await Promise.all([
        api('admin/stats'),
        api('admin/orders'),
        api('admin/bookings'),
        loadAllProducts(),
      ]);
      allOrders = orders;
      allVisits = visits;
      allProducts = products.products || [];
      syncCategories();

      // Dashboard stats
      document.getElementById('stat-products').textContent = stats.products ?? allProducts.length;
      document.getElementById('stat-orders').textContent = stats.orders ?? allOrders.length;
      document.getElementById('stat-revenue').textContent = fmt(stats.revenue ?? allOrders.reduce((s, o) => s + (Number(o.total) || 0), 0));

      drawSparkline('spark-products', [stats.products ?? allProducts.length]);
      drawSparkline('spark-orders', allOrders.slice(-7).map(o => 1));
      drawSparkline('spark-revenue', allOrders.slice(-7).map(o => Number(o.total) || 0));
      drawMainChart(allOrders);
      renderRecentOrders(allOrders.slice(0, 5));
      renderUpcomingVisits(allVisits.slice(0, 4));

      // Products section
      renderProducts();
      document.getElementById('productsCountLabel').textContent = allProducts.length;

      // Orders section
      renderOrders();
      document.getElementById('ordersCountLabel').textContent = allOrders.length;

      // Visits section
      renderVisits();
      document.getElementById('visitsCountLabel').textContent = allVisits.length;

    } catch (err) {
      toast('Не удалось загрузить данные: ' + err.message, 'error');
    }
  }

  // ── Sparkline ──
  function drawSparkline(id, values) {
    const svg = document.getElementById(id);
    if (!svg || !values.length) return;
    const w = 120, h = 36, pad = 3;
    const max = Math.max(...values, 1);
    const pts = values.map((v, i) => {
      const x = values.length === 1 ? w / 2 : pad + i * (w - pad * 2) / (values.length - 1);
      const y = h - pad - (v / max) * (h - pad * 2);
      return `${x},${y}`;
    });
    const fill = `${pts.join(' ')} ${w - pad},${h - pad} ${pad},${h - pad}`;
    svg.innerHTML = `
      <defs><linearGradient id="sg${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--gold)" stop-opacity=".35"/>
        <stop offset="100%" stop-color="var(--gold)" stop-opacity="0"/>
      </linearGradient></defs>
      <polygon points="${fill}" fill="url(#sg${id})"/>
      <polyline points="${pts.join(' ')}" fill="none" stroke="var(--gold)" stroke-width="1.5"/>`;
  }

  // ── Main chart ──
  function drawMainChart(orders) {
    const el = document.getElementById('mainChart');
    if (!el) return;
    const recent = [...orders].reverse().slice(-10);
    if (!recent.length) { el.innerHTML = '<p style="text-align:center;color:var(--soft);font-size:11px;padding:60px 0">Нет данных</p>'; return; }
    const vals = recent.map(o => Number(o.total) || 0);
    const max = Math.max(...vals, 1);
    const W = 760, H = 160, px = 40, py = 16;
    const iw = W - px * 2, ih = H - py * 2;
    const pts = vals.map((v, i) => {
      const x = px + (vals.length === 1 ? iw / 2 : i * iw / (vals.length - 1));
      const y = py + ih - (v / max) * ih;
      return [x, y];
    });
    const polyline = pts.map(p => p.join(',')).join(' ');
    const area = [...pts, [pts[pts.length - 1][0], py + ih], [pts[0][0], py + ih]].map(p => p.join(',')).join(' ');
    const circles = pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="3.5" fill="var(--gold)"><title>${fmt(vals[i])}</title></circle>`).join('');
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:100%">
      <defs><linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--gold)" stop-opacity=".25"/>
        <stop offset="100%" stop-color="var(--gold)" stop-opacity="0"/>
      </linearGradient></defs>
      <polygon points="${area}" fill="url(#chartGrad)"/>
      <polyline points="${polyline}" fill="none" stroke="var(--gold)" stroke-width="2"/>
      ${circles}
    </svg>`;
  }

  // ── Recent orders (dashboard) ──
  function renderRecentOrders(orders) {
    const tb = document.getElementById('recentOrders');
    document.getElementById('recentOrdersLabel').textContent = orders.length;
    if (!orders.length) { tb.innerHTML = '<tr><td colspan="4" class="empty-row" style="text-align:center;padding:28px;color:var(--soft);font-size:11px">Нет заказов</td></tr>'; return; }
    tb.innerHTML = orders.map(o => `<tr>
      <td>${esc(o.order_number || o.id?.toString().slice(0, 8) || '—')}</td>
      <td>${esc(o.customer)}</td>
      <td style="color:var(--gold-bright)">${fmt(o.total)}</td>
      <td>${statusBadge(o.status)}</td>
    </tr>`).join('');
  }

  // ── Upcoming visits (dashboard) ──
  function renderUpcomingVisits(visits) {
    const el = document.getElementById('upcomingVisits');
    document.getElementById('upcomingVisitsLabel').textContent = visits.length;
    if (!visits.length) { el.innerHTML = '<p style="text-align:center;color:var(--soft);font-size:11px;padding:28px 0">Нет ближайших записей</p>'; return; }
    el.innerHTML = visits.map(v => `<div class="visit-card">
      <div><div class="visit-name">${esc(v.name)}</div><div class="visit-phone">${esc(v.phone)}</div></div>
      <div class="visit-time">${esc(v.visit_time || v.time || '—')}<small>${esc(v.visit_date || v.date || '—')}</small></div>
    </div>`).join('');
  }

  // ── Status badge ──
  function statusBadge(s) {
    const labels = { new: 'Новый', processing: 'В обработке', in_transit: 'В пути', delivered: 'Доставлен', completed: 'Завершён', cancelled: 'Отменён' };
    return `<span class="badge badge-${s || 'new'}">${esc(labels[s] || s || 'Новый')}</span>`;
  }

  // ── Products ──
  function renderProducts() {
    const el = document.getElementById('productsList');
    const query = document.getElementById('adminProductSearch').value.trim().toLowerCase();
    const category = document.getElementById('adminProductCategory').value;
    const status = document.getElementById('adminProductStatus').value;
    const publication = document.getElementById('adminProductPublication').value;
    const filtered = allProducts.filter(p =>
      (!query || [p.id, p.sku, p.category, ...(typeof p.name === 'object' ? Object.values(p.name || {}) : [p.name])].join(' ').toLowerCase().includes(query)) &&
      (!category || p.category === category) && (!status || p.availability_status === status) &&
      (!publication || (p.publication || 'published') === publication)
    );
    document.getElementById('productsCountLabel').textContent = filtered.length + ' / ' + allProducts.length;
    if (!filtered.length) { el.innerHTML = '<p class="editor-empty">Товары не найдены.</p>'; return; }
    el.innerHTML = filtered.map(p => {
      const name = typeof p.name === 'object' ? (p.name.ru || p.name.en || p.id) : p.name;
      const catMap = { outerwear: 'Верхняя одежда', suits: 'Костюмы', knitwear: 'Трикотаж' };
      return `<div class="product-row">
        <img src="${esc(p.image)}" alt="">
        <div class="product-row-info">
          <div class="product-row-name">${esc(name)}</div>
          <div class="product-row-meta">${fmt(p.price)} · ${esc(catMap[p.category] || p.category)}${p.sku ? ` · ${esc(p.sku)}` : ''} · ${esc(({ draft: 'Черновик', archived: 'Архив', published: 'Опубликован' })[p.publication] || 'Опубликован')} · ${esc((p.sizes || []).join(', '))} · ${esc(({ available: 'В наличии', in_transit: 'В пути', unavailable: 'Недоступен' })[p.availability_status] || 'Недоступен')} · ${esc((p.sizes || []).map(size => `${size}: ${Number(p.stock?.[size]) || 0}`).join(', '))}</div>
        </div>
        <div class="product-row-actions">
          <button type="button" class="btn btn-sm btn-outline" data-edit-product="${esc(p.id)}"><span>Изменить</span></button>
          <button type="button" class="btn btn-sm btn-danger" data-delete-product="${esc(p.id)}" aria-label="Удалить изделие"><span>×</span></button>
        </div>
      </div>`;
    }).join('');
  }

  function syncCategories() {
    const categories = [...new Set(allProducts.map(product => String(product.category || '').trim()).filter(Boolean))].sort();
    const datalist = document.getElementById('productCategories');
    const filter = document.getElementById('adminProductCategory');
    const current = filter.value;
    datalist.replaceChildren(...categories.map(category => {
      const option = document.createElement('option');
      option.value = category;
      return option;
    }));
    filter.replaceChildren(new Option('Все категории', ''), ...categories.map(category => new Option(category, category)));
    if (categories.includes(current)) filter.value = current;
  }

  document.getElementById('adminProductSearch').addEventListener('input', renderProducts);
  ['adminProductCategory', 'adminProductStatus', 'adminProductPublication'].forEach(id =>
    document.getElementById(id).addEventListener('change', renderProducts)
  );
  document.getElementById('productsList').addEventListener('click', event => {
    const edit = event.target.closest('[data-edit-product]');
    const remove = event.target.closest('[data-delete-product]');
    if (edit) window.startEdit(edit.dataset.editProduct);
    if (remove) window.deleteProduct(remove.dataset.deleteProduct);
  });

  // ── Orders ──
  function renderOrders() {
    const tb = document.getElementById('ordersTable');
    if (!allOrders.length) { tb.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:36px;color:var(--soft);font-size:11px">Нет заказов</td></tr>'; return; }
    const deliveryMap = { courier: 'Курьер', pickup: 'Самовывоз' };
    const paymentMap = { stripe: 'Stripe', mbank: 'MBANK / O! Банк', cash: 'Наличные / терминал' };
    const paymentStatusMap = { pending: 'Ожидает оплаты', paid: 'Оплачен', failed: 'Оплата не прошла', refunded: 'Возвращён' };
    tb.innerHTML = [...allOrders].reverse().map(o => `<tr>
      <td style="font-size:10px;color:var(--muted)">${esc(o.order_number || o.id?.toString().slice(0, 8) || '—')}</td>
      <td>${esc(o.customer)}<br><span style="font-size:9px;color:var(--muted)">${esc(o.email)}</span></td>
      <td style="font-size:10px">${esc(o.phone || '—')}</td>
      <td style="font-size:10px">${esc(deliveryMap[o.delivery] || o.delivery || '—')}</td>
      <td style="font-size:10px">${esc(paymentMap[o.payment] || o.payment || '—')}<br><span style="color:var(--muted)">${esc(paymentStatusMap[o.payment_status] || 'Ожидает оплаты')}</span>${o.payment_status === 'pending' && o.payment !== 'stripe' ? `<br><button type="button" class="btn btn-sm btn-outline" data-mark-paid="${esc(o.id)}">Отметить оплату</button>` : ''}${o.payment_status === 'paid' && o.payment !== 'stripe' ? `<br><button type="button" class="btn btn-sm btn-outline" data-mark-refunded="${esc(o.id)}">Отметить возврат</button>` : ''}</td>
      <td style="color:var(--gold-bright)">${fmt(o.total)}</td>
      <td>
        <select class="status-select" data-order-status="${esc(o.id)}">
          <option value="new" ${o.status === 'new' ? 'selected' : ''}>Новый</option>
          <option value="processing" ${o.status === 'processing' ? 'selected' : ''}>В обработке</option>
          <option value="in_transit" ${o.status === 'in_transit' ? 'selected' : ''}>В пути</option>
          <option value="delivered" ${o.status === 'delivered' ? 'selected' : ''}>Доставлен</option>
          <option value="completed" ${o.status === 'completed' ? 'selected' : ''}>Завершён</option>
          <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>Отменён</option>
        </select>
      </td>
      <td style="font-size:10px;color:var(--muted)">${fmtDate(o.created_at)}</td>
    </tr>`).join('');
  }

  document.getElementById('ordersTable').addEventListener('change', event => {
    const select = event.target.closest('[data-order-status]');
    if (select) window.updateOrderStatus(select.dataset.orderStatus, select.value);
  });
  document.getElementById('ordersTable').addEventListener('click', async event => {
    const button = event.target.closest('[data-mark-paid]');
    const refundButton = event.target.closest('[data-mark-refunded]');
    if (!button && !refundButton) return;
    const orderId = button?.dataset.markPaid || refundButton.dataset.markRefunded;
    const action = refundButton ? 'refunded' : 'paid';
    const activeButton = button || refundButton;
    activeButton.disabled = true;
    try {
      await api(`admin/orders/${encodeURIComponent(orderId)}/${action}`, { method: 'POST', body: {} });
      const order = allOrders.find(item => item.id === orderId);
      if (order) order.payment_status = action;
      renderOrders();
      toast(action === 'paid' ? 'Оплата отмечена' : 'Возврат отмечен', 'success');
    } catch (error) {
      activeButton.disabled = false;
      toast('Не удалось обновить оплату: ' + error.message, 'error');
    }
  });

  // ── Visits ──
  function renderVisits() {
    const tb = document.getElementById('visitsTable');
    if (!allVisits.length) { tb.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:36px;color:var(--soft);font-size:11px">Нет записей</td></tr>'; return; }
    tb.innerHTML = allVisits.map(v => `<tr>
      <td>${esc(v.name)}</td>
      <td style="font-size:10px">${esc(v.phone)}</td>
      <td style="color:var(--gold)">${esc(v.visit_date || v.date || '—')}</td>
      <td>${esc(v.visit_time || v.time || '—')}</td>
    </tr>`).join('');
  }

  // ── Update order status ──
  window.updateOrderStatus = async (id, status) => {
    try {
      const result = await api(`admin/orders/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status } });
      const o = allOrders.find(x => x.id === id);
      if (o) o.status = status;
      toast('Статус обновлён', 'success');
      if (result.emailNotification && !result.emailNotification.configured) {
        toast('Статус сохранён, но email-уведомления не настроены', 'error');
      } else if (result.emailNotification && !result.emailNotification.sent) {
        toast('Статус сохранён, но письмо не отправлено', 'error');
      }
    } catch (err) {
      toast('Не удалось обновить: ' + err.message, 'error');
      renderOrders();
    }
  };

  // ── Product form ──
  const productEditor = VVAdminEditor.mount(
    document.getElementById('productForm'),
    () => api('config'),
    () => api('admin/cloudinary-signature', { method: 'POST', body: {} }),
  );
  document.getElementById('toggleProductForm').addEventListener('click', () => {
    const card = document.getElementById('productFormCard');
    const visible = card.style.display !== 'none';
    card.style.display = visible ? 'none' : 'block';
    if (!visible) {
      resetProductForm();
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });
  document.getElementById('cancelProductEdit').addEventListener('click', () => {
    document.getElementById('productFormCard').style.display = 'none';
    resetProductForm();
  });

  function resetProductForm() {
    const form = document.getElementById('productForm');
    form.reset();
    document.getElementById('editProductId').value = '';
    document.getElementById('productFormTitle').textContent = 'Новое изделие';
    document.getElementById('productSubmitLabel').textContent = 'Сохранить';
    document.querySelectorAll('#productForm input[name="sizes"]').forEach(cb => { cb.checked = true; });
    form.elements.customSizes.value = '';
    form.elements.category.value = 'outerwear';
    form.elements.stock.value = 'XS: 0, S: 0, M: 0, L: 0';
    form.elements.availability_status.value = 'unavailable';
    productEditor.setProduct();
  }

  window.startEdit = (id) => {
    const p = allProducts.find(x => x.id === id);
    if (!p) return;
    const form = document.getElementById('productForm');
    const name = typeof p.name === 'object' ? (p.name.ru || p.name.en || '') : p.name;
    const desc = typeof p.description === 'object' ? (p.description.ru || p.description.en || '') : p.description;
    document.getElementById('editProductId').value = p.id;
    form.elements.name.value = name;
    form.elements.description.value = desc;
    form.elements.price.value = p.price;
    form.elements.category.value = p.category;
    form.elements.badge.value = p.badge || '';
    form.elements.image.value = p.image;
    document.querySelectorAll('#productForm input[name="sizes"]').forEach(cb => {
      cb.checked = (p.sizes || []).includes(cb.value);
    });
    form.elements.customSizes.value = (p.sizes || []).filter(size => !['XS', 'S', 'M', 'L'].includes(size)).join(', ');
    form.elements.stock.value = (p.sizes || []).map(size => `${size}: ${Number(p.stock?.[size]) || 0}`).join(', ');
    form.elements.availability_status.value = p.availability_status || 'unavailable';
    form.elements.sku.value = p.sku || '';
    form.elements.gallery.value = (p.gallery || []).join('\n');
    form.elements.publication.value = p.publication || 'published';
    productEditor.setProduct(p);
    document.getElementById('productFormTitle').textContent = 'Редактировать изделие';
    document.getElementById('productSubmitLabel').textContent = 'Сохранить изменения';
    document.getElementById('productFormCard').style.display = 'block';
    document.getElementById('productFormCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  document.getElementById('productForm').addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.currentTarget;
    const editId = document.getElementById('editProductId').value;
    const customSizes = form.elements.customSizes.value.split(',').map(size => size.trim().replace(/\s+/g, ' ').toUpperCase()).filter(Boolean);
    const sizes = [...new Set([
      ...[...form.querySelectorAll('input[name="sizes"]:checked')].map(checkbox => checkbox.value),
      ...customSizes,
    ])];
    if (!sizes.length || sizes.length > 20 || sizes.some(size => !/^[A-Z0-9][A-Z0-9 /_-]{0,11}$/.test(size))) {
      toast('Укажите от 1 до 20 корректных размеров. Например, XS, S, 36 или ONE SIZE.', 'error');
      return;
    }
    const stockBySize = {};
    for (const entry of form.elements.stock.value.split(',')) {
      const match = entry.trim().match(/^([A-Z0-9][A-Z0-9 /_-]{0,11})\s*:\s*(\d+)$/i);
      if (!match || Object.prototype.hasOwnProperty.call(stockBySize, match[1].toUpperCase())) {
        toast('Укажите остаток для каждого выбранного размера, например XS: 2, S: 0', 'error');
        return;
      }
      const quantity = Number(match[2]);
      if (!Number.isSafeInteger(quantity) || quantity > 100000) {
        toast('Остаток должен быть целым числом от 0 до 100000', 'error');
        return;
      }
      stockBySize[match[1].toUpperCase()] = quantity;
    }
    const stock = {};
    for (const size of sizes) {
      if (!Object.prototype.hasOwnProperty.call(stockBySize, size)) {
        toast('Укажите остаток для каждого выбранного размера', 'error');
        return;
      }
      stock[size] = stockBySize[size];
    }
    const name = form.elements.name.value.trim();
    const desc = form.elements.description.value.trim();
    const image = form.elements.image.value.trim();
    if (!image.startsWith('https://')) { toast('URL изображения должен начинаться с https://', 'error'); return; }
    const body = {
      ...productEditor.localized(),
      price: parseInt(form.elements.price.value),
      category: form.elements.category.value,
      badge: form.elements.badge.value,
      image,
      sku: form.elements.sku.value.trim(),
      gallery: form.elements.gallery.value.split(/\s+/).filter(Boolean),
      publication: form.elements.publication.value,
      sizes,
      stock,
      availability_status: form.elements.availability_status.value,
    };
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      if (editId) {
        const result = await api(`products/${encodeURIComponent(editId)}`, { method: 'PATCH', body });
        const idx = allProducts.findIndex(p => p.id === editId);
        if (idx >= 0) allProducts[idx] = result;
        toast('Изделие обновлено', 'success');
      } else {
        const result = await api('products', { method: 'POST', body });
        allProducts.unshift(result);
        toast('Изделие добавлено', 'success');
      }
      document.getElementById('productsCountLabel').textContent = allProducts.length;
      document.getElementById('stat-products').textContent = allProducts.length;
      renderProducts();
      document.getElementById('productFormCard').style.display = 'none';
      resetProductForm();
    } catch (err) {
      toast('Ошибка: ' + err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });

  window.deleteProduct = async (id) => {
    if (!confirm('Удалить это изделие из каталога?')) return;
    try {
      await api(`products/${encodeURIComponent(id)}`, { method: 'DELETE' });
      allProducts = allProducts.filter(p => p.id !== id);
      document.getElementById('productsCountLabel').textContent = allProducts.length;
      document.getElementById('stat-products').textContent = allProducts.length;
      renderProducts();
      toast('Изделие удалено', 'success');
    } catch (err) {
      toast('Не удалось удалить: ' + err.message, 'error');
    }
  };

  // ── Init ──
  (async () => {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) {
      try {
        session = JSON.parse(saved);
        const me = await api('auth/me');
        if (me.user?.role !== 'admin') { logout(); return; }
        session.user = me.user;
        showApp();
        return;
      } catch { session = null; }
    }
    showLogin();
  })();
})();
