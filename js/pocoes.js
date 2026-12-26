import * as THREE from 'three';
import { lerp } from './util.js';
// Poções do balcão: cada uma muda o corpo (e a voz) por um tempo
export const POCOES={
 gigante:{e:'🦖',n:'Gigante',d:'Fica enorme e com vozeirão',k:2.3,v:.66,s:95},
 mini:{e:'🐜',n:'Miniatura',d:'Encolhe e fica com voz fina',k:.3,v:1.75,s:520},
 helio:{e:'🎈',n:'Gás hélio',d:'Flutua, pula alto e fala fininho',v:1.6,fl:1,s:430},
 avesso:{e:'🙃',n:'De ponta-cabeça',d:'O mundo vira, você também',ci:1,s:260},
 fantasma:{e:'👻',n:'Fantasma',d:'Quase ninguém te vê',gh:1,v:.85,s:180},
 arco:{e:'🌈',n:'Arco-íris',d:'Muda de cor sem parar',ar:1,s:340},
 cabeca:{e:'🧠',n:'Cabeção',d:'A cabeça infla e não volta',cb:1,s:220}};
export const DURA=90;
const L=k=>1-Math.exp(-k);
// chamado depois da pose normal do boneco
export function efeito(av,dt){const p=POCOES[av.poc],t=av.t;av.pk=lerp(av.pk||1,p?.k||1,L(dt*4));if(Math.abs(av.pk-1)<.002&&!p)av.pk=1;av.scale=av.base*av.pk;
  av.ci=lerp(av.ci||0,p?.ci?1:0,L(dt*5));if(av.ci>.004){av.body.rotation.z+=Math.PI*av.ci;av.body.position.y=lerp(av.body.position.y,(av.top-av.legH)+.02,av.ci)}
  av.fl=lerp(av.fl||0,p?.fl?1:0,L(dt*3));if(av.fl>.004){av.body.position.y+=av.fl*(.34+Math.sin(t*1.7)*.09);av.body.rotation.z+=Math.sin(t*1.1)*.09*av.fl}
  if(p?.cb)av.bigT=Math.max(av.bigT||0,.3);
  const q=p?.gh?'gh':p?.ar?'ar':'';if(q!==(av.pmq||'')||q&&av.pmv!==av.ver){av.pmq=q;av.pmv=av.ver;av.pm=[];av.g.traverse(m=>{if(!m.isMesh)return;if(m.userData.mo){if(m.material!==m.userData.mo)m.material.dispose?.();m.material=m.userData.mo;delete m.userData.mo}if(!q)return;m.userData.mo=m.material;const c=m.material.clone();if(q==='gh'){c.transparent=true;c.opacity*=.16;c.depthWrite=false}else c.emissiveIntensity=1;m.material=c;av.pm.push(c)})}
  if(q==='ar'){const h=(t*.35)%1;for(const c of av.pm)c.emissive?.setHSL(h,.95,.2)}
}
// deixa a voz fina ou grossa: duas leituras atrasadas que se revezam
export function vozeirao(C,stream,k){const src=C.createMediaStreamSource(stream),out=C.createMediaStreamDestination(),T=.1,n=Math.round(T*C.sampleRate),D=Math.min(.09,T*Math.abs(k-1)),sobe=k>1;const buf=f=>{const b=C.createBuffer(1,n,C.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=f(i/n);return b},rampa=buf(x=>(sobe?1-x:x)*D),jan=buf(x=>Math.sin(x*Math.PI)**2),nos=[src];
  for(const o of[0,T/2]){const dl=C.createDelay(.2),g=C.createGain(),a=C.createBufferSource(),b=C.createBufferSource();dl.delayTime.value=.005;g.gain.value=0;a.buffer=rampa;b.buffer=jan;a.loop=b.loop=true;a.connect(dl.delayTime);b.connect(g.gain);src.connect(dl).connect(g).connect(out);const t=C.currentTime+.05;a.start(t,o);b.start(t,o);nos.push(a,b)}
  return{stream:out.stream,para(){for(const q of nos){try{q.stop?.()}catch{}q.disconnect()}}}}
