import * as THREE from 'three';
import { GLSL_NOISE, clamp, lerp, smooth, rng } from './util.js';
// Uniformes compartilhados por todos os materiais que tomam chuva/neve
export const U={uTime:{value:0},uWet:{value:0},uSnow:{value:0},uRain:{value:0},uWind:{value:.2},uNight:{value:0},uLamp:{value:0},
  uRefl:{value:null},uReflH:{value:0},uNivel:{value:-99},uReflM:{value:new THREE.Matrix4},uReflOn:{value:0},uCam:{value:new THREE.Vector3},
  uFogGlass:{value:0},uGlassCol:{value:new THREE.Color},uSkyCol:{value:new THREE.Color}};
export const WEATHERS={
  sol:{n:'Céu limpo',cloud:.12,rain:0,snow:0,fog:.006,wet:0,wind:.25,cold:.05},
  nublado:{n:'Nublado',cloud:.85,rain:0,snow:0,fog:.010,wet:0,wind:.35,cold:.2},
  chuva:{n:'Chuva',cloud:1,rain:.65,snow:0,fog:.016,wet:1,wind:.35,cold:.85},
  tempestade:{n:'Tempestade',cloud:1,rain:1,snow:0,fog:.021,wet:1,wind:1,cold:.9,storm:1},
  neve:{n:'Neve',cloud:.9,rain:0,snow:1,fog:.018,wet:.25,wind:.2,cold:1},
  neblina:{n:'Neblina',cloud:.95,rain:0,snow:0,fog:.05,wet:.45,wind:.08,cold:.6}};
const K=[ // hora, topo, horizonte, sol, intensidade do sol, luz ambiente, noite
 [0,'#070b1c','#141a35','#8fa6e8',.35,.34,1],[4.8,'#0b1130','#2a2a4e','#8fa6e8',.3,.36,1],[6.2,'#3a4a86','#f0a07a','#ffb27a',1.1,.62,.45],
 [7.6,'#5d8fd0','#ffd9ae','#ffd2a0',2.3,.9,.05],[11,'#3f82d6','#cfe6f7','#fff0d8',3.1,1.05,0],[15.5,'#4685d2','#dcebf3','#ffeccd',3,1.05,0],
 [17.4,'#5676bd','#ffc58c','#ffb765',2.6,.88,.05],[18.7,'#3a3f7e','#ff8a5c','#ff8448',1.5,.62,.4],[19.8,'#1a2050','#8a4a6e','#a08be0',.4,.44,.85],[21,'#0a0f28','#1d2147','#8fa6e8',.35,.36,1],[24,'#070b1c','#141a35','#8fa6e8',.35,.34,1]]
 .map(k=>({h:k[0],top:new THREE.Color(k[1]),hor:new THREE.Color(k[2]),sun:new THREE.Color(k[3]),i:k[4],amb:k[5],n:k[6]}));
