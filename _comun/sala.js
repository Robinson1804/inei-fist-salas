// Utilidades comunes de las láminas INEI-FIST (sin dependencias externas).
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const COL = { rojo: '#D7263D', naranja: '#F28C28', amarillo: '#F2C230', verde: '#3BA55C', azul: '#2F80ED', gris: '#BDBDBD',
    s1: '#DCEBF7', s2: '#9CC8EA', s3: '#4F9BD6', s4: '#1F6FB2', s5: '#143F6B' };
  // Escala secuencial de un tono (mapas de MAGNITUD, no de estado; patrón Observatorio CONADIS). Cortes: los de cada indicador.
  const SEQ = (cortes, fmtT = v => fmt(v)) => cortes.map((c, i) => ({ hasta: c, color: 's' + (i + 1), texto: i === 0 ? `Menos de ${fmtT(c)}` : `${fmtT(cortes[i - 1])} a menos de ${fmtT(c)}` }))
    .concat([{ hasta: Infinity, color: 's5', texto: `${fmtT(cortes[cortes.length - 1])} a más` }]);

  // Miles con espacio y coma decimal: 1 637 090 · 5,3
  function fmt(n, dec = 0) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    const s = Number(n).toFixed(dec);
    let [ent, frac] = s.split('.');
    const neg = ent.startsWith('-'); if (neg) ent = ent.slice(1);
    ent = ent.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return (neg ? '−' : '') + ent + (frac ? ',' + frac : '');
  }
  const pct = (n, dec = 1) => fmt(n, dec) + ' %';

  // escala: [{hasta, color, texto}] ordenada; último tramo con hasta = Infinity
  function clase(v, escala) {
    if (v === null || v === undefined || isNaN(v)) return 'gris';
    for (const t of escala) if (v < t.hasta) return t.color;
    return escala[escala.length - 1].color;
  }

  // Dibuja un mapa del Perú. nivel: 'u26' (26 unidades) o 'dist' (1 893 distritos)
  function mapa(el, { nivel = 'u26', valor = () => null, escala, etiquetas = null, trazo, filtro = null }) {
    const G = window.PERU_GEO;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', G.viewBox);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    const capa = G[nivel];
    for (const code in capa) {
      if (filtro && !filtro(code)) continue;
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', capa[code]);
      p.setAttribute('fill', COL[clase(valor(code), escala)]);
      p.setAttribute('stroke', '#fff');
      p.setAttribute('stroke-width', trazo ?? (nivel === 'dist' ? 0.35 : 1.6));
      p.setAttribute('stroke-linejoin', 'round');
      svg.appendChild(p);
    }
    if (nivel === 'dist' && !filtro) { // contorno de las 26 unidades encima
      for (const code in G.u26) {
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', G.u26[code]); p.setAttribute('fill', 'none');
        p.setAttribute('stroke', '#5B6675'); p.setAttribute('stroke-width', 1.1); p.setAttribute('stroke-opacity', .55);
        svg.appendChild(p);
      }
    }
    if (etiquetas) for (const e of etiquetas) {
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('x', e.x); t.setAttribute('y', e.y); t.setAttribute('text-anchor', 'middle');
      t.setAttribute('font-family', 'Public Sans'); t.setAttribute('font-weight', 700); t.setAttribute('font-size', e.size ?? 26);
      t.setAttribute('fill', e.fill ?? '#1C2430'); t.setAttribute('paint-order', 'stroke'); t.setAttribute('stroke', '#fff'); t.setAttribute('stroke-width', 5);
      t.textContent = e.texto; svg.appendChild(t);
    }
    el.appendChild(svg);
    if (filtro) { const b = svg.getBBox(), m = Math.max(b.width, b.height) * .03; svg.setAttribute('viewBox', `${b.x - m} ${b.y - m} ${b.width + 2 * m} ${b.height + 2 * m}`); }
    return svg;
  }

  function leyenda(el, escala, sinDatos = 'Sin datos') {
    el.innerHTML = escala.map(t => `<span><i style="background:${COL[t.color]}"></i>${t.texto}</span>`).join('')
      + (sinDatos ? `<span><i style="background:${COL.gris}"></i>${sinDatos}</span>` : '');
  }

  // Sparkline con ejes mínimos: serie = [{e:'E', v:..}], null = periodo sin dato (no se dibuja como cero)
  function spark(el, serie, { color = '#143F6B', dec = 0, sufijo = '', area = false } = {}) {
    const w = el.clientWidth || 260, h = el.clientHeight || 64, pl = 4, pr = 4, pt = 8, pb = 16;
    const vals = serie.map(d => d.v).filter(v => v !== null);
    const min = Math.min(...vals), max = Math.max(...vals), rng = (max - min) || 1;
    const x = i => pl + i * (w - pl - pr) / Math.max(1, serie.length - 1);
    const y = v => pt + (h - pt - pb) * (1 - (v - min) / rng);
    let d = '', pen = false;
    serie.forEach((p, i) => { if (p.v === null) { pen = false; return; } d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.v).toFixed(1); pen = true; });
    const last = serie.map((p, i) => [p, i]).filter(([p]) => p.v !== null).pop();
    el.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      <line x1="${pl}" x2="${w - pr}" y1="${h - pb}" y2="${h - pb}" stroke="#D5DAE1"/>
      <path d="${d}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${last ? `<circle cx="${x(last[1])}" cy="${y(last[0].v)}" r="4" fill="${color}"/>` : ''}
      ${serie.map((p, i) => (i === 0 || i === serie.length - 1 || serie.length <= 12) ? `<text x="${x(i)}" y="${h - 3}" font-size="10" font-family="Public Sans" fill="#5B6675" text-anchor="middle">${p.e}</text>` : '').join('')}
    </svg>`;
  }

  const unidadDe = ub => ub.startsWith('1501') ? 'LM' : ub.startsWith('15') ? 'LP' : ub.slice(0, 2);

  // Vistas de cada tablero (ESTRUCTURA-VISTAS.md v1). La pestaña activa se indica con su número.
  const VISTAS = {
    '01': ['Población con discapacidad', 'Tipos y perfiles', 'Cómo viven', 'Brecha de atención', 'Consulta territorial', 'Metodología'],
    '02': ['Situación del día', 'Amenaza a 72 h', 'Exposición', 'Emergencias, vías y salud', 'Bonos', 'Presupuesto y obras', 'Sequía sur', 'Metodología'],
    '03': ['Resumen de seguridad', 'Homicidios conciliados', 'Mapa territorial', 'Extorsión y cifra oculta', 'Otros delitos', 'Confianza y método'],
    '04': ['Resumen social', 'Cobertura por programa', 'Bonos', 'Focalización', 'Vaso de Leche', 'Ejecución presupuestal', 'Metodología'],
    '05': ['Portada PCM', 'Ficha territorial', 'Ficha técnica', 'Portada en celular'],
  };

  // Marco común: cabecera + pestañas + pie alrededor de <main class="cuerpo"> ya escrito en la página.
  // cfg = { titulo, sub, corte, actualizacion, fuente, frecuencia, tablero:'01', vista:1, territorio:['Perú'], periodo, pie:[...], estado }
  function marco(cfg) {
    const lam = document.querySelector('.lamina');
    const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
    const cab = document.createElement('header'); cab.className = 'cab';
    const base = cfg.base ?? '../_comun/';
    cab.innerHTML = `<div class="marca"><img src="${base}logo-inei.png" alt="INEI"><div class="sep"></div><div class="bandera" title="Perú"><i></i><i></i><i></i></div></div>
      <div class="titulo"><h1>${esc(cfg.titulo)}</h1><div class="sub">${esc(cfg.sub)}</div></div>
      <div class="meta"><span>Fecha de corte:</span><b>${esc(cfg.corte)}</b><span>Fecha de actualización:</span><b>${esc(cfg.actualizacion)}</b><span>Fuente:</span><b>${esc(cfg.fuente)}</b><span>Frecuencia:</span><b>${esc(cfg.frecuencia)}</b></div>`;
    lam.prepend(cab);
    if (cfg.tablero) {
      const nav = document.createElement('nav'); nav.className = 'pestanas';
      const vs = cfg.pestanas ?? VISTAS[cfg.tablero];
      nav.innerHTML = vs.map((v, i) => `<a class="${i + 1 === cfg.vista ? 'on' : ''}"><span class="num">V${i + 1}</span>${esc(v)}</a>`).join('')
        + `<span class="esp"></span><span class="terr">Territorio <span class="ruta">${(cfg.territorio ?? ['Perú']).map((t, i, a) => i === a.length - 1 ? `<b>${esc(t)}</b>` : `${esc(t)} <i>›</i>`).join(' ')}</span>`
        + (cfg.periodo ? ` Periodo <span class="ruta"><b>${esc(cfg.periodo)}</b></span>` : '') + `</span>`;
      cab.after(nav);
    } else lam.classList.add('sin-pestanas');
    const pie = document.createElement('footer'); pie.className = 'pie';
    const tag = cfg.estado === 'preliminar' ? '<span class="tag prelim">Preliminar</span>' : cfg.estado === 'maqueta' ? '<span class="tag previsto">Maqueta · datos de ejemplo</span>' : '<span class="tag real">Datos reales</span>';
    pie.innerHTML = tag + (cfg.pie ?? []).map(p => `<span>${p}</span>`).join('') + `<span class="esp"></span><span>INEI · Salas Situacionales PCM · <b>${esc(cfg.version ?? 'Maqueta v2')}</b></span>`;
    lam.append(pie);
  }

  // D · Embudo horizontal: pasos = [{t:'Objetivo', v:1000, nota:'fuente', estado:'real'|'previsto'|'convenio'}]
  // Un paso sin dato (v null) se dibuja vacío y rayado con su estado, nunca como cero.
  function embudo(el, pasos, { color = '#143F6B' } = {}) {
    const base = pasos[0].v;
    el.classList.add('embudo');
    el.innerHTML = pasos.map((p, i) => {
      const w = p.v === null ? 100 : Math.max(2, 100 * p.v / base);
      const conv = i > 0 && p.v !== null && pasos[i - 1].v ? pct(100 * p.v / pasos[i - 1].v, 0) + ' del paso anterior' : '';
      return `<div class="paso"><div class="et"><b>${p.t}</b><span>${p.nota ?? ''}</span></div>
        <div class="barra">${p.v === null ? `<div class="vacio">${p.estado === 'convenio' ? 'Sin dato · requiere convenio' : 'Previsto'}</div>` : `<i style="width:${w}%;background:${i ? COL.azul : color}"></i>`}</div>
        <div class="num">${p.v === null ? '—' : fmt(p.v)}<small>${conv}</small></div></div>`;
    }).join('');
  }

  // E · Serie de tiempo con varias fuentes: etiquetas = ['2019',...], series = [{nombre, color, datos:[v|null], guiones}]
  // redondo: true → marcas del eje en pasos redondos (1, 2, 2,5, 5 × 10^n)
  function serie(el, { etiquetas, series, dec = 0, meta = null, alto, redondo = false }) {
    const w = el.clientWidth, h = alto ?? el.clientHeight, pl = 44, pr = 26, pt = 14, pb = 28;
    const vals = series.flatMap(s => s.datos).filter(v => v !== null).concat(meta ? [meta.v] : []);
    let min = Math.min(...vals), max = Math.max(...vals); const pad = (max - min) * .12 || 1; min = Math.max(0, min - pad); max += pad;
    let ticks;
    if (redondo) {
      const bruto = (max - min) / 4, e = 10 ** Math.floor(Math.log10(bruto)), paso = [1, 2, 2.5, 5, 10].map(m => m * e).find(p => p >= bruto);
      min = Math.max(0, Math.floor(min / paso) * paso); max = Math.ceil(max / paso) * paso;
      ticks = []; for (let t = min; t <= max + paso / 2; t += paso) ticks.push(t);
    } else ticks = [0, .5, 1].map(f => min + f * (max - min));
    const x = i => pl + i * (w - pl - pr) / Math.max(1, etiquetas.length - 1);
    const y = v => pt + (h - pt - pb) * (1 - (v - min) / (max - min));
    let g = ticks.map(t => `<line x1="${pl}" x2="${w - pr}" y1="${y(t)}" y2="${y(t)}" stroke="#E8EBF0"/><text x="${pl - 6}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="#5B6675">${fmt(t, dec)}</text>`).join('');
    g += etiquetas.map((e, i) => `<text x="${x(i)}" y="${h - 8}" text-anchor="middle" font-size="11" fill="#5B6675">${e}</text>`).join('');
    if (meta) g += `<line x1="${pl}" x2="${w - pr}" y1="${y(meta.v)}" y2="${y(meta.v)}" stroke="#3BA55C" stroke-width="2" stroke-dasharray="6 4"/><text x="${w - pr}" y="${y(meta.v) - 6}" text-anchor="end" font-size="12" font-weight="700" fill="#1E6B39">${meta.t}</text>`;
    for (const s of series) {
      let d = '', pen = false;
      s.datos.forEach((v, i) => { if (v === null) { pen = false; return; } d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); pen = true; });
      g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.grueso ?? 2.5}" ${s.guiones ? 'stroke-dasharray="5 4"' : ''} stroke-linejoin="round"/>`;
      s.datos.forEach((v, i) => { if (v !== null) g += `<circle cx="${x(i)}" cy="${y(v)}" r="3" fill="${s.color}"/>`; });
    }
    el.innerHTML = `<svg width="${w}" height="${h}" font-family="Public Sans">${g}</svg>`
      + `<div class="serie-ley">${series.map(s => `<span><i style="background:${s.color}"></i>${s.nombre}</span>`).join('')}</div>`;
  }

  // Pregunta-título + frase-hallazgo (patrón CONADIS): Sala.pregunta(el, '¿…?', 'Hallazgo con <b>cifra</b>.')
  function pregunta(el, q, hallazgo) { el.classList.add('pregunta'); el.innerHTML = `<h2>${q}</h2><p>${hallazgo}</p>`; }
  // Barra dentro de la celda: Sala.barraCelda(valor, maximo, texto, color)
  const barraCelda = (v, max, txt, color = '#9CC8EA') => `<span class="bc"><span class="tr"><i style="width:${Math.max(1, 100 * v / max)}%;background:${color}"></i></span><b>${txt ?? fmt(v)}</b></span>`;

  // Supresión de celdas pequeñas (decisión del manager, 7-dic-2026): conteos de 1 a 9 en datos sensibles
  // (discapacidad, víctimas de delitos) y de 1 a 4 en el resto no se muestran ni se colorean.
  const SUPR = 5, SUPR_SENSIBLE = 10;
  const suprimido = (n, min = SUPR) => n >= 1 && n < min;
  const prevDist = (D, u, min = SUPR_SENSIBLE) => { const r = D.dist[u]; if (!r || !r[0]) return null; if (suprimido(r[1], min)) return null; return 100 * r[1] / r[0]; };

  window.Sala = { SUPR, SUPR_SENSIBLE, suprimido, prevDist, fmt, pct, clase, mapa, leyenda, spark, COL, SEQ, unidadDe, VISTAS, marco, embudo, serie, pregunta, barraCelda };
})();
