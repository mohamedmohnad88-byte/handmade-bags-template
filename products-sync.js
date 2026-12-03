/* Reads products from Supabase and renders them into #products-container.
   If anything fails, the static cards already in the page stay as they are. */
(function () {
  'use strict';
  var cfg = window.SUPABASE_CONFIG;
  var box = document.getElementById('products-container');
  if (!cfg || !box || /HERE$/.test(cfg.url)) return;

  var CUR = { EGP: ['ج.م', 'EGP'], SAR: ['ر.س', 'SAR'], AED: ['د.إ', 'AED'], USD: ['$', 'USD'], EUR: ['€', 'EUR'] };
  var CAT = {
    totes: ['حقائب توت', 'Totes'], crossbody: ['كروس بودي', 'Crossbody'],
    mini: ['حقائب ميني', 'Mini'], crochet: ['كروشيه خالص', 'Crochet']
  };
  var T = {
    ar: { view: 'معاينة سريعة', out: 'نفدت الكمية', onreq: 'السعر عند الطلب', inq: 'استفسر عن هذه القطعة', sent: 'تم تسجيل استفسارك عن هذه القطعة. سيتواصل معك المشغل قريباً.' },
    en: { view: 'Quick View', out: 'Sold out', onreq: 'Price on request', inq: 'Inquire About This Piece', sent: 'Your inquiry for this piece has been noted. The studio will reach out shortly.' }
  };
  var fallbackSvg = {};
  box.querySelectorAll('.product-piece').forEach(function (a) {
    var s = a.querySelector('svg');
    if (s && !fallbackSvg[a.dataset.category]) fallbackSvg[a.dataset.category] = s.outerHTML;
  });

  var items = [];
  function lang() { return document.documentElement.lang === 'en' ? 'en' : 'ar'; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function safeUrl(u) { return /^https:\/\//i.test(u || '') ? u : ''; }
  function price(p, l) {
    var n = Number(p.price);
    if (!n) return T[l].onreq;
    var c = CUR[p.currency] || [p.currency, p.currency];
    var num = n.toLocaleString(l === 'ar' ? 'ar-EG' : 'en-US', { maximumFractionDigits: 2 });
    return l === 'ar' ? num + ' ' + c[0] : c[1] + ' ' + num;
  }
  function name(p, l) { return (l === 'en' && p.name_en) ? p.name_en : p.name; }
  function desc(p, l) { return (l === 'en' && p.description_en) ? p.description_en : (p.description || ''); }
  function visual(p, l) {
    var img = safeUrl(p.image_url);
    if (img) return '<img class="product-visual" src="' + esc(img) + '" alt="' + esc(name(p, l)) + '" loading="lazy" decoding="async" style="object-fit:cover" />';
    return fallbackSvg[p.category] || fallbackSvg.totes || '';
  }

  function render() {
    var l = lang();
    box.innerHTML = items.map(function (p, i) {
      return '<article class="product-piece reveal is-visible' + (p.in_stock ? '' : ' is-soldout') + '" data-category="' + esc(p.category) + '">' +
        '<div class="tilt-frame">' + visual(p, l) +
        (p.in_stock ? '' : '<span class="soldout-badge">' + T[l].out + '</span>') +
        '<button type="button" class="quick-view-trigger" data-idx="' + i + '">' + T[l].view + '</button></div>' +
        '<div class="piece-info"><div><h3 class="piece-title">' + esc(name(p, l)) + '</h3>' +
        '<p class="piece-material">' + esc((CAT[p.category] || ['', ''])[l === 'en' ? 1 : 0]) + '</p></div>' +
        '<span class="piece-price">' + esc(price(p, l)) + '</span></div></article>';
    }).join('');
    applyFilter();
  }

  function applyFilter() {
    var on = document.querySelector('.category-item.is-active');
    var f = on ? on.getAttribute('data-filter') : null;
    box.querySelectorAll('.product-piece').forEach(function (a) {
      a.style.display = (!f || a.dataset.category === f) ? '' : 'none';
    });
  }

  document.querySelectorAll('.category-item').forEach(function (b) {
    b.addEventListener('click', function () { setTimeout(applyFilter, 0); });
  });

  box.addEventListener('click', function (e) {
    var btn = e.target.closest('.quick-view-trigger');
    if (!btn) return;
    var p = items[Number(btn.getAttribute('data-idx'))];
    var modal = document.getElementById('editorial-modal');
    var body = document.getElementById('modal-body');
    if (!p || !modal || !body) return;
    var l = lang();
    var frame = btn.closest('.tilt-frame');
    var vis = frame.querySelector('.product-visual, svg');
    body.innerHTML =
      '<div class="modal-product-grid"><div class="modal-visual">' + (vis ? vis.outerHTML : '') + '</div>' +
      '<div style="display:flex;flex-direction:column;gap:1rem;">' +
      '<h2 id="modal-title" style="font-family:var(--font-serif);font-size:2rem;font-weight:400;">' + esc(name(p, l)) + '</h2>' +
      '<div style="font-size:1.1rem;color:var(--accent-terracotta);">' + esc(price(p, l)) + (p.in_stock ? '' : ' · ' + T[l].out) + '</div>' +
      '<p style="color:var(--ink-muted);line-height:1.7;">' + esc(desc(p, l)) + '</p>' +
      '<button type="button" id="modal-inquire-btn" class="btn-primary" style="align-self:flex-start;margin-top:.5rem;">' + T[l].inq + '</button>' +
      '<p id="modal-inquiry-status" class="form-feedback" role="status" aria-live="polite"></p></div></div>';
    var ib = document.getElementById('modal-inquire-btn');
    ib.addEventListener('click', function () { document.getElementById('modal-inquiry-status').textContent = T[l].sent; });
    if (typeof modal.showModal === 'function') modal.showModal(); else modal.setAttribute('open', '');
  });

  new MutationObserver(function () { if (items.length) render(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  var st = document.createElement('style');
  st.textContent = '.soldout-badge{position:absolute;top:1rem;inset-inline-start:1rem;padding:.35rem .8rem;background:#1D1714;color:#F6F3EC;font-size:.75rem;letter-spacing:.06em}.is-soldout .product-visual{opacity:.55}';
  document.head.appendChild(st);

  fetch(cfg.url + '/rest/v1/products?select=*&order=sort_order.asc,created_at.asc', {
    headers: { apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey }
  }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (rows) { if (Array.isArray(rows) && rows.length) { items = rows; render(); } })
    .catch(function () { /* keep static cards */ });
})();
