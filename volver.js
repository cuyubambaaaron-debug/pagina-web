// Botón «← Volver» en la cabecera de todas las páginas internas.
// Vuelve a la página anterior si vienes de la web; si no, sube un nivel (ficha → lista → portada).
(()=>{
  const css=`.psy-volver{display:inline-flex;align-items:center;gap:7px;flex:none;padding:10px 16px 10px 12px;border-radius:999px;background:#0f1f3d;color:#fff!important;
      font:700 14px/1 Figtree,'Bricolage Grotesque',sans-serif;text-decoration:none!important;cursor:pointer;border:0;transition:transform .2s,background .2s;white-space:nowrap}
    .psy-volver:hover{background:#0073ea;transform:translateX(-3px)}
    .psy-volver.flota{position:fixed;top:16px;left:16px;z-index:999;box-shadow:0 6px 20px rgba(15,31,61,.25)}
    @media (max-width:560px){.psy-volver{padding:10px 12px}.psy-volver span{display:none}}`;
  let saltos=0;addEventListener('hashchange',()=>saltos++);
  const deLaWeb=()=>{try{return !!document.referrer&&new URL(document.referrer).origin===location.origin;}catch(e){return false;}};
  const conFicha=()=>location.hash&&location.hash!=='#'&&location.hash!=='#/';
  const arriba=()=>{const p=location.pathname.replace(/[^/]*$/,'').replace(/\/$/,'');return p.slice(0,p.lastIndexOf('/')+1)||'/';};
  function init(){
    const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
    const a=document.createElement('a');a.className='psy-volver';a.href=arriba();a.setAttribute('aria-label','Volver');
    a.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg><span>Volver</span>';
    a.addEventListener('click',e=>{e.preventDefault();
      if((saltos>0||deLaWeb())&&history.length>1)history.back();
      else if(conFicha())location.hash='';
      else location.href=arriba();});
    const sh=document.querySelector('header.top .shell');
    if(sh)sh.prepend(a);else{a.classList.add('flota');document.body.appendChild(a);}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
