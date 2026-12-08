// Motor común de las experiencias en primera persona de Psyches AI.
// Three.js r170 desde jsDelivr (import map en cada página).
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
export {THREE};
THREE.Cache.enabled=true;

export const V=(x,y,z)=>new THREE.Vector3(x,y,z),lerp=THREE.MathUtils.lerp,clamp=THREE.MathUtils.clamp;
export const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export const rnd=(a,b)=>lerp(a,b,Math.random());

/* ---------- render, escena, cámara, postproceso ---------- */
export function motor({exposure=1.2,fov=60,bg=0x000000,bloom=[.4,.6,.85]}={}){
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=exposure;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  document.body.prepend(renderer.domElement);
  RectAreaLightUniformsLib.init();
  const scene=new THREE.Scene();scene.background=new THREE.Color(bg);
  const cam=new THREE.PerspectiveCamera(fov,innerWidth/innerHeight,.03,200);scene.add(cam);
  const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,cam));
  const bl=new UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),...bloom);composer.addPass(bl);
  composer.addPass(new OutputPass());
  // gradación final: saturación, viñeta, visión de túnel, aberración, grano, pulso
  const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},uTime:{value:0},uSat:{value:1},uVig:{value:.4},uAb:{value:0},uPulse:{value:0},
      uTunnel:{value:0},uBright:{value:1},uTint:{value:new THREE.Color(1,1,1)},uGrain:{value:.04},uFlash:{value:0},uCon:{value:1},uRes:{value:new THREE.Vector2(innerWidth,innerHeight)}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D tDiffuse;uniform float uTime,uSat,uVig,uAb,uPulse,uTunnel,uBright,uGrain,uFlash,uCon;uniform vec3 uTint;uniform vec2 uRes;varying vec2 vUv;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    vec3 smp(vec2 uv,vec2 o){return vec3(texture2D(tDiffuse,uv+o).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-o).b);}
    void main(){vec2 d=vUv-.5;d.x*=uRes.x/uRes.y;float r=length(d);vec2 o=(vUv-.5)*uAb*.012;
      vec3 c=smp(vUv,o);
      // túnel: la periferia se emborrona hacia el centro y se apaga
      float per=smoothstep(.12,.75,r)*uTunnel;
      if(per>.001){vec3 acc=c;for(int i=1;i<9;i++){float k=float(i)/8.;acc+=smp(mix(vUv,vec2(.5),k*per*.22),o);}c=mix(c,acc/9.,clamp(per*1.6,0.,1.));c*=1.-per*.85;}
      float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat);c=mix(vec3(.42),c,uCon);
      c*=uTint*uBright;
      c*=1.-smoothstep(.3,1.05,r)*(uVig+.35*uPulse);
      c+=(h(vUv*uRes+fract(uTime*7.)*91.)-.5)*uGrain;
      c=mix(c,vec3(1.),uFlash);
      gl_FragColor=vec4(c,1.);}`});
  composer.addPass(grade);
  // resolución adaptable: si el equipo no llega a ~40 fps, bajar la resolución por pasos
  {const now=window.__psyNow||performance.now.bind(performance);let fc=0,ft=now(),pr=renderer.getPixelRatio();const r0=composer.render.bind(composer);
    composer.render=(...a)=>{r0(...a);fc++;const n=now();if(n-ft>1500){const fps=fc*1000/(n-ft);fc=0;ft=n;
      if(fps<40&&pr>.6&&!document.hidden){pr=Math.max(.6,pr-.25);renderer.setPixelRatio(pr);composer.setPixelRatio(pr);if(pr<=.85)renderer.shadowMap.type=THREE.PCFShadowMap;}}};}
  addEventListener('resize',()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);grade.uniforms.uRes.value.set(innerWidth,innerHeight);});
  return {renderer,scene,cam,composer,bloom:bl,grade,G:grade.uniforms,cv:renderer.domElement};
}

/* ---------- carga: texturas PBR y modelos de Poly Haven ---------- */
export function cargador(MODELS={}){
  const manager=new THREE.LoadingManager();const loadEl=document.getElementById('load');
  manager.onProgress=(u,l,t)=>{if(loadEl)loadEl.textContent=`${l} / ${t}`;};
  manager.setURLModifier(url=>{for(const k in MODELS){const inc=MODELS[k].inc;for(const rel in inc)if(url.endsWith('/'+rel))return inc[rel];}return url;});
  const TL=new THREE.TextureLoader(manager);TL.setCrossOrigin('anonymous');
  const PH='https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/';
  const cache={};
  function pbr(name,rep=1,{rough=true}={}){const ld=(suf,srgb)=>{const t=TL.load(`${PH}${name}/${name}_${suf}_1k.jpg`);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;};
    const o={map:ld('diff',true),normalMap:ld('nor_gl')};if(rough)o.roughnessMap=ld('rough');return o;}
  function img(url,rep){const t=TL.load(url);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep);}return t;}
  const GL=new GLTFLoader(manager);const gltfs={};
  for(const k in MODELS)GL.load(MODELS[k].url,g=>gltfs[k]=g.scene,undefined,e=>console.warn('modelo',k,e));
  const HANDS={};
  for(const s of['left','right'])GL.load(`https://cdn.jsdelivr.net/npm/@webxr-input-profiles/assets@1.0/dist/profiles/generic-hand/${s}.glb`,g=>HANDS[s]=g.scene);
  // modelo escalado a `target` metros (lado mayor en planta), apoyado en el suelo y centrado
  function prep(name,target,{by='xz'}={}){const s=gltfs[name];if(!s)return null;s.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});
    const bb=new THREE.Box3().setFromObject(s),size=bb.getSize(V(0,0,0));const k=target/(by==='y'?size.y:Math.max(size.x,size.z));s.scale.setScalar(k);
    const b2=new THREE.Box3().setFromObject(s),c=b2.getCenter(V(0,0,0));s.position.sub(V(c.x,b2.min.y,c.z));const w=new THREE.Group();w.add(s);return w;}
  return {manager,TL,pbr,img,prep,gltfs,HANDS};
}

