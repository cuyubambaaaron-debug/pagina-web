// Anuncios que asoman (recuperados de la versión de octubre y adaptados):
// · Consultorio: «¿Eres psicólogo?» — ordenador: abajo a la izquierda; móvil: baja desde arriba como notificación.
// · GoodCall Studio: «¿Tienes un negocio?» — abajo a la derecha.
// Asoman la cabecera, vibran de vez en cuando, se abren al pasar el ratón (o con un toque) y con × quedan como burbuja.
(()=>{
  if(window.__psyAnuncios)return;window.__psyAnuncios=1;
  const css=`
.asomo{--disp:'Bricolage Grotesque',Figtree,sans-serif;--txt:Figtree,'Bricolage Grotesque',sans-serif;--mono:'JetBrains Mono',ui-monospace,monospace;
  position:fixed;bottom:22px;z-index:60;width:340px;max-width:calc(100vw - 32px);transition:transform .7s cubic-bezier(.2,1.2,.3,1),opacity .4s}
.a-studio{right:24px;--ac:#6a3cff;--ac2:#2f8cff;transform-origin:100% 100%}
.a-con{left:24px;--ac:#0073ea;--ac2:#22b8ff;transform-origin:0 100%}
.asomo[data-estado="oculto"]{transform:translateY(130%) rotate(6deg);opacity:0;pointer-events:none}
.a-con[data-estado="oculto"]{transform:translateY(130%) rotate(-6deg)}
.a-studio[data-estado="asoma"]{transform:translateY(calc(100% - 84px)) rotate(-4deg)}
.a-con[data-estado="asoma"]{transform:translateY(calc(100% - 84px)) rotate(4deg)}
.asomo[data-estado="abierto"],.asomo[data-estado="mini"]{transform:none}
.asomo-card{display:block;background:#fff;color:#0f1f3d;border-radius:24px;overflow:hidden;text-decoration:none!important;
  box-shadow:0 0 0 1px rgba(15,31,61,.06),0 24px 60px rgba(15,31,61,.28),0 0 60px color-mix(in srgb,var(--ac) 35%,transparent);transition:opacity .3s,transform .4s}
.asomo[data-estado="mini"] .asomo-card,.asomo[data-estado="mini"] .asomo-x{opacity:0;transform:translateY(40px) scale(.9);pointer-events:none}
.asomo-notif{display:flex;align-items:center;gap:12px;height:84px;padding:0 40px 0 16px;position:relative}
.asomo-logo{width:46px;height:46px;border-radius:13px;object-fit:contain;background:#fff;box-shadow:0 4px 14px rgba(30,60,160,.2);flex:none}
.asomo-txt{display:grid;gap:3px;min-width:0}
.asomo-txt small{font:600 10.5px var(--mono);letter-spacing:.06em;text-transform:uppercase;color:#6b7086}
.asomo-q{font:800 1.16rem/1.1 var(--disp);letter-spacing:-.025em;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.asomo-q.cambia{animation:a-qin .45s cubic-bezier(.2,1.4,.4,1)}
@keyframes a-qin{from{opacity:0;transform:translateY(12px) scale(.96)}}
.asomo-badge{position:absolute;top:12px;right:14px;min-width:20px;height:20px;border-radius:99px;background:#ff3b5c;color:#fff;font:700 11px/20px var(--mono);font-style:normal;text-align:center;animation:a-pulso 1.6s infinite}
@keyframes a-pulso{0%{box-shadow:0 0 0 0 rgba(255,59,92,.5)}70%{box-shadow:0 0 0 9px rgba(255,59,92,0)}100%{box-shadow:0 0 0 0 rgba(255,59,92,0)}}
.asomo-cuerpo{display:grid;grid-template-rows:1fr;transition:grid-template-rows .5s cubic-bezier(.2,.9,.3,1)}
.asomo-cuerpo>span{overflow:hidden;min-height:0;display:block}
.asomo-chat{display:flex;flex-direction:column;gap:8px;padding:14px 16px 16px;background:linear-gradient(#f4f8ff,#e8f1fe)}
.asomo-chat i{font:500 14px/1.35 var(--txt);font-style:normal;padding:10px 13px;border-radius:16px;max-width:86%}
.asomo-chat .me{align-self:flex-end;background:#0f1f3d;color:#fff;border-bottom-right-radius:5px}
.asomo-chat .her{align-self:flex-start;background:linear-gradient(135deg,var(--ac),var(--ac2));color:#fff;border-bottom-left-radius:5px}
.asomo-chat .her b{font-weight:800}
.a-studio .asomo-chat{background:#efe7dd}
.a-studio .asomo-chat .me{align-self:flex-start;background:#fff;color:#111;border-radius:16px;border-bottom-left-radius:5px}
.a-studio .asomo-chat .her{align-self:flex-end;background:#d9fdd3;color:#111;border-radius:16px;border-bottom-right-radius:5px}
.asomo-chat .typing{display:none;gap:4px;align-self:flex-start;background:#fff;padding:12px 14px}
.asomo-chat .typing s{width:7px;height:7px;border-radius:50%;background:#7a7f96;animation:a-punto 1s infinite}
.asomo-chat .typing s:nth-child(2){animation-delay:.15s}.asomo-chat .typing s:nth-child(3){animation-delay:.3s}
@keyframes a-punto{50%{transform:translateY(-4px);opacity:.4}}
.asomo.play .me{animation:a-burb .4s .15s both cubic-bezier(.2,1.4,.4,1)}
.asomo.play .typing{display:flex;animation:a-burb .3s .6s both,a-quita .2s 1.6s forwards}
.asomo.play .her{animation:a-burb .45s 1.75s both cubic-bezier(.2,1.4,.4,1)}
@keyframes a-burb{from{opacity:0;transform:translateY(10px) scale(.85)}}
@keyframes a-quita{to{opacity:0;max-height:0;padding-top:0;padding-bottom:0;margin-top:-8px}}
.asomo-pasos{display:flex;flex-wrap:wrap;gap:6px;padding:12px 16px 0;background:#f4f8ff}
.asomo-pasos i{font:600 12px/1 var(--txt);font-style:normal;padding:7px 10px;border-radius:99px;background:#fff;border:1px solid #dbe6f7;color:#33415c}
.asomo-pasos b{color:#0073ea}
.asomo.play .asomo-pasos i{animation:a-burb .35s both cubic-bezier(.2,1.4,.4,1)}
.asomo.play .asomo-pasos i:nth-child(2){animation-delay:.1s}.asomo.play .asomo-pasos i:nth-child(3){animation-delay:.2s}
.asomo-oferta{display:grid;grid-template-columns:auto 1fr;gap:2px 14px;align-items:center;padding:14px 18px;background:#0f1f3d;color:#fff;position:relative;overflow:hidden}
.asomo-oferta small{grid-column:1 / -1;font:600 10.5px var(--mono);letter-spacing:.08em;text-transform:uppercase;color:#ffc94a}
.asomo-oferta b{font:800 2.7rem/1 var(--disp);letter-spacing:-.05em;color:#ffc94a;white-space:nowrap}
.asomo-oferta b sub{font-size:.38em;letter-spacing:0;vertical-align:baseline;margin-left:3px}
.asomo-oferta span{font:500 .86rem/1.3 var(--txt);color:#d7dff0}
.asomo-oferta::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.16) 50%,transparent 60%);transform:translateX(-100%);animation:a-brillo 3.2s 1s infinite}
@keyframes a-brillo{40%,100%{transform:translateX(100%)}}
.asomo.play .asomo-oferta b{animation:a-sello .6s 2.3s both cubic-bezier(.2,1.8,.4,1)}
@keyframes a-sello{from{transform:scale(2.2) rotate(-12deg);opacity:0}}
.asomo-cta{display:flex;justify-content:space-between;align-items:center;padding:16px 18px;font:700 1.05rem var(--disp);color:#fff;background:linear-gradient(90deg,var(--ac),var(--ac2))}
.asomo-cta em{font-style:normal;font-size:1.6rem;line-height:.6;transition:transform .25s}
.asomo-card:hover .asomo-cta em{transform:translateX(5px)}
.asomo-x{position:absolute;top:-12px;width:30px;height:30px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:#0f1f3d;color:#fff;font:400 18px/1 var(--disp);cursor:pointer;opacity:0;transition:opacity .3s}
.a-studio .asomo-x{left:-12px}.a-con .asomo-x{right:-12px}
.asomo[data-estado="abierto"] .asomo-x{opacity:1}
.asomo-bur{position:absolute;bottom:0;width:62px;height:62px;border-radius:50%;padding:5px;border:0;cursor:pointer;background:conic-gradient(from 200deg,var(--ac),var(--ac2),var(--ac));
  box-shadow:0 12px 30px rgba(15,31,61,.35);opacity:0;transform:scale(.4);pointer-events:none;transition:opacity .3s,transform .5s cubic-bezier(.2,1.5,.4,1)}
.a-studio .asomo-bur{right:0}.a-con .asomo-bur{left:0}
.asomo-bur img{width:100%;height:100%;border-radius:50%;object-fit:contain;background:#fff}
.asomo-bur i{position:absolute;top:-2px;right:-2px;min-width:20px;height:20px;border-radius:99px;background:#ff3b5c;color:#fff;font:700 11px/20px var(--mono);font-style:normal}
.asomo[data-estado="mini"] .asomo-bur{opacity:1;transform:none;pointer-events:auto}
.asomo-bur.salta{animation:a-salta .9s cubic-bezier(.3,1.6,.4,1)}
@keyframes a-salta{30%{transform:translateY(-14px) rotate(-8deg)}60%{transform:translateY(0) rotate(6deg)}80%{transform:rotate(-3deg)}}
.asomo.buzz .asomo-card{animation:a-buzz .6s linear}
@keyframes a-buzz{10%,50%,90%{transform:translateX(-5px) rotate(-1.5deg)}30%,70%{transform:translateX(5px) rotate(1.5deg)}100%{transform:none}}
@media (max-height:700px){.asomo-pasos,.a-studio .asomo-chat{display:none}}
@media (max-width:760px){
  .asomo{left:12px;right:12px;width:auto;max-width:none}
  .a-studio{bottom:12px}
  .a-studio[data-estado="asoma"]{transform:translateY(calc(100% - 72px)) rotate(-1.5deg)}
  /* el consultorio baja desde arriba, como una notificación del celular */
  .a-con{top:86px;bottom:auto;transform-origin:50% 0}
  .a-con[data-estado="oculto"]{transform:translateY(-180%) rotate(2deg)}
  .a-con[data-estado="asoma"]{transform:rotate(1deg)}
  .a-con[data-estado="asoma"] .asomo-cuerpo{grid-template-rows:0fr}
  .asomo-notif{height:72px}
  .asomo-q{font-size:1.05rem}
  .asomo-oferta b{font-size:2.3rem}
  .asomo[data-estado="mini"]{width:56px;height:56px}
  .asomo[data-estado="mini"] .asomo-bur{width:56px;height:56px}
  .a-studio[data-estado="mini"]{left:auto}
  .a-con[data-estado="mini"]{top:auto;bottom:12px;right:auto}
}
@media (prefers-reduced-motion:reduce){.asomo,.asomo *{animation:none!important;transition:none!important}}`;

  const CON='https://consultorio.psychesai.com/',STU='https://studio.goodcallia.com/';
  const html=`
<aside class="asomo a-con" data-estado="oculto" aria-label="Anuncio: Psyches Consultorio">
  <a class="asomo-card" href="${CON}" target="_blank" rel="noopener">
    <span class="asomo-notif">
      <img class="asomo-logo" src="/favicon.svg" alt="">
      <span class="asomo-txt"><small>Psyches Consultorio · ahora</small><b class="asomo-q">¿Eres psicólogo?</b></span>
      <i class="asomo-badge">1</i>
    </span>
    <span class="asomo-cuerpo"><span>
      <span class="asomo-pasos"><i><b>01</b> Test por QR</i><i><b>02</b> Firma digital</i><i><b>03</b> Informe en Word</i></span>
      <span class="asomo-chat"><i class="me">Paciente: ya terminé el test.</i><i class="typing"><s></s><s></s><s></s></i><i class="her">Baremo calculado. <b>Tu informe está listo</b> para revisar y firmar.</i></span>
      <span class="asomo-oferta"><small>Deja de pasar tests a mano</small><b>S/ 29<sub>al mes</sub></b><span>Tu paciente responde en su celular y tú recibes el borrador del informe.</span></span>
      <span class="asomo-cta"><span>Probar el consultorio</span> <em>›</em></span>
    </span></span>
  </a>
  <button class="asomo-x" type="button" aria-label="Cerrar anuncio">×</button>
  <button class="asomo-bur" type="button" aria-label="Abrir anuncio del consultorio"><img src="/favicon.svg" alt=""><i>1</i></button>
</aside>
<aside class="asomo a-studio" data-estado="oculto" aria-label="Anuncio: GoodCall Studio">
  <a class="asomo-card" href="${STU}" target="_blank" rel="noopener">
    <span class="asomo-notif">
      <img class="asomo-logo" src="/assets/apps/studio.webp" alt="">
      <span class="asomo-txt"><small>GoodCall IA · Studio · ahora</small><b class="asomo-q">¿Tienes un negocio?</b></span>
      <i class="asomo-badge">1</i>
    </span>
    <span class="asomo-cuerpo"><span>
      <span class="asomo-chat"><i class="me">¿Tienen delivery?</i><i class="typing"><s></s><s></s><s></s></i><i class="her">¡Sí! En 30 min. ¿Te paso la carta?</i></span>
      <span class="asomo-oferta"><small>Superdescuento</small><b>$15</b><span>el primer mes por un bot que contesta, vende y agenda en tu WhatsApp mientras duermes</span></span>
      <span class="asomo-cta"><span>Quiero mi bot a $15</span> <em>›</em></span>
    </span></span>
  </a>
  <button class="asomo-x" type="button" aria-label="Cerrar anuncio">×</button>
  <button class="asomo-bur" type="button" aria-label="Abrir anuncio de GoodCall Studio"><img src="/assets/apps/studio.webp" alt=""><i>1</i></button>
</aside>`;
  const FRASES={
    'a-con':['¿Eres psicólogo?','¿Aún sacas baremos a mano?','Tests por QR. Informe en Word.','S/ 29 al mes. Pruébalo.'],
    'a-studio':['¿Tienes un negocio?','Automatízalo.','Superdescuento: $15 el primer mes','Un bot que vende por ti 24/7']
  };

  function init(){
    const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
    const box=document.createElement('div');box.innerHTML=html;while(box.firstElementChild)document.body.appendChild(box.firstElementChild);
    const quieto=matchMedia('(prefers-reduced-motion: reduce)').matches,raton=matchMedia('(hover:hover)').matches;
    const reinicia=(el,c)=>{el.classList.remove(c);void el.offsetWidth;el.classList.add(c);};
    const guardado=k=>{try{return sessionStorage.getItem('psy-ad-'+k);}catch(e){return null;}};
    const guarda=(k,v)=>{try{sessionStorage.setItem('psy-ad-'+k,v);}catch(e){}};
    const ads=[...document.querySelectorAll('.asomo')].map(A=>{
      const k=A.classList[1];
      const o={A,k,card:A.querySelector('.asomo-card'),q:A.querySelector('.asomo-q'),bur:A.querySelector('.asomo-bur'),qs:FRASES[k],i:0,t:null,y0:0,fuera:false};
      o.estado=e=>{A.dataset.estado=e;clearInterval(o.t);
        if(e==='asoma'){if(!quieto)o.t=setInterval(o.rotar,2600);reinicia(A,'buzz');}
        if(e==='abierto'){reinicia(A,'play');o.y0=scrollY;}};
      o.rotar=()=>{o.i=(o.i+1)%o.qs.length;o.q.textContent=o.qs[o.i];reinicia(o.q,'cambia');if(o.i===0)reinicia(A,'buzz');};
      if(raton){
        A.addEventListener('mouseenter',()=>{if(A.dataset.estado==='asoma')o.estado('abierto');});
        A.addEventListener('mouseleave',()=>{if(A.dataset.estado==='abierto')o.estado('asoma');});}
      // primer toque: abre; segundo: entra
      o.card.addEventListener('click',e=>{if(A.dataset.estado!=='abierto'){e.preventDefault();o.estado('abierto');}});
      A.querySelector('.asomo-x').addEventListener('click',()=>{o.estado('mini');guarda(k,'mini');});
      o.bur.addEventListener('click',()=>{o.estado('abierto');guarda(k,'');});
      return o;});
    const libre=o=>o.A.dataset.estado==='oculto'||o.A.dataset.estado==='asoma';
    function colocar(){for(const o of ads){
      if(o.fuera){if(libre(o))o.estado('oculto');}
      else if(o.listo&&o.A.dataset.estado==='oculto')o.estado(guardado(o.k)==='mini'?'mini':'asoma');}}
    const [C,S]=ads;
    setTimeout(()=>{C.listo=1;colocar();},1500);   // primero el consultorio
    setTimeout(()=>{S.listo=1;colocar();},4500);   // luego GoodCall
    let tick=0;
    setInterval(()=>{tick++;ads.forEach((o,k)=>{if(tick%4===k*2&&!quieto){
      if(o.A.dataset.estado==='asoma')reinicia(o.A,'buzz');
      if(o.A.dataset.estado==='mini')reinicia(o.bur,'salta');}});},2200);
    // en el celular, si abres uno y sigues bajando, vuelve a asomar
    addEventListener('scroll',()=>{for(const o of ads)if(o.A.dataset.estado==='abierto'&&!raton&&Math.abs(scrollY-o.y0)>140)o.estado('asoma');},{passive:true});
    // mientras se ve la sección del consultorio, su anuncio se retira para no repetir
    const sec=document.getElementById('consultorio');
    if(sec&&'IntersectionObserver' in window)new IntersectionObserver(es=>{C.fuera=es[0].isIntersecting;colocar();},{threshold:.15}).observe(sec);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
