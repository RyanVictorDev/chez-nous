import * as THREE from 'three';
import { U } from './weather.js';
import { floorY } from './world.js';
// Pegadas na neve (e na areia): cada aparelho marca o chão de quem anda, então a sala toda vê
const N=420;
export class Pegadas{
  constructor(scene){const g=new THREE.InstancedBufferGeometry,q=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);this.a=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);this.b=new THREE.InstancedBufferAttribute(new Float32Array(N*4).map((_,i)=>i%4===3?0:-999),4);g.setAttribute('a',this.a);g.setAttribute('b',this.b);g.instanceCount=0;this.i=0;this.m=new Map;
    this.mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,uniforms:{uTime:U.uTime,uSnow:U.uSnow,uSkyCol:U.uSkyCol,uNight:U.uNight,uLamp:U.uLamp},
      vertexShader:`attribute vec4 a;attribute vec4 b;uniform float uTime,uSnow;varying vec2 u;varying float k,t;varying float al;void main(){u=uv-.5;k=b.y;t=b.z;float age=uTime-b.x;float life=t>.5?70.:55.;al=smoothstep(life,life*.45,age)*step(0.,age)*(t>.5?1.:smoothstep(.3,.75,uSnow));float c=cos(a.w),s=sin(a.w);vec3 p=vec3(position.x*.17,0.,position.z*.31)*b.w;p=vec3(p.x*c+p.z*s,0.,-p.x*s+p.z*c)+a.xyz;gl_Position=al>.002?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.);}`,
      fragmentShader:`varying vec2 u;varying float k,t,al;uniform vec3 uSkyCol;uniform float uNight,uLamp;
      float el(vec2 p,vec2 r){return (length(p/r)-1.)*min(r.x,r.y);}
      float sola(vec2 p){if(k>1.5){vec2 d=abs(p)-vec2(.30,.27);return length(max(d,0.))+min(max(d.x,d.y),0.)-.02;}p.x*=k<.5?1.:-1.;p.y*=1.;float f=el(p-vec2(.03,-.17),vec2(.30,.25)),h=el(p-vec2(-.02,.27),vec2(.21,.16)),m=el(p-vec2(.02,.06),vec2(.17,.2));return min(min(f,h),m);}
      void main(){vec2 p=vec2(u.x,-u.y);float d=sola(p),dl=sola(p+vec2(.05,-.045));float dentro=smoothstep(.02,-.05,d),borda=smoothstep(.13,.0,d)*smoothstep(-.03,.03,d);float sombra=smoothstep(.03,-.03,d)*smoothstep(-.06,.04,dl);float risco=k>1.5?0.:.12*step(.5,fract(p.y*13.))*dentro;
       vec3 fundo=t>.5?vec3(.42,.28,.15):vec3(.40,.47,.62),luz=t>.5?vec3(.95,.83,.62):vec3(.95,.97,1.);float L=mix(1.,.34,uNight);fundo*=L*(.6+uSkyCol*.5);luz*=L*(.75+uSkyCol*.5);
       vec3 c=mix(luz,fundo,dentro);c*=1.-sombra*.45-risco;float al2=max(dentro*(t>.5?.42:.62)+sombra*.22,borda*.34);gl_FragColor=vec4(c,al2*al);
       #include <colorspace_fragment>
      }`}));this.mesh.frustumCulled=false;this.mesh.renderOrder=1;this.mesh.visible=false;scene.add(this.mesh)}
  marca(x,z,r,pe,bloco,areia,k=1){const i=this.i++%N;this.mesh.geometry.instanceCount=Math.min(N,this.i);this.mesh.visible=true;this.ult=U.uTime.value;this.a.setXYZW(i,x,floorY(z)+(areia?.022:.014),z,r);this.b.setXYZW(i,U.uTime.value,bloco?2:pe,areia?1:0,k);this.a.needsUpdate=this.b.needsUpdate=true}
  limpa(){this.b.array.fill(-999);for(let i=3;i<N*4;i+=4)this.b.array[i]=0;this.mesh.visible=false;this.b.needsUpdate=true;this.m.clear()}
  update(gente,praia){if(this.mesh.visible&&U.uTime.value-(this.ult??-999)>72){this.mesh.visible=false;this.i=0}for(const p of gente){let o=this.m.get(p);if(!o){this.m.set(p,o={x:p.x,z:p.z,h:0,d:0,pe:0});continue}const mx=p.x-o.x,mz=p.z-o.z,D=Math.hypot(mx,mz);o.x=p.x;o.z=p.z;const areia=praia&&p.z>15.15,coberto=p.z<1.75&&Math.abs(p.x)<6.3,ok=p.seat<0&&!p.mt&&p.z>.1&&(areia||U.uSnow.value>.5&&!coberto&&U.uSnow.value);const caiu=o.h>0&&p.h<=0;o.h=p.h;if(!ok||D>1.5){o.d=0;continue}
      const r=p.av.g.rotation.y,cx=Math.cos(r),sz=Math.sin(r),b=!!p.av.skin,L=s=>this.marca(p.x+cx*s*.085*p.av.scale+(D?0:0),p.z-sz*s*.085*p.av.scale,r,s>0?0:1,b,areia,Math.max(.32,p.av.scale));if(caiu){L(1);L(-1);o.d=0;continue}if(p.h>0)continue;o.d+=D;if(o.d>.42*Math.max(.35,p.av.scale)){o.d=0;o.pe=1-o.pe;L(o.pe?1:-1)}}
    for(const k of this.m.keys())if(!gente.includes(k))this.m.delete(k)}
}
