import * as THREE from 'three';
import { U } from './weather.js';
// Luz do Ultra: o quadro é montado numa tela de alcance maior e daí saem o sombreado dos cantos, o brilho das luzes,
// os raios de sol e o acabamento de cor. Desligado, nada disto roda nem ocupa memória.
export const HDR={value:0};
// ---------- sombra que nasce firme no pé e vai ficando macia longe do objeto (só quando o raio da luz passa de 1.5) ----------
{const C=THREE.ShaderChunk,k='shadowmap_pars_fragment',a='#if defined( SHADOWMAP_TYPE_PCF )',s=C[k];if(s.includes('float getShadow(')&&s.includes(a)&&!s.includes('lzIG'))C[k]=s.replace('float getShadow(','float lzIG(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n\tfloat getShadow(').replace(a,`if(frustumTest&&shadowRadius>1.5){
  float gi=lzIG(gl_FragCoord.xy)*6.2832,zR=shadowCoord.z,bl=0.,nb=0.;vec2 fw=fwidth(shadowCoord.xy);
  if(max(fw.x,fw.y)>.0021){shadow=0.;for(int i=0;i<4;i++){float t=float(i)*1.5708+gi;shadow+=.25*texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*.0011,zR);}}else{
  for(int i=0;i<9;i++){float r=sqrt((float(i)+.5)/9.),t=float(i)*2.39996+gi;float d=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r*.0085));if(d<zR){bl+=d;nb+=1.;}}
  if(nb<.5)shadow=1.;else if(nb>8.5&&(zR-bl/nb)>.012)shadow=0.;else{float pen=clamp((zR-bl/nb)*.115,.00034,.0085);shadow=0.;for(int i=0;i<18;i++){float r=sqrt((float(i)+.5)/18.),t=float(i)*2.39996+gi;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r*pen,zR-pen*r*.35);}shadow/=18.;}}
 }else{
 ${a}`).replace(/#endif\s*\}\s*return mix\( ?1\.0, ?shadow, ?shadowIntensity ?\);/,'#endif\n}\n}\nreturn mix(1.0,shadow,shadowIntensity);')}
export class Luz{
  constructor(){this.s=new THREE.Scene;this.c=new THREE.OrthographicCamera;const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));this.m=new THREE.Mesh(g);this.m.frustumCulled=false;this.s.add(this.m);this.on=false;this.esc=1;this.feito=new WeakSet;this.v=new THREE.Vector3;
    const V='varying vec2 k;void main(){k=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',M=(u,f,o={})=>new THREE.ShaderMaterial({uniforms:u,vertexShader:V,fragmentShader:'varying vec2 k;\n'+f,depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false,...o}),t=()=>({value:null}),v2=()=>({value:new THREE.Vector2}),n=(x=0)=>({value:x});
    const LZ='uniform vec2 nf;uniform vec4 pj;float lz(float d){return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}vec3 pos(vec2 k,float z){return vec3((k*2.-1.+pj.zw)*pj.xy*z,-z);}\n';
    // sombreado dos cantos
    this.ao=M({d:t(),nf:v2(),pj:{value:new THREE.Vector4},px:v2(),r:n(.9)},LZ+`uniform sampler2D d;uniform vec2 px;uniform float r;
     vec3 P(vec2 q){return pos(q,lz(texture2D(d,q).x));}
     void main(){float d0=texture2D(d,k).x;if(d0>.99999){gl_FragColor=vec4(1.,999.,0.,1.);return;}float z=lz(d0);if(z>75.){gl_FragColor=vec4(1.,z,0.,1.);return;}vec3 p=pos(k,z);
      vec3 a=P(k+vec2(px.x,0.))-p,b=p-P(k-vec2(px.x,0.)),e=P(k+vec2(0.,px.y))-p,f=p-P(k-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(e.z)<abs(f.z)?e:f));
      vec2 ij=mod(floor(gl_FragCoord.xy),4.);float gi=mod(ij.x*5.+ij.y*4.+mod(ij.y,2.)*2.+floor(ij.y*.5)*9.,16.)/16.*6.2832,R=clamp(r*.5/(pj.y*z),px.y*3.,.22),s=0.;float asp=px.x/px.y;float rr=r*r;
      for(int i=0;i<14;i++){float q=(float(i)+.6)/14.,t=float(i)*2.39996+gi;vec2 u=k+vec2(cos(t)*asp,sin(t))*R*q;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)continue;vec3 v=P(u)-p;float vv=dot(v,v),vn=dot(v,n)-.012-z*.0022;float w=max(rr-vv,0.)/rr;s+=w*w*max(vn,0.)/(sqrt(vv)*(.35+sqrt(vv)*.8)+.02);}
      gl_FragColor=vec4(clamp(1.-s*.62,0.,1.),z,0.,1.);}`);
    this.bl=M({t:t(),d:v2()},`uniform sampler2D t;uniform vec2 d;void main(){vec2 c=texture2D(t,k).xy;float s=c.x,w=1.;for(int i=-2;i<=2;i++){if(i==0)continue;vec2 q=texture2D(t,k+d*float(i)).xy;float g=(i==2||i==-2?.5:1.)*max(0.,1.-abs(q.y-c.y)/(.06+c.y*.035));s+=q.x*g;w+=g;}gl_FragColor=vec4(s/w,c.y,0.,1.);}`);
    // brilho das luzes: desce de tamanho filtrando e volta somando
    this.b0=M({t:t(),px:v2(),l:n(1)},`uniform sampler2D t;uniform vec2 px;uniform float l;vec4 f(vec2 o){vec3 c=min(texture2D(t,k+o*px).rgb,vec3(24.));float m=max(c.r,max(c.g,c.b)),q=clamp(m-l+.35,0.,.7);q=q*q/1.4;c*=max(q,m-l)/max(m,1e-4);return vec4(c,1.)/(1.+m);}void main(){vec4 s=f(vec2(0.))*2.+f(vec2(1.5,.5))+f(vec2(-1.5,-.5))+f(vec2(-.5,1.5))+f(vec2(.5,-1.5));gl_FragColor=vec4(s.rgb/s.a,1.);}`);
    this.b1=M({t:t(),px:v2()},`uniform sampler2D t;uniform vec2 px;vec3 f(float x,float y){return texture2D(t,k+vec2(x,y)*px).rgb;}void main(){vec3 c=f(0.,0.)*.125+(f(-1.,1.)+f(1.,1.)+f(-1.,-1.)+f(1.,-1.))*.125+(f(-2.,0.)+f(2.,0.)+f(0.,2.)+f(0.,-2.))*.0625+(f(-2.,2.)+f(2.,2.)+f(-2.,-2.)+f(2.,-2.))*.03125;gl_FragColor=vec4(c,1.);}`);
    this.b2=M({t:t(),b:t(),px:v2(),g:n(.8)},`uniform sampler2D t,b;uniform vec2 px;uniform float g;vec3 f(float x,float y){return texture2D(t,k+vec2(x,y)*px).rgb;}void main(){vec3 c=(f(0.,0.)*4.+(f(1.,0.)+f(-1.,0.)+f(0.,1.)+f(0.,-1.))*2.+f(1.,1.)+f(-1.,1.)+f(1.,-1.)+f(-1.,-1.))/16.;gl_FragColor=vec4(texture2D(b,k).rgb+c*g,1.);}`);
    // raios de sol: o céu claro em volta do sol escorre por entre as folhas e as casas
    this.ra=M({t:t(),d:t(),s:v2(),asp:n(1),c:{value:new THREE.Color}},`uniform sampler2D t,d;uniform vec2 s;uniform float asp;uniform vec3 c;void main(){vec2 v=s-k;float gi=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),a=0.,w=1.,W=0.;for(int i=0;i<22;i++){vec2 q=k+v*(float(i)+gi)/22.*.92;float l=length((s-q)*vec2(asp,1.));float ceu=q.x<0.||q.y<0.||q.x>1.||q.y>1.?0.:step(.99999,texture2D(d,q).x);a+=ceu*smoothstep(.75,.0,l)*w;W+=w;w*=.965;}gl_FragColor=vec4(c*a/W,1.);}`);
    this.fi=M({t:t(),a:t(),b:t(),g:t(),nf:v2(),pj:{value:new THREE.Vector4},d:t(),px:v2(),ni:n(0),kb:n(.1),kg:n(0),ka:n(1),dbg:n(0),fo:n(0),no:U.uNight,su:n(0),yw:{value:new THREE.Vector4},nv:n(-99)},LZ+`uniform sampler2D t,a,b,g,d;uniform vec2 px;uniform vec4 yw;uniform float nv;uniform float ni,kb,kg,ka,fo,no,su,dbg;void main(){vec4 c=texture2D(t,k);if(ni>0.){vec2 e=px*.5;vec3 a1=texture2D(t,k+vec2(e.x,0.)).rgb,a2=texture2D(t,k-vec2(e.x,0.)).rgb,a3=texture2D(t,k+vec2(0.,e.y)).rgb,a4=texture2D(t,k-vec2(0.,e.y)).rgb;c.rgb=clamp(c.rgb+(c.rgb*4.-a1-a2-a3-a4)*ni,min(c.rgb,min(min(a1,a2),min(a3,a4))),max(c.rgb,max(max(a1,a2),max(a3,a4))));}float z=lz(texture2D(d,k).x),A=0.,W=1e-4;
      for(int i=0;i<4;i++){vec2 q=texture2D(a,k+(vec2(float(i-(i/2)*2),float(i/2))-.5)*px).xy;float w=max(1e-3,1.-abs(q.y-z)/(.05+z*.04));A+=q.x*w;W+=w;}A/=W;
      float L=dot(c.rgb,vec3(.2126,.7152,.0722)),f=ka*exp(-fo*fo*z*z)*smoothstep(75.,45.,z)*(1.-smoothstep(1.4,3.5,L));{vec3 w=pos(k,z);f*=smoothstep(nv-.05,nv+.05,dot(yw,vec4(w,1.)));}A=mix(1.,A,f);c.rgb*=mix(vec3(A),vec3(1.),(1.-A)*vec3(.20,.12,.10));
      c.rgb*=1.+1.6*no*(1.-su)*exp(-L*16.);c.rgb+=texture2D(b,k).rgb*kb+texture2D(g,k).rgb*kg;gl_FragColor=c;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 q=gl_FragColor.rgb;float l=dot(q,vec3(.299,.587,.114));q=mix(q,q*q*(3.-2.*q),.16);q=mix(vec3(l),q,1.07);q+=(vec3(.016,.004,-.014)*smoothstep(.45,1.,l)+vec3(-.010,-.001,.014)*smoothstep(.45,0.,l)*smoothstep(0.,.06,l))*(1.-su);vec2 e=k-.5;q*=1.-dot(e,e)*mix(.26,.40,no);
      q+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor.rgb=dbg>.5?vec3(A*A):max(q,0.);}`,{toneMapped:true})}
  liga(R,luzes,cena){if(!R.extensions.get('EXT_color_buffer_float')&&!R.extensions.get('EXT_color_buffer_half_float'))return;this.on=true;HDR.value=1;this.sol=luzes;luzes.shadow.radius=2;this.ajeita(cena)}
  desliga(){this.on=false;HDR.value=0;if(this.sol)this.sol.shadow.radius=1;for(const r of this.rt||[])r.depthTexture?.dispose(),r.dispose();this.rt=null;this.w=0}
  // efeitos que escreviam a cor já pronta pra tela passam a escrever em luz
  ajeita(cena){cena.traverse(o=>{for(const m of[].concat(o.material||[])){if(!m.isShaderMaterial||this.feito.has(m)||/colorspace_fragment/.test(m.fragmentShader))continue;this.feito.add(m);const i=m.fragmentShader.lastIndexOf('}');if(i<0||!/gl_FragColor/.test(m.fragmentShader))continue;m.uniforms.uHdr=HDR;m.fragmentShader='uniform float uHdr;\n'+m.fragmentShader.slice(0,i)+'gl_FragColor.rgb=mix(gl_FragColor.rgb,pow(max(gl_FragColor.rgb,vec3(0.)),vec3(2.2)),uHdr);}'+m.fragmentShader.slice(i+1);m.needsUpdate=true}})}
  tam(R){const q=R.getDrawingBufferSize(this.v2??=new THREE.Vector2),w=Math.round(q.x*this.esc),h=Math.round(q.y*this.esc);if(this.w===w&&this.h===h&&this.rt)return;for(const r of this.rt||[])r.depthTexture?.dispose(),r.dispose();this.w=w;this.h=h;const N=(w,h,o={})=>new THREE.WebGLRenderTarget(Math.max(2,w|0),Math.max(2,h|0),{type:THREE.HalfFloatType,depthBuffer:false,...o});
    const c=this.cor=N(w,h,{samples:4,depthBuffer:true});c.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);this.a=N(w/2,h/2);this.a2=N(w/2,h/2);this.g=N(w/4,h/4);this.bs=[];this.bt=[];for(let i=0,k=2;i<6&&h/k>8;i++,k*=2){this.bs.push(N(w/k,h/k));this.bt.push(N(w/k,h/k))}this.rt=[c,this.a,this.a2,this.g,...this.bs,...this.bt]}
  q(R,m,alvo){this.m.material=m;R.setRenderTarget(alvo);R.render(this.s,this.c)}
  // desenha o quadro inteiro
  pinta(R,cena,cam,wx,agua,nivel){this.tam(R);const f=(this.fr=(this.fr||0)+1);if(f%90===1)this.ajeita(cena);const w=this.w,h=this.h,D=this.cor.depthTexture,P=cam.projectionMatrix.elements,ac=R.autoClear;
    R.setRenderTarget(this.cor);R.render(cena,cam);R.autoClear=false;
    const pj=[1/P[0],1/P[5],P[8],P[9]];let u=this.ao.uniforms;u.d.value=D;u.nf.value.set(cam.near,cam.far);u.pj.value.set(...pj);u.px.value.set(2/w,2/h);this.q(R,this.ao,this.a);
    u=this.bl.uniforms;u.t.value=this.a.texture;u.d.value.set(2/w,0);this.q(R,this.bl,this.a2);u.t.value=this.a2.texture;u.d.value.set(0,2/h);this.q(R,this.bl,this.a);
    const no=U.uNight.value;u=this.b0.uniforms;u.t.value=this.cor.texture;u.px.value.set(1/w,1/h);u.l.value=1.75-.85*no;this.q(R,this.b0,this.bs[0]);u=this.b1.uniforms;for(let i=1;i<this.bs.length;i++){const s=this.bs[i-1];u.t.value=s.texture;u.px.value.set(1/s.width,1/s.height);this.q(R,this.b1,this.bs[i])}
    u=this.b2.uniforms;let cima=this.bs.at(-1);for(let i=this.bs.length-2;i>=0;i--){u.t.value=cima.texture;u.b.value=this.bs[i].texture;u.px.value.set(1/cima.width,1/cima.height);this.q(R,this.b2,this.bt[i]);cima=this.bt[i]}
    // sol na tela?
    let kg=0;const S=wx.skyU.uSunD.value,v=this.v.copy(S).multiplyScalar(500).add(cam.position).applyMatrix4(cam.matrixWorldInverse);if(!agua&&v.z<0&&S.y>-.02){v.applyMatrix4(cam.projectionMatrix);const m=Math.max(Math.abs(v.x),Math.abs(v.y));kg=Math.max(0,1-Math.max(0,m-.7)/.8)*(1-no)*(1-Math.min(1,wx.cur.cloud*1.1))*.5;if(kg>.01){u=this.ra.uniforms;u.d.value=D;u.t.value=this.cor.texture;u.s.value.set(v.x*.5+.5,v.y*.5+.5);u.asp.value=w/h;u.c.value.copy(wx.sun.color);this.q(R,this.ra,this.g)}else kg=0}
    u=this.fi.uniforms;u.t.value=this.cor.texture;u.a.value=this.a.texture;u.b.value=cima.texture;u.g.value=this.g.texture;u.d.value=D;u.nf.value.set(cam.near,cam.far);u.pj.value.set(...pj);u.px.value.set(2/w,2/h);u.ni.value=this.esc<1?.12+(1-this.esc)*.7:0;u.kb.value=(.10+.10*no)*(agua?1.4:1);u.kg.value=kg;{const e=cam.matrixWorld.elements;u.yw.value.set(e[1],e[5],e[9],e[13]);u.nv.value=agua||nivel===undefined?-99:nivel}u.fo.value=cena.fog?.density||0;u.su.value=agua?1:0;this.q(R,this.fi,null);R.autoClear=ac}
}
