import * as THREE from 'three';
import { LOD } from './floresta.js';
// Sombra do sol refeita aos pedaços: em vez de redesenhar a cidade inteira num quadro só (e dar um tranco), cada quadro
// desenha uma fatia num mapa reserva. Quando fica completo, os dois mapas trocam de lugar e ninguém percebe.
export class Sombra{
  constructor(R,sol){this.R=R;this.sol=sol;this.j=null;this.de=false;const sm=R.shadowMap,orig=this.orig=sm.render,eu=this;const t=this.t=new THREE.DirectionalLight;t.castShadow=true;this.fr=new THREE.Frustum;this.m4=new THREE.Matrix4;this.sf=new THREE.Sphere;
    sm.render=function(luzes,cena,cam){if(sm.needsUpdate&&luzes.length)eu.j=null;else if(eu.j&&cena===eu.cena&&!R.shadowMap.pausa)eu.fatia(cam);return orig.call(sm,luzes,cena,cam)}}
  pede(cena){this.cena=cena;if(this.j){this.de=true;return}if(!this.sol.shadow.map){this.R.shadowMap.needsUpdate=true;return}
    const s=this.sol.shadow,t=this.t,q=t.shadow;t.position.copy(this.sol.position);t.target.position.copy(this.sol.target.position);t.updateMatrixWorld();t.target.updateMatrixWorld();if(q.mapSize.x!==s.mapSize.x){q.mapSize.copy(s.mapSize);q.map?.dispose();q.map=null}q.bias=s.bias;q.normalBias=s.normalBias;q.radius=s.radius;q.camera.copy(s.camera);q.camera.updateProjectionMatrix();q.updateMatrices(t);this.fr.setFromProjectionMatrix(this.m4.multiplyMatrices(q.camera.projectionMatrix,q.camera.matrixWorldInverse));
    const L=[];let tot=0;const anda=o=>{if(!o.visible)return;if(o.isMesh&&o.castShadow){const g=o.geometry;let b=o.isInstancedMesh?(o.boundingSphere||(o.computeBoundingSphere(),o.boundingSphere)):(g.boundingSphere||(g.computeBoundingSphere(),g.boundingSphere));if(!o.frustumCulled||this.fr.intersectsSphere(this.sf.copy(b).applyMatrix4(o.matrixWorld))){const n=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)+1500;tot+=n;L.push([o,n])}return}for(const c of o.children)anda(c)};anda(cena);
    const k=Math.max(2,Math.min(8,Math.ceil(tot/70000))),F=[];let at=[],n=0;for(const[o,w]of L){at.push(o);n+=w;if(n>tot/k&&F.length<k-1){F.push(at);at=[];n=0}}if(at.length)F.push(at);this.j={F,i:0}}
  fatia(cam){const R=this.R,sm=R.shadowMap,j=this.j,cl=R.clear,q=this.t.shadow;const V=[];for(const l of LOD)if(l.b&&l.m.geometry!==l.b){V.push(l);l.m.geometry=l.b}sm.needsUpdate=true;if(j.i)R.clear=()=>{};this.raiz??=new THREE.Object3D;this.raiz.children=j.F[j.i]||[];try{this.orig.call(sm,[this.t],this.raiz,cam)}finally{R.clear=cl;sm.needsUpdate=false;this.raiz.children=[];for(const l of V)l.m.geometry=l.a}
    if(++j.i>=j.F.length){const s=this.sol.shadow;[s.map,q.map]=[q.map,s.map];s.matrix.copy(q.matrix);this.j=null;if(this.de){this.de=false;this.pede(this.cena)}}}
}
