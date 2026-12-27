// Sons de cada lugar, todos gerados na hora: gaivota e onda no Rio, cigarra e sino de vento em Tóquio...
const R=Math.random,hz=m=>440*Math.pow(2,(m-69)/12);
export class Ambiente{
  constructor(C,noise,out){this.C=C;this.noise=noise;this.g=C.createGain();this.g.gain.value=0;this.f=C.createBiquadFilter();this.f.type='lowpass';this.f.frequency.value=15000;this.g.connect(this.f).connect(out);this.prox={}}
  pan(p){const C=this.C;if(!C.createStereoPanner)return this.g;const n=C.createStereoPanner();n.pan.value=p;n.connect(this.g);return n}
  // nota que desliza por vários pontos: [tempo, frequência]
  voz(t,pts,v,type='sine',o={}){const C=this.C,s=C.createOscillator(),g=C.createGain(),d=pts.at(-1)[0],f=C.createBiquadFilter();s.type=type;s.frequency.setValueAtTime(pts[0][1],t);for(const[q,h]of pts.slice(1))s.frequency.exponentialRampToValueAtTime(h,t+q);if(o.vib){const w=C.createOscillator(),wg=C.createGain();w.frequency.value=o.vib;wg.gain.value=o.vd||20;w.connect(wg).connect(s.frequency);w.start(t);w.stop(t+d+.05)}f.type=o.ft||'lowpass';f.frequency.value=o.cut||9000;f.Q.value=o.q||.7;const a=Math.min(o.a||.03,d*.4);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,t+Math.max(a,d*(o.s??.6)));g.gain.exponentialRampToValueAtTime(.0002,t+d);s.connect(f).connect(g).connect(o.pan||this.g);s.start(t);s.stop(t+d+.05)}
  sopro(t,d,v,f0,f1,o={}){const C=this.C,s=C.createBufferSource(),b=C.createBiquadFilter(),g=C.createGain();s.buffer=this.noise;s.loop=true;b.type=o.ft||'lowpass';b.Q.value=o.q||.6;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+d*(o.pico||.4));b.frequency.exponentialRampToValueAtTime(f0,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+d*(o.pico||.4));g.gain.exponentialRampToValueAtTime(.0002,t+d);s.connect(b).connect(g).connect(o.pan||this.g);s.start(t,R()*3);s.stop(t+d+.05)}
  sino(t,f,v,d=4){for(const[m,a,k]of[[.5,.5,1],[1,1,.8],[1.19,.45,.6],[1.5,.3,.5],[2,.5,.45],[2.74,.2,.3]])this.voz(t,[[0,f*m],[d*k,f*m]],v*a,'sine',{a:.005,s:.01})}
  gaivota(t){const p=this.pan(R()*1.6-.8),k=.9+R()*.25,n=2+(R()*4|0),v=.035+R()*.03;let q=t;for(let i=0;i<n;i++){const l=i===0?.5:.22+R()*.12;this.voz(q,[[0,820*k],[l*.25,1500*k],[l*.6,1250*k],[l,780*k]],v,'sawtooth',{ft:'bandpass',cut:1900,q:1.6,pan:p});q+=l+.05+R()*.08}}
  onda(t){const d=6+R()*3;this.sopro(t,d,.17+R()*.07,240,1500,{pico:.42,pan:this.pan(R()*.8-.4)});this.sopro(t+d*.36,d*.6,.03,3200,5200,{ft:'highpass',pico:.2})}
  passaro(t){const p=this.pan(R()*1.6-.8),b=2600+R()*1500,n=2+(R()*4|0);for(let i=0;i<n;i++)this.voz(t+i*.13,[[0,b],[.05,b*(1.15+R()*.3)],[.1,b*.9]],.045,'sine',{a:.01,pan:p})}
  pombo(t){const p=this.pan(R()*1.4-.7);for(const[q,f,l]of[[0,330,.22],[.28,390,.5],[.85,330,.3]])this.voz(t+q,[[0,f],[l*.4,f*1.12],[l,f*.92]],.05,'sine',{vib:24,vd:16,a:.05,pan:p})}
  corvo(t){const p=this.pan(R()*1.6-.8);for(let i=0;i<2+(R()*2|0);i++)this.voz(t+i*.42,[[0,560],[.09,660],[.28,470]],.06,'sawtooth',{ft:'bandpass',cut:1300,q:2,vib:62,vd:60,pan:p})}
  grilo(t){const p=this.pan(R()*1.8-.9),f=4100+R()*500;for(let i=0;i<4;i++)for(let k=0;k<3;k++)this.voz(t+i*.62+k*.055,[[0,f],[.04,f]],.02,'sine',{a:.008,pan:p})}
  cigarra(t){const d=3+R()*2.5,C=this.C,s=C.createBufferSource(),b=C.createBiquadFilter(),g=C.createGain(),m=C.createGain(),w=C.createOscillator(),wg=C.createGain();s.buffer=this.noise;s.loop=true;b.type='bandpass';b.frequency.value=4700;b.Q.value=9;w.type='sawtooth';w.frequency.value=17;wg.gain.value=.5;m.gain.value=.5;w.connect(wg).connect(m.gain);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.22,t+d*.45);g.gain.exponentialRampToValueAtTime(.0002,t+d);s.connect(b).connect(m).connect(g).connect(this.pan(R()*1.4-.7));s.start(t,R()*3);w.start(t);s.stop(t+d);w.stop(t+d)}
  furin(t){const p=this.pan(R()-.5);for(let i=0;i<1+(R()*3|0);i++){const f=2350*[1,1.19,1.34][R()*3|0],q=t+i*(.18+R()*.3);for(const[m,a]of[[1,1],[2.68,.35]])this.voz(q,[[0,f*m],[2.2,f*m]],.024*a,'sine',{a:.003,s:.01,pan:p})}}
  semaforo(t){for(let i=0;i<4;i++){const q=t+i*1.05;this.voz(q,[[0,1180],[.16,1180]],.016,'triangle',{a:.01});this.voz(q+.22,[[0,930],[.26,930]],.016,'triangle',{a:.01})}}
  buzina(t){const p=this.pan(R()*1.8-.9),f=330+R()*90,d=.18+R()*.5;for(let i=0;i<1+(R()*2|0);i++)for(const m of[1,1.26])this.voz(t+i*(d+.12),[[0,f*m],[d,f*m]],.018,'square',{cut:900,s:.85,pan:p})}
  sirene(t){const p=this.pan(R()*1.4-.7),pts=[[0,620]];for(let i=1;i<=6;i++)pts.push([i*1.1,i%2?1180:620]);this.voz(t,pts,.014,'triangle',{cut:1100,a:2,s:.6,pan:p})}
  motor(t){const d=5+R()*3,p=this.pan(R()*1.6-.8);this.sopro(t,d,.12,90,240,{pico:.5,pan:p});this.voz(t,[[0,48],[d*.5,62],[d,44]],.05,'sawtooth',{cut:170,a:d*.4,s:.5,pan:p})}
  bigben(t){[68,64,66,59].forEach((n,i)=>this.sino(t+i*.85,hz(n),.022,2.6));this.sino(t+4.6,hz(52),.05,5)}
  bicicleta(t){const p=this.pan(R()*1.6-.8);for(const q of[0,.16])for(let i=0;i<4;i++)this.voz(t+q+i*.035,[[0,2350],[.14,2350]],.028,'triangle',{a:.003,s:.02,pan:p})}
  martelo(t){const p=this.pan(R()*1.4-.7),f=1500+R()*500,b=.24+R()*.08;for(let i=0;i<6+(R()*5|0);i++){for(const m of[1,2.31,3.7])this.voz(t+i*b,[[0,f*m],[.2,f*m]],.02/m,'sine',{a:.002,s:.02,pan:p})}}
  feira(t){for(let i=0;i<7;i++){const q=t+R()*4,f=130+R()*130,l=.16+R()*.25;this.voz(q,[[0,f],[l*.5,f*(1.05+R()*.25)],[l,f*.9]],.07,'sawtooth',{ft:'bandpass',cut:500+R()*900,q:2.2,a:.04,pan:this.pan(R()*1.8-.9)})}}
  // agenda: [som, intervalo mínimo, máximo, quando toca (dia/noite/sempre)]
  static L={
    porto:[['onda',5,9],['gaivota',4,10,'d'],['passaro',6,14,'d'],['bicicleta',16,34],['sino1',40,80],['feira',9,18,'d'],['grilo',2.5,6,'n'],['vento',12,24]],
    floresta:[['passaro',2.4,6,'d'],['passaro',5,12,'d'],['grilo',1.8,4,'n'],['coruja',9,20,'n'],['vento',7,14],['sininho',16,34,'n'],['furin',18,36]],
    paris:[['pombo',5,13,'d'],['passaro',4,11,'d'],['bicicleta',14,34],['sino1',38,80],['grilo',3,7,'n']],
    toquio:[['cigarra',5,10,'d'],['furin',6,15],['semaforo',18,38],['corvo',16,36,'d'],['grilo',2,5,'n']],
    rio:[['onda',4.2,6.2,'',1],['gaivota',6,15,'d'],['passaro',9,20,'d'],['grilo',4,9,'n']],
    londres:[['bigben',34,75],['motor',10,22],['corvo',11,26,'d'],['passaro',9,22,'d']],
    nordeste:[['onda',4.4,6.6,'',1],['gaivota',9,20,'d'],['vento',7,14],['grilo',3,7,'n']],
    neve:[['vento',5,11],['sininho',9,22],['coruja',10,24,'n'],['latido',18,40]],
    espaco:[['bip',4,10],['radio',14,30],['zumbido',5,8,'',1],['sonar',11,22]],
    novayork:[['buzina',5,14],['motor',7,16],['sirene',26,60],['pombo',12,28,'d']],
    marrakech:[['feira',2.6,5,'',1],['martelo',8,18,'d'],['passaro',7,16,'d'],['furin',16,34],['grilo',3,7,'n']]};
  vento(t){this.sopro(t,5+R()*3,.09,260,760,{ft:'bandpass',q:1.1,pico:.5,pan:this.pan(R()*1.6-.8)})}
  sininho(t){const p=this.pan(R()*1.4-.7);for(let i=0;i<5+(R()*4|0);i++){const f=2100*(1+(i%3)*.06);this.voz(t+i*.19+R()*.04,[[0,f],[.35,f]],.018,'triangle',{a:.002,s:.02,pan:p})}}
  coruja(t){const p=this.pan(R()*1.6-.8);for(const[q,l]of[[0,.3],[.5,.18],[.76,.5]])this.voz(t+q,[[0,370],[l*.4,410],[l,350]],.04,'sine',{a:.05,pan:p})}
  latido(t){const p=this.pan(R()*1.6-.8);for(let i=0;i<2+(R()*2|0);i++)this.voz(t+i*.32,[[0,480],[.05,620],[.13,280]],.025,'sawtooth',{ft:'bandpass',cut:900,q:1.4,pan:p})}
  bip(t){const p=this.pan(R()*1.6-.8),f=[880,1175,1320,1760][R()*4|0];for(let i=0;i<1+(R()*4|0);i++)this.voz(t+i*.14,[[0,f],[.07,f]],.02,'sine',{a:.004,pan:p})}
  radio(t){const p=this.pan(R()-.5);this.sopro(t,.18,.06,2200,2600,{ft:'bandpass',q:2,pan:p});for(let i=0;i<9;i++){const f=160+R()*120;this.voz(t+.25+i*.14,[[0,f],[.05,f*1.3],[.11,f*.9]],.04,'sawtooth',{ft:'bandpass',cut:1500,q:4,pan:p})}this.voz(t+1.7,[[0,2475],[.22,2475]],.022,'sine',{pan:p})}
  zumbido(t){this.voz(t,[[0,55],[4,57],[9,55]],.05,'triangle',{cut:180,a:3,s:.5})}
  sonar(t){this.voz(t,[[0,1040],[2.6,990]],.03,'sine',{a:.004,s:.02,pan:this.pan(R()*1.4-.7)})}
  sino1(t){this.sino(t,hz(57),.035,5);this.sino(t+2.3,hz(57),.03,5)}
  troca(l){this.l=l;this.prox={}}
  // chamado sempre: agenda o que cair no próximo segundo
  tick(ate,noite,chuva){const C=this.C,L=Ambiente.L[this.l];if(!L)return;for(const[k,a,b,q,fixo]of L){let p=this.prox[k]??=C.currentTime+(fixo?R():R()*b*.6);if(p<C.currentTime)p=C.currentTime+.05;if(p<ate){const some=q==='d'?noite>.5||chuva>.5:q==='n'?noite<.5||chuva>.5:false;if(!some)this[k](p);p+=a+R()*(b-a)}this.prox[k]=p}}
}
