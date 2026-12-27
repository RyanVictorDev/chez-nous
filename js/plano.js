import * as THREE from 'three';
import { cv, rng, clamp, lerp, smooth } from './util.js';
// Porto Lume: o plano da cidade. Relevo, ruas, escadarias e a pintura do chão. Mar em z baixo, morro subindo em z alto.
const S=Math.sin,C=Math.cos;
export const AGUA=-.25,L=88,N=176,CZ=100;
export const LUG={praca:[4,72,13,2.4],alta:[0,143,12,17],igreja:[0,158,9,17.5],mirante:[43,153,6.5,20.5],torre:[4,88.4,3.6,3],farol:[66,33,8,4.6],recife:[-8,27],roda:[20,17.5]};
export const RUAS=[
 [[-60,56,1.3],[-30,55,1.1],[0,53,1],[30,53,1],[53,56,1.2],[66,68,3]],
 [[66,68,3],[61,80,5],[47,90,7.2],[28,98,9],[0,105,10],[-24,104,11],[-44,108,12.4],[-58,118,14]],
 [[-58,118,14],[-55,132,15.6],[-38,141,16.6],[-14,143,17],[14,143,17],[38,138,17.2],[60,125,14.4],[73,106,10],[75,86,6],[66,68,3]],
 [[-58,118,14],[-71,104,11],[-75,86,7],[-71,68,3],[-60,56,1.3]]];
// escadarias: de, até, meia largura
export const ESC=[[[-11,83.4,2.9],[-7,101,10],1.7],[[-4,108.9,10.05],[-2,131.6,17],1.8],[[39.4,141.8,17.25],[41.4,147.6,20.5],1.5],[[-46,111.4,12.5],[-42,137.2,16.5],1.4]];
// ruas em pontos de quase um metro
export const PTS=RUAS.map(r=>{const c=new THREE.CatmullRomCurve3(r.map(p=>new THREE.Vector3(p[0],p[2],p[1])),false,'centripetal');const n=Math.round(c.getLength()/.9);return c.getSpacedPoints(n).map(p=>[p.x,p.z,p.y])});
const H=new Map,ce=(x,z)=>Math.floor(x/8)+','+Math.floor(z/8);PTS.forEach((r,k)=>r.forEach((p,i)=>{const c=ce(p[0],p[1]);(H.get(c)||H.set(c,[]).get(c)).push([p[0],p[1],p[2],k,i])}));
// distância até a rua mais perto (até 8 m) e a altura dela
export function rua(x,z){let d=1e9,y=0,q=null;const a=Math.floor(x/8),b=Math.floor(z/8);for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){const l=H.get(i+','+j);if(l)for(const p of l){const e=(p[0]-x)**2+(p[1]-z)**2;if(e<d){d=e;y=p[2];q=p}}}return[Math.sqrt(d),y,q]}
const tab=(t,z)=>{if(z<=t[0][0])return t[0][1];for(let i=1;i<t.length;i++)if(z<t[i][0]){const[a,b]=t[i-1],[c,d]=t[i],k=(z-a)/(c-a);return lerp(b,d,k*k*(3-2*k)*.35+k*.65)}return t.at(-1)[1]};
const BZ=[[12,-5.2],[30,-4.7],[45.4,-4.4],[46.8,1],[60,1.3],[75,2.6],[90,6.4],[105,10],[125,14.2],[143,17],[158,21],[175,31],[190,42]],BP=[[12,-5.2],[26,-4.6],[36,-2.2],[43,-.5],[48.5,.5],[53,1.05],[60,1.3]];
const pe=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);return[Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t),t]};
export const naEscada=(x,z)=>{let d=99;for(const[a,b,w]of ESC)d=Math.min(d,pe(x,z,a,b)[0]-w);return d};
function relevo(x,z){let h=tab(BZ,z);if(z<60)h=lerp(h,tab(BP,z),smooth(-25,-31,x+S(z*.3)*.8));const m=smooth(62,80,z);h+=m*(.7*S(x*.09+1.2)*C(z*.07)+.35*S(x*.21+z*.17));h+=Math.max(0,Math.abs(x)-77)*1.15*smooth(48,56,z);h=Math.min(h,26+z*.045);
  const df=Math.hypot(x-66,z-33);h=lerp(h,4.6+.25*S(x)*C(z),smooth(12.5,8,df+S(Math.atan2(z-33,x-66)*5)*.8));{const[d,t]=pe(x,z,[58,54],[64.5,39]);h=lerp(h,lerp(1.3,4.5,t),smooth(5,3,d))}
  const dr=Math.hypot(x+8,z-27);h=Math.min(h,lerp(h,-9.6+.35*S(x*1.1)*C(z*.9)+.25*S(x*.5+z*1.3),smooth(15.5,6.6,dr+S(Math.atan2(z-27,x+8)*5+1)*.8)));
  for(const k of['praca','alta','igreja','mirante','torre']){const[a,b,r,y]=LUG[k];h=lerp(h,y,smooth(r+4.5,r,Math.hypot(x-a,z-b)))}
  for(const[a,b,w]of ESC){const[d,t]=pe(x,z,a,b);h=lerp(h,lerp(a[2],b[2],t)-.3,smooth(w+2,w,d))}
  const[d,y]=rua(x,z);if(d<8&&z>47.2)h=lerp(h,y,smooth(7.4,4.4,d));return h}
