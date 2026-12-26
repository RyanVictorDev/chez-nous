import * as THREE from 'three';
import { Batch, clamp, lerp, rng, GRAV } from './util.js';
import { floorY, FLOOR } from './world.js';
import { PALAVRAS, limpa, perto } from './palavras.js';
import { MUNI } from './comida.js';
// Jogos em grupo. Quem abre o jogo é o juiz: publica o estado em "jg"; os outros mandam ações em "ja".
export const JOGOS={
 corrida:{e:'🏁',n:'Corrida de motinha',d:'3 voltas, turbo na pista',min:1,junta:14},
 guerra:{e:'🍅',n:'Guerra de comida',d:'60 segundos de sujeira',min:1,junta:10},
 desenho:{e:'🎨',n:'Desenha e adivinha',d:'Chuta a palavra no chat',min:2,junta:14},
 esconde:{e:'🙈',n:'Esconde-esconde',d:'Um conta, o resto some',min:2,junta:14},
 garcom:{e:'🛎️',n:'Turno de garçom',d:'Entrega sem derrubar',min:1,junta:10},
 karaoke:{e:'🎤',n:'Karaokê',d:'Sobe no palco e leva nota',min:1,junta:0}};
const VOLTAS=3,G=8,MED=['🥇','🥈','🥉'],agora=()=>performance.now(),P=Math.PI;
export class Jogos{
  constructor(c){this.c=c;this.g=null;this.meu=null;this.vistos=new Map;this.fila=[];this.an=0;this.trava=false;this.cli=[];this.eq=0;this.col=new THREE.Group;c.scene.add(this.col);const h=c.h;this.el=c.$('jogo');this.pl=c.$('plac');this.big=c.$('big')}
  // ---------- estado ----------
  eu(){return this.c.eu()}
  nome(id){return id===this.eu()?this.c.me.name:this.c.others.get(id)?.name||this.g?.js.find(j=>j[0]===id)?.[1]||'Alguém'}
  pessoa(id){return id===this.eu()?this.c.me:this.c.others.get(id)}
  jogando(){return!!this.g&&this.g.js.some(j=>j[0]===this.eu())}
  get juiz(){return!!this.meu}
  abre(t,x={}){const c=this.c;if(this.g){c.toast('Já tem um jogo rolando');return}const J=JOGOS[t];if(!J)return;if(J.min>1&&!c.others.size){c.toast('Esse precisa de pelo menos mais uma pessoa');return}c.snd.start();this.meu={t,n:Date.now()%1e9,f:'junta',q:1,js:[[this.eu(),c.me.name,0]],x};this.fimM=agora()+J.junta*1000;c.line(null,`${c.me.name} abriu: ${J.n}.`);if(!J.junta)this.comeca();else this.pub()}
  pub(){if(!this.meu)return;const m=this.meu;m.r=Math.max(0,Math.round((this.fimM-agora())/100)/10);this.pubAt=agora();this.c.send({jg:{...m}});this.recebe(this.eu(),m)}
  fase(f,s,x){const m=this.meu;m.f=f;m.q++;if(x)Object.assign(m.x,x);this.fimM=agora()+s*1000;this.pub()}
  fecha(){this.meu=null;this.c.send({jg:null});this.sai()}
  sai(){const g=this.g;if(!g)return;this.g=null;this.limpa(g);this.hud()}
  acao(t,v){if(!this.g)return;this.fila=[...this.fila,[++this.an,this.g.n,t,v]].slice(-6);this.c.send({ja:this.fila});if(this.meu)this.julga(this.eu(),t,v)}
  // lido a cada sincronização
  sync(peers){const c=this.c,ids=new Set;let melhor=this.meu?{id:this.eu(),g:this.meu}:null;for(const p of peers){if(p.me)continue;ids.add(p.id);const g=p.p.jg;if(g&&typeof g==='object'&&Object.hasOwn(JOGOS,g.t)&&Number.isInteger(g.n)&&Array.isArray(g.js)&&p.p.j&&(!melhor||g.n<melhor.g.n))melhor={id:p.id,g}
      const a=p.p.ja,v=this.vistos.get(p.id);if(Array.isArray(a)){const m=Math.max(0,...a.map(e=>+e?.[0]||0));if(v===undefined)this.vistos.set(p.id,m);else if(m>v){this.vistos.set(p.id,m);if(this.meu)for(const e of a)if(e?.[0]>v&&e[1]===this.meu.n)this.julga(p.id,String(e[2]),e[3])}}else if(v===undefined)this.vistos.set(p.id,0)}
    if(this.meu&&melhor.id!==this.eu()){this.meu=null;c.send({jg:null});this.sai()}
    if(!melhor){if(this.g)this.sai();return}if(melhor.id!==this.eu())this.recebe(melhor.id,melhor.g);
    if(this.meu){const n=this.meu.js.length;this.meu.js=this.meu.js.filter(j=>j[0]===this.eu()||ids.has(j[0]));if(this.meu.js.length!==n)this.pub()}}
  recebe(id,m){const g=this.g;if(m===this.cru&&g?.dono===id)return;const novo=!g||g.dono!==id||g.n!==m.n;if(id!==this.eu())this.cru=m;const muda=novo||g.q!==m.q;if(novo&&g)this.sai();const js=m.js.filter(j=>Array.isArray(j)).slice(0,16).map(j=>[String(j[0]),String(j[1]).slice(0,16),+j[2]||0]);this.g={...(novo?{}:this.g),dono:id,t:m.t,n:m.n,f:m.f,q:m.q,js,x:m.x&&typeof m.x==='object'?m.x:{},fim:muda?agora()+clamp(+m.r||0,0,900)*1000:this.g.fim};if(novo){this.vis={};if(id!==this.eu()){this.c.snd.bell();if(m.f==='junta')this.c.toast(`${this.nome(id)} chamou pra jogar: ${JOGOS[m.t].n}`)}}if(muda)this.entra(novo);this.sig=''}
  resta(){return this.g?Math.max(0,(this.g.fim-agora())/1000):0}
  ponto(id,k){const j=this.meu.js.find(j=>j[0]===id);if(j)j[2]+=k}
  // ---------- regras do juiz ----------
  julga(id,t,v){const m=this.meu,X=m.x;if(!m)return;
    if(t==='entra'&&m.f==='junta'){if(!m.js.some(j=>j[0]===id)&&m.js.length<(m.t==='corrida'?8:16)){m.js.push([id,this.nome(id),0]);this.pub()}return}
    if(t==='larga'){m.js=m.js.filter(j=>j[0]!==id);return this.pub()}
    if(!m.js.some(j=>j[0]===id)&&m.t!=='karaoke')return;
    if(m.t==='guerra'&&t==='hit'&&m.f==='vai'&&v!==id){this.ponto(v,1);this.pub()}
    if(m.t==='esconde'&&t==='achei'&&m.f==='vai'&&id===X.b&&!X.a.includes(v)&&m.js.some(j=>j[0]===v)){X.a.push(v);this.ponto(id,1);if(X.a.length>=m.js.length-1)this.acaba();else this.pub()}
    if(m.t==='garcom'&&t==='entrega'&&m.f==='vai'){const o=X.o.find(o=>o[0]===v);if(!o)return;const k=clamp(Math.ceil((o[3]-(agora()-this.t0)/1000)/9),1,4);X.o=X.o.filter(q=>q!==o);X.u=[id,k,v];this.ponto(id,k);this.pub()}
    if(m.t==='desenho'&&t==='acertou'&&m.f==='desenha'&&id!==X.d&&!X.ok.includes(id)){X.ok.push(id);this.ponto(id,Math.max(4,11-X.ok.length*2));this.ponto(X.d,4);if(X.ok.length>=m.js.length-1)this.fase('revela',5);else this.pub()}
    if(m.t==='karaoke'&&t==='nota'&&m.f==='nota'&&id!==this.eu()){X.v[id]=clamp(+v||0,1,10);this.pub()}}
  comeca(){const m=this.meu,J=JOGOS[m.t],c=this.c;if(m.js.length<J.min){c.toast('Faltou gente pra começar');return this.fecha()}
    if(m.t==='corrida'){m.x={v:{}};this.fase('conta',4)}
    else if(m.t==='guerra')this.fase('conta',3.6);
    else if(m.t==='esconde'){const k=m.js[Math.random()*m.js.length|0][0];this.fase('conta',24,{b:k,a:[]})}
    else if(m.t==='garcom'){this.oid=1;this.prox=0;this.fase('conta',3.6,{o:[],u:null})}
    else if(m.t==='desenho'){const o=[...m.js.map(j=>j[0])].sort(()=>Math.random()-.5);this.ordem=m.js.length<4?[...o,...o]:o;this.usadas=new Set;this.rodada()}
    else if(m.t==='karaoke')this.fase('vai',600,{v:{}})}
  rodada(){const m=this.meu;let d;do d=this.ordem.shift();while(d&&!m.js.some(j=>j[0]===d));if(!d)return this.acaba();let w;do w=Math.random()*PALAVRAS.length|0;while(this.usadas.has(w));this.usadas.add(w);this.fase('desenha',75,{d,w,ok:[],k:this.ordem.length})}
  acaba(x){const m=this.meu;m.js.sort((a,b)=>b[2]-a[2]);this.fase('fim',m.t==='karaoke'?8:13,x)}
  rege(){const m=this.meu,t=agora(),v=this.fimM<=t;if(t-(this.pubAt||0)>4000)this.pub();
    if(m.f==='junta'&&v)return this.comeca();if(m.f==='fim'&&v)return this.fecha();
    if(m.f==='conta'&&v){this.t0=t;if(m.t==='garcom')this.prox=t;return this.fase('vai',{corrida:150,guerra:60,esconde:110,garcom:90}[m.t])}
    if(m.f==='vai'){if(m.t==='corrida'){const v0=m.js.map(j=>[j[0],j[0]===this.eu()?this.prog:this.jv?.get(j[0])]),pr=v0.filter(([,p])=>p?.[2]);if(pr.length&&!m.x.pr){m.x.pr=1;this.fimM=Math.min(this.fimM,t+22000);m.q++;this.pub()}if(v||pr.length===m.js.length){const val=p=>!p?-1:p[2]?1e6-p[2]:p[1];m.js=m.js.map(j=>{const p=v0.find(q=>q[0]===j[0])[1];return[j[0],j[1],val(p)]});m.x.v=Object.fromEntries(v0.map(([i,p])=>[i,p?.[2]||0]));return this.acaba()}}
      else if(m.t==='garcom'){const s=(t-this.t0)/1000,X=m.x;const n=X.o.length;X.o=X.o.filter(o=>o[3]>s);if(X.o.length<n){X.u=null;this.pub()}if(t>this.prox&&X.o.length<Math.min(5,2+m.js.length)&&s<80){const S=this.c.world().seats.map((q,i)=>[q,i]).filter(([q,i])=>q.in&&!q.hi&&!this.c.taken(i)&&i!==this.c.me.seat&&!X.o.some(o=>o[1]===i));if(S.length){X.o.push([this.oid++,S[Math.random()*S.length|0][1],Math.random()*6|0,s+34]);this.prox=t+2600+Math.random()*3200;this.pub()}}if(v)this.acaba()}
      else if(m.t==='karaoke'){if(v)this.fase('nota',14)}else if(v)this.acaba()}
    if(m.f==='desenha'&&v)this.fase('revela',5);if(m.f==='revela'&&v)this.rodada();
    if(m.f==='nota'){const n=Object.keys(m.x.v).length;if(v||n&&n>=this.c.others.size)this.acaba()}}
  // ---------- o que cada um vê ao mudar de fase ----------
  entra(novo){const g=this.g,c=this.c,eu=this.jogando(),me=c.me;this.trava=false;this.falta=-1;c.$('cego').hidden=true;c.$('tela').hidden=true;c.hora();
    if(g.t==='corrida'){this.pista();if(g.f==='conta'&&eu){this.prog=[g.n,0,0];const i=g.js.findIndex(j=>j[0]===this.eu());c.largada(2+i,-1.4-(i>>1)*1.8,this.pz(0)+(i%2?.85:-.85),P/2);this.trava=true}if(g.f==='vai'&&eu){this.tl=agora();c.snd.puf(2)}if(g.f==='fim'&&eu&&me.mt)c.desce(true)}
    if(g.t==='guerra'&&g.f==='vai'&&eu)c.toast('Valendo! Joga em todo mundo');
    if(g.t==='esconde'){if(g.f==='conta'&&eu){if(me.seat>=0)c.stand();if(g.x.b===this.eu()){this.trava=true;c.$('cego').hidden=false}else c.toast(`Se esconde! ${this.nome(g.x.b)} está contando`)}if(g.f==='vai'&&eu)c.toast(g.x.b===this.eu()?'Lá vou eu! Chega perto pra achar':'Fica quietinho...')}
    if(g.t==='garcom'&&g.f==='conta'){this.eq=0;if(eu)c.segura(null)}
    if(g.t==='desenho'){if(g.f==='desenha'){if(g.x.d===this.eu())c.desenha();else if(eu){this.acertei=false;c.$('tela').hidden=false}}else c.paraDesenho()}
    if(g.t==='karaoke'&&g.f==='vai'){this.palco();if(g.dono===this.eu())c.vai(.9,-5.35,0)}
    if(g.f==='fim')this.podio()}
  limpa(g){this.trava=false;this.c.$('cego').hidden=true;this.c.$('tela').hidden=true;this.big.hidden=true;for(const p of this.cli)p.p.gone();this.cli=[];for(const m of[...this.col.children]){this.col.remove(m);m.traverse?.(q=>q.geometry?.dispose())}this.gates=null;this.luz=null;if(g.t==='corrida'&&this.c.me.mt?.v>1)this.c.desce(true);if(g.t==='desenho')this.c.paraDesenho();if(g.t==='garcom')this.c.segura(null);this.prog=null;this.c.send({jv:null});this.c.hora()}
  podio(){const g=this.g,c=this.c;const L=[...g.js];let t=JOGOS[g.t].n,linhas=L.map((j,i)=>[MED[i]||`${i+1}º`,j[1],g.t==='corrida'?(g.x.v?.[j[0]]?(g.x.v[j[0]]/1000).toFixed(1).replace('.',',')+' s':'não terminou'):g.t==='garcom'?j[2]+' de gorjeta':g.t==='esconde'?'':j[2]+(j[2]===1?' ponto':' pontos')]);
    if(g.t==='esconde'){const S=g.js.filter(j=>j[0]!==g.x.b&&!g.x.a.includes(j[0]));t=S.length?'Quem se escondeu venceu!':`${this.nome(g.x.b)} achou todo mundo!`;linhas=g.js.map(j=>j[0]===g.x.b?['🔎',j[1],`achou ${g.x.a.length}`]:[g.x.a.includes(j[0])?'😵':'🏆',j[1],g.x.a.includes(j[0])?'foi achado':'não foi achado'])}
    if(g.t==='karaoke'){const v=Object.values(g.x.v||{}),n=v.length?v.reduce((a,b)=>a+b,0)/v.length:10;t=n.toFixed(1).replace('.',',');linhas=[['🎤',this.nome(g.dono),n>=9?'Estrela internacional!':n>=7?'Mandou bem demais!':n>=5?'Passou raspando':'Os vizinhos reclamaram']]}
    c.sheet(t,c.h('div',{class:'list'},...linhas.map(([m,n,p])=>c.h('div',{class:'rm'},c.h('i',{style:'font-style:normal;font-size:24px;width:34px;text-align:center'},m),c.h('span',{},c.h('b',{},n)),c.h('small',{},p)))),this.jogando()&&g.t!=='karaoke'?c.h('p',{class:'muted'},'Quer revanche? Abre os jogos de novo.'):null);
    c.festa();c.snd.fanfarra();if(L[0]?.[0]===this.eu()||g.t==='karaoke'&&g.dono===this.eu())c.emote('danca')}
  // ---------- pista ----------
  pz(a){return this.c.world().place==='marrakech'?8.9+2*Math.cos(a):8.1+2.35*Math.cos(a)}
  portao(i){const a=(i%G)/G*P*2;return[15.5*Math.sin(a),this.pz(a),a]}
  pista(){if(this.gates)return;const cor=new THREE.MeshBasicMaterial({color:'#ffd23c'}),ap=new THREE.MeshBasicMaterial({color:'#ff6a4a',transparent:true,opacity:.5});this.gates=[];const geo=new THREE.TorusGeometry(1.5,.07,8,28,P);for(let i=0;i<G;i++){const[x,z,a]=this.portao(i),m=new THREE.Mesh(geo,ap);m.position.set(x,floorY(z),z);m.rotation.y=Math.atan2(15.5*Math.cos(a),-2.35*Math.sin(a))+0;m.scale.setScalar(i?1:1.25);this.col.add(m);this.gates.push(m)}this.cor=cor;this.ap=ap;
    const b=new Batch;for(let i=-6;i<=6;i++){b.add(new THREE.ConeGeometry(.13,.42,12),'#ff7a2a',new THREE.Matrix4().makeTranslation(i*2,.23,this.pz(P/2)));b.box(.3,.03,.3,i*2,.015,this.pz(P/2),'#22252c');b.cyl(.085,.105,.09,i*2,.24,this.pz(P/2),'#fff6ea',0,0,0,12)}for(let k=0;k<2;k++)for(let i=0;i<12;i++)b.box(.24,.006,.26,-.12+k*.24,.012,this.pz(0)-1.45+i*.26,(i+k)%2?'#f7f7f2':'#15171c');this.col.add(b.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7}),{cast:false}));
    this.tur=[[8,this.pz(.55)],[-8,this.pz(P+.55)]];for(const[k,[x,z]]of this.tur.entries()){const s=new THREE.Shape;for(let i=0;i<3;i++){const o=i*.55;s.moveTo(o,-.7);s.lineTo(o+.5,0);s.lineTo(o,.7);s.lineTo(o+.22,.7);s.lineTo(o+.72,0);s.lineTo(o+.22,-.7);s.closePath()}const m=new THREE.Mesh(new THREE.ShapeGeometry(s),new THREE.MeshBasicMaterial({color:'#5af0ff',side:THREE.DoubleSide}));m.rotation.x=-P/2;if(k)m.rotation.z=P;m.position.set(x-(k?-.6:.6),.025,z);this.col.add(m)}}
  correndo(dt){const c=this.c,me=c.me,p=this.prog,v=c.VE.l[me.mt?.v];if(!p||p[2])return;const[x,z]=this.portao(p[1]+1);if(Math.hypot(me.x-x,(me.z-z)*.8)<1.95){p[1]++;c.snd.tone(p[1]%G?880:1320,.12,.07);if(p[1]>=VOLTAS*G){p[2]=Math.round(agora()-this.tl);c.festa();c.snd.fanfarra();c.toast(`Chegou! ${(p[2]/1000).toFixed(1).replace('.',',')} segundos`)}else if(p[1]%G===0)this.grita(`Volta ${p[1]/G+1}`,900);c.send({jv:[...p]})}
    if(me.mt)for(const[tx,tz]of this.tur)if(Math.hypot(me.x-tx,me.z-tz)<1.05&&agora()-(this.tb||0)>1500){this.tb=agora();me.vel=13;c.snd.whizz();c.snd.puf(2)}}
  colocacao(){const g=this.g;const d=(o,p)=>{const[x,z]=this.portao((p||0)+1);return(p||0)*20-Math.hypot(o.x-x,o.z-z)};const L=g.js.map(j=>{const o=this.pessoa(j[0]),p=j[0]===this.eu()?this.prog:this.jv?.get(j[0]);return[j[0],j[1],p?.[2]?1e6-p[2]:o?d(o,p?.[1]):-1e6,p]}).sort((a,b)=>b[2]-a[2]);return L}
  // ---------- palco do karaokê ----------
  palco(){if(this.luz)return;const b=new Batch,x=.9,z=-5.75;b.cyl(.82,.9,.09,x,FLOOR+.045,z,'#2a1a3a',0,0,0,36);b.cyl(.76,.76,.015,x,FLOOR+.095,z,'#7a3fb0',0,0,0,36);for(let i=0;i<20;i++){const a=i/20*P*2;b.ball(.025,x+Math.sin(a)*.86,FLOOR+.075,z+Math.cos(a)*.86,'#ffe9a8')}b.cyl(.012,.012,1.2,x,FLOOR+.7,z+.62,'#c9ccd2');b.cyl(.15,.17,.02,x,FLOOR+.11,z+.62,'#22252c');b.cyl(.022,.018,.13,x,FLOOR+1.33,z+.58,'#22252c',-.9);b.ball(.038,x,FLOOR+1.38,z+.52,'#b9bec7');this.col.add(b.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.3}),{cast:false}));this.luz=[];const cg=new THREE.CylinderGeometry(.06,.85,2.9,28,1,true);cg.translate(0,-1.45,0);for(const[i,q]of['#ff5ad0','#5ad0ff','#ffd23c'].entries()){const m=new THREE.Mesh(cg,new THREE.MeshBasicMaterial({color:q,transparent:true,opacity:.13,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));m.position.set(x+(i-1)*1.1,FLOOR+3.05,z+.2);this.col.add(m);this.luz.push(m)}const g=new THREE.Mesh(new THREE.IcosahedronGeometry(.2,1),new THREE.MeshStandardMaterial({color:'#fff',metalness:1,roughness:.12,flatShading:true}));g.position.set(x,FLOOR+2.75,z);this.col.add(g);this.globo=g}
  // ---------- garçom ----------
  clientes(){const c=this.c,X=this.g.x,W=c.world();if(!X.o)return;for(const o of X.o)if(!this.cli.some(k=>k.id===o[0])&&W.seats[o[1]]){const s=W.seats[o[1]],R=rng(o[0]*77+this.g.n%999),p=c.pessoa(R,'Cliente');p.seat=o[1];p.x=s.x;p.z=s.z;p.r=s.r;p.av.g.rotation.y=s.r;p.y=s.y;const m=W.T.menu[o[2]];p.nm.hidden=true;p.bub=c.h('div',{class:'bub'},'🛎️ '+(m?.[1]||''));p.tag.prepend(p.bub);this.cli.push({id:o[0],p,o,item:m?.[0]});c.snd.pop()}
    for(const k of[...this.cli])if(!X.o.some(o=>o[0]===k.id)){this.cli=this.cli.filter(q=>q!==k);const ok=X.u?.[2]===k.id;c.flut(k.p.x,k.p.y+1.1,k.p.z,ok?'🪙':'😤');if(ok&&X.u[0]===this.eu()){c.snd.bell();c.toast(`Gorjeta: ${'🪙'.repeat(X.u[1])}`)}k.p.gone()}}
  bandeja(dt){const c=this.c,me=c.me;if(!me.av.held||!this.jogando()){this.eq=0;return}const w=Math.abs(Math.atan2(Math.sin(me.r-(this.ur??me.r)),Math.cos(me.r-(this.ur??me.r))));this.ur=me.r;this.eq=clamp(this.eq+(me.sp>2.8?.5:me.sp>.1?-.03:-.45)*dt+(me.sp>.1?Math.min(w,.5)*.16:0)+(me.h>.02?1.3*dt:0),0,1.02);if(this.eq>1){this.eq=0;c.segura(null);c.emote('tapado');c.snd.splat(1.2);c.snd.puff(3800,.3,.3);c.flut(me.x,me.y+.6,me.z,'💥');c.toast('Derrubou tudo! Corre buscar outro')}}
  // ações do botão E
  perto(){const g=this.g,c=this.c,me=c.me;if(!g||!this.jogando()||g.f!=='vai')return null;if(g.t==='esconde'&&g.x.b===this.eu()){let b=null,bd=1.45;for(const j of g.js){if(j[0]===g.x.b||g.x.a.includes(j[0]))continue;const o=c.others.get(j[0]);if(!o||(o.z<0)!==(me.z<0)&&Math.abs(o.z)>.5)continue;const d=Math.hypot(o.x-me.x,o.z-me.z);if(d<bd){bd=d;b=j[0]}}if(b)return{k:'achei',i:b,label:'Achei você!',f:()=>{c.snd.bell();this.acao('achei',b)}}}
    if(g.t==='garcom'){if(me.av.held){let b=null,bd=1.35;for(const k of this.cli){const d=Math.hypot(k.p.x-me.x,k.p.z-me.z);if(d<bd){bd=d;b=k}}if(b)return{k:'entrega',i:b.id,label:'Entregar',f:()=>{if(b.item!==me.av.held){c.toast('Não foi isso que pedi!');b.p.av.emote('triste');return}b.p.av.emote('palmas');c.segura(null);this.acao('entrega',b.id)}}}if(me.z<-3.9&&me.z>-5.3&&me.x<-.4&&me.x>-5.2)return{k:'balcao',label:'Pegar pedido',f:()=>{const q=new Set(this.cli.map(k=>k.item));c.sheet('Qual pedido?',c.h('div',{class:'zo'},...c.world().T.menu.map((m,i)=>c.h('button',{'aria-pressed':String(q.has(m[0])),on:{click:()=>{c.$('sheet').hidden=true;c.segura(m[0]);this.eq=0;c.snd.cup()}}},c.h('span',{},m[1],c.tecla(i+1))))))}}}return null}
  // chute no chat: devolve true se a mensagem não deve ir pra sala
  chat(t){const g=this.g;if(!g||g.t!=='desenho'||g.f!=='desenha'||!this.jogando())return false;const w=limpa(PALAVRAS[g.x.w]),p=limpa(t);if(g.x.d===this.eu()){if(p.includes(w)){this.c.toast('Sem entregar a palavra!');return true}return false}if(p===w){if(!this.acertei){this.acertei=true;this.acao('acertou');this.c.snd.fanfarra();this.grita('ACERTOU!',1300)}return true}if(this.acertei&&p.includes(w))return true;if(perto(p,w)){this.c.toast('Quase! Tá pertinho');this.c.snd.pop()}return false}
  esconde(o){const g=this.g;return!!g&&g.t==='esconde'&&(g.f==='conta'||g.f==='vai')&&o!==this.c.me&&!g.x.a?.some(id=>this.c.others.get(id)===o)&&this.c.others.get(g.x.b)!==o}
  canta(id){const g=this.g;return!!g&&g.t==='karaoke'&&g.f==='vai'&&g.dono===id}
  grita(t,ms=850){const b=this.big;b.hidden=false;b.textContent=t;b.style.fontSize=t.length>3?'min(17vw,110px)':'';b.style.animation='none';void b.offsetWidth;b.style.animation='';clearTimeout(this.bt);this.bt=setTimeout(()=>b.hidden=true,ms)}
  // ---------- quadro a quadro ----------
  update(dt,T){if(this.meu)this.rege();const g=this.g,c=this.c;if(!g)return;const s=Math.ceil(this.resta()),eu=this.jogando();
    if((g.f==='conta'||g.f==='vai'&&s<=5||g.f==='desenha'&&s<=5)&&s!==this.falta&&s>0&&s<=(g.f==='conta'&&g.t!=='esconde'?3:5)&&eu){this.grita(String(s));c.snd.tone(660,.1,.08)}if(g.f==='vai'&&this.falta===-1&&eu&&['corrida','guerra','garcom'].includes(g.t)){this.grita('JÁ!');c.snd.tone(1320,.3,.09)}this.falta=s;
    if(g.t==='esconde'&&!c.$('cego').hidden)c.$('cego').lastElementChild.textContent=s;
    if(g.t==='corrida'&&this.gates){const nx=((this.prog?.[1]||0)+1)%G;this.gates.forEach((m,i)=>{const on=eu&&g.f==='vai'&&i===nx&&!this.prog?.[2];m.material=on?this.cor:this.ap;const k=(i?1:1.25)*(on?1+Math.sin(T*7)*.05:1);m.scale.setScalar(k)});if(g.f==='vai'&&eu)this.correndo(dt)}
    if(g.t==='garcom'&&g.f!=='junta'){this.clientes();for(const k of this.cli)k.p.place(dt);if(g.f==='vai')this.bandeja(dt)}
    if(g.t==='esconde'&&g.f==='vai'&&eu){const b=c.others.get(g.x.b);if(b&&g.x.b!==this.eu()&&!g.x.a.includes(this.eu())){const d=Math.hypot(b.x-c.me.x,b.z-c.me.z),q=d<7?.42+d*.13:99;if((this.bat=(this.bat||0)+dt)>q){this.bat=0;c.snd.tone(62,.16,.32*(1.15-d/8));c.snd.tone(54,.18,.24*(1.15-d/8),'sine',.17)}}if(g.x.b===this.eu()&&s%14===0&&this.ps!==s){this.ps=s;for(const j of g.js){const o=c.others.get(j[0]);if(!o||g.x.a.includes(j[0]))continue;const d=Math.hypot(o.x-c.me.x,o.z-c.me.z);setTimeout(()=>c.snd.puff(5200,.28,clamp(.3-d*.014,.02,.3),2),Math.random()*900)}}}
    if(this.luz){this.luz.forEach((m,i)=>{m.rotation.z=Math.sin(T*(.9+i*.3)+i*2)*.34-(i-1)*.3;m.rotation.x=Math.sin(T*.7+i)*.18;m.material.opacity=g.f==='vai'?.15+Math.sin(T*4+i*2)*.05:.05});this.globo.rotation.y=T*1.2}
    if(g.t==='desenho'&&g.f==='desenha'&&!c.$('tela').hidden&&(this.tt=(this.tt||0)+dt)>.15){this.tt=0;const q=c.$('tela').querySelector('canvas');q.getContext('2d').drawImage(c.world().mural.c,0,0,q.width,q.height)}
    if((this.ht=(this.ht||0)+dt)>.16){this.ht=0;this.hud()}}
  hud(){const g=this.g,c=this.c,h=c.h,E=this.el;if(!g){E.hidden=this.pl.hidden=true;this.sig='';return}E.hidden=false;const eu=this.jogando(),s=Math.ceil(this.resta()),J=JOGOS[g.t],rel=`${s/60|0}:${String(s%60).padStart(2,'0')}`;let t=J.n,d='',bt=[];
    if(g.f==='junta'){d=`${g.js.length} ${g.js.length===1?'pessoa':'pessoas'} · começa em ${s}`;if(!eu)bt.push(['Entrar',()=>this.acao('entra')]);else if(this.meu&&g.js.length>=J.min)bt.push(['Começar já',()=>this.comeca()])}
    else if(g.f==='fim')d='Fim de jogo';
    else if(g.t==='corrida'){const L=this.colocacao(),i=L.findIndex(l=>l[0]===this.eu());if(g.f==='conta')d='Prepara...';else if(eu&&i>=0){const p=this.prog;d=p?.[2]?`Você chegou em ${i+1}º`:`Volta ${Math.min(VOLTAS,(p?.[1]/G|0)+1)}/${VOLTAS} · ${i+1}º lugar`}else d=`${L[0]?.[1]||''} na frente`}
    else if(g.t==='guerra')d=g.f==='conta'?'Escolhe a munição':rel;
    else if(g.t==='esconde')d=g.f==='conta'?`Se escondendo · ${s}`:`Faltam ${g.js.length-1-g.x.a.length} · ${rel}`;
    else if(g.t==='garcom')d=g.f==='conta'?'O turno já vai abrir':rel;
    else if(g.t==='desenho'){const w=PALAVRAS[g.x.w]||'',meu=g.x.d===this.eu();if(g.f==='revela')t='Era: '+w;else if(meu){t='Desenha: '+w;if(!c.desenhando())bt.push(['Voltar pro mural',()=>c.desenha(true)])}else t=(this.acertei||!eu?eu?w:`${this.nome(g.x.d)} está desenhando`:w.replace(/[^\s-]/g,'_').split('').join(' '));d=g.f==='revela'?`${g.x.ok.length} acertaram`:rel+(meu?` · ${g.x.ok.length} acertaram`:this.acertei?' · Boa!':' · chuta no chat')}
    else if(g.t==='karaoke'){const meu=g.dono===this.eu();if(g.f==='vai'){t=meu?'O palco é seu':`${this.nome(g.dono)} no palco`;d=meu?'Liga o microfone e canta':'Manda um emoji de apoio';if(meu)bt.push(['Terminar',()=>this.fase('nota',c.others.size?14:.5)])}else{d=meu?'Os jurados estão decidindo...':'Dá sua nota';if(!meu&&!this.vis.nota)for(const n of[4,6,8,9,10])bt.push([String(n),()=>{this.vis.nota=1;this.acao('nota',n)}])}}
    if(eu&&g.f!=='fim'&&g.t!=='karaoke'&&(g.f!=='junta'||!this.meu))bt.push([this.meu?'Encerrar':'Sair',()=>{if(this.meu)this.fecha();else{this.acao('larga');this.limpa(this.g)}},1]);
    const sig=[g.n,g.f,t,bt.map(b=>b[0])].join('|');if(sig!==this.sig){this.sig=sig;E.replaceChildren(h('div',{},h('b',{},J.e+' '+t),h('small',{},d)),...bt.map(([n,f,x])=>h('button',{class:'chip'+(x?'':' pri'),on:{click:()=>{c.snd.click();f();this.sig=''}}},n)));E.classList.toggle('gr',bt.length>3)}else E.querySelector('small').textContent=d;
    const B=g.t==='garcom'&&g.f==='vai'&&c.me.av.held;let L=null;if(['guerra','garcom','desenho'].includes(g.t)&&g.f!=='junta'&&g.f!=='fim')L=[...g.js].sort((a,b)=>b[2]-a[2]).slice(0,5).map(j=>[j[1],j[2],j[0]===this.eu(),g.t==='desenho'&&g.x.ok?.includes(j[0])]);else if(g.t==='corrida'&&g.f==='vai')L=this.colocacao().slice(0,5).map((l,i)=>[l[1],`${i+1}º`,l[0]===this.eu()]);this.pl.hidden=!L;if(L){const ls=JSON.stringify([L,!!B]);if(ls!==this.ls){this.ls=ls;this.pl.replaceChildren(...L.map(([n,p,m,ok])=>h('div',{class:m?'eu':''},h('span',{},(ok?'✅ ':'')+n),h('b',{},p))),B?h('div',{class:'eq'},h('small',{},'Bandeja'),h('i',{})):'')}const q=this.pl.querySelector('.eq i');if(q){q.style.setProperty('--e',this.eq);q.classList.toggle('ru',this.eq>.6)}}}
}
// ---------- bola de praia ----------
export class Bola{
  constructor(c){this.c=c;const g=new THREE.IcosahedronGeometry(.17,4),n=g.attributes.position.count,k=new Float32Array(n*3),p=g.attributes.position,v=new THREE.Vector3,W=['#f7f4ec','#e2574c','#f7f4ec','#f0b429','#f7f4ec','#2b8f9b'].map(x=>new THREE.Color(x));for(let i=0;i<n;i++){v.fromBufferAttribute(p,i).normalize();const q=Math.abs(v.y)>.93?W[0]:W[((Math.atan2(v.z,v.x)/P/2+.5)*6|0)%6];k.set([q.r,q.g,q.b],i*3)}g.setAttribute('color',new THREE.BufferAttribute(k,3));this.m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35}));this.m.visible=false;c.scene.add(this.m);this.sb=new THREE.Mesh(c.blobG,c.blobT);this.sb.visible=false;c.scene.add(this.sb);this.zera()}
  zera(){this.lug=null;this.b={x:0,y:3,z:0,vx:0,vy:0,vz:0};this.n=0;this.a=0;this.bb=0;this.d=null;this.tq=0;this.gol=0;this.novo=true}
  centro(){const f=this.c.world().campo;return[(f[0]+f[1])/2,(f[2]+f[3])/2]}
  manda(){const b=this.b,r=v=>Math.round(v*100)/100;this.d=this.c.eu();this.c.send({bl:[this.n,r(b.x),r(b.y),r(b.z),r(b.vx),r(b.vy),r(b.vz),this.a,this.bb,this.c.world().place]})}
  sync(peers){const f=this.c.world().campo;if(!f)return;for(const p of peers){const d=p.p.bl;if(p.me||!Array.isArray(d)||d[9]!==this.c.world().place||!Number.isInteger(d[0])||d[0]>1e8||!(d[0]>this.n||d[0]===this.n&&this.d&&p.id<this.d&&this.d===this.c.eu()))continue;const N=(v,m)=>clamp(+v||0,-m,m);this.n=d[0];this.d=p.id;Object.assign(this.b,{x:N(d[1],30),y:N(d[2],20),z:N(d[3],30),vx:N(d[4],20),vy:N(d[5],20),vz:N(d[6],20)});if(d[7]!==this.a||d[8]!==this.bb){const foi=d[7]+d[8]>this.a+this.bb&&!this.novo;this.a=d[7]|0;this.bb=d[8]|0;if(foi)this.festa()}this.novo=false}}
  festa(){const c=this.c;this.gol=agora()+1900;if(this.dentro(4)){c.J.grita('GOOOL!',1700);c.festa();c.snd.torcida()}}
  dentro(k=0){const f=this.c.world().campo,m=this.c.me;return!!f&&m.x>f[0]-k&&m.x<f[1]+k&&m.z>f[2]-k&&m.z<f[3]+k}
  chuta(o,f){const b=this.b,me=this.c.me,dx=b.x-me.x,dz=b.z-me.z,d=Math.hypot(dx,dz)||1,hx=Math.sin(me.r),hz=Math.cos(me.r);let vx=dx/d*.55+hx*.75,vz=dz/d*.55+hz*.75;const q=Math.hypot(vx,vz)||1,s=(f?10.5:2.4+me.sp*1.35)*clamp(me.av.scale,.55,1.6);b.vx=vx/q*s;b.vz=vz/q*s;b.vy=f?3.6*clamp(me.av.scale,.6,1.4):.9+me.sp*.2;b.y=Math.max(b.y,.2);this.n++;this.tq=agora();this.manda();this.c.snd.puff(f?220:420,.09,f?.5:.22,.8);if(f)me.av.emote('empurra1')}
  perto(){const me=this.c.me;if(!this.m.visible||me.seat>=0||me.mt)return null;return Math.hypot(this.b.x-me.x,this.b.z-me.z)<1.05*clamp(me.av.scale,.8,1.6)&&this.b.y<1.5?{k:'chuta',label:'Chutar',f:()=>this.chuta(me,true)}:null}
  update(dt,T){const f=this.c.world().campo,c=this.c;let b=this.b;this.m.visible=this.sb.visible=!!f;const el=c.$('gols');if(!f){el.hidden=true;return}if(this.lug!==c.world().place){this.zera();this.lug=c.world().place;b=this.b;const[x,z]=this.centro();b.x=x;b.z=z}
    const chao=floorY(b.z)+.17;b.vy-=9.8*GRAV.k*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;if(b.y<chao){b.y=chao;if(b.vy<-1)c.snd.puff(300,.06,clamp(-b.vy*.03,0,.15)*(this.dentro(6)?1:.2));b.vy=b.vy<-.8?-b.vy*.56:0;const k=Math.exp(-dt*1.15);b.vx*=k;b.vz*=k}
    const zc=(f[2]+f[3])/2,boca=Math.abs(b.z-zc)<1.35&&b.y<1.55;if(b.z<f[2]+.17){b.z=f[2]+.17;b.vz=Math.abs(b.vz)*.65}if(b.z>f[3]-.17){b.z=f[3]-.17;b.vz=-Math.abs(b.vz)*.65}for(const[s,x]of[[-1,f[0]],[1,f[1]]])if(s*(b.x-x)>-.17)if(boca){if(s*(b.x-x)>.75){b.vx*=.2;b.x=x+s*.75}if(s*(b.x-x)>.12&&!this.gol&&this.d===c.eu()){s>0?this.a++:this.bb++;this.n++;this.manda();this.festa()}}else{b.x=x-s*.17;b.vx=-s*Math.abs(b.vx)*.65}
    if(this.gol&&agora()>this.gol){this.gol=0;if(this.d===c.eu()||!this.d){const[x,z]=this.centro();Object.assign(b,{x,z,y:3,vx:0,vy:0,vz:0});this.n++;this.manda()}}
    const me=c.me;if(!this.gol&&me.seat<0&&!me.mt&&c.jogo()&&agora()-this.tq>230){const R=.17+.24*clamp(me.av.scale,.5,2);if(Math.hypot(b.x-me.x,b.z-me.z)<R&&b.y-me.y<1.1*me.av.scale+.2)this.chuta(me,false)}
    this.m.position.set(b.x,b.y,b.z);this.m.rotation.z-=b.vx*dt/.17;this.m.rotation.x+=b.vz*dt/.17;this.sb.position.set(b.x,floorY(b.z)+.014,b.z);this.sb.scale.setScalar(.42/(1+(b.y-chao)*.7));const on=this.dentro(3)&&c.jogo()&&!c.J.g;if(el.hidden===on)el.hidden=!on;if(on){const t=`${this.a} × ${this.bb}`;if(el.lastElementChild.textContent!==t)el.lastElementChild.textContent=t}}
}
