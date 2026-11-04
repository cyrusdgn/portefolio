/* ══════════════════════════════════════════════
   VISIONNEUSE PDF ET IMAGES (commune à toutes les pages)
   Un clic sur un lien vers un PDF ou une image l'ouvre
   dans une fenêtre par-dessus la page, avec les boutons
   « Télécharger » et « Ouvrir dans un onglet ».
   Images : un clic sur l'image zoome à taille réelle.
   PDF sur mobile : les navigateurs affichent mal un PDF
   intégré, le lien garde donc son comportement normal
   (ouverture dans un nouvel onglet).
══════════════════════════════════════════════ */
(function Viewer() {
  const PDF = /\.pdf$/i;
  const IMAGE = /\.(jpe?g|jfif|png|webp|avif|gif)$/i;
  // Navigateur de bureau capable d'afficher un PDF dans la page
  const canEmbedPdf = () => navigator.pdfViewerEnabled !== false
    && window.matchMedia('(min-width: 768px) and (hover: hover)').matches;

  const style = document.createElement('style');
  style.textContent = `
    html.pdfv-lock { overflow: hidden; scrollbar-gutter: stable; }
    .pdfv { padding: 0; margin: auto; border: 1px solid rgba(255,255,255,0.1); border-radius: 16px;
      width: min(1040px, calc(100vw - 4rem)); height: min(88vh, 1100px); max-width: none; max-height: none;
      background: #1c1838; color: #f0f0f8; box-shadow: 0 30px 80px rgba(0,0,0,0.55); overflow: hidden; }
    .pdfv[open] { display: flex; flex-direction: column; animation: pdfv-in 0.26s cubic-bezier(0.2, 0.8, 0.2, 1); }
    .pdfv::backdrop { background: rgba(10,8,26,0.72); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); animation: pdfv-fade 0.26s ease; }
    .pdfv.is-closing { animation: pdfv-out 0.18s ease forwards; }
    .pdfv.is-closing::backdrop { animation: pdfv-fade-out 0.18s ease forwards; }
    @keyframes pdfv-in { from { opacity: 0; transform: translateY(16px) scale(0.97); } }
    @keyframes pdfv-out { to { opacity: 0; transform: translateY(10px) scale(0.98); } }
    @keyframes pdfv-fade { from { opacity: 0; } }
    @keyframes pdfv-fade-out { to { opacity: 0; } }

    .pdfv-bar { display: flex; align-items: center; gap: 0.75rem; padding: 0.65rem 0.75rem 0.65rem 1rem;
      background: rgba(30,26,60,0.95); border-bottom: 1px solid rgba(255,255,255,0.08); }
    .pdfv-icon { width: 32px; height: 32px; flex-shrink: 0; border-radius: 9px; display: flex; align-items: center; justify-content: center;
      background: rgba(45,45,255,0.14); border: 1px solid rgba(45,45,255,0.3); color: #a5b4fc; }
    .pdfv-icon svg { display: none; }
    .pdfv[data-type="pdf"] .pdfv-icon .is-pdf, .pdfv[data-type="image"] .pdfv-icon .is-image { display: block; }
    .pdfv-title { flex: 1; min-width: 0; margin: 0; font-family: 'Syne', sans-serif; font-size: 0.95rem; font-weight: 700;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pdfv-actions { display: flex; align-items: center; gap: 0.45rem; flex-shrink: 0; }
    .pdfv-btn { display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.45rem 0.85rem; border-radius: 8px;
      font-family: 'DM Sans', sans-serif; font-size: 0.8rem; font-weight: 500; text-decoration: none; white-space: nowrap;
      color: #d6d6e6; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.14);
      transition: background 0.18s, border-color 0.18s, color 0.18s; }
    .pdfv-btn:hover { color: #fff; background: rgba(45,45,255,0.18); border-color: rgba(45,45,255,0.45); }
    .pdfv-btn[hidden] { display: none; }
    .pdfv-btn.is-primary { color: #fff; background: #2d2dff; border-color: #2d2dff; }
    .pdfv-btn.is-primary:hover { background: #4f4fff; border-color: #4f4fff; }
    .pdfv-close { width: 36px; height: 36px; margin-left: 0.15rem; display: flex; align-items: center; justify-content: center;
      border: none; border-radius: 8px; background: none; color: #8e8eab; cursor: pointer; transition: background 0.18s, color 0.18s; }
    .pdfv-close:hover { color: #fff; background: rgba(255,255,255,0.08); }
    .pdfv :focus-visible { outline: 2px solid #c084fc; outline-offset: 2px; }

    .pdfv-body { position: relative; flex: 1; background: #525659; }
    .pdfv-frame { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; display: block; }
    .pdfv-imgwrap { position: absolute; inset: 0; display: none; overflow: auto; background: #0f0c22; }
    .pdfv[data-type="image"] .pdfv-frame { display: none; }
    .pdfv[data-type="image"] .pdfv-imgwrap { display: flex; align-items: center; justify-content: center; }
    .pdfv[data-type="image"] .pdfv-imgwrap.is-zoomed { display: block; }
    .pdfv-img { display: block; max-width: 100%; max-height: 100%; padding: 1rem; box-sizing: border-box; object-fit: contain; }
    .pdfv-imgwrap.can-zoom .pdfv-img { cursor: zoom-in; }
    .pdfv-imgwrap.is-zoomed .pdfv-img { max-width: none; max-height: none; padding: 0; cursor: zoom-out; }
    .pdfv-hint { position: absolute; left: 50%; bottom: 0.9rem; transform: translateX(-50%); z-index: 2; pointer-events: none;
      padding: 0.35rem 0.8rem; border-radius: 100px; background: rgba(19,16,42,0.85); border: 1px solid rgba(255,255,255,0.12);
      color: #c9c9dc; font-family: 'DM Sans', sans-serif; font-size: 0.76rem; opacity: 0; transition: opacity 0.25s; }
    .pdfv[data-type="image"] .pdfv-body.is-ready .pdfv-imgwrap.can-zoom ~ .pdfv-hint { opacity: 1; }

    .pdfv-loading { position: absolute; inset: 0; z-index: 3; display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 0.8rem; background: #1c1838; color: #c9c9dc; font-family: 'DM Sans', sans-serif; font-size: 0.86rem; transition: opacity 0.25s; }
    .pdfv-body.is-ready .pdfv-loading { opacity: 0; pointer-events: none; }
    .pdfv-spinner { width: 28px; height: 28px; border-radius: 50%; border: 3px solid rgba(165,180,252,0.25); border-top-color: #a5b4fc;
      animation: pdfv-spin 0.8s linear infinite; }
    @keyframes pdfv-spin { to { transform: rotate(360deg); } }

    @media (max-width: 960px) { .pdfv-btn span { display: none; } .pdfv-btn { padding: 0.45rem 0.6rem; } }
    @media (max-width: 600px) { .pdfv { width: calc(100vw - 1.5rem); height: 82vh; } .pdfv-icon { display: none; } }
    @media (prefers-reduced-motion: reduce) {
      .pdfv[open], .pdfv::backdrop, .pdfv.is-closing, .pdfv.is-closing::backdrop { animation: none; }
    }
  `;
  document.head.append(style);

  const svg = (path, cls = '') => `<svg class="${cls}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  const dialog = document.createElement('dialog');
  dialog.className = 'pdfv';
  dialog.setAttribute('aria-labelledby', 'pdfv-title');
  dialog.innerHTML = `
    <div class="pdfv-bar">
      <span class="pdfv-icon">
        ${svg('<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>', 'is-pdf')}
        ${svg('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>', 'is-image')}
      </span>
      <h2 class="pdfv-title" id="pdfv-title"></h2>
      <div class="pdfv-actions">
        <a class="pdfv-btn" data-pdfv="extra" hidden>${svg('<path d="M5 12h14M13 6l6 6-6 6"/>')}<span></span></a>
        <a class="pdfv-btn" data-pdfv="download" download>${svg('<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>')}<span>Télécharger</span></a>
        <a class="pdfv-btn is-primary" data-pdfv="tab" target="_blank" rel="noopener noreferrer">${svg('<path d="M14 4h6v6M20 4L10 14M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/>')}<span>Ouvrir dans un onglet</span></a>
        <button class="pdfv-close" type="button" aria-label="Fermer">${svg('<path d="M18 6L6 18M6 6l12 12"/>')}</button>
      </div>
    </div>
    <div class="pdfv-body">
      <div class="pdfv-loading"><span class="pdfv-spinner"></span>Chargement du document…</div>
      <iframe class="pdfv-frame" title="Document PDF"></iframe>
      <div class="pdfv-imgwrap"><img class="pdfv-img" alt="" /></div>
      <span class="pdfv-hint">Cliquez sur l'image pour zoomer</span>
    </div>`;
  document.body.append(dialog);

  const titleEl = dialog.querySelector('.pdfv-title');
  const downloadBtn = dialog.querySelector('[data-pdfv="download"]');
  const tabBtn = dialog.querySelector('[data-pdfv="tab"]');
  const extraBtn = dialog.querySelector('[data-pdfv="extra"]');
  const closeBtn = dialog.querySelector('.pdfv-close');
  const body = dialog.querySelector('.pdfv-body');
  const frame = dialog.querySelector('.pdfv-frame');
  const imgWrap = dialog.querySelector('.pdfv-imgwrap');
  const img = dialog.querySelector('.pdfv-img');
  let lastFocus = null;
  let readyTimer = null;

  const ready = () => { clearTimeout(readyTimer); body.classList.add('is-ready'); };
  frame.addEventListener('load', () => { if (frame.src && frame.src !== 'about:blank') ready(); });
  img.addEventListener('load', () => {
    if (!img.getAttribute('src')) return;
    // Le zoom n'a d'intérêt que si l'image est réduite pour tenir dans la fenêtre
    imgWrap.classList.toggle('can-zoom', img.naturalWidth > img.clientWidth + 2 || img.naturalHeight > img.clientHeight + 2);
    ready();
  });
  img.addEventListener('error', ready);

  // Zoom : on agrandit à taille réelle en gardant sous les yeux le point cliqué
  img.addEventListener('click', e => {
    if (!imgWrap.classList.contains('can-zoom')) return;
    const r = img.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    if (imgWrap.classList.toggle('is-zoomed')) {
      imgWrap.scrollLeft = fx * img.naturalWidth - imgWrap.clientWidth / 2;
      imgWrap.scrollTop = fy * img.naturalHeight - imgWrap.clientHeight / 2;
    }
  });

  // Titre affiché : celui de la carte cliquée si elle en a un, sinon le nom du fichier
  function titleFor(link, url) {
    const fromCard = link.dataset.pdfTitle || link.querySelector('[class*="title"], [class*="filename"]')?.textContent;
    if (fromCard && fromCard.trim()) return fromCard.trim().replace(/\s+/g, ' ');
    const file = decodeURIComponent(url.pathname.split('/').pop()).replace(/\.[a-z0-9]+$/i, '');
    return file.replace(/^Procedure\b/, 'Procédure');
  }

  function open(url, title, type, extra) {
    lastFocus = document.activeElement;
    dialog.dataset.type = type;
    titleEl.textContent = title;
    // Bouton facultatif vers une page liée (data-viewer-link et data-viewer-link-label sur le lien cliqué)
    extraBtn.hidden = !extra;
    if (extra) {
      extraBtn.href = extra.href;
      extraBtn.querySelector('span').textContent = extra.label;
      extraBtn.setAttribute('aria-label', extra.label);
    }
    downloadBtn.href = url;
    downloadBtn.setAttribute('download', decodeURIComponent(new URL(url).pathname.split('/').pop()));
    tabBtn.href = url;
    body.classList.remove('is-ready');
    imgWrap.classList.remove('can-zoom', 'is-zoomed');
    if (type === 'pdf') {
      frame.title = title;
      frame.src = url + '#view=FitH';
    } else {
      img.alt = title;
      img.src = url;
    }
    // Certains navigateurs ne signalent pas la fin du chargement d'un PDF : on retire l'écran d'attente quoi qu'il arrive
    clearTimeout(readyTimer);
    readyTimer = setTimeout(ready, 3000);
    dialog.classList.remove('is-closing');
    document.documentElement.classList.add('pdfv-lock');
    dialog.showModal();
    closeBtn.focus();
  }

  function close() {
    if (!dialog.open || dialog.classList.contains('is-closing')) return;
    const finish = () => {
      dialog.classList.remove('is-closing');
      dialog.close();
      clearTimeout(readyTimer);
      frame.src = 'about:blank';
      img.removeAttribute('src');
      document.documentElement.classList.remove('pdfv-lock');
      lastFocus?.focus?.({ preventScroll: true });
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();
    dialog.classList.add('is-closing');
    dialog.addEventListener('animationend', finish, { once: true });
    setTimeout(() => { if (dialog.classList.contains('is-closing')) finish(); }, 300);
  }

  closeBtn.addEventListener('click', close);
  // Échap : on remplace la fermeture brute du navigateur par la fermeture animée
  dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
  // Clic à côté de la fenêtre (sur le fond assombri) : fermeture
  dialog.addEventListener('click', e => { if (e.target === dialog) close(); });

  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[href]');
    if (!link || link.closest('.pdfv') || link.hasAttribute('download')) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;
    const type = PDF.test(url.pathname) ? 'pdf' : IMAGE.test(url.pathname) ? 'image' : null;
    if (!type || (type === 'pdf' && !canEmbedPdf())) return;
    e.preventDefault();
    const extra = link.dataset.viewerLink
      ? { href: link.dataset.viewerLink, label: link.dataset.viewerLinkLabel || 'Voir le projet' }
      : null;
    open(url.href, titleFor(link, url), type, extra);
  });
})();