let G=null;const grade=()=>{if(G)return G;G=new Float32Array((N+1)*(N+1));for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)G[j*(N+1)+i]=relevo(-L+i,CZ-L+j);return G};
export function terr(x,z){const g=grade(),fx=clamp(x+L,0,N-.001),fz=clamp(z-CZ+L,0,N-.001),i=fx|0,j=fz|0,u=fx-i,v=fz-j,k=j*(N+1)+i,a=g[k],d=g[k+1],b=g[k+N+1],c=g[k+N+2];return u+v<=1?a+(d-a)*u+(b-a)*v:c+(b-c)*(1-u)+(d-c)*(1-v)}
// chão: cor pintada e uma máscara (vermelho = pedra, verde = piso liso, azul = claridade dos postes)
export function pintura(casas,postes){const T=2048,k=T/(2*L),X=x=>(x+L)*k,Z=z=>(z-CZ+L)*k,risca=(g,w,cor,l=PTS)=>{g.strokeStyle=cor;g.lineWidth=w*k;g.lineCap=g.lineJoin='round';for(const r of l){g.beginPath();r.forEach((p,i)=>i?g.lineTo(X(p[0]),Z(p[1])):g.moveTo(X(p[0]),Z(p[1])));g.stroke()}},disco=(g,x,z,r,cor)=>{g.fillStyle=cor;g.beginPath();g.arc(X(x),Z(z),r*k,0,7);g.fill()};
  const cor=cv(T,T,g=>{const R=rng(5);g.fillStyle='#7d9448';g.fillRect(0,0,T,T);for(let i=0;i<5200;i++){g.fillStyle=['rgba(150,160,80,.2)','rgba(80,110,50,.22)','rgba(190,165,105,.2)','rgba(110,135,60,.2)'][i%4];g.beginPath();g.ellipse(R()*T,R()*T,8+R()*46,5+R()*22,R()*3,0,7);g.fill()}
    // terraços do morro
    g.strokeStyle='rgba(150,125,85,.35)';g.lineWidth=5;for(let z=112;z<186;z+=5.2){g.beginPath();for(let x=-88;x<=88;x+=3)g.lineTo(X(x),Z(z+S(x*.07+z)*1.6));g.stroke()}
    // fundo do mar e areia
    const v=g.createLinearGradient(0,Z(12),0,Z(47));v.addColorStop(0,'#6f8a78');v.addColorStop(1,'#c9bb8f');g.fillStyle=v;g.fillRect(0,0,T,Z(47.2));const a=g.createLinearGradient(X(-33),0,X(-26),0);a.addColorStop(0,'#ecd9ac');a.addColorStop(1,'rgba(236,217,172,0)');g.fillStyle=a;g.fillRect(0,Z(34),X(-26),Z(53.4)-Z(34));for(let i=0;i<1500;i++){g.fillStyle=i%2?'rgba(255,246,220,.35)':'rgba(190,160,110,.22)';g.beginPath();g.ellipse(R()*X(-28),Z(38+R()*15),3+R()*9,1.5+R()*3,R(),0,7);g.fill()}
    disco(g,66,33,10.5,'#9a9378');
    // cais
    g.fillStyle='#c3b49c';g.fillRect(X(-27),Z(46.2),X(62)-X(-27),Z(60)-Z(46.2));risca(g,9.4,'#a3947c');risca(g,8.7,'#cdbfa6');risca(g,6.3,'#7f766c');risca(g,5.9,'#a0968a');
    g.save();g.setLineDash([k*.42,k*.5]);risca(g,.16,'rgba(245,238,220,.75)');g.restore();
    // trilho do bondinho
    for(const o of[-.55,.55]){g.strokeStyle='#5b5550';g.lineWidth=2.4;for(const r of[PTS[0],PTS[1],PTS[3]]){g.beginPath();r.forEach((p,i)=>{const q=r[Math.min(r.length-1,i+1)],b=r[Math.max(0,i-1)],dx=q[0]-b[0],dz=q[1]-b[1],l=Math.hypot(dx,dz)||1,x=X(p[0]-dz/l*o),z=Z(p[1]+dx/l*o);i?g.lineTo(x,z):g.moveTo(x,z)});g.stroke()}}
    // praças em leque
    const praca=([x,z,r],c1,c2,c3)=>{disco(g,x,z,r+.9,'#a3947c');disco(g,x,z,r+.5,c1);for(let q=r-.6;q>1;q-=1.15){g.strokeStyle=(Math.round(q/1.15)%2)?c2:c3;g.lineWidth=k*.5;g.beginPath();g.arc(X(x),Z(z),q*k,0,7);g.stroke()}g.strokeStyle='rgba(120,90,70,.4)';g.lineWidth=2;for(let i=0;i<32;i++){const t=i/32*6.283;g.beginPath();g.moveTo(X(x+S(t)*1.6),Z(z+C(t)*1.6));g.lineTo(X(x+S(t)*r),Z(z+C(t)*r));g.stroke()}g.fillStyle='#c9674a';for(let i=0;i<12;i++){const t=i/12*6.283;g.save();g.translate(X(x+S(t)*r*.62),Z(z+C(t)*r*.62));g.rotate(.785-t);g.fillRect(-k*.42,-k*.42,k*.84,k*.84);g.restore()}};
    g.fillStyle='#cdbfa6';g.fillRect(X(-5),Z(55),X(13)-X(-5),Z(64)-Z(55));praca(LUG.praca,'#dccbb0','#cdb597','#e6d9c2');praca([...LUG.alta.slice(0,2),11.5],'#d9ccb8','#c4b39c','#e6dccb');disco(g,...LUG.igreja.slice(0,2),8,'#d2c4ac');disco(g,...LUG.mirante.slice(0,2),6,'#d2c4ac');disco(g,4,88.4,4.4,'#cdbfa6');
    risca(g,6.3,'rgba(127,118,108,.0)');
    // faixa de pedestre
    for(const[x,z,r]of[[0,53,0],[-12,54,0],[24,53,0]])for(let i=-3;i<=3;i++){g.fillStyle='rgba(248,242,228,.85)';g.fillRect(X(x+i*.72)-k*.2,Z(z-2.6),k*.42,k*5.2)}
    // calçadinha em volta das casas, com o pé mais escuro
    for(const c of casas){g.save();g.translate(X(c.x),Z(c.z));g.rotate(-c.r);g.fillStyle='rgba(190,175,150,.9)';g.fillRect(-(c.w/2+.55)*k,-(c.d/2+.55)*k,(c.w+1.1)*k,(c.d+1.1)*k);g.shadowColor='rgba(40,25,15,.75)';g.shadowBlur=.5*k;g.fillStyle='rgba(60,45,35,.8)';g.fillRect(-c.w/2*k,-c.d/2*k,c.w*k,c.d*k);g.restore()}
    for(const[a,b,w]of ESC){g.strokeStyle='#b5a78f';g.lineWidth=(w*2+.6)*k;g.lineCap='butt';g.beginPath();g.moveTo(X(a[0]),Z(a[1]));g.lineTo(X(b[0]),Z(b[1]));g.stroke()}});
  const masc=cv(T/2,T/2,g=>{g.scale(.5,.5);g.fillStyle='#000';g.fillRect(0,0,T,T);g.globalCompositeOperation='source-over';g.fillStyle='#ff0000';g.fillRect(X(-27),Z(46.2),X(62)-X(-27),Z(60)-Z(46.2));risca(g,9.2,'#00ff00');risca(g,6,'#ff0000');for(const c of casas){g.save();g.translate(X(c.x),Z(c.z));g.rotate(-c.r);g.fillStyle='#00ff00';g.fillRect(-(c.w/2+.55)*k,-(c.d/2+.55)*k,(c.w+1.1)*k,(c.d+1.1)*k);g.restore()}for(const q of['praca','alta'])disco(g,LUG[q][0],LUG[q][1],LUG[q][2]+.4,'#00ff00');disco(g,LUG.igreja[0],LUG.igreja[1],8,'#00ff00');disco(g,LUG.mirante[0],LUG.mirante[1],6,'#ff0000');
    g.globalCompositeOperation='lighter';for(const[x,z,r=6.5,q=.8]of postes){const e=g.createRadialGradient(X(x),Z(z),0,X(x),Z(z),r*k);e.addColorStop(0,`rgba(0,0,255,${q})`);e.addColorStop(.35,`rgba(0,0,255,${q*.42})`);e.addColorStop(1,'rgba(0,0,255,0)');g.fillStyle=e;g.fillRect(X(x-r),Z(z-r),2*r*k,2*r*k)}});
  return{cor,masc}}