/* ---------- manos (WebXR generic-hand, MIT) con piel y manga ---------- */
function skinNormal(){const N=256,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N),H=new Float32Array(N*N);
  for(let i=0;i<N*N;i++)H[i]=Math.random();for(let k=0;k<2;k++){const T=H.slice();for(let y=0;y<N;y++)for(let x=0;x<N;x++){let s=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)s+=T[((y+dy+N)%N)*N+(x+dx+N)%N];H[y*N+x]=s/9;}}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,dx=(H[y*N+(x+1)%N]-H[y*N+(x-1+N)%N])*6,dy=(H[((y+1)%N)*N+x]-H[((y-1+N)%N)*N+x])*6;const l=Math.hypot(dx,dy,1);
    im.data[i*4]=128+127*(-dx/l);im.data[i*4+1]=128+127*(-dy/l);im.data[i*4+2]=255/l;im.data[i*4+3]=255;}
  g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(6,6);return t;}
const FING=['thumb','index-finger','middle-finger','ring-finger','pinky-finger'];
export function manos(scene,HANDS,sleeveMat){
  const skinM=new THREE.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,roughness:.5,normalMap:skinNormal(),normalScale:new THREE.Vector2(.35,.35),
    sheen:.5,sheenColor:new THREE.Color(0xe39a7e),sheenRoughness:.55,clearcoat:.06,clearcoatRoughness:.7});
  // wristT: muñeca; fingT: hacia dónde apuntan los dedos; backT: hacia dónde mira el dorso; elbow: codo (para la manga)
  function setup(side,wristT,fingT,backT,elbow,{sleeve=.047}={}){
    const root=HANDS[side];if(!root)return null;const grp=new THREE.Group();grp.add(root);scene.add(grp);grp.updateMatrixWorld(true);
    const J=n=>root.getObjectByName(n);let mesh=null;root.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});
    mesh.material=skinM;mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
    {const g=mesh.geometry,jo=g.attributes.skinIndex,we=g.attributes.skinWeight,bones=mesh.skeleton.bones,n=jo.count,col=new Float32Array(n*3);
      const base=new THREE.Color(0xb57d5c),tip=new THREE.Color(0xc27462),c=new THREE.Color();
      for(let i=0;i<n;i++){let r=0;for(let k=0;k<4;k++){const nm=bones[jo.getComponent(i,k)]?.name||'';if(/distal|tip/.test(nm))r+=we.getComponent(i,k);else if(/intermediate/.test(nm))r+=.35*we.getComponent(i,k);}
        c.copy(base).lerp(tip,clamp(r,0,1)*.7);col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;}
      g.setAttribute('color',new THREE.BufferAttribute(col,3));}
    const wrist=J('wrist');const chains={};
    for(const f of FING){const names=f==='thumb'?['metacarpal','phalanx-proximal','phalanx-distal','tip']:['metacarpal','phalanx-proximal','phalanx-intermediate','phalanx-distal','tip'];
      const ch=names.map(n=>J(`${f}-${n}`));let par=wrist;for(const b of ch){par.attach(b);par=b;}chains[f]=ch;}
    root.updateMatrixWorld(true);
    const wp=o=>o.getWorldPosition(V(0,0,0));
    const W0=wp(wrist),F0=wp(J('middle-finger-phalanx-proximal')).sub(W0).normalize(),T0=wp(J('index-finger-phalanx-proximal')).sub(wp(J('pinky-finger-phalanx-proximal'))).normalize();
    const N0=(side==='right'?T0.clone().cross(F0):F0.clone().cross(T0)).normalize();
    const rig=[];const qp=new THREE.Quaternion();
    for(const f of FING){const ch=chains[f];for(let i=0;i<ch.length-1;i++){const b=ch[i],d=wp(ch[i+1]).sub(wp(b)).normalize();
      const ax=d.clone().cross(N0).normalize();b.parent.getWorldQuaternion(qp);ax.applyQuaternion(qp.clone().invert());
      rig.push({f,i,b,ax,q0:b.quaternion.clone()});}}
    const B0=N0.clone().negate(),S0=F0.clone().cross(B0);
    const Ft=fingT.clone().normalize(),Bt=backT.clone().sub(Ft.clone().multiplyScalar(backT.dot(Ft))).normalize(),St=Ft.clone().cross(Bt);
    const Ms=new THREE.Matrix4().makeBasis(F0,B0,S0),Mt=new THREE.Matrix4().makeBasis(Ft,Bt,St);
    grp.quaternion.setFromRotationMatrix(Mt.multiply(Ms.transpose()));
    grp.position.copy(wristT).sub(W0.clone().applyQuaternion(grp.quaternion));grp.updateMatrixWorld(true);
    const wW=wp(wrist);let tube=null;
    if(elbow&&sleeveMat){const curve=new THREE.CatmullRomCurve3([elbow,elbow.clone().lerp(wW,.5).add(V(0,.02,0)),wW.clone().sub(Ft.clone().multiplyScalar(.015))]);
      tube=new THREE.Group();const tb=new THREE.Mesh(new THREE.TubeGeometry(curve,24,sleeve,18,false),sleeveMat);tb.castShadow=tb.receiveShadow=true;tube.add(tb);
      const cuff=new THREE.Mesh(new THREE.TorusGeometry(sleeve-.003,.012,10,24),sleeveMat);cuff.position.copy(curve.getPoint(1));cuff.lookAt(cuff.position.clone().add(curve.getTangent(1)));tube.add(cuff);scene.add(tube);grp.attach(tube);}
    return {grp,rig,base:grp.position.clone(),F:Ft,B:Bt,S:St,W:wW,mesh,chains,sleeve:tube};}
  // curl: {dedo:[ángulos por falange]}
  function pose(h,curl){if(!h)return;const q=new THREE.Quaternion();
    for(const r of h.rig){const c=curl[r.f]||[0,0,0,0];q.setFromAxisAngle(r.ax,c[r.i]||0);r.b.quaternion.copy(q).multiply(r.q0);}}
  // mover mano y manga juntas
  function move(h,off){if(!h)return;h.grp.position.copy(h.base).add(off);}
  return {setup,pose,move,skinM};
}
// mano agarrando algo (barra, celular): k=fuerza
export const agarre=(k,tw=0)=>({'thumb':[.35+.3*k,.25+.35*k,.2+.4*k],'index-finger':[0,.9+.4*k+tw,1.0+.3*k,.5],'middle-finger':[0,1.0+.4*k,1.05+.3*k,.55],'ring-finger':[0,1.05+.4*k,1.05+.3*k,.55],'pinky-finger':[0,1.1+.4*k,1.0+.3*k,.55]});
export const relajada=(k=0,tw=0)=>({'thumb':[.1+.3*k,.15+.3*k,.1+.4*k],'index-finger':[0,.25+.85*k+tw,.3+1.05*k,.2+.7*k],'middle-finger':[0,.3+.85*k,.35+1.05*k,.2+.7*k],'ring-finger':[0,.33+.85*k,.4+1.05*k,.2+.7*k],'pinky-finger':[0,.37+.85*k,.45+1.05*k,.2+.7*k]});

