import * as THREE from 'three';
import { Batch, mat4, rng } from './util.js';
import { floorY } from './world.js';
// A parte nova do mapa: píer com deque nos lugares com água, laguinho nos outros, pontas da rua com vida
const P=Math.PI,F=.12;
export const RUA=30;            // até onde dá pra andar pros lados
const SECO=['marrakech','neve','espaco'];
export const temPier=p=>!SECO.includes(p);
export function amplia(K,place,spots){const{om,lg,col,seats,add,T}=K,o=new Batch,praia=place==='rio'||place==='nordeste',ext={areas:[],cama:null,agua:-2,zcam:0};
  const mad={toquio:['#8a6448','#7a563c'],novayork:['#8f8478','#7f7468'],londres:['#6f5844','#614b39']}[place]||['#a87c52','#96693f'];
  const poste=(x,z,h=2.6)=>{om.cyl(.035,.05,h,x,F+h/2,z,T.lampc);om.box(.34,.04,.04,x,F+h,z,T.lampc);lg.ball(.13,x,F+h-.14,z,'#ffd592',1,1.15,1,12);col.c.push([x,z,.12])};
  const banco=(x,z,r)=>{const c=Math.cos(r),s=Math.sin(r);o.at(x,F,z,r);for(let i=0;i<4;i++)o.box(1.5,.04,.1,0,.42,-.15+i*.115,mad[0]);for(let i=0;i<2;i++)o.box(1.5,.12,.035,0,.62+i*.17,-.24,mad[1],-.12);for(const q of[-.6,.6])o.box(.07,.42,.4,q,.2,0,mad[1]);o.home();for(const q of[-.38,.38])seats.push({id:seats.length,x:x+c*q,z:z-s*q,y:F+.42,r});col.c.push([x-c*.4,z+s*.4,.3],[x+c*.4,z-s*.4,.3])};
  const cama=(x,z)=>{const R=1.45;om.tor(R,.055,x,F+.36,z,'#3a4452',P/2);for(let i=0;i<8;i++){const a=i/8*P*2;om.cyl(.03,.03,.36,x+Math.cos(a)*R,F+.18,z+Math.sin(a)*R,'#3a4452',0,0,0,7)}for(let i=0;i<20;i++){const a=i/20*P*2;o.add(new THREE.BoxGeometry(.3,.035,.44),i%2?'#ff5a47':'#ffd23c',mat4(x+Math.cos(a)*(R-.14),F+.4,z+Math.sin(a)*(R-.14),0,P/2-a))}const m=add(new THREE.Mesh(new THREE.CircleGeometry(R-.3,36),new THREE.MeshStandardMaterial({color:'#1c2430',roughness:.7})));m.rotation.x=-P/2;m.position.set(x,F+.39,z);ext.cama=[x,z,R-.05,.3];ext.pano=m;o.add(new THREE.RingGeometry(.34,.42,32).rotateX(-P/2),'#ff5a47',mat4(x,F+.395,z))};
  // claridade quente das lâmpadas no chão
  const claro=(x,z,w,d,k=1)=>{const m=add(new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.ShaderMaterial({uniforms:{l:K.uLamp,k:{value:k}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float l,k;void main(){float r=k>1.5?smoothstep(1.,.75,max(abs(u.x),abs(u.y)))*(.55+.45*smoothstep(.2,.95,max(abs(u.x),abs(u.y)))):pow(max(0.,1.-length(u)),1.7);gl_FragColor=vec4(vec3(1.,.55,.22)*r*l*.2,1.);}'})));m.rotation.x=-P/2;m.position.set(x,F+.012,z);m.renderOrder=6;return m};ext.claros=[];const cl=(...a)=>ext.claros.push(claro(...a));
  const isca=(x,z)=>{o.cyl(.15,.12,.26,x,F+.13,z,'#3b7f8f',0,0,0,14);o.cyl(.135,.135,.02,x,F+.24,z,'#7fc4d0',0,0,0,14);o.tube([[x-.14,F+.25,z],[x,F+.44,z],[x+.14,F+.25,z]],.01,'#c9ccd2',10);o.tube([[x+.2,F,z],[x+.3,F+1.05,z-.05]],.014,'#c99a4a',4);col.c.push([x,z,.18])};
  const pesca=(x,z,r)=>spots.push({k:'pesca',x,z,vr:r,label:'Pescar',r:.95});
  if(temPier(place)){const px=praia?.5:0,z0=praia?22.7:14.6,z1=praia?33:22,z2=z1+9.5,W=7.2,w=praia?1.05:1.35;ext.pier=[px,z0,z1,z2,W,w];ext.agua=praia?-.12:-2;ext.areas.push([px-w,px+w,z0,z1+.3],[px-W,px+W,z1,z2]);ext.zcam=z2+8;
    // tábuas
    const R=rng(5),tab=(x0,x1,a,b)=>{for(let z=a;z<b;z+=.3){const k=R();o.box(x1-x0,.07,.275,(x0+x1)/2,F-.045+k*.008,z+.15,k>.5?mad[0]:mad[1])}};tab(px-w-.1,px+w+.1,praia?z0-.6:15.05,z1);tab(px-W-.1,px+W+.1,z1,z2+.1);
    const est=(x,z)=>o.cyl(.13,.15,praia?2.4:3.6,x,F-(praia?.95:1.75),z,mad[1],0,0,0,9);for(let z=(praia?z0+2:17);z<z1;z+=2.4)for(const s of[-1,1])est(px+s*w,z);for(let x=-W;x<=W;x+=W/3)for(const z of[z1+.1,z2-.1])est(px+x,z);o.box(W*2+.2,.22,.14,px,F-.18,z2+.1,mad[1]);for(const s of[-1,1])o.box(.14,.22,z2-z1,px+s*(W+.1),F-.18,(z1+z2)/2,mad[1]);
    // guarda-corpo de corda
    const corda=(L)=>{for(const[x,z]of L){o.cyl(.05,.06,.82,x,F+.4,z,mad[1],0,0,0,8);o.ball(.07,x,F+.84,z,'#e9dcc0',1,.8,1,8)}for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1];o.tube([[a[0],F+.74,a[1]],[(a[0]+b[0])/2,F+.6,(a[1]+b[1])/2],[b[0],F+.74,b[1]]],.018,'#e9dcc0',10)}};
    const n=praia?5:4;for(const s of[-1,1]){corda(Array.from({length:n},(_,i)=>[px+s*(w+.04),(praia?z0+.6:15.7)+i*(z1-(praia?z0+.6:15.7))/(n-1)]));corda([[px+s*(w+.04),z1+.04],[px+s*(W+w)/2,z1+.04],[px+s*W,z1+.04],[px+s*W,z1+2.6]]);corda([[px+s*W,z1+5.4],[px+s*W,z2-.05],[px+s*(W-1.4),z2-.05]])}
    // luzinhas
    const V=[[px-W+.15,z1+.2],[px+W-.15,z1+.2],[px+W-.15,z2-.2],[px-W+.15,z2-.2]];for(const[x,z]of V){o.cyl(.05,.07,3.1,x,F+1.55,z,mad[1],0,0,0,8);col.c.push([x,z,.14])}for(let i=0;i<4;i++){const a=V[i],b=V[(i+1)%4],N=14,pt=t=>[a[0]+(b[0]-a[0])*t,F+3.05-Math.sin(t*P)*.55,a[1]+(b[1]-a[1])*t];om.tube(Array.from({length:9},(_,k)=>pt(k/8)),.009,'#22242a',24);for(let k=1;k<N;k++){const[x,y,z]=pt(k/N);lg.ball(.055,x,y-.07,z,['#ffcf7a','#ffb45a','#ffe2a8'][k%3],1,1.2,1,8)}}
    // boias, caixotes, barril
    for(const s of[-1,1]){o.tor(.3,.085,px+s*(W-.02),F+.5,z1+1.3,'#f3ece0',0,P/2);for(let i=0;i<4;i++)o.tor(.3,.09,px+s*(W-.02),F+.5,z1+1.3,'#e2453a',0,P/2,i*P/2,.4)}
    o.box(.8,.7,.8,px+5.9,F+.35,z1+1.1,mad[0]);o.box(.6,.55,.6,px+5.8,F+.97,z1+1,mad[1],0,.4);col.b.push([px+5.5,px+6.3,z1+.7,z1+1.5]);
    cama(px-4.4,z1+3.4);banco(px+3.4,z1+4.6,0);banco(px-1.6,z2-3.1,0);
    for(const x of[-5.4,-2.6,0,2.6,5.4])pesca(px+x,z2-.55,0);for(const s of[-1,1])pesca(px+s*(W-.5),z1+4,s*P/2);isca(px-1.35,z2-.5);isca(px+3.9,z2-.5);
    ext.fogos=[px+1.4,z2-.8];cl(px,(z1+z2)/2,W*2+.2,z2-z1,2);
  }else{
    // laguinho: oásis, buraco no gelo ou cratera brilhante
    const lx=25,lz=18.6,A=3.5,B=2.5,C={marrakech:['#1f8f98','#0d4a56'],neve:['#5ab0d8','#12466e'],espaco:['#5affd0','#1a4a9a']}[place];ext.agua=F-.02;ext.lago=[lx,lz,A,B];
    const m=add(new THREE.Mesh(new THREE.CircleGeometry(1,56),new THREE.ShaderMaterial({uniforms:{t:K.uTime,n:K.uNight,a:{value:new THREE.Color(C[0])},b:{value:new THREE.Color(C[1])},g:{value:place==='espaco'?1:0}},vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 p;uniform float t,n,g;uniform vec3 a,b;void main(){float r=length(p),w=sin(p.x*17.+t*1.3+sin(p.y*9.+t))*sin(p.y*15.-t*1.1+sin(p.x*8.));vec3 c=mix(b,a,smoothstep(.45,1.,r)*.8+w*.09);c+=smoothstep(.82,.97,w)*.5;c*=mix(1.-.72*n,1.25+.25*sin(t*1.7+r*6.),g);gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`})));m.rotation.x=-P/2;m.scale.set(A,B,1);m.position.set(lx,F+.015,lz);
    const R=rng(4);for(let i=0;i<26;i++){const a=i/26*P*2+R()*.1,x=lx+Math.cos(a)*(A+.12),z=lz+Math.sin(a)*(B+.12),s=.2+R()*.16;o.ball(s,x,F+.04,z,place==='neve'?(i%3?'#f3f7fd':'#b9d6ea'):place==='espaco'?(i%3?'#8a90a0':'#6f7688'):(i%3?'#b98a5f':'#9a6f4a'),1.2,.7,1,8)}
    if(place==='marrakech')for(let i=0;i<34;i++){const a=R()*P*2,x=lx+Math.cos(a)*(A+.25+R()*.3),z=lz+Math.sin(a)*(B+.25+R()*.3);if(z<lz-1.6)continue;o.tube([[x,F,z],[x+(R()-.5)*.2,F+.5,z],[x+(R()-.5)*.5,F+.8+R()*.3,z]],.018,i%2?'#4f8a3a':'#6fa044',5)}
    if(place==='espaco')for(let i=0;i<7;i++){const a=P*.1+i*.42;lg.ball(.1+R()*.08,lx+Math.cos(a)*(A+.5),F+.1,lz+Math.sin(a)*(B+.5),i%2?'#5affd0':'#ff8ae0',1,1.5,1,8)}
    for(let i=0;i<14;i++){const a=i/14*P*2;col.c.push([lx+Math.cos(a)*(A-.55),lz+Math.sin(a)*(B-.55),.75])}col.c.push([lx,lz,1.7],[lx-1.4,lz,1.5],[lx+1.4,lz,1.5]);
    for(const a of[-P*.5,-P*.78,-P*.22,P*.97,P*.5]){const x=lx+Math.cos(a)*(A+.62),z=lz+Math.sin(a)*(B+.62);pesca(x,z,Math.atan2(lx-x,lz-z))}isca(lx-1.2,lz-B-.6);
    cama(27.4,13.4);banco(21.6,14.4,0);poste(20.2,16.9);poste(28.6,16);cl(20.2,16.9,6,6);cl(28.6,16,6,6)}
  // pontas da rua
  for(const s of[-1,1]){poste(s*20.4,4.1,3);poste(s*27.5,4.1,3);cl(s*20.4,3.2,6.5,2.5);cl(s*27.5,3.2,6.5,2.5);if(temPier(place)){poste(s*24.5,12,3);banco(s*22,13.8,0);banco(s*27,13.8,0)}
    // barraquinha
    const x=s*24,q=['#e2574c','#3b8f9b','#f0b429','#7a4fb0'][(place.length+(s>0?1:0))%4];o.at(x,F,2.5);o.box(2.4,.95,.9,0,.475,0,mad[0]);o.box(2.5,.06,1.05,0,.98,0,mad[1]);for(const a of[-1.15,1.15])o.box(.07,2.3,.07,a,1.15,-.4,mad[1]),o.box(.07,2.1,.07,a,1.05,.42,mad[1]);for(let i=0;i<8;i++)o.box(.33,.04,1.35,-1.155+i*.33,2.24,.08,i%2?'#f7efe0':q,.16);for(let i=0;i<8;i++)o.box(.33,.2,.03,-1.155+i*.33,2.04,.75,i%2?'#f7efe0':q);for(let i=0;i<14;i++)o.ball(.09+((i*7)%3)*.012,-1+(i%7)*.33,1.08+(i>6?.13:0),(i>6?-.12:.12),['#e2574c','#f0b429','#7ab04a','#f08a3a','#c9507a'][(i*3+(s>0?2:0))%5],1,.95,1,8);o.home();lg.ball(.08,x,F+1.98,2.5,'#ffcf7a',1,1,1,8);col.b.push([x-1.3,x+1.3,1.9,3.15])}
  ext.claros.push(add(o.mesh(K.mOut)));return ext}
// dá pra pisar aqui? (fora da rua antiga)
export const noPier=(E,x,z,r)=>!!E&&E.areas.some((a,i)=>x>a[0]+r*.6&&x<a[1]-r*.6&&z>a[2]&&z<a[3]-r);
