import * as THREE from 'three';
import { U, weatherize } from './weather.js';
import { FOTO } from './folhas.js';
import { plantaArvores } from './arvore.js';
// Gráficos Ultra: texturas com detalhe de foto, peixes e bichos esculpidos e pelo de verdade.
// Nada daqui é baixado enquanto a opção está desligada, e desligar devolve o visual de sempre.
export const UL={on:false},PESCA={f:null};
const P=Math.PI,PT=new URL('../ultra/',import.meta.url),TX={},BI={},TL=new THREE.TextureLoader;
const foto=(n,cor=true)=>TX[n]??=TL.loadAsync(new URL(n+'.webp',PT).href).then(t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=16;if(cor)t.colorSpace=THREE.SRGBColorSpace;return t.image.decode?.().catch(()=>{}).then(()=>t)??t}).catch(e=>{delete TX[n];throw e});
const A={'<i2':Int16Array,'|i1':Int8Array,'<u2':Uint16Array,'|u1':Uint8Array,'<u4':Uint32Array};
const bicho=n=>BI[n]??=(async()=>{const b=Uint8Array.from(atob((await import(new URL(n+'.js',PT).href)).default),c=>c.charCodeAt(0)).buffer,l=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,l))),k=q=>h.k[q]&&new A[h.k[q][2]](b,4+l+h.k[q][0],h.k[q][1]);return{e:h.e,p:Float32Array.from(k('p'),v=>v/32767*h.e),n:k('n'),i:k('i'),u:k('u'),c:k('c')}})().catch(e=>{delete BI[n];throw e});
// malha pronta; pelagem [cor, cor do peito] pinta quem tem pelo
function malha(b,pelo){const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.BufferAttribute(b.n,3,true));g.setIndex(new THREE.BufferAttribute(b.i,1));if(b.u&&!pelo)g.setAttribute('uv',new THREE.BufferAttribute(b.u,2,true));if(b.c){const f=Float32Array.from(b.c,v=>(v/255)**2.2),w=new Float32Array(f.length/3);if(pelo){const[x,y]=pelo.map(c=>new THREE.Color(c));for(let i=0;i<w.length;i++){const p=b.u[i*2]/65535,q=b.u[i*2+1]/65535;w[i]=Math.min(1,p+q);f[i*3]+=x.r*p+y.r*q;f[i*3+1]+=x.g*p+y.g*q;f[i*3+2]+=x.b*p+y.b*q}g.setAttribute('pelo',new THREE.BufferAttribute(w,1))}g.setAttribute('color',new THREE.BufferAttribute(f,3))}g.computeBoundingSphere();return g}
// ---------- pelo: camadas finas por cima do corpo, cada fio um pouco diferente do outro ----------
const PM={},ID=new THREE.Matrix4;
function matPelo(len,fio,N,dens=.95){return PM[[len,fio,N]]??=(()=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,side:2});m.onBeforeCompile=s=>{s.uniforms.uTime=U.uTime;s.vertexShader='attribute float pelo;varying float vL,vW;varying vec3 vB;uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vL=(float(gl_InstanceID)+1.)/${N}.;vW=pelo;vB=position;{float l=${len.toFixed(4)}*vL*pelo;transformed+=normal*l;transformed+=vec3(sin(uTime*1.7+position.y*9.)*.12,-.42,-.3)*l*vL;}`);s.fragmentShader=`varying float vL,vW;varying vec3 vB;
 float hp(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {vec3 q=vB*${fio.toFixed(1)},c=floor(q);float h=hp(c),h2=hp(c+31.7);vec3 f=fract(q)-.5;if(vW<.05||h>${dens.toFixed(2)}||vL>.25+.75*h2||dot(f,f)>mix(.62,.06,vL*vL))discard;diffuseColor.rgb*=mix(.42,1.22,vL)*(.8+.4*h);}`)};m.customProgramCacheKey=()=>'pelo'+[len,fio,N];return m})()}
export function pelo(m,len,fio,N=14){if(m.userData.pl)return m.userData.pl;if(!m.geometry.attributes.pelo){const n=m.geometry.attributes.position.count;m.geometry.setAttribute('pelo',new THREE.BufferAttribute(new Float32Array(n).fill(1),1))}const f=new THREE.InstancedMesh(m.geometry,matPelo(len,fio,N),N);for(let i=0;i<N;i++)f.setMatrixAt(i,ID);f.receiveShadow=true;f.castShadow=false;f.frustumCulled=false;m.add(f);return m.userData.pl=f}
export const FIO={gato:[.013,430],cao:[.019,380],capivara:[.024,300],pinguim:[.0055,520],arara:[.007,420]};
// ---------- peixes ----------
const PEIXE={palhaco:[.34,7],tang:[.42,6],amarelo:[.36,7],mourisco:[.46,5.5],pargo:[.55,6],barra:[.62,6]};
async function matPeixe(n,molha,nor,amp=.075,vel=9){const m=molha(new THREE.MeshStandardMaterial({map:await foto(n),roughness:.34,metalness:.08,side:2}),0,0,'u'+n);m.map.flipY=false;m.map.needsUpdate=true;if(nor){m.normalMap=await foto(n+'_n',false);m.normalMap.flipY=false;m.normalMap.needsUpdate=true}const ob=m.onBeforeCompile;m.onBeforeCompile=s=>{ob(s);s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 {float ph=0.;
 #ifdef USE_INSTANCING
 ph=instanceMatrix[3].x*2.1+instanceMatrix[3].z*1.7;
 #endif
 float k=clamp(.62-position.z,0.,1.2);transformed.x+=sin(uTime*${vel.toFixed(1)}+ph+position.z*5.5)*k*k*${amp.toFixed(3)};}`)};return m}
