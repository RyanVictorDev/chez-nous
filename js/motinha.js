import * as THREE from 'three';
import { Batch, cv, tex, mat4, clamp, lerp } from './util.js';
import { U } from './weather.js';
// A motinha: lambreta clássica de lata, com pintura envernizada, cromados, faixa branca no pneu e guidão que vira. Frente = +x.
const P=Math.PI,S=Math.sin,C=Math.cos,RF=[.64,.235],RT=[-.5,.235],PIV=new THREE.Vector3(.345,.9,0),EIXO=new THREE.Vector3(.295,-.665,0).normalize();
const pintura=c=>new THREE.MeshPhysicalMaterial({color:c,roughness:.38,metalness:.12,clearcoat:1,clearcoatRoughness:.07,side:2,envMapIntensity:1.25});
const cromo=new THREE.MeshStandardMaterial({vertexColors:true,metalness:1,roughness:.16,envMapIntensity:1.7,side:2}),fosco=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.66,side:2}),farol=new THREE.MeshBasicMaterial({color:'#fff3cf'});
let placaM=null,geo=null,feixeM=null;
// superfície a partir de uma grade
const grade=(nu,nv,f)=>{const p=[],uv=[],ix=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){p.push(...f(i/nu,j/nv));uv.push(i/nu,j/nv);if(i<nu&&j<nv){const a=i*(nv+1)+j,b=a+nv+1;ix.push(a,b,a+1,b,b+1,a+1)}}const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g};
// casco que muda de largura e altura ao longo do comprimento: [x, meia largura, base, topo]
const casco=(L,e=.82,nu=36,nv=30)=>{const cs=new THREE.CatmullRomCurve3(L.map(q=>new THREE.Vector3(q[0],q[2],q[3]))),cw=new THREE.CatmullRomCurve3(L.map(q=>new THREE.Vector3(q[0],q[1],0))),g=grade(nu,nv,(u,v)=>{const a=cs.getPoint(u),w=Math.max(.002,cw.getPoint(u).y),t=-P/2+v*P*2,c=C(t),s=S(t);return[a.x,(a.y+a.z)/2+(a.z-a.y)/2*Math.sign(s)*Math.abs(s)**e,w*Math.sign(c)*Math.abs(c)**e]});
  const n=g.attributes.normal,A=new THREE.Vector3,B=new THREE.Vector3;for(let i=0;i<=nu;i++){const a=i*(nv+1),b=a+nv;A.fromBufferAttribute(n,a).add(B.fromBufferAttribute(n,b)).normalize();n.setXYZ(a,A.x,A.y,A.z);n.setXYZ(b,A.x,A.y,A.z)}return g};
