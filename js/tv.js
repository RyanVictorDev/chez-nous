import * as THREE from 'three';
import { clamp, cv, tex } from './util.js';
import { IN_CLAUDE } from './net.js';
// TV do café: um player do YouTube encaixado na cena, no mesmo ponto pra sala toda
const ID=/^[\w-]{11}$/;
export function parseYT(t){t=String(t||'').trim();if(ID.test(t))return{v:t,s:0};let u;try{u=new URL(/^https?:/i.test(t)?t:'https://'+t)}catch{return null}const h=u.hostname.replace(/^(www|m|music)\./,'');let v=null;if(h==='youtu.be')v=u.pathname.split('/')[1];else if(h==='youtube.com'||h==='youtube-nocookie.com')v=u.searchParams.get('v')||u.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{11})/)?.[1];if(!ID.test(v||''))return null;
  const q=u.searchParams.get('t')||u.searchParams.get('start')||'',m=q.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);return{v,s:m?(+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0):0}}
export class TV{
  constructor({mesh,w,h,el,notify,toast}){Object.assign(this,{mesh,w,h,el,notify,toast});this.S={r:0,v:null,p:0,s:0,q:[]};this.at=0;this.vol=.8;this.big=false;this.blocked=false;this.can=!IN_CLAUDE;this.M=new THREE.Matrix4;this.A=new THREE.Matrix4;this.B=new THREE.Matrix4;
    this.card=cv(640,360,()=>{});this.cardT=tex(this.card);this.off=new THREE.MeshBasicMaterial({map:this.cardT});this.off.color.setScalar(1.15);
    // "furo" transparente: mostra o vídeo que fica atrás da cena 3D, com gente passando na frente
    this.hole=new THREE.ShaderMaterial({vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(0.);}',blending:THREE.NoBlending});mesh.material=this.off;this.draw()}
  draw(){const g=this.card.getContext('2d'),v=this.S.v;const a=g.createLinearGradient(0,0,640,360);a.addColorStop(0,'#3a1420');a.addColorStop(1,'#141a35');g.fillStyle=a;g.fillRect(0,0,640,360);g.fillStyle='rgba(255,255,255,.03)';for(let y=0;y<360;y+=4)g.fillRect(0,y,640,1);g.textAlign='center';g.fillStyle='#ffd9cc';g.shadowColor='#ff3a28';g.shadowBlur=26;g.font='92px Yellowtail, cursive';g.fillText(v?'Tocando':'Chez Nous TV',320,178);g.shadowBlur=0;g.fillStyle='#ffd596';g.font='600 27px Figtree, sans-serif';g.fillText(v?'Toque na TV pra abrir no YouTube':'Cole um link do YouTube',320,244);this.cardT.needsUpdate=true}
  rebind({mesh,w=2,h=1.125}){this.mesh=mesh;this.w=w;this.h=h;this.tam();mesh.material=this.can&&this.S.v?this.hole:this.off}
  pos(){return this.S.s+(this.S.p?(performance.now()-this.at)/1000:0)}
  apply(S,mine,at){const nv=S.v!==this.S.v||S.r!==this.S.r,same=S.v===this.S.v;this.S=S;this.at=at||performance.now();if(nv){if(!mine&&same&&this.ready&&this.cur===S.v&&Math.abs(this.player.getCurrentTime()-this.pos())>1.5)this.player.seekTo(this.pos(),true);this.localPause=false;this.draw();this.tick(true)}if(mine)this.pub();this.ui?.()}
  act(p){const cur=this.pos();this.apply({...this.S,s:this.player?.getCurrentTime&&this.ready?this.player.getCurrentTime()||cur:cur,...p,r:this.S.r+1},true)}
  pub(){this.notify({tv:{...this.S,s:Math.round(this.pos()*10)/10}});this.pubAt=performance.now()}
  play(v,s=0){this.act({v,s,p:1})}
  add(v){if(!this.S.v)return this.play(v);this.act({q:[...this.S.q,v].slice(0,12)})}
  next(){const[v,...q]=this.S.q;this.act({v:v||null,q,s:0,p:v?1:0})}
  stop(){this.act({v:null,q:[],s:0,p:0})}
  // junta o estado de todo mundo: vale a mudança mais nova; no empate, quem chegou antes
  sync(peers,ord){let b=null;for(const p of peers){const t=p.p.tv;if(p.me||!t||!Number.isInteger(t.r)||t.r<0||t.r>1e6||!(t.v===null||ID.test(t.v)))continue;if(t.r<this.S.r||t.r===this.S.r&&!(p.p.j<ord))continue;if(!b||t.r>b.t.r||t.r===b.t.r&&p.p.j<b.j)b={t,j:p.p.j}}
    this.ref=!b||b.t.r<this.S.r;if(b&&b.t!==this.seen){this.seen=b.t;const t=b.t;this.apply({r:t.r,v:t.v,p:t.p?1:0,s:clamp(+t.s||0,0,864e2),q:(Array.isArray(t.q)?t.q:[]).filter(x=>ID.test(x)).slice(0,12)},false,t._at);this.notify({tv:{...this.S}})}
    if(this.ref&&this.S.v&&this.S.p&&performance.now()-(this.pubAt||0)>5000){if(this.ready&&!this.localPause&&this.player.getPlayerState?.()===1){this.S.s=this.player.getCurrentTime();this.at=performance.now()}this.pub()}
    if(performance.now()-(this.tk||0)>1000)this.tick()}
  load(){if(this.loading)return;this.loading=true;const mk=()=>{this.player=new YT.Player(this.el.querySelector('#ytp'),{width:640,height:360,videoId:this.S.v,host:'https://www.youtube-nocookie.com',playerVars:{autoplay:1,playsinline:1,rel:0,start:Math.floor(this.pos()),origin:location.origin},events:{onReady:()=>{this.ready=true;this.cur=this.S.v;this.t0=performance.now();this.volume();this.tick(true)},onStateChange:e=>this.state(e.data),onError:()=>{this.toast('Esse vídeo não deixa tocar fora do YouTube');if(this.ref)setTimeout(()=>this.next(),1200)}}})};
    if(window.YT?.Player)return mk();window.onYouTubeIframeAPIReady=mk;const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{this.loading=false;this.toast('Não consegui carregar o YouTube')};document.head.append(s)}
  state(d){if(d===1){this.started=true;this.localPause=false;this.blocked=false;if(!this.S.p)this.player.pauseVideo()}if(d===2&&this.S.p&&this.started&&document.visibilityState==='visible')this.localPause=true;if(d===0&&this.S.v){const r=this.S.r;setTimeout(()=>{if(this.S.r===r)this.next()},this.ref?200:2500)}this.ui?.()}
  tick(force){this.tk=performance.now();const S=this.S;if(!this.can)return;const on=!!S.v;this.mesh.material=on?this.hole:this.off;this.el.style.visibility=on?'visible':'hidden';if(!on){if(this.big)this.setBig(false);if(this.ready&&this.cur){this.player.stopVideo();this.cur=null;this.started=false}return}if(!this.ready)return this.load();
    const P=this.player,want=this.pos();if(this.cur!==S.v){this.cur=S.v;this.started=false;this.t0=performance.now();P.loadVideoById({videoId:S.v,startSeconds:want});return}const st=P.getPlayerState();if(!S.p){if(st===1)P.pauseVideo();return}if(this.localPause&&!force)return;
    if(st===2||st===5||st===-1){P.playVideo();if(!this.started&&performance.now()-this.t0>5000&&!this.blocked){this.blocked=true;this.toast('Toque na TV e dê o play: seu navegador segurou o som');this.ui?.()}}
    if(st===1&&Math.abs(P.getCurrentTime()-want)>2.5&&!this.ref&&want<(P.getDuration()||1e9)-1)P.seekTo(want,true)}
  volume(k=this.k??1){this.k=k;const v=Math.round(100*this.vol*k);if(this.ready&&v!==this.lv){this.lv=v;this.player.setVolume(v)}}
  title(){return this.ready&&this.player.getVideoData?.()?.title||''}
  // telão pede vídeo em tamanho maior, senão fica borrado
  tam(){this.px=this.w>3?1280:640;this.py=this.px*9/16;const s=this.el.style;s.width=this.big?'':this.px+'px';s.height=this.big?'':this.py+'px'}
  setBig(b){this.big=b;this.tam();this.el.classList.toggle('big',b);this.el.style.transform='';document.getElementById('dim').hidden=!b;this.onBig?.(b)}
  // cola o player nos quatro cantos da tela 3D
  place(cam,show){if(this.big||!this.can||!this.S.v)return;const m=this.mesh.matrixWorld,c=new THREE.Vector3().setFromMatrixPosition(m).applyMatrix4(cam.matrixWorldInverse);show=show&&c.z<-.3;this.el.style.visibility=show?'visible':'hidden';if(!show)return;const W=innerWidth/2,H=innerHeight/2;
    this.A.set(W,0,0,W,0,-H,0,H,0,0,0,0,0,0,0,1);if(!this.px)this.tam();this.B.set(this.w/this.px,0,0,-this.w/2,0,-this.h/this.py,0,this.h/2,0,0,1,0,0,0,0,1);this.M.copy(this.A).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse).multiply(m).multiply(this.B);const e=this.M.elements.slice();e[8]=e[9]=e[11]=0;e[10]=1;const w=e[15]||1;this.el.style.transform=`matrix3d(${e.map(x=>+(x/w).toFixed(9)).join(',')})`}
}