// grão de pedra e madeira em tudo que era cor lisa, projetado pelos três lados
function grao(m,t,esc,forca,v){const ob=m.onBeforeCompile,ck=m.customProgramCacheKey,k=ck.call(m);m.onBeforeCompile=(s,r)=>{ob.call(m,s,r);s.uniforms.uGr={value:t};s.fragmentShader='uniform sampler2D uGr;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 float grd=distance(cameraPosition,${v});if(grd<42.){vec3 q=${v}*${esc.toFixed(2)},gn=abs(normalize(cross(dFdx(${v}),dFdy(${v}))));gn=pow(gn,vec3(6.));gn/=gn.x+gn.y+gn.z;float gr=texture2D(uGr,q.zy).r*gn.x+texture2D(uGr,q.xz).r*gn.y+texture2D(uGr,q.xy*vec2(1.,.6)).r*gn.z;gr=mix(1.,gr*2.,${forca.toFixed(2)}*smoothstep(42.,20.,grd));diffuseColor.rgb*=gr;roughnessFactor=clamp(roughnessFactor*(1.35-.35*gr),.04,1.);}`)};m.customProgramCacheKey=()=>k+'gr'+esc;m.needsUpdate=true;desfaz.push(()=>{m.onBeforeCompile=ob;m.customProgramCacheKey=ck;m.needsUpdate=true})}
// ---------- liga e desliga ----------
let desfaz=[],vez=0;
const troca=(o,k,v)=>{const a=o[k];o[k]=v;desfaz.push(()=>o[k]=a)};
async function textura(m,n,{rep,cor,nor,esc=1,imp}={}){const[a,b]=await Promise.all([foto(n),nor===false?null:foto(n+'_n',false)]);return()=>{const usa=t=>{const c=t.clone();const r=rep||(m.map?m.map.repeat.toArray():[1,1]);c.repeat.set(...r);c.needsUpdate=true;desfaz.push(()=>c.dispose());return c};const novo=!m.normalMap;troca(m,'map',usa(a));if(b){troca(m,'normalMap',usa(b));const e=m.normalScale.clone();m.normalScale.setScalar(esc);desfaz.push(()=>m.normalScale.copy(e))}if(cor){const c=m.color.clone();m.color.setRGB(...cor);desfaz.push(()=>m.color.copy(c))}if(novo&&b){m.needsUpdate=true;desfaz.push(()=>m.needsUpdate=true)}}}
export function apaga(){vez++;UL.on=false;FOTO.f=FOTO.c=null;for(const f of desfaz.reverse())f();desfaz=[]}
export async function acende(world,gatos=[]){apaga();const eu=vez,u=world.ult||{},T=[],uni=async(o,k,n,c)=>{const t=await foto(n,c);return()=>troca(o,'value',t)};
  if(u.chao){const c=u.chao;T.push(uni(c.tP,0,'pedra'),uni(c.tPn,0,'pedra_n',false),uni(c.tL,0,'laje'),uni(c.tLn,0,'laje_n',false),uni(c.tG,0,'grama'),uni(c.tA,0,'areia'))}
  if(u.parede)T.push(textura(u.parede,'reboco',{esc:.8}),textura(u.telha,'telha',{esc:1.15}));
  if(u.mata)T.push(textura(u.mata,'grama',{esc:.9}));
  if(u.casca)T.push((async()=>{const f=u.casca();return f?textura(f,'casca',{rep:[3,2],esc:1.3}):()=>{}})());
  if(u.rua)T.push(textura(u.rua,'pedra',{cor:u.corRua,esc:1.1}));if(u.calcada)T.push(textura(u.calcada,'laje',{cor:u.corCalcada,esc:.9}));
  if(u.piso)T.push(textura(u.piso,'madeira',{rep:u.repPiso,cor:u.corPiso,esc:1}));
  if(u.interior)T.push((async()=>{const b=await foto('reboco_n',false);return()=>{const c=b.clone();c.repeat.set(4,1.2);c.needsUpdate=true;troca(u.interior,'normalMap',c);u.interior.normalScale.setScalar(.45);u.interior.needsUpdate=true;desfaz.push(()=>{c.dispose();u.interior.needsUpdate=true})}})());
  // gaivotas e golfinhos
  for(const[k,n]of[['gaivota','gaivota'],['golfinho','golfinho']])if(u[k])T.push((async()=>{const g=malha(await bicho(n));return()=>{troca(u[k],'geometry',g);desfaz.push(()=>g.dispose())}})());
  // o mundo debaixo d'água
  const la=world.lagoF?.ult;if(la)T.push((async()=>{const mar=world.place==='porto',L=mar?['palhaco','tang','amarelo','mourisco','pargo','barra']:['pargo','barra','amarelo','palhaco','tang'],por=Math.ceil(la.nf/L.length),M=await Promise.all(L.map(async n=>{const[g,m]=await Promise.all([bicho(n),matPeixe(n,la.molhado,n==='barra')]);const q=malha(g).scale(...Array(3).fill(PEIXE[n][0])),i=new THREE.InstancedMesh(q,m,por);i.frustumCulled=false;i.castShadow=false;return i})),gn=mar?'tubarao':'barra',gg=malha(await bicho(gn)),gm=await matPeixe(gn,la.molhado,true,.11,3.2);
    return()=>{const G=new THREE.Mesh(gg,gm);G.scale.setScalar(mar?6:5.2);G.position.y=mar?.12:-.35;la.liga(M,G);desfaz.push(()=>{la.liga(null);gg.dispose();for(const i of M){i.geometry.dispose();i.dispose()}})}})());
  // os peixinhos coloridos perto da superfície do lago
  if(u.raso)T.push((async()=>{const M=await Promise.all(['palhaco','amarelo','tang'].map(async n=>{const[b,m]=await Promise.all([bicho(n),matPeixe(n,la.molhado)]);const i=new THREE.InstancedMesh(malha(b).scale(...Array(3).fill(PEIXE[n][0]*1.25)),m,6);i.frustumCulled=false;return i}));return()=>{u.raso(M);desfaz.push(()=>{u.raso(null);for(const i of M){i.geometry.dispose();i.dispose()}})}})());
  // peixe fisgado também é de verdade
  T.push((async()=>{const L=await Promise.all(['pargo','barra','amarelo','tang'].map(async n=>{const[b,t]=await Promise.all([bicho(n),foto(n)]);t.flipY=false;t.needsUpdate=true;return[malha(b).scale(.5,.5,.5).rotateY(P/2),t]}));return()=>{PESCA.f=(q,i)=>{const[g,t]=L[i%L.length],m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:t,roughness:.3,metalness:.1,side:2}));m.castShadow=true;return m};desfaz.push(()=>PESCA.f=null)}})());
  // folha de foto em todas as árvores do lugar
  T.push((async()=>{const[f,c]=await Promise.all([foto('folha'),foto('folha_c')]);return()=>{for(const t of[f,c])t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;FOTO.f=f;FOTO.c=c;const V=new Set;world.root.traverse(o=>{for(const m of[].concat(o.material||[]))if(m.userData?.folha&&!V.has(m)){V.add(m);if(m.map!==FOTO[m.userData.folha])troca(m,'map',FOTO[m.userData.folha])}})}})());
  if(u.arv)T.push((async()=>{const[a,b,c]=await Promise.all([foto('casca'),foto('casca_n',false),foto('folha_c')]);return()=>{const m=weatherize(new THREE.MeshStandardMaterial({vertexColors:true,color:'#8d765f',roughness:.95,map:a,normalMap:b,normalScale:new THREE.Vector2(1.4,1.4)}),{shelter:false}),[add,l,cor]=u.copas(),f=plantaArvores(add,u.arv,l,cor,m,c);desfaz.push(()=>{f();m.dispose()})}})());
  // o mascote do café
  if(u.mascote)T.push((async()=>{const m=u.mascote,b=m.pelagem&&await bicho('gato');return()=>{const v=m.geometry;let g=null;if(b){g=malha(b,m.pelagem).scale(.8,.8,.8);m.geometry=g}pelo(m,...FIO[b?'gato':'cao'],16);desfaz.push(()=>{const f=m.userData.pl;if(f){m.remove(f);m.userData.pl=null}m.geometry=v;g?.dispose()})}})());
  if(gatos.length)T.push((async()=>{const b=await bicho('gato'),C={};return()=>{for(const s of gatos){const k=s.pelagem.join(),g=C[k]??=malha(b,s.pelagem),v=s.geometry;s.geometry=g;desfaz.push(()=>{s.geometry=v;const f=s.userData.pl;if(f){s.remove(f);s.userData.pl=null}})}desfaz.push(()=>Object.values(C).forEach(g=>g.dispose()))}})());
  if(u.liso||la)T.push((async()=>{const t=await foto('grao',false);return()=>{for(const[m,e,f]of u.liso||[])grao(m,t,e,f,'vWP');if(la)grao(la.pedra,t,.7,1,'vAQ')}})());
  const F=await Promise.all(T);if(eu!==vez)return false;for(const f of F)f();UL.on=true;return true}