const LARG=v=>.165+.075*S(Math.min(1,v*1.25)*P*.62)-.115*Math.pow(v,5),escudo=(u,v,d=0)=>{const z=(u*2-1)*LARG(v),q=u*2-1;return[.375-.03*v-.075*q*q*(1-.35*v)+.05*Math.pow(1-v,4)*-1+d,.235+v*.66,z]};
// para-lama: casca em volta da roda, afinando nas pontas
const paralama=(R,a0,a1,w,h)=>grade(34,14,(u,v)=>{const a=lerp(a0,a1,u),t=(v-.5)*P,k=.55+.45*Math.sqrt(S(clamp(u,.02,.98)*P)),r=R+h*C(t)*k-(1-k)*.0;return[C(a)*r,S(a)*r,w*S(t)*k]});
function pecas(){const t=new Batch,c=new Batch,f=new Batch,W='#fff',CR='#eef1f5',PR='#17181c',CO='#7a4526',CO2='#91562f',CRE='#efe4cc';
  // ---- lataria ----
  t.add(casco([[-.885,.012,.47,.52],[-.85,.085,.41,.615],[-.72,.15,.36,.685],[-.52,.178,.345,.712],[-.3,.165,.27,.708],[-.14,.125,.225,.69],[-.075,.085,.215,.6],[-.055,.03,.22,.5]]),W);
  for(const s of[-1,1]){t.add(casco([[-.8,.004,.44,.47],[-.74,.045,.35,.555],[-.58,.082,.285,.612],[-.4,.08,.275,.606],[-.24,.05,.31,.55],[-.17,.004,.4,.44]],.9,26,22),W,mat4(0,0,s*.135));
    c.tube([[-.77,.47,s*.16],[-.66,.5,s*.208],[-.48,.505,s*.219],[-.3,.49,s*.2],[-.2,.46,s*.155]],.0065,CR,18);for(let i=0;i<4;i++)f.box(.012,.075-i*.006,.012,-.36-i*.03,.4,s*(.214+i*.0012),'#22242a',0,0,.25)}
  t.add(casco([[-.16,.1,.21,.262],[-.08,.165,.205,.258],[.1,.178,.2,.25],[.27,.172,.2,.25],[.35,.15,.21,.29],[.375,.1,.23,.33]],.45,18,20),W);
  t.add(grade(22,24,(u,v)=>escudo(u,v,.013)),W);t.add(grade(22,24,(u,v)=>escudo(u,v,-.013)),W);
  {const b=[];for(let i=0;i<=16;i++)b.push(escudo(0,i/16));for(let i=1;i<10;i++)b.push(escudo(i/10,1));for(let i=16;i>=0;i--)b.push(escudo(1,i/16));c.tube(b,.0145,CR,70)}
  // friso e buzina no peito
  t.add(casco([[.385,.012,.34,.36],[.405,.03,.33,.5],[.4,.034,.4,.7],[.372,.03,.6,.86]],1,18,14),W);for(let i=0;i<5;i++)c.box(.012,.006,.07-i*.004,.436-i*.0035,.6-i*.022,0,CR);c.add(new THREE.TorusGeometry(.024,.005,8,22).rotateY(P/2),CR,mat4(.425,.725,0));f.add(new THREE.CylinderGeometry(.022,.022,.008,20).rotateZ(P/2),'#c8283a',mat4(.425,.725,0));f.ball(.009,.431,.727,0,CRE,.5,1,1,8);
  // porta-treco do lado de dentro e gancho
  t.add(casco([[.255,.1,.52,.56],[.275,.12,.5,.72],[.33,.125,.5,.74]],.55,10,18),W);f.box(.004,.012,.05,.256,.69,0,'#22242a');c.tube([[.27,.77,0],[.235,.775,0],[.228,.75,0],[.24,.738,0]],.005,CR,10);
  // assoalho de borracha
  for(let i=-3;i<=3;i++)f.box(.33,.009,.022,.1,.2565,i*.042,'#1d1e22');for(const s of[-1,1])c.box(.36,.012,.008,.09,.249,s*.176,CR);
  // ---- banco de couro, dois lugares ----
  f.add(casco([[-.885,.03,.715,.745],[-.86,.1,.695,.79],[-.7,.128,.69,.798],[-.5,.13,.69,.782],[-.36,.128,.69,.766],[-.2,.12,.685,.772],[-.07,.085,.68,.758],[-.035,.03,.69,.735]],.62,34,24),CO);for(let i=0;i<9;i++){const x=-.79+i*.078,y=[.797,.798,.794,.787,.78,.772,.768,.77,.771][i];f.tube([[x,y-.028,-.119],[x,y-.004,-.075],[x,y+.0015,0],[x,y-.004,.075],[x,y-.028,.119]],.0045,CO2,12)}
  for(const s of[-1,1])f.tube([[-.87,.712,s*.07],[-.8,.706,s*.118],[-.6,.704,s*.131],[-.35,.703,s*.13],[-.18,.7,s*.12],[-.06,.698,s*.08]],.006,CRE,22);
  // bagageiro, lanterna, escapamento, pedaleira
  for(const s of[-1,1])c.tube([[-.8,.69,s*.1],[-.9,.735,s*.1],[-.985,.74,s*.085],[-1.0,.74,0]],.0085,CR,16);for(const x of[-.92,-.965])c.tube([[x,.741,-.092],[x,.744,0],[x,.741,.092]],.0065,CR,6);
  c.add(new THREE.TorusGeometry(.044,.009,8,26).rotateY(P/2),CR,mat4(-.884,.545,0,0,0,.15));
  c.tube([[-.2,.21,.1],[-.34,.165,.15],[-.46,.17,.165]],.016,CR,14);c.add(new THREE.CapsuleGeometry(.047,.22,8,18).rotateZ(P/2),CR,mat4(-.62,.195,.168,0,0,-.1));c.cyl(.017,.017,.1,-.79,.222,.168,CR,0,0,P/2-.1);f.cyl(.012,.012,.012,-.842,.227,.168,'#111');f.box(.2,.012,.012,-.6,.247,.168,'#22242a',0,0,-.1);
  f.add(casco([[-.62,.03,.16,.3],[-.5,.055,.14,.32],[-.34,.06,.13,.3],[-.22,.04,.17,.27]],.6,14,16),'#4a4e56',mat4(0,0,-.1));for(let i=0;i<5;i++)f.box(.2,.006,.03,-.38,.17+i*.024,-.155,'#6a6f78');
  c.tube([[-.52,.24,-.13],[-.62,.4,-.12],[-.64,.5,-.11]],.013,CR,8);for(const s of[-1,1])c.cyl(.011,.011,.07,-.2,.27,s*.2,CR,P/2);
  t.add(paralama(.27,-.25,1.5,.07,.03),W,mat4(...RT,0,0,P));
  f.box(.012,.02,.05,-.9,.4,0,'#22242a',0,0,.2);
  // ---- o que vira junto com o guidão ----
  const T=new Batch,Q=new Batch,F=new Batch;
  T.add(paralama(.262,.12,2.75,.088,.045),W,mat4(...RF,0));Q.tube(Array.from({length:12},(_,i)=>{const a=lerp(.35,2.4,i/11);return[RF[0]+C(a)*.311,RF[1]+S(a)*.311,0]}),.0065,CR,24);
  for(const s of[-1,1])Q.tube([[.52,.5,s*.03],[.59,.36,s*.098],[RF[0],RF[1],s*.1]],.016,CR,14);Q.cyl(.012,.012,.23,...RF,0,CR,P/2);Q.tube([[.6,.33,.115],[.55,.47,.09]],.02,CR,4);
  T.tube([[.355,.86,0],[.35,.93,0]],.04,W,6);T.add(casco([[.24,.02,.93,.965],[.27,.062,.905,.995],[.34,.082,.885,1.02],[.41,.08,.885,1.02],[.45,.072,.893,1.01],[.462,.066,.9,1.004]],1,22,24),W);
  for(const s of[-1,1]){T.tube([[.345,.965,s*.05],[.318,.98,s*.12],[.262,.988,s*.18]],.024,W,10);F.tube([[.266,.988,s*.176],[.2,.985,s*.285]],.0235,PR,6);for(let i=0;i<5;i++)F.add(new THREE.TorusGeometry(.0245,.003,6,16),'#2c2e35',mat4(.2545-i*.0115,.9875,s*(.195+i*.019),0,-s*.54));Q.ball(.019,.196,.985,s*.291,CR,1,1,.6,12);Q.tube([[.285,.978,s*.165],[.315,.972,s*.2],[.268,.965,s*.295]],.0058,CR,10);Q.ball(.009,.267,.965,s*.297,CR,1,1,1,8);
    Q.tube([[.325,.99,s*.13],[.325,1.06,s*.165],[.32,1.125,s*.215]],.0055,CR,12);T.add(new THREE.SphereGeometry(.056,20,12,0,P*2,0,P/2).rotateZ(-P/2),W,mat4(.318,1.15,s*.24,0,0,0,.55,1,1));Q.add(new THREE.CircleGeometry(.051,28).rotateY(-P/2),'#dfe9f2',mat4(.3165,1.15,s*.24));Q.add(new THREE.TorusGeometry(.054,.0055,8,28).rotateY(P/2),CR,mat4(.318,1.15,s*.24))}
  Q.add(new THREE.TorusGeometry(.068,.011,10,34).rotateY(P/2),CR,mat4(.463,.952,0));Q.add(new THREE.SphereGeometry(.07,20,8,0,P*2,0,.6).rotateZ(-P/2),CR,mat4(.415,1.0,0,0,0,.8,.45,.16,.55));
  F.add(new THREE.CylinderGeometry(.037,.04,.012,26),CRE,mat4(.31,1.016,0,0,0,.28));Q.add(new THREE.TorusGeometry(.038,.005,8,26).rotateX(P/2),CR,mat4(.309,1.022,0,0,0,.28));F.box(.034,.003,.004,.302,1.0225,.006,'#c8283a',0,.5,.28);for(let i=0;i<7;i++){const a=-1.1+i*.37+P/2;F.box(.007,.002,.003,.309-S(a)*.028,1.0235-S(a)*.0,C(a)*.028,'#2a2c33',0,a+P/2,.28)}
  // roda com faixa branca e calota
  const wt=new Batch,wc=new Batch,wf=new Batch;wf.tor(.178,.057,0,0,0,'#16171a');for(let i=0;i<30;i++){const a=i/30*P*2;for(const s of[-1,1])wf.box(.012,.004,.036,C(a)*.2345,S(a)*.2345,s*.017,'#0d0e10',0,s*.4,a+P/2)}for(const s of[-1,1])wf.add(new THREE.RingGeometry(.137,.176,44),'#f3eee2',mat4(0,0,s*.0555,s<0?P:0));
  wt.add(new THREE.LatheGeometry([[0,-.03],[.09,-.036],[.12,-.052],[.137,-.056],[.137,.056],[.12,.052],[.09,.036],[0,.03]].map(q=>new THREE.Vector2(...q)),40).rotateX(P/2),W);for(const s of[-1,1]){for(let i=0;i<8;i++){const a=i/8*P*2;wf.add(new THREE.CircleGeometry(.0125,14),'#121317',mat4(C(a)*.098,S(a)*.098,s*.0415,s<0?P:0))}wc.add(new THREE.SphereGeometry(.058,26,10,0,P*2,0,P/2).rotateX(s*P/2),CR,mat4(0,0,s*.036,0,0,0,1,1,.45));wc.add(new THREE.TorusGeometry(.137,.0055,8,40),CR,mat4(0,0,s*.056))}
  const pe=new Batch;pe.tube([[-.1,.215,.1],[-.13,.1,.185],[-.14,-.075,.2]],.0095,CR,8);pe.cyl(.02,.022,.008,-.14,-.08,.2,'#9aa0a8');
  const len=new THREE.SphereGeometry(.066,26,10,0,P*2,0,P/2).rotateZ(-P/2);len.scale(.3,1,1);const ltn=new THREE.SphereGeometry(.04,20,10,0,P*2,0,P/2).rotateZ(P/2);ltn.scale(.6,1,1);
  const g=(b,m)=>b.mesh(m).geometry;return{corpo:[g(t),g(c),g(f)],vira:[g(T),g(Q),g(F)],roda:[g(wt),g(wc),g(wf)],pe:g(pe),len,ltn}}