export function weatherize(mat,{ground=false,cloth=0,shelter=true}={}){
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader='varying vec3 vWP;varying vec3 vWN;varying vec4 vRf;uniform mat4 uReflM;uniform float uTime,uWind,uWet;\n'+s.vertexShader
     .replace('#include <begin_vertex>',`#include <begin_vertex>
      ${cloth?`{vec3 wq=(modelMatrix*vec4(position,1.)).xyz;float dn=${cloth===2?'(1.-uv.y)':'smoothstep(.55,1.25,length(position.xz))'};
        float sp=mix(2.6,1.3,uWet);transformed.z+=dn*(sin(uTime*sp+wq.x*2.3)*.035+sin(uTime*sp*1.7+wq.x*5.)*.018)*(.4+uWind*1.6)*mix(1.,.55,uWet);
        transformed.y+=dn*(${cloth===2?'0.':'sin(uTime*sp+wq.x*3.+wq.z*2.)*.012*(1.+uWind)-uWet*.07'});}`:''}`)
     .replace('#include <project_vertex>',`#include <project_vertex>
      vec4 wq0=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq0=instanceMatrix*wq0;\n#endif
      wq0=modelMatrix*wq0;vWP=wq0.xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);vRf=uReflM*wq0;`);
    s.fragmentShader='varying vec3 vWP;varying vec3 vWN;varying vec4 vRf;uniform float uTime,uWet,uSnow,uRain,uReflOn;uniform sampler2D uRefl;uniform float uReflH,uNivel;uniform vec3 uSkyCol;float gPud,gWet,gSn,gSolo=1.;vec2 gRip;\n'+GLSL_NOISE+`
     float shelter(vec3 p){float b=smoothstep(1.75,1.5,p.z)*smoothstep(6.4,6.1,abs(p.x));return p.y<2.9?b:0.;}
     vec2 rings(vec2 p,float t){vec2 o=vec2(0);for(int k=0;k<2;k++){vec2 q=p*(k==0?2.6:3.7)+float(k)*5.3;vec2 id=floor(q);float ph=h21(id+float(k)*9.);float T=t*(.9+ph*.5)+ph*7.;float cyc=floor(T),a=fract(T);
       if(h21(id+cyc*1.31)>uRain*.95)continue;vec2 c=.3+.4*h22(id+cyc*3.1);vec2 d=fract(q)-c;float l=length(d);float w=sin((l-a*.46)*52.)*smoothstep(.09,0.,abs(l-a*.46))*(1.-a)*(1.-a);o+=d/max(l,.001)*w;}return o;}
     `+s.fragmentShader
     .replace('#include <color_fragment>',`#include <color_fragment>
      {float sh=${shelter?'shelter(vWP)':'0.'};float n=fbm(vWP.xz*1.3+vWP.y*.7);
      gWet=uWet*(1.-sh*.8);float pat=mix(smoothstep(.75-gWet*.75,.95-gWet*.7,n+.25),1.,gWet*gWet);gWet*=pat;
      gPud=0.;gRip=vec2(0);
      ${ground?`${ground===2?`float dc=distance(cameraPosition,vWP),pl=smoothstep(.955,.992,normalize(vWN).y)*smoothstep(uNivel+.12,uNivel+.4,vWP.y);`:''}gPud=smoothstep(.47,.60,fbm(vWP.xz*.42+3.7))*smoothstep(.35,.9,uWet)*(1.-sh)${ground===2?'*pl':''};if(uRain>.01${ground===2?'&&dc<26.':''})gRip=${ground===2?'smoothstep(22.,9.,dc)*smoothstep(.05,.24,(cameraPosition.y-vWP.y)/dc)*':''}rings(vWP.xz,uTime)*(1.-sh);`:''}
      diffuseColor.rgb*=mix(1.,.5,gWet);${ground?'diffuseColor.rgb*=mix(1.,.45,gPud);':''}
      gSn=smoothstep(.35,.75,vWN.y+(n-.5)*.35)*smoothstep(1.02-uSnow*1.05,1.3-uSnow*1.05,n+.42)*(1.-sh)*step(.01,uSnow);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.97),gSn*${ground?'(.8+.2*n)':'.95'});}`)
     .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,${ground===2?'mix(.62,.3,gSolo)':ground?'.32':shelter?'roughnessFactor*.55':'roughnessFactor*mix(.6,.34,smoothstep(.8,.97,normalize(vWN).y))'},gWet);roughnessFactor=mix(roughnessFactor,.06,gPud);roughnessFactor=mix(roughnessFactor,.95,gSn);`)
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      ${ground?`{vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);normal=normalize(mix(normal,up,max(gPud,gSn*.8)));vec3 rr=(viewMatrix*vec4(gRip.x,0.,gRip.y,0.)).xyz;normal=normalize(normal+rr*.55*max(gPud,gWet*.35));}`:''}`)
     .replace('#include <opaque_fragment>',`${ground?`if(${ground===2?'':'uReflOn>.5&&'}uWet>.02){
        vec3 V=normalize(cameraPosition-vWP);float fr=pow(1.-clamp(V.y,0.,1.),2.5);
        vec3 wn=(vec4(normal,0.)*viewMatrix).xyz;vec2 uv=vRf.xy/vRf.w;uv+=wn.xz*vec2(.05,.09)*mix(1.,.55,gPud)+gRip*.025*gPud;
        ${ground===2?'float zn=smoothstep(.55,.1,abs(vWP.y-uReflH));outgoingLight=mix(outgoingLight,min(outgoingLight,uSkyCol*(.62+.3*fr)+vec3(.03)),max(gPud,gWet*.6)*(1.-gSn));if(zn>.01&&uReflOn>.5){':''}float bl=mix(.075,.004,gPud);vec3 acc=vec3(0);float ws=0.;float jit=h21(gl_FragCoord.xy)-.5;
        for(int i=-4;i<=4;i++){float o=(float(i)+jit)/4.;float w=1.-abs(o)*.75;acc+=min(texture2D(uRefl,clamp(uv+vec2(o*bl*.07,o*bl),.002,.998)).rgb,vec3(6.))*w;ws+=w;}
        acc/=ws;float k=mix(gWet*(.14+.5*fr)*gSolo,.35+.6*fr,gPud)*(1.-gSn)${ground===2?'*zn':''};outgoingLight=mix(outgoingLight,acc,clamp(k,0.,.95))+acc*gWet*.12*gSolo*(1.-gSn)${ground===2?'*zn;}':';'}}`:''}
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=>'w'+ground+cloth+shelter;return mat}

export class Weather{
  constructor(scene,{lamps,drips,tables,umbrellas,low}){
    this.scene=scene;this.R=rng(7);this.cur={cloud:.1,rain:0,snow:0,fog:.006,wet:0,wind:.2,cold:0,hour:19};this.tgt={...this.cur};this.flash=0;this.nextFlash=6;this.onThunder=()=>{};
    this.sun=new THREE.DirectionalLight('#fff',2);this.sun.castShadow=true;const sc=this.sun.shadow;sc.mapSize.set(low?1024:2048,low?1024:2048);Object.assign(sc.camera,{left:-17,right:17,top:17,bottom:-12,near:1,far:80});sc.bias=-.0006;sc.normalBias=.04;
    this.hemi=new THREE.HemisphereLight('#fff','#555',1);scene.add(this.sun,this.sun.target,this.hemi);this.sun.target.position.set(0,0,4);
    scene.fog=new THREE.FogExp2('#888',.01);
    // céu
    this.skyU={uTop:{value:new THREE.Color},uHor:{value:new THREE.Color},uSunC:{value:new THREE.Color},uSunD:{value:new THREE.Vector3},uCloud:{value:0},uNight:U.uNight,uTime:U.uTime,uFl:{value:0}};
    this.sky=new THREE.Mesh(new THREE.SphereGeometry(180,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:this.skyU,
      vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:GLSL_NOISE+`varying vec3 d;uniform vec3 uTop,uHor,uSunC,uSunD;uniform float uCloud,uNight,uTime,uFl;void main(){vec3 n=normalize(d);float y=max(n.y,0.);
       vec3 c=mix(uHor,uTop,pow(smoothstep(0.,.75,y),.6));float s=max(dot(n,uSunD),0.);float clear=1.-uCloud;
       c+=uSunC*(pow(s,220.)*2.5*(1.-uNight)+pow(s,9.)*.28*(1.-uNight*.7))*clear;c+=vec3(1.,.96,.86)*smoothstep(.9992,.9995,s)*uNight*1.1*clear;
       vec2 q=n.xz/(n.y+.22);if(uNight>.2){vec2 g=n.xz/(n.y+.6)*70.;vec2 id=floor(g);float h=h21(id);float st=smoothstep(.28,0.,length(fract(g)-.5-(h22(id)-.5)*.5))*step(.93,h)*(.6+.4*sin(uTime*2.+h*90.));c+=st*uNight*clear*smoothstep(.02,.3,y);}
       float f=fbm(q*1.5+uTime*.008);f=smoothstep(.72-uCloud*.62,1.05-uCloud*.35,f+.12);vec3 cl=mix(mix(uHor,vec3(1.),.45)*(1.-uNight*.8),uHor*.75+uTop*.12,uCloud);cl*=.82+.35*fbm(q*3.+4.);
       c=mix(c,cl,f*smoothstep(-.02,.16,n.y)*(.75+.25*uCloud));c+=uFl*vec3(.5,.55,.8)*(.4+f);gl_FragColor=vec4(c,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
      }`}));this.sky.frustumCulled=false;this.sky.renderOrder=10;scene.add(this.sky);
    // chuva: riscos que só acendem perto dos postes
    const LP=lamps.slice(0,5).map(v=>v.clone());umbrellas=umbrellas.map(v=>v.clone());tables=tables.map(v=>v.clone());while(LP.length<5)LP.push(new THREE.Vector4(0,-99,0,0));
    this.lampU={uL:{value:LP},uLamp:U.uLamp,uTime:U.uTime,uRain:U.uRain,uWind:U.uWind,uC:U.uCam,uSkyCol:U.uSkyCol,uUmb:{value:umbrellas}};
    const HIDE=`uniform vec3 uUmb[${umbrellas.length}];float hidden(vec3 p){if(p.z<.05&&abs(p.x)<40.)return 1.;if(p.z<1.75&&abs(p.x)<6.3&&p.y<2.95)return 1.;for(int i=0;i<${umbrellas.length};i++)if(length(p.xz-uUmb[i].xz)<1.45&&p.y<uUmb[i].y)return 1.;return 0.;}`;
    const R=rng(5),inst=(geo,n)=>{const g=new THREE.InstancedBufferGeometry;g.index=geo.index;for(const k in geo.attributes)g.setAttribute(k,geo.attributes[k]);const a=new Float32Array(n*4);for(let i=0;i<a.length;i++)a[i]=R();g.setAttribute('sd',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;return g};
    const mk=(geo,vs,fs,u,o={})=>{const m=new THREE.Mesh(geo,new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs,transparent:true,depthWrite:false,side:THREE.DoubleSide,...o}));m.frustumCulled=false;scene.add(m);return m};
    this.rain=mk(inst(new THREE.PlaneGeometry(1,1),low?1300:2600),GLSL_NOISE+HIDE+`attribute vec4 sd;uniform vec4 uL[5];uniform float uTime,uRain,uWind,uLamp;uniform vec3 uC;varying float a;varying vec2 u;varying vec3 col;void main(){u=uv;vec3 B=vec3(20.,10.,20.);vec3 v=vec3(uWind*2.2,-9.5-sd.w*3.,uWind*.6);
       vec3 p=sd.xyz*B+v*uTime;p=mod(p-uC+B*.5,B)-B*.5+uC;p.y=max(p.y,-5.);vec3 dir=normalize(v),to=normalize(uC-p),sx=normalize(cross(dir,to));float L=.34+sd.w*.4;
       float g=0.;for(int i=0;i<5;i++){float d=distance(p,uL[i].xyz);g+=uL[i].w*1.1/(1.+d*d*.75);}a=(.10+g*uLamp*1.5)*step(sd.w*.98,uRain)*(1.-hidden(p));if(p.y<.1)a=0.;
       col=mix(vec3(.72,.8,.95),vec3(1.,.82,.55),clamp(g*uLamp*1.6,0.,1.));p+=sx*position.x*(.0065+.0015*distance(p,uC))+dir*position.y*L;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying float a;varying vec2 u;varying vec3 col;uniform vec3 uSkyCol;void main(){float f=smoothstep(0.,.5,u.x)*smoothstep(1.,.5,u.x)*smoothstep(0.,.3,u.y)*smoothstep(1.,.2,u.y);gl_FragColor=vec4(col*(.55+uSkyCol*.8),min(a,.85)*f);
      #include <colorspace_fragment>
      }`,this.lampU);
    // coroas de respingo no chão e nas mesas
    const cg=new THREE.BufferGeometry,cp=[];for(let i=0;i<8;i++){const a=i/8*6.283,b=a+.32,c=a-.32,r=.5;cp.push(Math.cos(b)*r,0,Math.sin(b)*r,Math.cos(c)*r,0,Math.sin(c)*r,Math.cos(a),1,Math.sin(a))}cg.setAttribute('position',new THREE.Float32BufferAttribute(cp,3));
    const T=tables.slice(0,8);while(T.length<8)T.push(new THREE.Vector3(0,-9,0));
    this.splash=mk(inst(cg,low?170:340),GLSL_NOISE+HIDE+`attribute vec4 sd;uniform vec4 uL[5];uniform vec3 uT[8];uniform float uTime,uRain,uLamp;uniform vec3 uC;varying float a;varying float g;void main(){float T=uTime*(2.2+sd.x)+sd.y*9.,k=floor(T),f=fract(T);vec3 h=h31(k*1.7+sd.z*431.);
       vec3 p;if(sd.w<.14){int q=int(floor(h.z*7.99));vec3 t=uT[0];for(int i=0;i<8;i++)if(i==q)t=uT[i];float an=h.x*6.28,r=sqrt(h.y)*.3;p=t+vec3(cos(an)*r,0.,sin(an)*r);if(hidden(p+vec3(0.,.02,0.))>.5)p.y=-9.;}
       else{p=vec3(uC.x+(h.x-.5)*17.,0.,uC.z+(h.y-.5)*17.);p.y=(p.z<4.5||p.z>11.5)?.125:.01;if(p.z>14.8||hidden(p)>.5)p.y=-9.;}
       float s=(.022+.03*h.z)*smoothstep(0.,.18,f);float H=sin(min(f*2.4,1.)*3.1416)*1.5;a=smoothstep(.44,.2,f)*step(sd.z,uRain+.1)*step(.01,uRain);g=0.;for(int i=0;i<5;i++){float d=distance(p,uL[i].xyz);g+=uL[i].w/(1.+d*d*.4);}g*=uLamp;
       p+=vec3(position.x*(1.+position.y*.5),position.y*H,position.z*(1.+position.y*.5))*s*(1.+f);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying float a;varying float g;uniform vec3 uSkyCol;void main(){gl_FragColor=vec4(vec3(.5)+uSkyCol*.5+vec3(1.,.7,.4)*g*.5,a*.5);
      #include <colorspace_fragment>
      }`,{...this.lampU,uT:{value:T}});
    // gotas que incham e caem da beira do toldo
    const dg=new THREE.InstancedBufferGeometry,sg=new THREE.SphereGeometry(1,10,8);dg.index=sg.index;dg.setAttribute('position',sg.attributes.position);dg.setAttribute('normal',sg.attributes.normal);
    dg.setAttribute('sd',new THREE.InstancedBufferAttribute(new Float32Array(drips.flatMap(p=>[p[0],p[1],p[2],R()])),4));dg.instanceCount=drips.length;
    this.drip=mk(dg,`attribute vec4 sd;uniform float uTime,uWet;varying vec3 n;varying float a;void main(){float per=mix(4.,.8,smoothstep(.3,1.,uWet))*(1.+sd.w*.7);float T=fract(uTime/per+sd.w)*per;float sw=per*.68;float s=.017*smoothstep(0.,sw,T);float f=max(T-sw,0.);
       vec3 p=sd.xyz;p.y-=s*1.2+4.9*f*f;a=step(.25,uWet)*step(.1,p.y);n=normalize(normalMatrix*normal);vec3 q=position;q.y*=1.25+min(f*4.,1.2);if(q.y>0.)q.xz*=1.-q.y*.3;gl_Position=projectionMatrix*viewMatrix*vec4(p+q*s,1.);}`,
      `varying vec3 n;varying float a;uniform vec3 uSkyCol;uniform float uLamp;void main(){float r=pow(1.-abs(n.z),1.6);float h=smoothstep(.75,.95,dot(n,normalize(vec3(-.4,.6,.7))));gl_FragColor=vec4(mix(uSkyCol,vec3(1.,.8,.55),uLamp*.6)*(.5+r)+h,a*(.28+r*.6+h));
      #include <colorspace_fragment>
      }`,{uTime:U.uTime,uWet:U.uWet,uSkyCol:U.uSkyCol,uLamp:U.uLamp});
    // neve
    this.snow=mk(inst(new THREE.PlaneGeometry(1,1),low?1000:2200),HIDE+`attribute vec4 sd;uniform vec4 uL[5];uniform float uTime,uSnowF,uWind,uLamp;uniform vec3 uC;varying float a;varying vec2 u;varying vec3 c;void main(){u=uv-.5;vec3 B=vec3(20.,10.,20.);vec3 p=sd.xyz*B+vec3(uWind*1.4,-.75-sd.w*.6,.2)*uTime;p.x+=sin(uTime*.8+sd.w*40.)*.35;p.z+=cos(uTime*.6+sd.x*40.)*.3;
       p=mod(p-uC+B*.5,B)-B*.5+uC;float g=0.;for(int i=0;i<5;i++){float d=distance(p,uL[i].xyz);g+=uL[i].w/(1.+d*d*.5);}c=vec3(1.,.8,.55)*g*uLamp;a=step(sd.w,uSnowF)*step(.01,uSnowF)*(1.-hidden(p))*step(.1,p.y);
       vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*(.028+sd.w*.035);gl_Position=projectionMatrix*v;}`,
      `varying float a;varying vec2 u;varying vec3 c;uniform vec3 uSkyCol;void main(){gl_FragColor=vec4(uSkyCol*.7+.35+c,a*smoothstep(.5,.15,length(u))*.9);
      #include <colorspace_fragment>
      }`,{...this.lampU,uSnowF:{value:0}});
    this.particles=[this.rain,this.splash,this.drip,this.snow];this.T8=T
  }
  bind({lamps,drips,tables,umbrellas}){const L=this.lampU.uL.value;for(let i=0;i<5;i++)L[i].copy(lamps[i]||new THREE.Vector4(0,-99,0,0));umbrellas.forEach((u,i)=>this.lampU.uUmb.value[i]?.copy(u));this.T8.forEach((t,i)=>tables[i]?t.copy(tables[i]):t.set(0,-9,0));
    const g=this.drip.geometry;g.setAttribute('sd',new THREE.InstancedBufferAttribute(new Float32Array(drips.flatMap(p=>[p[0],p[1],p[2],this.R()])),4));g.instanceCount=drips.length;this.moving=4}
  set(w,h,now){const W=WEATHERS[w]||WEATHERS.sol;this.tgt={...W,hour:h};this.name=w;if(now)this.cur={...this.tgt};this.moving=4}
  update(dt,t){const c=this.cur,g=this.vacuo?{...this.tgt,cloud:0,rain:0,snow:0,fog:.0006,wet:0,wind:0,cold:0,hour:.4,storm:0}:this.tgt,k=1-Math.exp(-dt*1.4);
    for(const p of['cloud','rain','snow','fog','wind','cold'])c[p]=lerp(c[p],g[p],k);c.wet=lerp(c.wet,g.wet,1-Math.exp(-dt*(g.wet>c.wet?.9:.35)));
    let dh=g.hour-c.hour;if(dh>12)dh-=24;if(dh<-12)dh+=24;c.hour=(c.hour+dh*k+24)%24;this.moving=Math.max(0,this.moving-dt);
    let i=0;while(i<K.length-2&&K[i+1].h<=c.hour)i++;const a=K[i],b=K[i+1],f=(c.hour-a.h)/(b.h-a.h),mix=(p,o)=>o.copy(a[p]).lerp(b[p],f);
    const night=lerp(a.n,b.n,f),amb=lerp(a.amb,b.amb,f),si=lerp(a.i,b.i,f),S=this.skyU,ov=smooth(.3,1,c.cloud);
    mix('top',S.uTop.value);mix('hor',S.uHor.value);mix('sun',S.uSunC.value);
    if(this.vacuo){S.uTop.value.set('#01020a');S.uHor.value.set('#090d1f');S.uSunC.value.set('#e6efff')}
    const grey=new THREE.Color('#8c99ad').lerp(new THREE.Color('#121829'),night);if(night>.15&&night<.95)grey.lerp(S.uHor.value,.08);S.uTop.value.lerp(grey.clone().multiplyScalar(.62-c.rain*.12),ov*.9);S.uHor.value.lerp(grey,ov*.95);
    const day=(c.hour-6)/13,an=night>.8?2.0:clamp(day,.04,.96)*Math.PI;S.uSunD.value.set(Math.cos(an)*.9,Math.max(.12,Math.sin(an)*.85),.62).normalize();
    this.sun.position.copy(S.uSunD.value).multiplyScalar(38).add(this.sun.target.position);this.sun.color.copy(S.uSunC.value);this.sun.intensity=si*(1-ov*.94)*(this.vacuo?4.6:1);
    if(this.name==='tempestade'||g.storm){this.nextFlash-=dt;if(this.nextFlash<0){this.flash=1;this.nextFlash=9+Math.random()*14;this.onThunder()}}
    this.flash*=Math.exp(-dt*5);const fl=this.flash*(Math.sin(t*60)>-.3?1:.2);S.uFl.value=fl;S.uCloud.value=c.cloud;
    this.hemi.color.copy(S.uTop.value).lerp(S.uHor.value,.45).lerp(new THREE.Color('#fff'),.22);this.hemi.groundColor.copy(S.uHor.value).multiplyScalar(.45).lerp(new THREE.Color('#5a4030'),.35);
    this.hemi.intensity=amb*(1+ov*.75*(1-night))*1.55*(this.vacuo?1.5:1)+fl*3;if(this.vacuo){this.hemi.color.set('#8fb0ff');this.hemi.groundColor.set('#3a3f52')}
    const fc=S.uHor.value.clone().lerp(S.uTop.value,.25);this.scene.fog.color.copy(fc);this.scene.fog.density=c.fog*.7+(this.nevoa||0)*(1+.5*c.fog*20);if(this.nevoa){fc.lerp(this.mata??=new THREE.Color('#7fb39a'),.22*(1-night*.75));this.scene.fog.color.copy(fc)}else this.scene.fog.density=c.fog;
    U.uTime.value=t;U.uWet.value=c.wet;U.uRain.value=c.rain;U.uSnow.value=c.snow;U.uWind.value=c.wind;U.uNight.value=night;U.uLamp.value=clamp(Math.max(smooth(.15,.6,night),ov*.75*smooth(.2,.9,c.rain+c.snow+c.fog*14)),0,1);
    U.uFogGlass.value=c.cold;U.uSkyCol.value.copy(fc);U.uGlassCol.value.copy(fc).lerp(new THREE.Color('#ffd9a8'),.35+.2*night).multiplyScalar(.85);
    this.rain.visible=this.splash.visible=c.rain>.01;this.drip.visible=c.wet>.25&&c.snow<.3;this.snow.visible=c.snow>.01;this.snow.material.uniforms.uSnowF.value=c.snow;this.night=night;
  }
}
// Vidro: condensação, gotas que escorrem comendo o embaçado e desenho com o dedo
export function glassMaterial(size,drawTex){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,
  uniforms:{uTime:U.uTime,uRain:U.uRain,uF:U.uFogGlass,uCol:U.uGlassCol,uSkyCol:U.uSkyCol,uNight:U.uNight,uS:{value:size},uD:{value:drawTex}},
  vertexShader:'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:GLSL_NOISE+`varying vec2 u;varying vec3 w;uniform float uTime,uRain,uF,uNight;uniform vec3 uCol,uSkyCol;uniform vec2 uS;uniform sampler2D uD;
  void run(vec2 p,float sc,inout float drop,inout float trail,inout float hi){vec2 g=vec2(6.5,.95)*sc;float cx=floor(p.x*g.x);float sp=.05+.09*h11(cx+sc*7.);vec2 q=vec2(p.x*g.x,p.y*g.y+uTime*sp*1.6+h11(cx*1.9)*7.);
    vec2 id=floor(q),f=fract(q);float r=h21(id+sc*3.);if(r>uRain*.75+.08)return;float stick=fract(uTime*.11+r*5.);float y=.32+.28*(smoothstep(0.,.75,stick)-smoothstep(.75,1.,stick))+0.;
    float x=.5+(h21(id+7.)-.5)*.5+sin(p.y*19.+r*30.)*.07;vec2 d=(f-vec2(x,y))/g;float R=(.011+.009*r)/sqrt(sc);float l=length(d*vec2(1.,.72));drop=max(drop,smoothstep(R,R*.72,l));hi+=smoothstep(R*.42,R*.1,length(d-vec2(-R*.3,R*.45)));
    trail=max(trail,smoothstep(R*.95,R*.3,abs(d.x))*step(y,f.y)*smoothstep(1.,y,f.y));}
  void main(){vec2 p=u*uS;float drop=0.,trail=0.,hi=0.;if(uRain>.01){run(p,1.,drop,trail,hi);run(p+vec2(.37,.9),1.7,drop,trail,hi);}
   vec2 g=p*26.;vec2 id=floor(g);vec2 o=h22(id);float r=o.x*.5*step(1.-uRain*.55-uF*.12,o.y);float l=length(fract(g)-.5-(h22(id+4.)-.5)*.4);float bead=smoothstep(r,r*.6,l)*step(.05,r)*(1.-trail);hi+=smoothstep(r*.35,0.,length(fract(g)-.5-(h22(id+4.)-.5)*.4+vec2(r*.3,-r*.35)))*step(.05,r)*.7;
   float ed=1.-smoothstep(0.,.5,min(min(p.x,uS.x-p.x),min(p.y*.55,uS.y-p.y)));float fog=uF*(.33+.5*ed+.35*(fbm(p*2.3)-.4));fog*=1.-max(trail,max(drop,bead*.8));fog*=1.-texture2D(uD,u).r*.96;fog=clamp(fog,0.,.86);
   vec3 V=normalize(cameraPosition-w);float fr=pow(1.-abs(V.z),4.);vec3 c=uCol;float a=fog;float refl=(.05+.4*fr)*step(0.,cameraPosition.z);
   c=mix(c,uSkyCol*1.1,refl/(a+refl+.001));a=a+refl*(1.-a);float dr=max(drop,bead);float ly=(fract(g).y-.5-(h22(id+4.).y-.5)*.4)/max(r,.05);vec3 dc=mix(uSkyCol*1.5+.12,uSkyCol*.35+.02,smoothstep(-.8,.7,bead>drop?ly:0.));c=mix(c,dc,dr*.85);a=mix(a,.34,dr);c+=hi*(.6-.25*uNight);a=max(a,min(hi,1.)*.8);
   gl_FragColor=vec4(c,a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`})}
