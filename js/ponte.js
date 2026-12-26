// Segundo caminho entre os jogadores, para quando a conexão direta não rola
// (iPhone, 4G, wifi de hotel). As mensagens passam por servidores MQTT públicos,
// já embaralhadas com a chave da sala: o servidor só vê ruído.
const URLS=['wss://mqtt.eclipseprojects.io/mqtt','wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://public.cloud.shiftr.io'];
// o servidor público da shiftr pede este usuário e senha abertos, iguais pra todo mundo
const LOGIN={'wss://public.cloud.shiftr.io':['public','public']};
const te=new TextEncoder,td=new TextDecoder,str=s=>{const b=te.encode(s);return[b.length>>8,b.length&255,...b]};
const pkt=(t,head,body)=>{let n=head.length+(body?.length||0);const l=[];do{let b=n%128;n=n>>7;l.push(n?b|128:b)}while(n);const o=new Uint8Array(1+l.length+head.length+(body?.length||0));o[0]=t;o.set(l,1);o.set(head,1+l.length);if(body)o.set(body,1+l.length+head.length);return o};
export class Broker{
  constructor(url,subs,onOpen){this.url=url;this.subs=subs;this.onOpen=onOpen;this.ok=false;this.n=0;this.pid=1;this.abre()}
  abre(){let w;try{w=this.w=new WebSocket(this.url,'mqtt')}catch{return}w.binaryType='arraybuffer';let buf=new Uint8Array(0),ka;
    const lim=setTimeout(()=>{if(!this.ok)w.close()},9000);
    w.onopen=()=>w.send(pkt(0x10,[...str('MQTT'),4,LOGIN[this.url]?0xC2:2,0,50,...str('cn'+Math.random().toString(36).slice(2,14)),...(LOGIN[this.url]||[]).flatMap(str)]));
    w.onmessage=e=>{const d=new Uint8Array(e.data),b=new Uint8Array(buf.length+d.length);b.set(buf);b.set(d,buf.length);buf=b;
      for(;;){if(buf.length<2)return;let i=1,m=1,l=0,c;do{if(i>=buf.length)return;c=buf[i++];l+=(c&127)*m;m*=128}while(c&128);if(l>300000)return w.close();if(buf.length<i+l)return;const t=buf[0]>>4,p=buf.slice(i,i+l);buf=buf.slice(i+l);
        if(t===2){if(p[1])return w.close();this.ok=true;this.n=0;clearTimeout(lim);ka=setInterval(()=>w.readyState===1&&w.send(pkt(0xC0,[])),25000);for(const k of this.subs.keys())this.sub(k);this.onOpen?.(this)}
        else if(t===3){const q=(p[0]<<8)+p[1];this.subs.get(td.decode(p.subarray(2,2+q)))?.rx(p.subarray(2+q))}}};
    w.onclose=()=>{clearTimeout(lim);clearInterval(ka);this.ok=false;if(!this.fim)setTimeout(()=>this.abre(),Math.min(20000,1500*2**this.n++))}}
  sub(k){if(this.ok)this.w.send(pkt(0x82,[this.pid>>8,this.pid++&255,...str(k),0]))}
  unsub(k){if(this.ok)this.w.send(pkt(0xA2,[this.pid>>8,this.pid++&255,...str(k)]))}
  pub(k,b){if(this.ok&&this.w.bufferedAmount<200000)this.w.send(pkt(0x30,str(k),b))}
}
let subs,brk;
const liga=()=>{if(brk)return;subs=new Map;const u=window.__mqtt||(window.__relays?[]:URLS);brk=u.map(x=>new Broker(x,subs,()=>{for(const s of subs.values())s.abriu()}))};
export const pontes=()=>(brk||[]).map(b=>({url:b.url,ok:b.ok}));
export const PONTES=URLS;
// canal embaralhado: devolve {send(obj), close()}
export async function canal(nome,segredo,rx,abriu){liga();const h=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',te.encode(s)));
  const top='chez-nous/v1/'+[...await h('topico|'+nome+'|'+segredo)].slice(0,12).map(b=>b.toString(16).padStart(2,'0')).join('');
  const key=await crypto.subtle.importKey('raw',await h('chave|'+nome+'|'+segredo),'AES-GCM',false,['encrypt','decrypt']);let fila=Promise.resolve(),filaR=Promise.resolve();
  subs.set(top,{abriu,rx:b=>{filaR=filaR.then(async()=>{if(b.length<29||b.length>98304)return;const o=JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},key,b.subarray(12))));if(o&&typeof o==='object'&&typeof o.i==='string')rx(o)}).catch(()=>{})}});
  for(const b of brk)b.sub(top);if(brk.some(b=>b.ok))setTimeout(abriu,0);
  return{ok:()=>brk.some(b=>b.ok),send(o){if(!brk.some(b=>b.ok))return;const t=te.encode(JSON.stringify(o));fila=fila.then(async()=>{const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,t)),b=new Uint8Array(12+c.length);b.set(iv);b.set(c,12);for(const k of brk.filter(k=>k.ok).slice(0,3))k.pub(top,b)}).catch(()=>{})},close(){subs.delete(top);for(const b of brk)b.unsub(top)}}}
