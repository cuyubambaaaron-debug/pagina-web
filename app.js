import { TRASTORNOS, TERAPIAS, REGIONES_GLOBAL } from './datos-trastornos.js';
import { VisorCerebro3D, NOMBRES_REGION } from './cerebro-3d.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Enlace inteligente hacia studio.psychesai.com (con respaldo automático mientras propaga DNS)
let STUDIO_URL = 'https://studio.psychesai.com/';
(async () => {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 2200);
  try {
    await fetch('https://studio.psychesai.com/psyapi/yo', { mode: 'no-cors', signal: ctrl.signal, cache: 'no-store' });
    clearTimeout(timer);
    STUDIO_URL = 'https://studio.psychesai.com/';
  } catch {
    clearTimeout(timer);
    STUDIO_URL = 'https://canvas.psychesai.com/consultorio';
  }
  $$('[data-studio]').forEach(a => { a.href = STUDIO_URL; });
})();

let filtroFam = 'todos';
let busqueda = '';
let visorModal = null;
let visorHome = null;

function renderCards() {
  const grid = $('#cardsGrid');
  const q = busqueda.trim().toLowerCase();
  const lista = TRASTORNOS.filter(t => {
    const okFam = filtroFam === 'todos' || t.familia === filtroFam;
    if (!okFam) return false;
    if (!q) return true;
    return (t.f + ' ' + t.nombre + ' ' + t.grupoTxt + ' ' + t.resumen).toLowerCase().includes(q);
  });

  if (!lista.length) {
    grid.innerHTML = `<div class="cbox" style="grid-column:1/-1"><h4>Sin coincidencias</h4><p>Prueba buscando por código (ej. <b>F60.3</b>, <b>F40.10</b>) o limpia el filtro.</p></div>`;
    return;
  }

  grid.innerHTML = lista.map(t => `
    <article class="dcard" data-open="${esc(t.id)}" tabindex="0" role="button" aria-label="Abrir ${esc(t.nombre)} (${esc(t.f)})">
      <div class="dcard-top">
        <span class="fcode">${esc(t.f)}</span>
        <span class="dgroup">${esc(t.grupoTxt)}</span>
      </div>
      <h3>${esc(t.nombre)}</h3>
      <p>${esc(t.resumen)}</p>
      <div class="dcard-foot">
        <span class="live-pill"><i></i>${t.aula3d ? 'Aula 3D + Simulador + Cerebro' : 'Juego 1.ª persona + Cerebro 3D'}</span>
        <span class="dcard-open">Explorar →</span>
      </div>
    </article>
  `).join('');

  $$('[data-open]', grid).forEach(card => {
    const go = () => abrirTrastorno(card.dataset.open);
    card.addEventListener('click', go);
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
}

function renderTerapias() {
  $('#terapiasGrid').innerHTML = TERAPIAS.map(t => `
    <article class="tcard">
      <small>${esc(t.sigla)}</small>
      <h3>${esc(t.nombre)}</h3>
      <p>${esc(t.enfoque)}</p>
      <p><b>Dónde destaca:</b> ${esc(t.codigos)}</p>
      <div class="tmeta">${esc(t.ejemplo)}</div>
    </article>
  `).join('');
}

/* ---------- Modal de Trastorno ---------- */
function cerrarModal() {
  const m = $('#modal');
  m.hidden = true;
  document.body.style.overflow = '';
  if (visorModal) { visorModal.destruir(); visorModal = null; }
  if (location.hash && TRASTORNOS.some(x => '#' + x.id === location.hash)) {
    history.replaceState(null, '', location.pathname + location.search);
  }
}

function abrirTrastorno(id, tabInicial = 'sim') {
  const T = TRASTORNOS.find(x => x.id === id);
  if (!T) return;
  if (visorModal) { visorModal.destruir(); visorModal = null; }

  const m = $('#modal');
  $('#mCode').textContent = T.f;
  $('#mGroup').textContent = T.grupoTxt;
  $('#mTitle').textContent = T.nombre;
  m.hidden = false;
  document.body.style.overflow = 'hidden';
  history.replaceState(null, '', '#' + T.id);

  let tab = tabInicial;
  const pintarTab = () => {
    $$('.mtab', m).forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    if (visorModal && tab !== 'cerebro') { visorModal.destruir(); visorModal = null; }
    const body = $('#mBody');

    if (tab === 'sim') {
      let idx = 0;
      let nivel = T.sim.pasos[0].nivel;
      let respondido = null;

      const dibujarPaso = () => {
        const P = T.sim.pasos[idx];
        const colBar = nivel >= 75 ? '#ef4444' : nivel >= 50 ? '#f59e0b' : '#10b981';
        body.innerHTML = `
          <div class="sim-stage">
            <div class="sim-hud">
              <span class="sh-badge">${esc(T.sim.titulo)} · Escena ${idx + 1}/${T.sim.pasos.length}</span>
              <div class="sim-meter">
                <span>${esc(T.sim.medidor)}: <b>${Math.max(10, Math.min(99, nivel))}%</b></span>
                <div class="sim-bar"><i style="width:${Math.max(10, Math.min(99, nivel))}%;background:${colBar}"></i></div>
              </div>
            </div>
            <p class="sim-scene">${esc(P.escena)}</p>
            <div class="sim-thought">
              <small>Voz automática interna</small>
              ${esc(P.pensamiento)}
            </div>
            <div class="sim-opts">
              ${P.opciones.map((o, k) => `<button class="sopt" data-opt="${k}" ${respondido !== null ? 'disabled' : ''}>${esc(o.txt)}</button>`).join('')}
            </div>
            ${respondido !== null ? `
              <div class="sim-feedback">
                <b>Qué ocurre en el ciclo clínico:</b> ${esc(P.opciones[respondido].fb)}
                <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap">
                  ${idx + 1 < T.sim.pasos.length
                    ? `<button class="sh-btn" id="simNext" style="border:0;cursor:pointer">Siguiente momento →</button>`
                    : `<button class="sh-btn" id="simToBrain" style="border:0;cursor:pointer">Ver qué ocurrió en el Cerebro 3D →</button>`}
                  <button class="bctrl" id="simReset">Probar otra respuesta</button>
                </div>
              </div>
            ` : ''}
            ${T.aula3d ? `
              <div class="sim-3d-cta">
                <div>
                  <b style="display:block;font-size:15.5px">Experiencia inmersiva 3D con audio (2 minutos)</b>
                  <span style="font-size:13.5px;color:#cbd5e1">Siéntate en el pupitre de Laura (14 años) en primera persona con sonido espacial y micrófono opcional.</span>
                </div>
                <a class="sh-btn" href="${esc(T.aula3d)}">Entrar al Aula 3D →</a>
              </div>
            ` : ''}
          </div>
          ${bloqueAdModal()}
        `;

        $$('[data-opt]', body).forEach(b => {
          b.onclick = () => {
            const k = +b.dataset.opt;
            respondido = k;
            nivel = Math.max(12, Math.min(98, P.nivel + P.opciones[k].delta));
            dibujarPaso();
          };
        });
        const nx = $('#simNext', body);
        if (nx) nx.onclick = () => { idx++; respondido = null; nivel = T.sim.pasos[idx].nivel; dibujarPaso(); };
        const rb = $('#simReset', body);
        if (rb) rb.onclick = () => { respondido = null; nivel = P.nivel; dibujarPaso(); };
        const tb = $('#simToBrain', body);
        if (tb) tb.onclick = () => { tab = 'cerebro'; pintarTab(); };
      };
      dibujarPaso();
      return;
    }

    if (tab === 'cerebro') {
      const regs = Object.keys(T.cerebro);
      let actual = regs[0];
      body.innerHTML = `
        <div class="brain-showcase" style="padding:20px">
          <div class="brain-canvas-wrap" id="modalBrainHost">
            <span class="brain-hint">Arrastra para rotar · Clic en cada núcleo</span>
            <div class="brain-controls">
              <button class="bctrl on" id="mbRayos">Vista rayos X</button>
              <button class="bctrl on" id="mbGiro">Giro auto</button>
            </div>
          </div>
          <div>
            <span class="sh-badge">Correlato neurobiológico · ${esc(T.f)}</span>
            <h3 style="margin:10px 0 6px;font-size:22px">Regiones implicadas en ${esc(T.nombre)}</h3>
            <p style="margin:0;color:#cbd5e1;font-size:14px">Toca una estructura iluminada para ver cómo participa en la experiencia clínica:</p>
            <div class="reg-chips" id="mbChips">
              ${regs.map(r => `<button class="rchip ${r === actual ? 'on' : ''}" data-reg="${r}">${esc(NOMBRES_REGION[r] || r)}</button>`).join('')}
            </div>
            <div class="reg-info" id="mbInfo">
              <b>${esc(NOMBRES_REGION[actual] || actual)}</b>
              <p>${esc(T.cerebro[actual])}</p>
            </div>
            <p style="margin:12px 0 0;font-size:12px;color:#94a3b8">Nota clínica: promedios de neuroimagen funcional; ningún estudio de imagen diagnostica por sí solo un trastorno.</p>
          </div>
        </div>
        ${bloqueAdModal()}
      `;

      const actualizarInfo = name => {
        if (!T.cerebro[name] && !REGIONES_GLOBAL[name]) return;
        actual = name;
        visorModal && visorModal.seleccionar(name);
        $$('[data-reg]', body).forEach(b => b.classList.toggle('on', b.dataset.reg === name));
        $('#mbInfo', body).innerHTML = `
          <b>${esc(NOMBRES_REGION[name] || name)}</b>
          <p>${esc(T.cerebro[name] || REGIONES_GLOBAL[name])}</p>
        `;
      };

      visorModal = new VisorCerebro3D($('#modalBrainHost', body), actualizarInfo);
      visorModal.ready.then(() => visorModal && visorModal.configurar(regs, actual));

      $$('[data-reg]', body).forEach(b => { b.onclick = () => actualizarInfo(b.dataset.reg); });
      $('#mbRayos', body).onclick = e => { e.currentTarget.classList.toggle('on', visorModal.toggleRayosX()); };
      $('#mbGiro', body).onclick = e => { e.currentTarget.classList.toggle('on', visorModal.toggleGiro()); };
      return;
    }

    // Pestaña 3: Clínica al grano (DSM-5-TR)
    body.innerHTML = `
      <div class="clin-grid">
        <div class="cbox">
          <h4>Cómo se ve por fuera</h4>
          <p>${esc(T.afuera)}</p>
        </div>
        <div class="cbox">
          <h4>Qué ocurre por dentro</h4>
          <p>${esc(T.adentro)}</p>
        </div>
        <div class="cbox" style="grid-column:1/-1">
          <h4>Criterios nucleares (${esc(T.f)} · DSM-5-TR / CIE-10)</h4>
          <ul>${T.criterios.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
        </div>
        <div class="cbox">
          <h4>Diagnóstico diferencial clave</h4>
          <p>${esc(T.diferencial)}</p>
        </div>
        <div class="cbox">
          <h4>Abordaje psicoterapéutico</h4>
          <p><b>${esc(T.terapia)}</b></p>
        </div>
      </div>
      ${bloqueAdModal()}
    `;
  };

  $$('.mtab', m).forEach(b => {
    b.onclick = () => { tab = b.dataset.tab; pintarTab(); };
  });
  pintarTab();
}

function bloqueAdModal() {
  return `
    <div class="modal-ad">
      <div>
        <b>¿Eres psicólogo? Lleva tus pacientes y evaluaciones en Psyches Studio</b>
        <span>Tests por QR con firma digital en celular, baremos automáticos, informes en Word y cobros en <b>studio.psychesai.com</b> · S/ 29/mes.</span>
      </div>
      <a class="topbar-cta" data-studio href="${esc(STUDIO_URL)}" target="_blank" rel="noopener">Abrir Studio →</a>
    </div>
  `;
}

/* ---------- Visor 3D general de la sección Fase 2 ---------- */
function iniciarCerebroFase2() {
  const host = $('#homeBrainHost');
  if (!host) return;
  const regs = Object.keys(REGIONES_GLOBAL);
  let actual = 'Amygdaloid_body';
  const chips = $('#homeBrainChips');
  const info = $('#homeBrainInfo');

  const pintar = name => {
    if (!REGIONES_GLOBAL[name]) return;
    actual = name;
    visorHome && visorHome.seleccionar(name);
    $$('[data-hreg]', chips).forEach(b => b.classList.toggle('on', b.dataset.hreg === name));
    info.innerHTML = `<b>${esc(NOMBRES_REGION[name] || name)}</b><p>${esc(REGIONES_GLOBAL[name])}</p>`;
  };

  chips.innerHTML = regs.map(r => `<button class="rchip ${r === actual ? 'on' : ''}" data-hreg="${r}">${esc(NOMBRES_REGION[r] || r)}</button>`).join('');
  $$('[data-hreg]', chips).forEach(b => { b.onclick = () => pintar(b.dataset.hreg); });
  pintar(actual);

  const io = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting || visorHome) return;
    io.disconnect();
    visorHome = new VisorCerebro3D(host, pintar);
    visorHome.ready.then(() => visorHome.configurar(regs, actual));
    $('#hbRayos').onclick = e => e.currentTarget.classList.toggle('on', visorHome.toggleRayosX());
    $('#hbGiro').onclick = e => e.currentTarget.classList.toggle('on', visorHome.toggleGiro());
  }, { rootMargin: '200px' });
  io.observe(host);
}

/* ---------- Eventos globales ---------- */
$$('.fbtn').forEach(b => {
  b.onclick = () => {
    filtroFam = b.dataset.fam;
    $$('.fbtn').forEach(x => x.classList.toggle('on', x === b));
    renderCards();
  };
});
$('#qInput').addEventListener('input', e => {
  busqueda = e.target.value;
  renderCards();
});
$('#mClose').addEventListener('click', cerrarModal);
$('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') cerrarModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) cerrarModal(); });

renderCards();
renderTerapias();
iniciarCerebroFase2();

// Abrir card directa si entra con hash (#f40-10, #f60-3...)
const h0 = location.hash.slice(1);
if (h0 && TRASTORNOS.some(x => x.id === h0)) {
  abrirTrastorno(h0);
}
