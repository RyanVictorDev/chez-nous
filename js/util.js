import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), lerp=(a,b,t)=>a+(b-a)*t;
// altura do personagem: 5 é o normal, -20 fica menor que uma cadeira
// gravidade do lugar (1 = Terra)
export const GRAV={k:1};
export const altura=h=>h>=0?.88+h*.024:.88+h*.031;
export const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function cv(w,h,draw,ler){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d',ler?{willReadFrequently:true}:undefined),w,h);return c}
// desenho que depois vai ser lido (mapa de altura): fica na memória comum, bem mais rápido de ler
export const cvl=(w,h,d)=>cv(w,h,d,1);
export function tex(c,{rx=1,ry=1,srgb=true}={}){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t}
// mapa de normais a partir de um canvas de altura
export function normalMap(c,k=2){const w=c.width,h=c.height,s=c.getContext('2d').getImageData(0,0,w,h).data;
  return cv(w,h,g=>{const o=g.createImageData(w,h),H=(x,y)=>s[(((y+h)%h)*w+(x+w)%w)*4]/255;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(H(x-1,y)-H(x+1,y))*k,dy=(H(x,y+1)-H(x,y-1))*k,l=1/Math.hypot(dx,dy,1),i=(y*w+x)*4;
      o.data[i]=(dx*l*.5+.5)*255;o.data[i+1]=(dy*l*.5+.5)*255;o.data[i+2]=(l*.5+.5)*255;o.data[i+3]=255}
    g.putImageData(o,0,0)})}
const M=new THREE.Matrix4,Q=new THREE.Quaternion,EU=new THREE.Euler,V=new THREE.Vector3,S=new THREE.Vector3;
export function mat4(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx){return new THREE.Matrix4().compose(V.set(x,y,z),Q.setFromEuler(EU.set(rx,ry,rz)),S.set(sx,sy,sz))}
export function paint(geo,color){let g=geo.index?geo.toNonIndexed():geo.clone();const n=g.attributes.position.count,c=new THREE.Color(color),a=new Float32Array(n*3);
  for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}
  for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
  g.setAttribute('color',new THREE.BufferAttribute(a,3));return g}
// Junta muitas peças pintadas em uma malha só (poucas chamadas de desenho)
export class Batch{
  constructor(){this.l=[];this.base=null}
  add(geo,color,m){const g=paint(geo,color);if(m)g.applyMatrix4(m);if(this.base)g.applyMatrix4(this.base);this.l.push(g);return this}
  box(w,h,d,x,y,z,c,rx=0,ry=0,rz=0){return this.add(new THREE.BoxGeometry(w,h,d),c,mat4(x,y,z,rx,ry,rz))}
  cyl(a,b,h,x,y,z,c,rx=0,ry=0,rz=0,seg=18){return this.add(new THREE.CylinderGeometry(a,b,h,seg),c,mat4(x,y,z,rx,ry,rz))}
  ball(r,x,y,z,c,sx=1,sy=1,sz=1,seg=14){return this.add(new THREE.SphereGeometry(r,seg,Math.max(6,seg*.7|0)),c,mat4(x,y,z,0,0,0,sx,sy,sz))}
  tor(R,r,x,y,z,c,rx=0,ry=0,rz=0,arc=Math.PI*2){return this.add(new THREE.TorusGeometry(R,r,7,26,arc),c,mat4(x,y,z,rx,ry,rz))}
  lathe(pts,x,y,z,c,seg=20){return this.add(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg),c,mat4(x,y,z))}
  tube(pts,r,c,seg=24){return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),seg,r,7),c)}
  at(x,y,z,ry=0,s=1){this.base=mat4(x,y,z,0,ry,0,s);return this}
  home(){this.base=null;return this}
  mesh(material,{cast=true,recv=true}={}){const m=new THREE.Mesh(mergeGeometries(this.l),material);m.castShadow=cast;m.receiveShadow=recv;this.l=[];return m}
}
export const GLSL_NOISE=`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec3 h31(float p){vec3 q=fract(vec3(p)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
`;