/* ---------- mirar con el ratón (o el dedo) ---------- */
export function mirar(cv,{yaw=[-1.3,1.3],pitch=[-.9,.75],sens=.0019}={}){
  const look={yaw:0,pitch:0,dX:0,dY:0,lim:{yaw,pitch}};
  addEventListener('mousemove',e=>{if(document.pointerLockElement===cv||e.buttons){look.dX+=e.movementX;look.dY+=e.movementY;}});
  let tx0=0,ty0=0;cv.addEventListener('touchstart',e=>{tx0=e.touches[0].clientX;ty0=e.touches[0].clientY;},{passive:true});
  cv.addEventListener('touchmove',e=>{const t=e.touches[0];look.dX+=(t.clientX-tx0)*1.6;look.dY+=(t.clientY-ty0)*1.6;tx0=t.clientX;ty0=t.clientY;},{passive:true});
  look.step=()=>{look.yaw=clamp(look.yaw-look.dX*sens,look.lim.yaw[0],look.lim.yaw[1]);look.pitch=clamp(look.pitch-look.dY*sens,look.lim.pitch[0],look.lim.pitch[1]);look.dX=look.dY=0;};
  return look;
}

/* ---------- sonido ---------- */
export function audio(){
  const A={ac:null};
  A.init=()=>{if(A.ac)return A;const ac=A.ac=new AudioContext();A.M=ac.createGain();A.M.gain.value=.9;
    // el «mundo»: todo lo de afuera pasa por aquí (se puede apagar o ahogar)
    A.W=ac.createGain();A.WLP=ac.createBiquadFilter();A.WLP.type='lowpass';A.WLP.frequency.value=20000;A.W.connect(A.WLP).connect(A.M);
    A.M.connect(ac.destination);
    A.nb=A.noise(3);
    const ir=ac.createBuffer(2,ac.sampleRate*1.4,ac.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3.2);}
    A.rev=ac.createConvolver();A.rev.buffer=ir;A.revG=ac.createGain();A.revG.gain.value=.3;A.rev.connect(A.revG).connect(A.W);
    return A;};
  A.noise=sec=>{const ac=A.ac,b=ac.createBuffer(1,ac.sampleRate*sec,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b;};
  A.brown=sec=>{const ac=A.ac,b=ac.createBuffer(1,ac.sampleRate*sec,ac.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l*3.5;}return b;};
  A.tg=(p,v,c=.3)=>p.setTargetAtTime(v,A.ac.currentTime,c);
  // panner HRTF en un punto
  A.at=(pos,{ref=1.5,roll=1.2}={})=>{const p=A.ac.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=ref;p.rolloffFactor=roll;p.positionX.value=pos.x;p.positionY.value=pos.y;p.positionZ.value=pos.z;return p;};
  A.listener=cam=>{if(!A.ac)return;const l=A.ac.listener,f=V(0,0,-1).applyQuaternion(cam.quaternion),u=V(0,1,0).applyQuaternion(cam.quaternion);
    if(l.positionX){l.positionX.value=cam.position.x;l.positionY.value=cam.position.y;l.positionZ.value=cam.position.z;l.forwardX.value=f.x;l.forwardY.value=f.y;l.forwardZ.value=f.z;l.upX.value=u.x;l.upY.value=u.y;l.upZ.value=u.z;}};
  // bucle de ruido filtrado (motor, nevera, calle)
  A.loop=(buf,{type='lowpass',f=800,q=.7,gain=.1,out}={})=>{const ac=A.ac,s=ac.createBufferSource();s.buffer=buf;s.loop=true;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=ac.createGain();g.gain.value=gain;s.connect(fl).connect(g).connect(out||A.W);s.start();return {s,f:fl,g};};
  // latido: «lub-dub» grave, en el pecho (fuera del mundo: no se ahoga)
  A.beat=(v,{f=58}={})=>{const ac=A.ac,t=ac.currentTime;for(const [dt,a] of[[0,1],[.16,.62]]){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(f,t+dt);o.frequency.exponentialRampToValueAtTime(f*.65,t+dt+.12);
    g.gain.setValueAtTime(0,t+dt);g.gain.linearRampToValueAtTime(.55*v*a,t+dt+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dt+.17);o.connect(g).connect(A.M);o.start(t+dt);o.stop(t+dt+.2);}};
  // respiración por la boca o la nariz
  A.breath=(v,inh,dur)=>{const ac=A.ac,t=ac.currentTime,s=ac.createBufferSource();s.buffer=A.nb;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=inh?1400:850;f.Q.value=.7;
    const g=ac.createGain();const d=dur||(inh?.9:1.2);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.08*v,t+d*.35);g.gain.linearRampToValueAtTime(0,t+d);s.connect(f).connect(g).connect(A.M);s.start(t,Math.random()*1.5);s.stop(t+d+.05);};
  // banco de voces: un mp3 + {id:[inicio,duración]}
  A.bank=async(url,map)=>{const b=await fetch(url).then(r=>r.arrayBuffer());A.voz=await A.ac.decodeAudioData(b);A.vmap=map;};
  A.say=(id,out,{gain=1,rate=1,delay=0}={})=>{if(!A.voz||!A.vmap[id])return 0;const ac=A.ac,[s,d]=A.vmap[id],src=ac.createBufferSource();src.buffer=A.voz;src.playbackRate.value=rate;
    const g=ac.createGain();g.gain.value=gain;src.connect(g).connect(out||A.W);src.start(ac.currentTime+delay,s,d);return d/rate;};
  return A;
}

/* ---------- interfaz: pista, fundido, final ---------- */
export function ui(){
  const hint=document.getElementById('hint'),endEl=document.getElementById('end'),negro=document.getElementById('negro'),th=document.getElementById('piensa');
  return {
    hint(s){if(hint.dataset.s!==s){hint.dataset.s=s;if(s)hint.textContent=s;}hint.classList.toggle('on',!!s);},
    think(s){if(!th)return;if(th.dataset.s!==s){th.dataset.s=s;if(s)th.textContent=s;}th.classList.toggle('on',!!s);},
    negro(v){negro.style.opacity=v;},
    end(on){if(on&&!endEl.classList.contains('on')){endEl.classList.add('on');document.exitPointerLock?.();}if(!on)endEl.classList.remove('on');},
    ended:()=>endEl.classList.contains('on')};
}

// textura de lienzo
export function lienzo(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return {c,g,t};}
