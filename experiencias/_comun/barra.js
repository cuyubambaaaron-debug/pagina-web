// Barra común de las experiencias en primera persona:
// velocidad (×1 / ×1.5 / ×2), saltar al final y salir en cualquier momento.
// Script clásico en <head>: corre antes que los módulos para poder acelerar el reloj.
(()=>{
  /* ---------- reloj con velocidad ---------- */
  const pn=performance.now.bind(performance),raf=window.requestAnimationFrame.bind(window),sto=window.setTimeout.bind(window);
  let sp=1,rb=pn(),vb=rb;
  const warp=r=>vb+(r-rb)*sp;
  window.__psyNow=pn;                       // reloj real (para medir fps)
  performance.now=()=>warp(pn());
  window.requestAnimationFrame=cb=>raf(ts=>cb(warp(ts)));
  window.setTimeout=(f,d,...a)=>sto(f,(+d||0)/sp,...a);
  const setSp=s=>{const r=pn();vb=warp(r);rb=r;sp=s;};

  /* ---------- sonido: recordar los AudioContext para poder callarlos ---------- */
  const ACs=[],AC=window.AudioContext;
  if(AC)window.AudioContext=class extends AC{constructor(...a){super(...a);ACs.push(this);}};

  /* ---------- interfaz ---------- */
  const css=`#psy-barra{position:fixed;top:12px;right:12px;z-index:99999;display:none;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end;
      font:600 12px/1 'JetBrains Mono','IBM Plex Mono',ui-monospace,monospace;letter-spacing:.02em}
    #psy-barra.on{display:flex}
    #psy-barra button,#psy-barra a{all:unset;cursor:pointer;padding:9px 12px;border-radius:999px;background:rgba(10,10,12,.62);color:#f3efe6;
      border:1px solid rgba(255,255,255,.22);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);white-space:nowrap;transition:background .2s,border-color .2s}
    #psy-barra button:hover,#psy-barra a:hover{background:rgba(10,10,12,.85);border-color:rgba(255,255,255,.5)}
    #psy-barra .vel.r{background:#ff7a1a;border-color:#ff7a1a;color:#1a0d02}
    #psy-barra .esc{flex-basis:100%;text-align:right;font-weight:400;font-size:11px;color:rgba(243,239,230,.7);text-shadow:0 1px 3px #000;display:none}
    #psy-barra.lock .esc{display:block}
    #psy-barra.fin .vel,#psy-barra.fin .salta,#psy-barra.fin .esc{display:none}
    @media (max-width:600px){#psy-barra{top:8px;right:8px}#psy-barra button,#psy-barra a{padding:8px 10px;font-size:11px}}`;
  const VEL=[1,1.5,2];

  function init(){
    const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
    const intro=document.getElementById('intro'),end=document.getElementById('end');
    const back=document.querySelector('.volver,.back-psy');
    let salida=back?back.getAttribute('href'):'/sintomas/';
    try{const r=document.referrer&&new URL(document.referrer);if(r&&r.origin===location.origin&&!r.pathname.startsWith('/experiencias/'))salida=r.pathname+r.hash;}catch(e){}

    const bar=document.createElement('div');bar.id='psy-barra';
    bar.innerHTML=`<button class="vel" type="button" title="Acelerar la experiencia">Velocidad ×1</button>
      <button class="salta" type="button">Saltar al final ⏭</button>
      <a class="sal" href="${salida}">Salir ✕</a>
      <span class="esc">Pulsa Esc para soltar el ratón</span>`;
    document.body.appendChild(bar);
    // que los clics en la barra no lleguen a la escena
    for(const ev of['mousedown','mouseup','click','pointerdown','pointerup','touchstart','touchend'])
      bar.addEventListener(ev,e=>e.stopPropagation());

    const vel=bar.querySelector('.vel');let vi=0;
    vel.addEventListener('click',()=>{vi=(vi+1)%VEL.length;setSp(VEL[vi]);vel.textContent='Velocidad ×'+String(VEL[vi]).replace('.',',');vel.classList.toggle('r',vi>0);});

    let saltado=false;
    bar.querySelector('.salta').addEventListener('click',()=>{
      saltado=true;document.exitPointerLock?.();
      const n=document.getElementById('negro');if(n)n.style.opacity=1;
      for(const id of['hint','piensa','resp'])document.getElementById(id)?.classList.remove('on');
      for(const c of ACs){try{c.suspend();}catch(e){}}
      if(end){for(const e of end.querySelectorAll('[data-salto-ocultar]'))e.style.display='none';for(const e of end.querySelectorAll('[data-salto]'))e.innerHTML=e.dataset.salto;
        end.classList.add('on');void end.offsetWidth;end.classList.add('vis');end.scrollTop=0;}
      else location.href=salida;
      upd();});
    // «R para volver a empezar» después de saltar: devolver el sonido
    addEventListener('keydown',e=>{if(saltado&&e.code==='KeyR'){saltado=false;for(const c of ACs){try{c.resume();}catch(e){}}}});

    const empezo=()=>intro?(intro.classList.contains('gone')||intro.classList.contains('out')):true;
    const termino=()=>!!end&&end.classList.contains('on');
    function upd(){bar.classList.toggle('on',empezo());bar.classList.toggle('fin',termino());bar.classList.toggle('lock',!!document.pointerLockElement);}
    const mo=new MutationObserver(upd);
    if(intro)mo.observe(intro,{attributes:true,attributeFilter:['class']});
    if(end)mo.observe(end,{attributes:true,attributeFilter:['class']});
    document.addEventListener('pointerlockchange',upd);
    upd();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