export function motinha(cor){geo??=pecas();const m=[pintura(cor),cromo,fosco],trio=L=>{const g=new THREE.Group;L.forEach((e,i)=>{const o=new THREE.Mesh(e,m[i]);o.castShadow=i!==1;o.receiveShadow=i===2;g.add(o)});return g};
  const g=new THREE.Group,vira=new THREE.Group,dv=trio(geo.vira),F=trio(geo.roda),B=trio(geo.roda),pe=new THREE.Mesh(geo.pe,cromo),lanterna=new THREE.MeshBasicMaterial({color:'#b3161c'}),lt=new THREE.Mesh(geo.ltn,lanterna),le=new THREE.Mesh(geo.len,farol);
  B.position.set(...RT,0);F.position.set(...RF,0).sub(PIV);dv.position.copy(PIV).negate();le.position.set(.462,.952,0).sub(PIV);vira.position.copy(PIV);vira.add(dv,F,le);lt.position.set(-.888,.545,0);
  placaM??=new THREE.MeshStandardMaterial({map:tex(cv(128,64,c=>{c.fillStyle='#f7f3e8';c.fillRect(0,0,128,64);c.fillStyle='#24365f';c.fillRect(0,0,128,14);c.fillStyle='#1b1d22';c.font='700 34px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('NOUS 26',64,41,116)})),roughness:.5});const pl=new THREE.Mesh(new THREE.PlaneGeometry(.15,.075),placaM);pl.position.set(-.907,.4,0);pl.rotation.set(0,-P/2,0);
  // facho do farol no chão
  feixeM??=new THREE.ShaderMaterial({uniforms:{l:U.uLamp},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float l;void main(){float d=u.x,w=abs(u.y-.5)*2./(.16+.8*d);float a=smoothstep(1.,.1,w)*smoothstep(0.,.12,d)*pow(1.-d,1.3);gl_FragColor=vec4(vec3(1.,.82,.52)*a*l*.6,1.);}'});const fx=new THREE.Mesh(new THREE.PlaneGeometry(5.2,2.9).rotateX(-P/2),feixeM);fx.position.set(3.35,.02,0);fx.renderOrder=6;fx.visible=false;
  g.add(trio(geo.corpo),vira,B,pe,lt,pl,fx);
  const MA=new THREE.Vector3;return{g,F,B,fx,st:0,
    // onde a mão segura, no referencial da moto: x pra frente, z pro lado
    mao(s){return MA.set(.236,1.0,s*.226).sub(PIV).applyAxisAngle(EIXO,-this.st).add(PIV)},move(dt,v){const L=U.uLamp.value,d=!!v.d;farol.color.setRGB(1+L*2.4,.95+L*2,.8+L*1.35);pe.visible=!d;fx.visible=d&&L>.03;
    const tg=d?clamp((v.giro||0)*.26/(1+v.sp*.22),-.42,.42):.42;this.st=lerp(this.st,tg,1-Math.exp(-dt*9));vira.quaternion.setFromAxisAngle(EIXO,-this.st);
    const ac=clamp((v.sp-(this.v0??0))/Math.max(dt,.001),-9,9);this.v0=v.sp;this.ac=lerp(this.ac||0,ac,1-Math.exp(-dt*6));const fr=this.ac<-1.2;lanterna.color.setRGB(fr?3.2:.55+L*1.1,fr?.16:.05,fr?.12:.05);
    g.rotation.z=this.ac*.0045;g.position.y=d?S(performance.now()*.055)*.0016:0}}}
