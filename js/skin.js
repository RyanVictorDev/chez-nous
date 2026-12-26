import * as THREE from 'three';
// Skins de Minecraft: lê a imagem, confere, converte o formato antigo e monta o corpo de blocos
const PARTS={head:[8,8,8,0,0,32,0],body:[8,12,4,16,16,16,32],armR:[4,12,4,40,16,40,32],armL:[4,12,4,32,48,48,48],legR:[4,12,4,0,16,0,32],legL:[4,12,4,16,48,0,48]}; // largura, altura, fundo, uv da base, uv da camada de cima
const faces=(w,h,d,u,v)=>({top:[u+d,v,w,d],bottom:[u+d+w,v,w,d],right:[u,v+d,d,h],front:[u+d,v+d,w,h],left:[u+d+w,v+d,d,h],back:[u+2*d+w,v+d,w,h]});
const each=(r,f)=>{for(let y=r[1];y<r[1]+r[3];y++)for(let x=r[0];x<r[0]+r[2];x++)f((y*64+x)*4,x,y)};
export async function readSkin(file){let bmp;try{bmp=await createImageBitmap(file,{premultiplyAlpha:'none',colorSpaceConversion:'none'})}catch{throw Error('Não consegui abrir essa imagem')}
  const W=bmp.width,H=bmp.height,old=W===H*2;if(W<64||W>4096||!(W===H||old))throw Error('Isso não parece uma skin. Manda o arquivo PNG da skin, aquele com o corpo todo recortado');
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(bmp,0,0);const s=g.getImageData(0,0,W,H).data,px=new Uint8ClampedArray(16384),k=W/64;
  // pega o centro de cada pixel da skin: funciona também com imagem ampliada
  for(let y=0;y<(old?32:64);y++)for(let x=0;x<64;x++){const i=(Math.floor((y+.5)*k)*W+Math.floor((x+.5)*k))*4,o=(y*64+x)*4;for(let q=0;q<4;q++)px[o+q]=s[i+q]}
  // cantos que toda skin deixa vazios
  const blank=[[0,0,8,8],[24,0,8,8],[56,0,8,8],[0,16,4,4],[12,16,8,4],[36,16,8,4],[52,16,4,4]],bg=[px[0],px[1],px[2],px[3]],near=i=>Math.abs(px[i]-bg[0])+Math.abs(px[i+1]-bg[1])+Math.abs(px[i+2]-bg[2])<42;
  let same=0,clear=0,n=0;for(const r of blank)each(r,i=>{n++;if(px[i+3]<20)clear++;else if(near(i))same++});if(Math.max(clear,same)/n<.8&&(clear+same)/n<.9)throw Error('Isso parece uma foto do boneco. Preciso do arquivo da skin, aquele com o corpo todo recortado');
  if(clear/n<.5)for(let i=0;i<16384;i+=4)if(near(i))px[i+3]=0; // sem transparência (JPG, print): o fundo vira vazio
  if(old){const mir=(su,sv,du,dv)=>{for(const[a,b,w,h,e,f]of[[4,0,4,4,4,0],[8,0,4,4,8,0],[0,4,4,12,8,4],[4,4,4,12,4,4],[8,4,4,12,0,4],[12,4,4,12,12,4]])for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=((sv+b+y)*64+su+a+x)*4,o=((dv+f+y)*64+du+e+w-1-x)*4;for(let q=0;q<4;q++)px[o+q]=px[i+q]}};mir(0,16,16,48);mir(40,16,32,48);
    let op=true;each([32,0,32,16],i=>{if(px[i+3]<128)op=false});if(op)each([32,0,32,16],i=>px[i+3]=0)}
  return fix(px)}
