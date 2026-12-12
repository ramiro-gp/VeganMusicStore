(() => {
  const id = 'G-X25QVXCWW5';
  const live = location.hostname === 'veganrecords.com.ar';
  const key = 'vegan:analytics:v1';
  const lifetime = 180 * 86400;
  function read() {
    try {
      const s = JSON.parse(localStorage.getItem(key));
      if (s?.until > Date.now() && typeof s.visits === 'boolean' && typeof s.clicks === 'boolean') return s;
    } catch { /* Browsing without storage is supported. */ }
  }

  let choice = read();
  let started = false;
  const footer = document.querySelector('.footer-navigation, footer');
  if (!footer) return;
  const edit = document.createElement('button');
  edit.type = 'button';
  edit.textContent = 'Preferencias de cookies';
  edit.style.cssText = 'display:block;background:none;color:inherit;border:0;padding:10px 0;font:inherit;text-decoration:underline;cursor:pointer';
  if (!footer.matches('.footer-navigation')) edit.style.margin = '8px auto 0';
  footer.append(edit);

  const dialog = document.createElement('dialog');
  dialog.id = 'vr-consent';
  dialog.setAttribute('aria-labelledby', 'vr-heading');
  dialog.setAttribute('aria-describedby', 'vr-info vr-hint');
  dialog.innerHTML = `
    <div class="vr-sheet">
      <h2 id="vr-heading" tabindex="-1" autofocus>¿Nos ayudás a mejorar?</h2>
      <p id="vr-info">Con tu permiso, Google Analytics usa cookies para medir visitas, procedencia y clics.</p>
      <p>Sin pedirte datos sensibles. Guardar tu elección ocupa muy poquito.</p>
      <div id="vr-settings" hidden>
        <label>Visitas y procedencia<input type="checkbox" role="switch" checked></label>
        <label>Clics en enlaces<input type="checkbox" role="switch" checked></label>
        <p>Los clics requieren medir visitas. Google puede estimar tu ciudad y reconocer tu navegador. Recordamos tu elección por 180 días.</p>
      </div>
      <p id="vr-hint">Cerrá con la × o tocá afuera para rechazar.</p>
      <button class="vr-close" aria-label="Rechazar cookies" type="button">×</button>
      <div class="vr-actions">
        <button type="button" aria-controls="vr-settings" aria-expanded="false">Personalizar</button>
        <button type="button">Aceptar</button>
      </div>
    </div>`;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = '/privacy.css';
  document.head.append(css);
  document.body.append(dialog);
  const [visits, clicks] = dialog.querySelectorAll('input');
  const [close, customize, accept] = dialog.querySelectorAll('button');
  const settings = dialog.querySelector('#vr-settings');
  function expand(open) {
    settings.hidden = !open;
    customize.setAttribute('aria-expanded', String(open));
    customize.textContent = open ? 'Volver' : 'Personalizar';
  }
  function show(open) {
    visits.checked = choice?.visits ?? true;
    clicks.checked = choice?.clicks ?? true;
    clicks.disabled = !visits.checked;
    expand(open);
    dialog.showModal();
  }
  function apply(next) {
    choice = next;
    if (!next?.visits) {
      window['ga-disable-' + id] = true;
      if (live && id) {
        for (const name of ['_ga', '_ga_' + id.slice(2)]) {
          document.cookie = name + '=; Max-Age=0; Path=/; Domain=veganrecords.com.ar; Secure';
        }
      }
    } else {
      window['ga-disable-' + id] = false;
      start();
    }
  }
  function save(allow) {
    const next = {
      visits: allow && visits.checked,
      clicks: allow && visits.checked && clicks.checked,
      until: Date.now() + lifetime * 1000,
    };
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
    dialog.close();
    apply(next);
  }
  edit.onclick = () => show(true);
  customize.onclick = () => { expand(settings.hidden); if (!settings.hidden) visits.focus(); };
  visits.onchange = () => {
    if (!visits.checked) clicks.checked = false;
    clicks.disabled = !visits.checked;
  };
  close.onclick = () => save(false);
  accept.onclick = () => save(true);
  dialog.oncancel = e => { e.preventDefault(); save(false); };
  dialog.onclick = e => { if (e.target === dialog) save(false); };
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) {
      dialog.close();
      apply(read());
    }
  });

  function tag() { window.dataLayer.push(arguments); }
  function start() {
    if (!live || !id || started || document.querySelector('.not-found')) return;
    started = true;
    window.dataLayer ||= [];
    tag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied',
    });
    tag('js', new Date());
    const page = new URL(location.pathname, location.origin);
    const params = new URLSearchParams(location.search);
    for (const name of ['utm_source','utm_medium','utm_campaign','utm_content']) {
      const value = params.get(name);
      if (value && /^[\w.-]{1,64}$/.test(value)) page.searchParams.set(name, value);
    }
    // GA can read location directly, even when page_location is specified.
    // Keep section anchors working, but strip unrelated query data before loading it.
    if (location.search !== page.search) {
      history.replaceState(history.state, '', page.href + location.hash);
    }
    tag('config', id, {
      page_location: page.href,
      page_referrer: document.referrer ? new URL(document.referrer).origin : '',
      allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_expires: lifetime, cookie_update: false,
    });
    const script = document.createElement('script');
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    script.async = true;
    script.referrerPolicy = 'origin';
    document.head.append(script);
  }
  // Only send fixed labels. Never pass a WhatsApp message or destination URL.
  document.addEventListener('click', e => {
    if (!started || !choice?.clicks || choice.until <= Date.now()) return;
    const a = e.target.closest('a[href]');
    if (!a) return;
    const { hostname, pathname } = a;
    let label;
    if (hostname === 'wa.me' || hostname === 'api.whatsapp.com') label = 'whatsapp';
    if (hostname === location.hostname && pathname === '/catalogo/') label = 'catalogo';
    if (hostname === 'veganrecords.empretienda.com.ar') {
      label = pathname.includes('/libros/') ? 'libro' : pathname.includes('preventa') ? 'preventas' : 'tienda';
    }
    if (hostname === 'www.instagram.com') label = pathname.includes('veganstorex') ? 'instagram_store' : 'instagram_records';
    if (hostname === 'www.google.com' && pathname.startsWith('/maps')) label = 'mapa';
    if (label) tag('event', 'clic_' + label, { send_to: id });
  }, true);
  window.addEventListener('pageshow', e => {
    if (e.persisted) {
      dialog.close();
      apply(read());
      if (!choice) show(false);
    }
  });
  if (choice) apply(choice);
  else show(false);
})();
