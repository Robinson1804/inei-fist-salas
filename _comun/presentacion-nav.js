// Navegación de la presentación v2: se inyecta al final de cada vista.
// - Las pestañas V1…Vn de la lámina pasan a ser enlaces a las otras vistas del tablero.
// - Botón "Menú" para volver al menú principal.
// - La lámina de 1920×1080 se escala para caber en cualquier pantalla.
// - Teclado: ← → cambian de vista · Esc vuelve al menú · F pantalla completa.
(function () {
  const P = window.PRES; if (!P) return;
  const MENU = '../index.html';
  const ir = i => { if (i >= 0 && i < P.archivos.length) location.href = P.archivos[i]; };

  const css = document.createElement('style');
  css.textContent = `
    .pestanas a[data-pres] { cursor: pointer; }
    .pestanas a[data-pres]:not(.on):hover { color: #143F6B; background: #EAF2FA; }
    .pestanas a[data-pres]:focus-visible, .pres-menu:focus-visible { outline: 3px solid #0590D3; outline-offset: -3px; }
    .pres-menu, .pestanas a.pres-menu { display: flex; align-items: center; gap: 8px; align-self: center; margin: 0 12px 0 0; padding: 7px 14px;
      font: 700 14px 'Public Sans', sans-serif; color: #fff; background: #143F6B; border: 0; border-radius: 4px; text-decoration: none; white-space: nowrap; }
    .pres-menu:hover, .pestanas a.pres-menu:hover { background: #0590D3; color: #fff; }
    .pres-menu svg { width: 16px; height: 16px; }
    .cab .marca .pres-aviso { margin-left: 16px; }
    .pres-aviso { align-self: center; margin-right: 12px; padding: 4px 10px; font: 700 12px 'Public Sans', sans-serif; color: #5C4A00;
      background: #FFF6DB; border: 1px solid #E9D48A; border-radius: 4px; white-space: nowrap; }
    html.pres-ajuste, html.pres-ajuste body { width: 100vw; height: 100vh; overflow: hidden; background: #DDE3EA; }
    html.pres-ajuste .lamina { position: absolute; top: 0; left: 0; transform-origin: 0 0; box-shadow: 0 2px 16px rgba(0,0,0,.18); }
    .pres-barra { position: sticky; top: 0; z-index: 10; display: flex; gap: 6px; align-items: center; padding: 8px 10px;
      background: #fff; border-bottom: 1px solid #D5DCE5; overflow-x: auto; }
    .pres-barra a.v { padding: 6px 10px; font: 600 13px 'Public Sans', sans-serif; color: #4A5868; text-decoration: none; border-radius: 4px; white-space: nowrap; }
    .pres-barra a.v.on { background: #143F6B; color: #fff; }
    .pres-barra .pres-menu { margin-right: 4px; padding: 6px 10px; font-size: 13px; }`;
  document.head.append(css);

  const icono = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12"/></svg>';
  const menu = () => Object.assign(document.createElement('a'), { className: 'pres-menu', href: MENU, innerHTML: icono + 'Menú', title: 'Volver al menú principal (Esc)' });

  const aviso = () => Object.assign(document.createElement('span'), { className: 'pres-aviso', textContent: 'Maqueta · no oficial', title: 'Prototipo de diseño en revisión; no es una publicación oficial del INEI' });
  const nav = document.querySelector('.pestanas');
  if (nav) {
    nav.querySelectorAll('a').forEach((a, i) => {
      if (i >= P.archivos.length) return;
      a.href = P.archivos[i]; a.dataset.pres = i;
      if (i + 1 === P.vista) a.setAttribute('aria-current', 'page');
    });
    nav.prepend(menu());
    const marca = document.querySelector('.cab .marca');
    if (marca) marca.append(aviso()); else nav.prepend(aviso());
  } else {
    // Vistas sin pestañas (versión celular): barra propia arriba
    const barra = document.createElement('nav'); barra.className = 'pres-barra';
    barra.append(menu(), aviso());
    P.titulos.forEach((t, i) => {
      const a = Object.assign(document.createElement('a'), { className: 'v' + (i + 1 === P.vista ? ' on' : ''), href: P.archivos[i], textContent: 'V' + (i + 1), title: t });
      barra.append(a);
    });
    document.body.prepend(barra);
  }

  // Ajuste de la lámina de sala (1920×1080) a la ventana
  const lam = document.querySelector('.lamina');
  const esCelular = !!document.querySelector('meta[name="lamina"][content*="scroll"]');
  if (esCelular) {
    const c = document.createElement('style');
    c.textContent = `html { width: auto !important; background: #DDE3EA; } body { width: 390px !important; margin: 0 auto !important; min-height: 100vh; background: #fff; box-shadow: 0 0 16px rgba(0,0,0,.15); }`;
    document.head.append(c);
  }
  if (lam && !esCelular) {
    document.documentElement.classList.add('pres-ajuste');
    const ajustar = () => {
      const W = innerWidth, H = innerHeight, s = Math.min(W / 1920, H / 1080);
      lam.style.transform = `translate(${(W - 1920 * s) / 2}px, ${(H - 1080 * s) / 2}px) scale(${s})`;
    };
    addEventListener('resize', ajustar); ajustar();
  }

  document.title = `${P.nombre} · V${P.vista} ${P.titulos[P.vista - 1]} · INEI-FIST`;
  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); ir(P.vista); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); ir(P.vista - 2); }
    else if (e.key === 'Escape' && !document.fullscreenElement) location.href = MENU;
    else if (e.key === 'f' || e.key === 'F') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  });
})();
