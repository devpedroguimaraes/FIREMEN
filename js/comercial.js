(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const normalized = str => str.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('commercial-enter');
        observer.unobserve(entry.target);
      }
    }, {threshold: .08});
    document.querySelectorAll('.community-box,.class-grid,.faq-grid,.catalog-full-info').forEach(el => observer.observe(el));
  }
  const grid = byId('course-grid');
  if (grid) {
    const search = byId('course-search');
    const category = byId('course-category');
    const cards = [...grid.querySelectorAll('[data-course-category]')];
    const terms = cards.map(card => ({
      card,
      words: normalized(card.textContent + ' ' + card.dataset.courseId + ' ' + card.querySelector('img').alt)
    }));
    const apply = () => {
      const query = normalized(search.value.trim());
      const words = query.split(/\s+/).filter(Boolean);
      const selected = category.value;
      let count = 0;
      terms.forEach(({card, words: haystack}) => {
        const visible = (selected === 'all' || card.dataset.courseCategory === selected) && words.every(word => haystack.includes(word));
        card.hidden = !visible;
        if (visible) count++;
      });
      byId('course-count').textContent = count === 1 ? '1 curso encontrado' : count + ' cursos encontrados';
      byId('course-empty').hidden = count !== 0;
    };
    const reset = () => { search.value = ''; category.value = 'all'; apply(); search.focus(); };
    search.addEventListener('input', apply);
    category.addEventListener('change', apply);
    byId('reset-filters').addEventListener('click', reset);
    byId('empty-reset').addEventListener('click', reset);
    byId('catalog-tools').hidden = false;
    apply();
  }

  const form = byId('enrollment-form');
  if (form) {
    const select = byId('enrollment-course');
    const name = byId('enrollment-name');
    const observation = byId('enrollment-message');
    const course = new URLSearchParams(location.search).get('curso');
    if ([...select.options].some(option => option.value === course)) select.value = course;
    form.hidden = false;
    form.addEventListener('submit', event => {
      event.preventDefault();
      const person = name.value.trim();
      if (!person) { name.setCustomValidity('Informe seu nome ou o nome do responsável.'); name.reportValidity(); return; }
      const title = select.selectedOptions[0].textContent;
      const message = 'Olá! Gostaria de solicitar uma pré-inscrição na FIREMEN CURSOS.\nNome ou responsável: ' + person + '\nCurso de interesse: ' + title + (observation.value.trim() ? '\nObservação: ' + observation.value.trim() : '');
      track('enrollment_whatsapp_intent', {course_name: title});
      location.href = 'https://wa.me/5584987589497?text=' + encodeURIComponent(message);
    });
    name.addEventListener('input', () => name.setCustomValidity(''));
  }

  // Análise opcional: não envia campos do formulário nem carrega Google Analytics
  // antes de uma escolha explícita. Eventos são intenções, não matrículas confirmadas.
  const id = String(window.FIREMEN_ANALYTICS_ID || '').trim();
  const validId = /^G-[A-Z0-9]+$/.test(id);
  const prefKey = 'firemen-analytics-permission';
  let active = false;
  let loaded = false;
  let notice = null;
  function storedPreference() { try { return localStorage.getItem(prefKey); } catch (_) { return null; } }
  function savePreference(value) { try { localStorage.setItem(prefKey, value); } catch (_) {} }
  function track(eventName, params = {}) {
    if (active && typeof window.gtag === 'function') window.gtag('event', eventName, params);
  }
  function enableAnalytics() {
    if (!validId || active) return;
    window['ga-disable-' + id] = false;
    if (loaded) { active = true; return; }
    window.dataLayer = window.dataLayer || [];
    window.gtag = function() { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', id, {send_page_view:false, allow_google_signals:false, allow_ad_personalization_signals:false, page_location:location.origin+location.pathname});
    // Não enviar query string nem fragmento: URLs podem conter parâmetros arbitrários.
    window.gtag('event','page_view',{page_location:location.origin+location.pathname,page_title:document.title});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(script);
    loaded = true;
    active = true;
  }
  function preferenceNotice() {
    if (notice) return;
    notice = document.createElement('aside');
    notice.className = 'analytics-notice';
    notice.setAttribute('aria-label', 'Preferências de medição de visitas');
    notice.innerHTML = '<strong>Medição de visitas</strong><p>Autoriza a medição opcional de visitas e cliques para melhorar o site? Você pode alterar esta escolha na página de <a href="privacidade.html">privacidade</a>.</p><div class="analytics-actions"><button class="commercial-primary" type="button" data-pref="yes">Autorizar</button><button class="commercial-secondary" type="button" data-pref="no">Não autorizar</button></div>';
    document.body.appendChild(notice);
    notice.addEventListener('click', event => {
      const btn = event.target.closest('[data-pref]');
      if (!btn) return;
      const value = btn.dataset.pref;
      savePreference(value);
      if (value === 'yes') enableAnalytics();
      else { active = false; window['ga-disable-' + id] = true; }
      notice.remove(); notice = null;
    });
  }
  if (validId) {
    const pref = storedPreference();
    if (pref === 'yes') enableAnalytics();
    else if (pref !== 'no') preferenceNotice();
    const prefs = byId('analytics-preferences');
    if (prefs) { prefs.hidden = false; prefs.addEventListener('click', preferenceNotice); }
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || !active) return;
    if (link.dataset.track) track(link.dataset.track, link.dataset.course ? {course_name:link.dataset.course} : {});
    else if (link.href.startsWith('https://wa.me/')) track('whatsapp_click');
  });
})();
