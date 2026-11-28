import { TRASTORNOS, TERAPIAS, REGIONES_GLOBAL } from './datos-trastornos.js';
import { PORTADAS } from './portadas.js';
import { VisorCerebro3D, NOMBRES_REGION } from './cerebro-3d.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CONSULTORIO_URL = 'https://consultorio.psychesai.com/';
let filtroFam = 'todos';
let busqueda = '';
let visorActivo = null;

function destruirVisor() {
  if (visorActivo) { visorActivo.destruir(); visorActivo = null; }
}

function rutaActual() {
  const h = location.hash.replace(/^#/, '');
  const T = TRASTORNOS.find(x => x.id === h);
  return T || null;
}

function irInicio(ancla = '') {
  destruirVisor();
  history.pushState(null, '', ancla ? '#' + ancla : location.pathname);
  pintarApp();
  if (ancla) {
    setTimeout(() => { const el = document.getElementById(ancla); el && el.scrollIntoView({ behavior: 'smooth' }); }, 40);
  } else {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

function irTrastorno(id) {
  destruirVisor();
  history.pushState(null, '', '#' + id);
  pintarApp();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

/* ================================================================
   VISTA 1: PORTADA PRINCIPAL (psychesai.com)
   ================================================================ */
function pintarInicio() {
  const root = $('#app');
  root.innerHTML = `
    <section class="hero">
      <div class="shell">
        <div class="hero-band">
          <div>
            <span class="kicker">Acceso libre · DSM-5-TR y códigos F (CIE-10)</span>
            <h1>Trastornos de la personalidad y psicopatología <span>explicados al grano.</span></h1>
            <p class="sub">Material abierto para psicólogos, estudiantes y personas curiosas. Cada trastorno tiene su propia página con experiencia en primera persona, cerebro 3D interactivo y criterios esenciales sin relleno.</p>
            <div class="hero-stats">
              <span class="hstat">12 fichas con código F</span>
              <span class="hstat">Página propia por trastorno</span>
              <span class="hstat">Cerebro 3D anatómico</span>
              <span class="hstat">Terapias basadas en evidencia</span>
            </div>
          </div>

          <aside class="consultorio-promo" aria-label="Consultorio Psyches AI">
            <div class="cp-top">
              <span class="cp-tag">consultorio.psychesai.com</span>
              <span class="cp-price">S/ 29 <small>/ mes</small></span>
            </div>
            <h2>¿Eres psicólogo? Lleva tu consultorio digital en Psyches AI</h2>
            <p>Pacientes, tests por QR con firma en celular, baremos automáticos e informes editables en Word.</p>
            <div class="cp-checks">
              <span>Tests listos + tus Excel</span>
              <span>Firma digital (Ley 29733)</span>
              <span>Baremos e informe Word</span>
              <span>Control de pagos y %</span>
            </div>
            <a class="btn btn-blanco" href="${CONSULTORIO_URL}" target="_blank" rel="noopener">Abrir consultorio.psychesai.com →</a>
          </aside>
        </div>
      </div>
    </section>

    <section class="shell" id="trastornos">
      <div class="toolbar">
        <label class="buscar" aria-label="Buscar por código F o nombre">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
          <input id="qInput" type="search" value="${esc(busqueda)}" placeholder="Buscar por código F o nombre (ej. F60.3, Límite, F40.10, Narcisista, Evitativo…)">
        </label>
        <div class="filtros" role="tablist">
          <button class="fbtn ${filtroFam === 'todos' ? 'on' : ''}" data-fam="todos">Todos (${TRASTORNOS.length})</button>
          <button class="fbtn ${filtroFam === 'grupoB' ? 'on' : ''}" data-fam="grupoB">Personalidad · Grupo B</button>
          <button class="fbtn ${filtroFam === 'grupoC' ? 'on' : ''}" data-fam="grupoC">Personalidad · Grupo C</button>
          <button class="fbtn ${filtroFam === 'grupoA' ? 'on' : ''}" data-fam="grupoA">Personalidad · Grupo A</button>
          <button class="fbtn ${filtroFam === 'ansiedad' ? 'on' : ''}" data-fam="ansiedad">Ansiedad y TOC</button>
        </div>
      </div>

      <div class="grid-trastornos" id="cardsGrid"></div>

      <div class="promo-strip">
        <div>
          <span class="cp-tag">CRM para psicólogos · consultorio.psychesai.com</span>
          <h3>De la teoría a tu consulta diaria, sin perder noches redactando</h3>
          <p>Envía Sacks, Machover, Familia, H.T.P., Persona bajo la Lluvia o tus propios cuestionarios por QR y obtén el borrador clínico listo para revisar y firmar.</p>
        </div>
        <div class="promo-pts">
          <span>Fichas niño, adolescente y adulto</span>
          <span>Consentimiento firmado en celular</span>
          <span>Seguimiento de cobros y comisiones</span>
          <span>Datos cifrados AES-256</span>
        </div>
        <a class="btn btn-blanco" href="${CONSULTORIO_URL}" target="_blank" rel="noopener">Probar · S/ 29/mes →</a>
      </div>
    </section>

    <section class="sec" id="terapias">
      <div class="shell">
        <div class="sec-h">
          <div>
            <span class="kicker">Intervención clínica</span>
            <h2>Terapias explicadas con claridad</h2>
          </div>
          <p>Qué entrena cada enfoque psicoterapéutico, en qué códigos F tiene mayor evidencia y cómo se aplica en consulta.</p>
        </div>
        <div class="grid-terapias">
          ${TERAPIAS.map(t => `
            <article class="terapia-card">
              <small>${esc(t.sigla)}</small>
              <h3>${esc(t.nombre)}</h3>
              <p>${esc(t.enfoque)}</p>
              <p><b>Indicación principal:</b> ${esc(t.codigos)}</p>
              <div class="tmeta">${esc(t.ejemplo)}</div>
            </article>
          `).join('')}
        </div>
      </div>
    </section>

    <section class="sec" id="cerebro-3d">
      <div class="shell">
        <div class="sec-h">
          <div>
            <span class="kicker">Modelo anatómico · Recorrido guiado en Fase 2</span>
            <h2>Explorador Cerebral 3D</h2>
          </div>
          <p>Gira el modelo y selecciona cualquier núcleo para ver su función. En la Fase 2 incorporaremos el recorrido interactivo completo por circuitos neuronales.</p>
        </div>
        <div class="cerebro-panel">
          <div class="cerebro-canvas-box" id="homeBrainHost">
            <span class="cb-hint">Arrastra para rotar 360° · Toca una estructura</span>
            <div class="cb-ctrls">
              <button class="cb-btn on" id="hbRayos">Vista rayos X</button>
              <button class="cb-btn on" id="hbGiro">Giro automático</button>
            </div>
          </div>
          <div>
            <span class="kicker">Estructuras clave</span>
            <h3 style="margin:10px 0 6px;font-size:22px;color:var(--tx2)">Selecciona una región del cerebro</h3>
            <p style="margin:0;color:var(--mut);font-size:14.5px">Explora las áreas implicadas en amenaza social, regulación emocional, apego y hábitos.</p>
            <div class="reg-chips" id="homeBrainChips"></div>
            <div class="reg-desc" id="homeBrainInfo"></div>
          </div>
        </div>
      </div>
    </section>
  `;

  pintarCards();
  $$('.fbtn', root).forEach(b => {
    b.onclick = () => {
      filtroFam = b.dataset.fam;
      $$('.fbtn', root).forEach(x => x.classList.toggle('on', x === b));
      pintarCards();
    };
  });
  $('#qInput', root).addEventListener('input', e => {
    busqueda = e.target.value;
    pintarCards();
  });

  // Montar cerebro 3D general al acercarse al scroll
  const regs = Object.keys(REGIONES_GLOBAL);
  let regSel = 'Amygdaloid_body';
  const chips = $('#homeBrainChips', root);
  const info = $('#homeBrainInfo', root);
  const setReg = name => {
    if (!REGIONES_GLOBAL[name]) return;
    regSel = name;
    visorActivo && visorActivo.seleccionar(name);
    $$('[data-hreg]', chips).forEach(b => b.classList.toggle('on', b.dataset.hreg === name));
    info.innerHTML = `<b>${esc(NOMBRES_REGION[name] || name)}</b><p>${esc(REGIONES_GLOBAL[name])}</p>`;
  };
  chips.innerHTML = regs.map(r => `<button class="rchip ${r === regSel ? 'on' : ''}" data-hreg="${r}">${esc(NOMBRES_REGION[r] || r)}</button>`).join('');
  $$('[data-hreg]', chips).forEach(b => { b.onclick = () => setReg(b.dataset.hreg); });
  setReg(regSel);

  const host = $('#homeBrainHost', root);
  const io = new IntersectionObserver(ents => {
    if (!ents[0].isIntersecting || visorActivo) return;
    io.disconnect();
    visorActivo = new VisorCerebro3D(host, setReg);
    visorActivo.ready.then(() => visorActivo && visorActivo.configurar(regs, regSel));
    $('#hbRayos', root).onclick = e => e.currentTarget.classList.toggle('on', visorActivo.toggleRayosX());
    $('#hbGiro', root).onclick = e => e.currentTarget.classList.toggle('on', visorActivo.toggleGiro());
  }, { rootMargin: '250px' });
  io.observe(host);
}

function pintarCards() {
  const grid = $('#cardsGrid');
  if (!grid) return;
  const q = busqueda.trim().toLowerCase();
  const lista = TRASTORNOS.filter(t => {
    const okFam = filtroFam === 'todos' || t.familia === filtroFam;
    if (!okFam) return false;
    if (!q) return true;
    return (t.f + ' ' + t.nombre + ' ' + t.grupoTxt + ' ' + t.resumen).toLowerCase().includes(q);
  });

  if (!lista.length) {
    grid.innerHTML = `<div class="modulo" style="grid-column:1/-1"><h3 style="margin:0 0 6px">Sin resultados</h3><p class="mut" style="margin:0">Prueba buscando otro código F (ej. F60.3, F40.10) o vuelve a «Todos».</p></div>`;
    return;
  }

  grid.innerHTML = lista.map(t => {
    const P = PORTADAS[t.id] || PORTADAS['f40-10'];
    return `
      <article class="tcard-item" data-open="${esc(t.id)}" tabindex="0" role="button" aria-label="Abrir página de ${esc(t.nombre)}">
        <div class="tcard-cover" style="--bg1:${P.bg1};--bg2:${P.bg2}">
          <span class="tcard-f">${esc(t.f)}</span>
          <span class="tcard-grp">${esc(t.grupoTxt)}</span>
          ${P.svg}
        </div>
        <div class="tcard-body">
          <h3>${esc(t.nombre)}</h3>
          <p>${esc(t.resumen)}</p>
          <div class="tcard-foot">
            <span class="${t.aula3d ? 'estado-ok' : 'estado-esq'}">${t.aula3d ? 'Animación 3D activa' : 'Esquema + Cerebro 3D'}</span>
            <span class="abrir-txt">Abrir página →</span>
          </div>
        </div>
      </article>
    `;
  }).join('');

  $$('[data-open]', grid).forEach(el => {
    const go = () => irTrastorno(el.dataset.open);
    el.onclick = go;
    el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
  });
}

/* ================================================================
   VISTA 2: PÁGINA DEDICADA DEL TRASTORNO (#f40-10, #f60-3, ...)
   ================================================================ */
function pintarPaginaTrastorno(T) {
  const root = $('#app');
  const P = PORTADAS[T.id] || PORTADAS['f40-10'];
  const regs = Object.keys(T.cerebro);
  let regSel = regs[0];

  root.innerHTML = `
    <div class="page-trastorno">
      <div class="shell">
        <div class="migas">
          <button id="btnVolver">← Todos los trastornos</button>
          <span>/</span>
          <span>${esc(T.grupoTxt)}</span>
          <span>/</span>
          <b style="color:var(--tx2)">${esc(T.f)} · ${esc(T.nombre)}</b>
        </div>

        <section class="pt-hero" style="--bg1:${P.bg1};--bg2:${P.bg2}">
          <div>
            <span class="cp-tag">${esc(T.f)} · ${esc(T.grupoTxt)}</span>
            <h1>${esc(T.nombre)}</h1>
            <p>${esc(T.resumen)}</p>
          </div>
          <div class="pt-art">${P.svg}</div>
        </section>

        <div class="pt-grid">
          <!-- MÓDULO 1: ESCENARIO DE ANIMACIÓN / EXPERIENCIA EN 1.ª PERSONA -->
          <section class="modulo">
            <div class="mod-head">
              <h2>1 · Vivirlo en primera persona</h2>
              <span class="mod-tag">${T.aula3d ? 'Animación 3D disponible' : 'Escenario interactivo'}</span>
            </div>
            <div id="simMount"></div>
            ${T.aula3d ? `
              <div class="aula-banner">
                <div>
                  <b style="display:block;font-size:15.5px">Simulación 3D inmersiva en el aula (2 min con audio)</b>
                  <span style="font-size:13.5px;opacity:.92">Siéntate en el pupitre de Laura (14 años) y vive el momento en primera persona.</span>
                </div>
                <a class="btn btn-blanco" href="${esc(T.aula3d)}">Entrar a la animación 3D →</a>
              </div>
            ` : `
              <div class="slot-anim">
                <b style="color:var(--tx2)">Espacio reservado para la animación 3D de ${esc(T.f)}:</b> el guión interactivo de arriba define la escena clave; aquí se conectará la experiencia animada en primera persona.
              </div>
            `}
          </section>

          <!-- MÓDULO 2: CEREBRO 3D ANATÓMICO -->
          <section class="modulo">
            <div class="mod-head">
              <h2>2 · Regiones cerebrales en 3D</h2>
              <span class="mod-tag">Correlato neurobiológico</span>
            </div>
            <div class="cerebro-canvas-box" id="pageBrainHost" style="height:310px">
              <span class="cb-hint">Arrastra para rotar · Toca un núcleo iluminado</span>
              <div class="cb-ctrls">
                <button class="cb-btn on" id="pbRayos">Rayos X</button>
                <button class="cb-btn on" id="pbGiro">Giro</button>
              </div>
            </div>
            <div class="reg-chips" id="pbChips">
              ${regs.map(r => `<button class="rchip ${r === regSel ? 'on' : ''}" data-preg="${r}">${esc(NOMBRES_REGION[r] || r)}</button>`).join('')}
            </div>
            <div class="reg-desc" id="pbInfo">
              <b>${esc(NOMBRES_REGION[regSel] || regSel)}</b>
              <p>${esc(T.cerebro[regSel])}</p>
            </div>
          </section>
        </div>

        <!-- MÓDULO 3: ESQUEMA CLÍNICO AL GRANO -->
        <section class="modulo" style="margin-bottom:22px">
          <div class="mod-head">
            <h2>3 · Esquema clínico esencial (${esc(T.f)} · DSM-5-TR / CIE-10)</h2>
            <span class="mod-tag">Síntesis directa</span>
          </div>
          <div class="clin-cols">
            <div class="cbox">
              <h4>Cómo se ve por fuera</h4>
              <p>${esc(T.afuera)}</p>
            </div>
            <div class="cbox">
              <h4>Qué ocurre por dentro</h4>
              <p>${esc(T.adentro)}</p>
            </div>
            <div class="cbox">
              <h4>Diagnóstico diferencial</h4>
              <p>${esc(T.diferencial)}</p>
            </div>
            <div class="cbox">
              <h4>Abordaje terapéutico</h4>
              <p><b>${esc(T.terapia)}</b></p>
            </div>
          </div>
          <div class="cbox" style="margin-top:16px">
            <h4>Criterios nucleares</h4>
            <ul>${T.criterios.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
          </div>
        </section>

        <!-- PUBLICIDAD NATIVA A CONSULTORIO.PSYCHESAI.COM -->
        <div class="promo-strip" style="margin:0">
          <div>
            <span class="cp-tag">consultorio.psychesai.com · CRM para psicólogos</span>
            <h3>¿Evalúas casos clínicos en consulta?</h3>
            <p>Organiza tus pacientes, aplica pruebas proyectivas y escalas por QR con firma digital y genera borradores en Word por S/ 29 al mes.</p>
          </div>
          <div class="promo-pts">
            <span>Fichas cifradas (Ley 29733)</span>
            <span>Baremos automatizados</span>
            <span>Control de sesiones y cobros</span>
            <span>Listo para usar hoy</span>
          </div>
          <a class="btn btn-blanco" href="${CONSULTORIO_URL}" target="_blank" rel="noopener">Ir a Consultorio →</a>
        </div>
      </div>
    </div>
  `;

  $('#btnVolver', root).onclick = () => irInicio('trastornos');

  // Simulador interactivo de la escena
  let idx = 0, nivel = T.sim.pasos[0].nivel, resp = null;
  const pintarSim = () => {
    const P0 = T.sim.pasos[idx];
    const col = nivel >= 75 ? '#e11d48' : nivel >= 50 ? '#d97706' : '#0ea568';
    const box = $('#simMount', root);
    box.innerHTML = `
      <div class="sim-box">
        <div class="sim-meter-row">
          <span>${esc(T.sim.titulo)} (${idx + 1}/${T.sim.pasos.length})</span>
          <div style="display:flex;align-items:center;gap:8px">
            <span>${esc(T.sim.medidor)}: <b>${nivel}%</b></span>
            <div class="sim-bar"><i style="width:${nivel}%;background:${col}"></i></div>
          </div>
        </div>
        <p class="sim-escena">${esc(P0.escena)}</p>
        <div class="sim-voz"><small>Pensamiento automático</small>${esc(P0.pensamiento)}</div>
        <div class="sim-opts">
          ${P0.opciones.map((o, k) => `<button class="sopt" data-opt="${k}" ${resp !== null ? 'disabled' : ''}>${esc(o.txt)}</button>`).join('')}
        </div>
        ${resp !== null ? `
          <div class="sim-fb">
            <b>Qué pasa en el ciclo clínico:</b> ${esc(P0.opciones[resp].fb)}
            <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
              ${idx + 1 < T.sim.pasos.length ? `<button class="btn btn-pri" id="sNext" style="padding:8px 14px;font-size:13.5px">Siguiente escena →</button>` : ''}
              <button class="btn btn-sec" id="sReset" style="padding:8px 14px;font-size:13.5px">Probar otra decisión</button>
            </div>
          </div>
        ` : ''}
      </div>
    `;
    $$('[data-opt]', box).forEach(b => {
      b.onclick = () => {
        resp = +b.dataset.opt;
        nivel = Math.max(12, Math.min(98, P0.nivel + P0.opciones[resp].delta));
        pintarSim();
      };
    });
    const sn = $('#sNext', box); if (sn) sn.onclick = () => { idx++; resp = null; nivel = T.sim.pasos[idx].nivel; pintarSim(); };
    const sr = $('#sReset', box); if (sr) sr.onclick = () => { resp = null; nivel = P0.nivel; pintarSim(); };
  };
  pintarSim();

  // Cerebro 3D del trastorno
  const setReg = name => {
    if (!T.cerebro[name] && !REGIONES_GLOBAL[name]) return;
    regSel = name;
    visorActivo && visorActivo.seleccionar(name);
    $$('[data-preg]', root).forEach(b => b.classList.toggle('on', b.dataset.preg === name));
    $('#pbInfo', root).innerHTML = `<b>${esc(NOMBRES_REGION[name] || name)}</b><p>${esc(T.cerebro[name] || REGIONES_GLOBAL[name])}</p>`;
  };
  visorActivo = new VisorCerebro3D($('#pageBrainHost', root), setReg);
  visorActivo.ready.then(() => visorActivo && visorActivo.configurar(regs, regSel));
  $$('[data-preg]', root).forEach(b => { b.onclick = () => setReg(b.dataset.preg); });
  $('#pbRayos', root).onclick = e => e.currentTarget.classList.toggle('on', visorActivo.toggleRayosX());
  $('#pbGiro', root).onclick = e => e.currentTarget.classList.toggle('on', visorActivo.toggleGiro());
}

function pintarApp() {
  const T = rutaActual();
  if (T) pintarPaginaTrastorno(T);
  else pintarInicio();
}

// Navegación superior
$('#brandLink').onclick = e => { e.preventDefault(); irInicio(); };
$$('[data-nav]').forEach(a => {
  a.onclick = e => { e.preventDefault(); irInicio(a.dataset.nav); };
});
window.addEventListener('hashchange', pintarApp);
window.addEventListener('popstate', pintarApp);

pintarApp();
