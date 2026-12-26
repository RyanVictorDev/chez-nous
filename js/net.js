// Conexão entre jogadores, sempre com a mesma interface (lobby/join):
//  - dentro do Claude: sala ao vivo da página
//  - no site próprio: direto entre os navegadores (WebRTC), com uma ponte de reserva (ponte.js)
//  - ?local: abas do mesmo navegador, para testar
const wait=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]);
export const IN_CLAUDE=!!window.claude?.use;
function wrap(r){return{set:p=>r.presence(p).catch(()=>{}),peers:()=>r.peers().filter(p=>p.kind!=='agent').map(p=>({id:p.peer,me:p.sameTab,p:p.presence||{}})),leave:()=>r.leave?.().catch(()=>{}),connected:()=>r.connected()}}
function local(){const id=Math.random().toString(36).slice(2,10);const open=name=>{let ch;try{ch=new BroadcastChannel('chez-nous-'+name)}catch{ch={postMessage(){},close(){}}}const others=new Map;let mine={};const say=()=>ch.postMessage({id,p:mine});ch.onmessage=e=>{const d=e.data;if(d.bye)return others.delete(d.id);if(!others.has(d.id)){others.set(d.id,{});say()}others.set(d.id,{p:d.p,t:Date.now()})};const iv=setInterval(()=>{say();for(const[k,v]of others)if(Date.now()-v.t>9000)others.delete(k)},2500);say();
    return{set(p){for(const k in p)p[k]===null?delete mine[k]:mine[k]=p[k];say()},peers:()=>[{id,me:true,p:mine},...[...others].map(([k,v])=>({id:k,me:false,p:v.p||{}}))],leave(){ch.postMessage({id,bye:1});clearInterval(iv);ch.close()},connected:()=>true}};
  return{kind:'local',tries:14,lobby:open('lobby'),join:async n=>open('r-'+n)}}
