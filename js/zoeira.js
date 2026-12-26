import * as THREE from 'three';
import { mat4 } from './util.js';
// Zoeiras de desenho animado: [emoji, nome, gesto de quem faz, reação, som, onomatopeia, frase]
export const ZOAS={
 tapa:{e:'✋',n:'Tapa',g:'tapa',r:'tapado',s:'tapa',b:'PLAFT!',f:'deu um tapa em',m:'te deu um tapa'},
 peixe:{e:'🐟',n:'Peixada',g:'tapa',r:'tapado',s:'peixe',b:'SPLOFT!',f:'deu uma peixada em',m:'te deu uma peixada',p:'peixe'},
 torta:{e:'🥧',n:'Torta na cara',g:'empurra1',r:'tortado',s:'torta',b:'SPLASH!',f:'deu uma tortada em',m:'te deu uma tortada',p:'torta'},
 empurra:{e:'💥',n:'Empurrão',g:'empurra',r:'caiu',s:'cai',b:'POF!',f:'derrubou',m:'te derrubou'},
 cocega:{e:'🤣',n:'Cócegas',g:'cocega',r:'cocegado',s:'riso',b:'HIHIHI',f:'fez cócegas em',m:'fez cócegas em você'},
 toca:{e:'🙌',n:'Toca aqui',g:'toca',r:'toca',s:'toca',b:'TOCA!',f:'bateu a mão com',m:'bateu a mão com você'},
 cabecao:{e:'🎈',n:'Cabeção',g:'magia',r:'susto',s:'incha',b:'BOING!',f:'inflou a cabeça de',m:'inflou a sua cabeça'},
 pum:{e:'💨',n:'Soltar pum',g:'pum',s:'pum',b:'PRRRT',f:'soltou um pum',so:1}};
const M=(c,r=.6)=>new THREE.MeshStandardMaterial({color:c,roughness:r}),mats={};const m=(c,r)=>mats[c]||=M(c,r);
export function objeto(k){const g=new THREE.Group,a=(geo,c,mx,r)=>{const q=new THREE.Mesh(geo,m(c,r));if(mx)q.applyMatrix4(mx);q.frustumCulled=false;g.add(q)};
  if(k==='peixe'){a(new THREE.SphereGeometry(1,18,12),'#5f8fa8',mat4(0,-.15,.03,0,0,0,.055,.17,.03),.25);a(new THREE.SphereGeometry(1,14,10),'#dfe8ea',mat4(0,-.16,.045,0,0,0,.04,.14,.024),.3);a(new THREE.ConeGeometry(.07,.1,4),'#46738a',mat4(0,.03,.03,0,0,0,1,1,.25));a(new THREE.ConeGeometry(.045,.08,4),'#46738a',mat4(.06,-.13,.03,0,0,-1.9,1,1,.25));for(const s of[-1,1]){a(new THREE.SphereGeometry(.013,8,6),'#fff',mat4(.018,-.265,.03+s*.022));a(new THREE.SphereGeometry(.007,8,6),'#111',mat4(.018,-.268,.03+s*.032))}}
  else{a(new THREE.CylinderGeometry(.115,.085,.035,22),'#c98a42',mat4(0,-.06,.06,1.35));a(new THREE.SphereGeometry(1,18,12),'#fffaf0',mat4(0,-.085,.075,1.35,0,0,.1,.05,.1),.9);a(new THREE.SphereGeometry(.018,10,8),'#c8202a',mat4(0,-.14,.09))}
  return g}
// chantilly escorrendo na cara
export function chantilly(av){const g=new THREE.Group,k=av.skin?.24:1;for(const[x,y,z,s,f]of[[0,-.05,.92,.44,.7],[-.4,.15,.78,.3,.8],[.42,.1,.78,.31,.8],[.1,.42,.84,.27,.7],[-.22,-.42,.82,.27,1.1],[.26,-.45,.8,.22,1.3],[.02,-.72,.68,.16,1.7],[-.55,-.2,.66,.2,1]]){const q=new THREE.Mesh(new THREE.SphereGeometry(s,14,10),m('#fffaf0',.9));q.position.set(x,y,z);q.scale.set(1,f,.5);g.add(q)}const c=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),m('#c8202a',.3));c.position.set(.16,.3,1.08);g.add(c);g.scale.setScalar(k);if(av.skin)g.position.set(0,.225,.02);av.hi.add(g);return g}
