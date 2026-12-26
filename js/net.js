// Conexão entre jogadores, sempre com a mesma interface (lobby/join):
//  - dentro do Claude: sala ao vivo da página
//  - no site próprio: direto entre os navegadores (WebRTC), sem servidor
//  - ?local: abas do mesmo navegador, para testar
const wait=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]);
export const IN_CLAUDE=!!window.claude?.use;
function wrap(r){return{set:p=>r.presence(p).catch(()=>{}),peers:()=>r.peers().filter(p=>p.kind!=='agent').map(p=>({id:p.peer,me:p.sameTab,p:p.presence||{}})),leave:()=>r.leave?.().catch(()=>{}),connected:()=>r.connected()}}
function local(){const id=Math.random().toString(36).slice(2,10);const open=name=>{let ch;try{ch=new BroadcastChannel('chez-nous-'+name)}catch{ch={postMessage(){},close(){}}}const others=new Map;let mine={};const say=()=>ch.postMessage({id,p:mine});ch.onmessage=e=>{const d=e.data;if(d.bye)return others.delete(d.id);if(!others.has(d.id)){others.set(d.id,{});say()}others.set(d.id,{p:d.p,t:Date.now()})};const iv=setInterval(()=>{say();for(const[k,v]of others)if(Date.now()-v.t>9000)others.delete(k)},2500);say();
    return{set(p){for(const k in p)p[k]===null?delete mine[k]:mine[k]=p[k];say()},peers:()=>[{id,me:true,p:mine},...[...others].map(([k,v])=>({id:k,me:false,p:v.p||{}}))],leave(){ch.postMessage({id,bye:1});clearInterval(iv);ch.close()},connected:()=>true}};
  return{kind:'local',tries:14,lobby:open('lobby'),join:async n=>open('r-'+n)}}
async function p2p(){const{joinRoom}=await import('../vendor/p2p.js');const urls=window.__relays;
  const open=async(name,password)=>{const r=joinRoom({appId:'ryanvictordev/chez-nous',identity:'none',maxReceiveBytes:32768,...(password?{password}:{}),...(urls?{relayConfig:{urls}}:{})},name);const id=(await r.getSelf()).peerId,act=r.makeAction('st'),others=new Map,mine={};let dirty={},timer=0,mic=null,onS=()=>{};
    const flush=()=>{timer=0;const d=dirty;dirty={};if(others.size)act.send(d).catch(()=>{})};
    act.onMessage((d,{peerId})=>{if(!d||typeof d!=='object'||Array.isArray(d)||!others.has(peerId))return;const p={...others.get(peerId)};for(const k of Object.keys(d).slice(0,24))d[k]===null?delete p[k]:p[k]=d[k];if(d.tv&&typeof d.tv==='object')d.tv._at=performance.now();others.set(peerId,p)});
    r.onPeerJoin(({peerId})=>{others.set(peerId,{});act.send(mine,{target:peerId}).catch(()=>{});if(mic)r.addStream(mic,{target:peerId}).catch(()=>{})});r.onPeerLeave(({peerId})=>others.delete(peerId));r.onPeerStream((s,{peerId})=>onS(peerId,s));
    return{set(p){for(const k in p){p[k]===null?delete mine[k]:mine[k]=p[k];dirty[k]=p[k]}timer||=setTimeout(flush,60)},peers:()=>[{id,me:true,p:mine},...[...others].map(([k,p])=>({id:k,me:false,p}))],leave(){if(mic)r.removeStream(mic);r.leave().catch(()=>{})},connected:()=>true,
      voice:{set(s){if(mic)r.removeStream(mic);mic=s;if(s)r.addStream(s).catch(()=>{})},on(f){onS=f}}}};
  return{kind:'p2p',tries:56,lobby:await open('lobby'),join:n=>open('sala-'+n,'cn-'+n)}}
let once;export function connect(){return once??=(async()=>{
  if(IN_CLAUDE){const r=await wait(window.claude.use('room'),9000).catch(()=>null);if(r){for(let i=0;i<30&&!r.connected();i++)await new Promise(q=>setTimeout(q,150));if(r.connected())return{kind:'claude',tries:14,lobby:wrap(r),join:async n=>wrap(await r.join(n))}}return local()}
  if(/[?&]local\b/.test(location.search))return local();
  try{return await p2p()}catch(e){console.warn(e);return local()}})()}
