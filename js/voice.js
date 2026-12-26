import { clamp } from './util.js';
import { vozeirao } from './pocoes.js';
// Voz ao vivo: microfone de cada um vai direto pros outros; quem está longe fica mais baixo
export class Voice{
  constructor(){this.in=new Map;this.stream=null;this.lvl=0}
  attach(room){this.room=room;room.voice?.on((id,s)=>this.add(id,s))}
  meter(s){try{const C=this.C||=new(window.AudioContext||window.webkitAudioContext);C.resume();const a=C.createAnalyser();a.fftSize=512;const n=C.createMediaStreamSource(s);n.connect(a);return{a,n,d:new Uint8Array(512)}}catch{return null}}
  level(m){if(!m)return 0;m.a.getByteTimeDomainData(m.d);let s=0;for(const v of m.d)s+=(v-128)**2;return Math.sqrt(s/512)/128}
  add(id,s){this.del(id);const el=new Audio;el.srcObject=s;el.autoplay=true;el.playsInline=true;el.play().catch(()=>{this.need=el});this.in.set(id,{el,m:this.meter(s)})}
  del(id){const o=this.in.get(id);if(!o)return;o.el.srcObject=null;o.m?.n.disconnect();this.in.delete(id)}
  async toggle(){if(this.stream){this.off();return false}const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});if(!this.room){s.getTracks().forEach(t=>t.stop());return false}this.stream=s;this.mm=this.meter(s);this.room.voice.set(s);this.ef=1;if(this.k&&this.k!==1)this.efeito(this.k,true);s.getTracks()[0].onended=()=>{this.off();this.onend?.()};return true}
  // voz fina ou grossa enquanto a poção durar
  efeito(k,forca){this.k=k;if(!this.stream||!this.room||k===this.ef&&!forca)return;this.ef=k;this.fx?.para();this.fx=null;if(k!==1)try{const C=this.C||=new(window.AudioContext||window.webkitAudioContext);C.resume();this.fx=vozeirao(C,this.stream,k)}catch{this.fx=null}this.room.voice.set(this.fx?.stream||this.stream)}
  off(){if(!this.stream)return;this.fx?.para();this.fx=null;this.room?.voice.set(null);this.mm?.n.disconnect();this.mm=null;this.stream.getTracks().forEach(t=>t.stop());this.stream=null}
  close(){this.off();for(const k of[...this.in.keys()])this.del(k);this.room=null}
  talking(){return this.stream&&this.level(this.mm)>.02}
  hear(id,d,inn,muted){const o=this.in.get(id);if(!o)return false;o.el.muted=!!muted;o.el.volume=clamp(1.15-Math.max(0,d-2)/13,.12,1)*(inn?1:.45);if(this.need&&this.need.paused){this.need.play().then(()=>this.need=null).catch(()=>{})}return this.level(o.m)>.02}
}
