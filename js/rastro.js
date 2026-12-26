import * as THREE from 'three';
// Motion blur de câmera. Copia o quadro pronto e borra cada ponto na direção em que ele andou na tela
// (giro e deslocamento). Parado, não roda nada. O boneco de quem joga fica nítido.
export class Rastro{
  constructor(on){this.on=on;this.t=null;this.w=this.h=0;this.vp=new THREE.Matrix4;this.pp=new THREE.Vector3;this.ok=false;this.passou=0;this.s=new THREE.Scene;this.c=new THREE.OrthographicCamera;this.v=new THREE.Vector3;
    this.u={t:{value:null},inv:{value:new THREE.Matrix4},ant:{value:new THREE.Matrix4},o:{value:new THREE.Vector3},f:{value:1},asp:{value:1},a:{value:new THREE.Vector2},b:{value:new THREE.Vector2},r:{value:0}};
    const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({uniforms:this.u,depthTest:false,depthWrite:false,blending:THREE.NoBlending,vertexShader:'varying vec2 k;void main(){k=uv;gl_Position=vec4(position.xy*2.,0.,1.);}',
      fragmentShader:`varying vec2 k;uniform sampler2D t;uniform mat4 inv,ant;uniform vec3 o;uniform float f,asp,r;uniform vec2 a,b;
      float eu(vec2 p){if(r<=0.)return 0.;vec2 s=vec2(asp,1.),q=(p-a)*s,e=(b-a)*s;float h=clamp(dot(q,e)/max(dot(e,e),1e-5),0.,1.);return 1.-smoothstep(r,r*1.35,length(q-e*h));}
      void main(){vec4 c=texture2D(t,k);vec4 w=inv*vec4(k*2.-1.,.5,1.);vec3 d=normalize(w.xyz/w.w-o);float D=d.y<-.01?min(-o.y/d.y,14.):14.;D=max(D,1.2);vec4 q=ant*vec4(o+d*D,1.);if(q.w<=0.){gl_FragColor=c;return;}
      vec2 v=(k-(q.xy/q.w*.5+.5))*f;float l=length(v*vec2(asp,1.));if(l>.055)v*=.055/l;float m=eu(k);if(l<.0012||m>.99){gl_FragColor=c;return;}
      float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;vec4 s=c;float n=1.;for(int i=0;i<8;i++){vec2 p=clamp(k+v*((float(i)+.5+j)/8.-.5),0.,1.);float g=1.-eu(p);s+=texture2D(t,p)*g;n+=g;}gl_FragColor=mix(s/n,c,m);}`}));m.frustumCulled=false;this.s.add(m)}
  // av: boneco de quem joga (nulo em primeira pessoa)
  passa(R,cam,dt,av,corta){const vp=this.nvp??=new THREE.Matrix4;vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);const p=cam.position,pulo=p.distanceTo(this.pp)>1.6;let vai=this.on&&this.ok&&!corta&&!pulo;
    if(vai){const v=this.v.set(0,0,-8).applyMatrix4(cam.matrixWorld).applyMatrix4(this.vp),g=Math.hypot(v.x,v.y),z=p.distanceTo(this.pp);vai=g>.004||z>.045}
    if(vai){const c=R.domElement;if(!this.t||this.w!==c.width||this.h!==c.height){this.t?.dispose();this.w=c.width;this.h=c.height;this.t=new THREE.FramebufferTexture(this.w,this.h);this.t.minFilter=this.t.magFilter=THREE.LinearFilter;this.t.generateMipmaps=false;this.u.t.value=this.t}
      const u=this.u;u.inv.value.copy(vp).invert();u.ant.value.copy(this.vp);u.o.value.copy(p);u.f.value=Math.min(1,.018/Math.max(dt,.004));u.asp.value=cam.aspect;u.r.value=0;
      if(av){const x=this.v,g=av.g.position,H=av.h;x.set(g.x,g.y+H*.86,g.z).project(cam);u.a.value.set(x.x*.5+.5,x.y*.5+.5);x.set(g.x,g.y+H*.08,g.z).project(cam);u.b.value.set(x.x*.5+.5,x.y*.5+.5);u.r.value=Math.hypot((u.a.value.x-u.b.value.x)*cam.aspect,u.a.value.y-u.b.value.y)*(av.gordo||.27)}
      const ac=R.autoClear;R.autoClear=false;R.copyFramebufferToTexture(this.t);R.render(this.s,this.c);R.autoClear=ac;this.passou++}
    this.vp.copy(vp);this.pp.copy(p);this.ok=true}
}