export const isSlim=px=>px[(20*64+54)*4+3]<20&&px[(25*64+55)*4+3]<20;
function fix(px){let slim=isSlim(px);for(const k in PARTS){let[w,h,d,u,v]=PARTS[k];if(slim&&k.startsWith('arm'))w=3;for(const r of Object.values(faces(w,h,d,u,v)))each(r,i=>px[i+3]=255)}for(let i=0;i<16384;i+=4)if(px[i+3]<8)px[i]=px[i+1]=px[i+2]=px[i+3]=0;return px}
// compacta pra mandar pela sala
const pipe=async(b,T)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(T)).arrayBuffer());
export async function pack(px){const b=new Uint8Array(16384);for(let i=0;i<4096;i++)for(let q=0;q<4;q++)b[q*4096+i]=px[i*4+q];const z=await pipe(b,new CompressionStream('deflate-raw'));let s='';for(const v of z)s+=String.fromCharCode(v);return btoa(s)}
export async function unpack(t){if(typeof t!=='string'||t.length>24000)return null;try{const b=Uint8Array.from(atob(t),c=>c.charCodeAt(0)),r=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),o=new Uint8Array(16384);let n=0;for(;;){const{done,value}=await r.read();if(done)break;if(n+value.length>16384){r.cancel();return null}o.set(value,n);n+=value.length}if(n!==16384)return null;const px=new Uint8ClampedArray(16384);for(let i=0;i<4096;i++)for(let q=0;q<4;q++)px[i*4+q]=o[q*4096+i];return fix(px)}catch{return null}}
export const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>0).toString(36)};
export function flat(px){const c=document.createElement('canvas');c.width=c.height=64;c.getContext('2d').putImageData(new ImageData(px,64,64),0,0);return c}
export const PX=.05625;
// caixa com as 6 faces recortadas da skin; a..b escolhe um pedaço da altura (pra dobrar joelho e cotovelo)
function box(w,h,d,u,v,grow,a=0,b=h){const g=new THREE.BoxGeometry(w*PX+grow,(b-a)*PX+(a===0&&b===h?grow:grow/2),d*PX+grow),F=faces(w,h,d,u,v),cut=r=>[r[0],r[1]+a,r[2],b-a],R=[cut(F.left),cut(F.right),a===0?F.top:[F.front[0],F.front[1]+a,w,1],b===h?F.bottom:[F.front[0],F.front[1]+b-1,w,1],cut(F.front),cut(F.back)],q=g.attributes.uv,e=.02;
  R.forEach(([x,y,W,H],f)=>{const l=(x+e)/64,r=(x+W-e)/64,t=1-(y+e)/64,m=1-(y+H-e)/64,[T,B]=f===3?[m,t]:[t,m],i=f*4;q.setXY(i,l,T);q.setXY(i+1,r,T);q.setXY(i+2,l,B);q.setXY(i+3,r,B)});return g}
export function buildBlocks(av){const px=av.skin,slim=isSlim(px),t=new THREE.CanvasTexture(flat(px));t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.colorSpace=THREE.SRGBColorSpace;const m1=new THREE.MeshStandardMaterial({map:t,roughness:.85}),m2=new THREE.MeshStandardMaterial({map:t,roughness:.85,alphaTest:.05,transparent:true,side:THREE.DoubleSide});av.skinRes=[t,m1,m2];
  const G=(p,x=0,y=0,z=0)=>{const g=new THREE.Group;g.position.set(x,y,z);p.add(g);return g},put=(p,k,y,a,b)=>{let[w,h,d,u,v,u2,v2]=PARTS[k];if(slim&&k.startsWith('arm'))w=3;for(const[U,V,gr,m]of[[u,v,0,m1],[u2,v2,k==='head'?PX:PX*.5,m2]]){const q=new THREE.Mesh(box(w,h,d,U,V,gr,a,b),m);q.userData.own=true;q.position.y=y;if(m===m2)q.renderOrder=1;p.add(q)}};
  const H=.88+av.a.ht*.024;av.scale=H*.9;av.top=1.86;av.sitY=.135;av.g.scale.setScalar(av.scale);const T=12*PX;
  const body=av.body=G(av.g,0,.705,0),torso=av.torso=G(body);put(torso,'body',T/2-.03);
  const arm=(s,k)=>{const sh=G(torso,s*(4+(slim?1.5:2))*PX,T-.03-2*PX,0);put(sh,k,-1*PX,0,6);const el=G(sh,0,-4*PX,0);put(el,k,-3*PX,6,12);return{sh,el,hd:G(el,0,-5.6*PX,.02)}};av.aR=arm(-1,'armR');av.aL=arm(1,'armL');
  const leg=(s,k)=>{const hp=G(body,s*2*PX,-.03,0);put(hp,k,-3*PX,0,6);const kn=G(hp,0,-6*PX,0);put(kn,k,-3*PX,6,12);return{hp,kn}};av.lR=leg(-1,'legR');av.lL=leg(1,'legL');
  const head=av.head=G(torso,0,T-.03,0);put(head,'head',4*PX);av.hi=head;av.skirt=av.cape=av.wings=null;av.faces=null;av.fm=null;av.hd2=null}
