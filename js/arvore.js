import * as THREE from 'three';
import { Batch, rng } from './util.js';
import { copaFolhas, matFolhas } from './folhas.js';
import { quadras, LOD } from './floresta.js';
// Árvores da cidade no Ultra: raiz abrindo no pé, tronco torto, galhos entrando na copa e folhagem cheia por dentro
const S=Math.sin,C=Math.cos;
// formas: altura do tronco, raio, centro da copa, raios da copa, galhos, torto
const F=[[1.7,.12,2.3,1.05,.95,7,.10],[.9,.13,3.1,.62,2.9,0,.02],[1.5,.18,2.1,1.4,1,8,.2],[4.6,.22,5.1,2.5,.9,9,.32]];
function galhada(k,sem){const[h,r,cy,rx,ry,ng,tor]=F[k],R=rng(90+k*7+sem),b=new Batch,a0=R()*6,T=(p,r0,r1,s=8)=>{const cu=new THREE.CatmullRomCurve3(p.map(q=>new THREE.Vector3(...q))),n=p.length*4,g=new THREE.TubeGeometry(cu,n,1,s),P=g.attributes.position,u=g.attributes.uv,L=cu.getLength();for(let i=0;i<=n;i++){const c=cu.getPointAt(i/n),t=i/n;for(let j=0;j<=s;j++){const q=i*(s+1)+j;let e=r0+(r1-r0)*Math.pow(t,.75);if(p.raiz)e*=1+.85*Math.exp(-t*L/(r*1.6))*(1+.35*S(j/s*Math.PI*2*3+a0));e*=1+.07*S(j*2.1+t*L*5+a0);P.setXYZ(q,c.x+(P.getX(q)-c.x)*e,c.y+(P.getY(q)-c.y)*e,c.z+(P.getZ(q)-c.z)*e);u.setXY(q,j/s*.5,t*L*.32)}}g.computeVertexNormals();b.add(g,'#fff')};
  const topo=k===1?cy+ry*.55:cy+ry*.1,pt=t=>[S(a0+t*2.4)*tor*t*(1.2-t*.4),-.12+(topo+.12)*t,C(a0*1.3+t*2)*tor*t*(1.2-t*.4)],tr=[0,.15,.35,.6,.8,1].map(pt);tr.raiz=1;T(tr,r*1.02,r*(k===1?.2:.42),11);
  for(let i=0;i<ng;i++){const t=(h*.80+(topo-h*.8)*i/ng*.8)/topo,o=pt(t),a=i*2.39996+a0,l=rx*(.62+R()*.26),sb=ry*(.25+R()*.5);T([o,[o[0]+S(a)*l*.35,o[1]+sb*.35,o[2]+C(a)*l*.35],[o[0]+S(a+.15)*l*.72,o[1]+sb*.75,o[2]+C(a+.15)*l*.72],[o[0]+S(a+.05)*l,o[1]+sb,o[2]+C(a+.05)*l]],r*.42,r*.09,6);if(k!==0||i%2){const q=[o[0]+S(a)*l*.45,o[1]+sb*.45,o[2]+C(a)*l*.45],a2=a+(i%2?.8:-.8);T([q,[q[0]+S(a2)*l*.25,q[1]+sb*.22,q[2]+C(a2)*l*.25],[q[0]+S(a2)*l*.5,q[1]+sb*.34,q[2]+C(a2)*l*.5]],r*.2,r*.06,5)}}
  return b.mesh(new THREE.MeshBasicMaterial).geometry}
// l: [tipo,x,y,z,tamanho]; copas: matrizes e cores das copas grandes
export function plantaArvores(add,l,copas,cor,casca,foto){const L=[],mf=matFolhas({neutro:1,luz:[.95,1.05,.6],k:'ultra'}),ad=m=>(L.push(m),add(m)),M4=(x,y,z,a,s)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),a),new THREE.Vector3(s,s,s));if(foto){mf.map=foto;mf.alphaTest=.36}
  for(let k=0;k<4;k++)for(let v=0;v<2;v++){const q=l.filter((e,i)=>e[0]===k&&i%2===v);if(q.length)quadras(ad,galhada(k,v),casca,q.map(([,x,y,z,s])=>M4(x,y,z,x*7+z*3,s)),{cast:true,q:44})}
  const cheia=(n,t)=>{const g=copaFolhas(n,t,11,{esc:'#59664c',cla:'#f4f6ea',alt:'#fffbd8'}),p=g.attributes.position;for(let i=0;i<p.count;i+=4){const n=i/4,e=n%3===0?.62:n%3===1?.86:1,b=n%4===0?-.55:0;for(let j=0;j<4;j++)p.setXYZ(i+j,p.getX(i+j)*e,p.getY(i+j)*e*1.08+b*(1-e*.4),p.getZ(i+j)*e)}g.computeBoundingSphere();return g},g=cheia(210,.235),gl=cheia(84,.365);quadras(ad,g,mf,copas,{cast:true,q:44,cor,lon:gl});
  return()=>{for(let i=LOD.length;i--;)if(L.includes(LOD[i].m))LOD.splice(i,1);gl.dispose();for(const m of L){m.parent?.remove(m);m.dispose?.()}g.dispose();mf.dispose()}}