// Dois caminhos ao mesmo tempo: direto (WebRTC, com voz) e a ponte (ponte.js). Quem não consegue o direto vem pela ponte.
async function online(){const[{joinRoom}={},{canal}={}]=await Promise.all([window.__nop2p?{}:wait(import('../vendor/p2p.js').catch(e=>{console.warn(e);return{}}),12000).then(x=>x||{}),import('./ponte.js')]);const urls=window.__relays;
  const open=async(name,password)=>{const others=new Map,mine={};let r=null,act=null,id=null,dirty={},timer=0,dirtyM={},timerM=0,mic=null,onS=()=>{},seq=0,fim=false,br=0;
    if(joinRoom)try{r=joinRoom({appId:'ryanvictordev/chez-nous',identity:'none',maxReceiveBytes:98304,...(password?{password}:{}),...(urls?{relayConfig:{urls}}:{})},name);id=(await wait(r.getSelf(),5000))?.peerId||null;if(id)act=r.makeAction('st');else{r.leave?.().catch(()=>{});r=null}}catch(e){console.warn(e);r=act=null;id=null}
    id||=Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>b.toString(16).padStart(2,'0')).join('');
    const now=()=>performance.now(),bom=o=>o.d&&(o.u!==false||now()-o.dt<6000),precisa=()=>{for(const o of others.values())if(o.m&&!bom(o))return true;return false};
    const poe=(o,d,cheio)=>{if(!d||typeof d!=='object'||Array.isArray(d))return;const p=cheio?{}:{...o.p};for(const k of Object.keys(d).slice(0,40))if(d[k]===null)delete p[k];else if(k==='tv'&&typeof d.tv==='object'){const{_at,...v}=o.p.tv||{};p.tv=JSON.stringify(v)===JSON.stringify(d.tv)?o.p.tv:{...d.tv,_at:now()}}else p[k]=d[k];o.p=p};
    const novo=k=>{let o=others.get(k);if(!o&&others.size<60)others.set(k,o={p:{},s:0,d:0,f:0});return o};
    let ch=null;const manda=(k,x)=>ch?.send({i:id,s:++seq,k,...x}),dir=()=>[...others].filter(([,o])=>o.d).map(([k])=>k),cheio=q=>manda('f',{p:mine,d:dir(),...(q?{q:1}:{})}),responde=()=>{br||=setTimeout(()=>{br=0;if(!fim)cheio()},60+Math.random()*250)};
    const rx=m=>{if(m.i===id||fim||m.i.length>80)return;const o=novo(m.i);if(!o||!(m.s>o.s))return;o.s=m.s;if(m.k==='x'){others.delete(m.i);return}o.m=now();if(Array.isArray(m.d))o.u=m.d.includes(id);
      if(m.k==='f'){if(!bom(o))poe(o,m.p,true);o.f=1;if(m.q)responde()}else if(m.k==='p'){if(!bom(o)&&o.f)poe(o,m.p)}else if(m.k==='q'){if(m.t===id)responde()}if(!o.f&&!o.d&&now()-(o.q||-9e9)>1500){o.q=now();manda('q',{t:m.i})}};
    canal(name,password||'lobby',rx,()=>cheio(1)).then(c=>{if(fim)c.close();else ch=c}).catch(console.warn);
    const flush=()=>{timer=0;const d=dirty;dirty={};if(act&&dir().length)act.send(d).catch(()=>{})},flushM=()=>{timerM=0;const d=dirtyM;dirtyM={};if(precisa())manda('p',{p:d})};
    let nb=0;const iv=setInterval(()=>{const t=now();for(const[k,o]of others)if(!o.d&&t-(o.m||0)>22000)others.delete(k);++nb%3===0&&precisa()?cheio():manda('h',{d:dir()})},5000);
    const tchau=()=>manda('x'),volta=()=>{if(!document.hidden&&!fim)cheio(1)};addEventListener('pagehide',tchau);document.addEventListener('visibilitychange',volta);
    if(r){act.onMessage((d,{peerId})=>{const o=others.get(peerId);if(o)poe(o,d)});
      r.onPeerJoin(({peerId})=>{const o=novo(peerId);if(!o)return;o.d=1;o.dt=now();act.send(mine,{target:peerId}).catch(()=>{});if(mic)r.addStream(mic,{target:peerId}).catch(()=>{});manda('h',{d:dir()})});
      r.onPeerLeave(({peerId})=>{const o=others.get(peerId);if(!o)return;o.d=0;if(!o.m||now()-o.m>16000)others.delete(peerId);else{o.u=false;manda('q',{t:peerId});cheio()}});r.onPeerStream((s,{peerId})=>onS(peerId,s))}
    return{set(p){for(const k in p){p[k]===null?delete mine[k]:mine[k]=p[k];dirty[k]=dirtyM[k]=p[k]}timer||=setTimeout(flush,60);timerM||=setTimeout(flushM,170)},peers:()=>[{id,me:true,p:mine},...[...others].filter(([,o])=>o.d||o.f).map(([k,o])=>({id:k,me:false,p:o.p,direto:!!o.d}))],leave(){tchau();fim=true;clearInterval(iv);removeEventListener('pagehide',tchau);document.removeEventListener('visibilitychange',volta);setTimeout(()=>ch?.close(),400);if(mic&&r)r.removeStream(mic);r?.leave().catch(()=>{})},connected:()=>true,
      ...(r?{voice:{set(s){if(mic)r.removeStream(mic);mic=s;if(s)r.addStream(s).catch(()=>{})},on(f){onS=f}}}:{})}};
  return{kind:'p2p',tries:44,lobby:await open('lobby'),join:n=>open('sala-'+n,'cn-'+n)}}
let once;export function connect(){return once??=(async()=>{
  if(IN_CLAUDE){const r=await wait(window.claude.use('room'),9000).catch(()=>null);if(r){for(let i=0;i<30&&!r.connected();i++)await new Promise(q=>setTimeout(q,150));if(r.connected())return{kind:'claude',tries:14,lobby:wrap(r),join:async n=>wrap(await r.join(n))}}return local()}
  if(/[?&]local\b/.test(location.search))return local();
  try{return await online()}catch(e){console.warn(e);return local()}})()}
