import * as T from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const root=new URL('../',import.meta.url), url=p=>new URL(p,root).href;
const cache=new Map(), texCache=new Map();
export async function json(p){const r=await fetch(url(p));if(!r.ok)throw Error('Файл недоступен: '+p);return r.json()}
async function bin(p){const r=await fetch(url(p));if(!r.ok)throw Error('Файл недоступен: '+p);return r.arrayBuffer()}
export function texture(source,srgb=true){if(!source)return Promise.resolve(null);const k=source+'|'+srgb;if(!texCache.has(k)){const p=new T.TextureLoader().loadAsync(source.startsWith('data:')?source:url(source)).then(t=>{t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t});texCache.set(k,p);p.catch(()=>texCache.delete(k))}return texCache.get(k)}
const mat=(color,map=null)=>new T.MeshStandardMaterial({color,map,roughness:.85});
function mesh(group,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);group.add(o);return o}
function box(g,m,w,h,d,x=0,y=h/2,z=0){return mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z)}
function cyl(g,m,a,b,h,x=0,y=h/2,z=0,n=12){return mesh(g,new T.CylinderGeometry(a,b,h,n),m,x,y,z)}
const texFiles={panel:'res/tex/ai/dom13_facade_tile.jpg',school:'res/tex/ai/facade_school.jpg',garage:'res/tex/ai/dv_garage_door.jpg',house:'res/tex/ai/dv2_plank.jpg',road:'res/tex/ai/dv_asph.jpg',path:'res/tex/ai/dv_paving.jpg',wall:'res/tex/ai/dv_conc.jpg',floor:'res/tex/ai/pod_floor.jpg'};
async function procedural(key){const g=new T.Group(),grey=mat(0x91948e),dark=mat(0x333a3c),wood=mat(0x78523b),glass=mat(0x415963),metal=mat(0x747c78),white=mat(0xd8d5bf),green=mat(0x567451);
const tx=texFiles[key]?await texture(texFiles[key]).catch(()=>null):null;const surf=mat(0xffffff,tx);
switch(key){
case 'panel':case 'school':{const tall=key==='panel',w=tall?22:18,h=tall?24:7,d=tall?10:12,levels=tall?9:2;box(g,surf,w,h,d);box(g,dark,w+.3,.2,d+.3,0,h+.1);for(let f=0;f<levels;f++)for(let i=0;i<Math.floor(w/2.5);i++){let x=-w/2+1.6+i*2.5,y=1.5+f*(h/levels);for(let z of [-d/2-.022,d/2+.022]){box(g,white,1.35,1.4,.04,x,y,z);box(g,glass,1.15,1.15,.05,x,y,z+(z>0?.04:-.04))}}box(g,dark,1.4,2.1,.1,0,1.05,d/2+.06);break}
case 'garage':box(g,grey,4,2.7,6);box(g,surf,3.55,2.3,.09,0,1.15,3.05);box(g,dark,4.2,.15,6.2,0,2.78);break;
case 'house':box(g,surf,6,3,5);const roof=mesh(g,new T.ConeGeometry(4.5,2,4),dark,0,4,0);roof.rotation.y=Math.PI/4;box(g,glass,1.2,1.1,.1,1.5,1.55,2.56);box(g,wood,1,2,.1,-1.3,1,2.56);break;
case 'road':box(g,surf,7,.08,12);for(let z=-4;z<6;z+=4)box(g,white,.12,.02,1.5,0,.09,z);break;
case 'path':box(g,surf,2,.12,6);break;
case 'wall':box(g,surf,4,2.8,.22);break;
case 'floor':box(g,surf,4,.16,4);break;
case 'fence':for(let x=-2;x<=2;x+=.5)box(g,wood,.11,1.6,.12,x);box(g,metal,4.1,.12,.12,0,.5);box(g,metal,4.1,.12,.12,0,1.3);break;
case 'bench':for(let x of [-.7,.7])box(g,metal,.1,.48,.45,x);for(let z=-.22;z<=.22;z+=.15)box(g,wood,1.8,.07,.13,0,.45,z);box(g,wood,1.8,.38,.07,0,.83,-.25);break;
case 'busstop':for(let x of [-1.6,1.6])box(g,metal,.12,2.45,.12,x,1.23,-.8);box(g,glass,3.3,2,.08,0,1.2,-.8);box(g,grey,3.6,.15,2,0,2.5);box(g,wood,2.8,.1,.4,0,.5,-.4);break;
case 'tree':cyl(g,wood,.12,.2,3.4);for(let i=0;i<5;i++){const o=mesh(g,new T.IcosahedronGeometry(1.25,1),green,Math.sin(i*2.4)*.7,2.8+i*.25,Math.cos(i*2.4)*.6);o.scale.set(1,1.2,1)}break;
case 'bottle':{const b=new T.MeshStandardMaterial({color:0x49713d,roughness:.23,metalness:.15,transparent:true,opacity:.77});cyl(g,b,.04,.04,.2,0,.1);cyl(g,b,.016,.04,.07,0,.235);cyl(g,b,.016,.016,.055,0,.2975);cyl(g,white,.018,.018,.018,0,.33);break}
case 'note':box(g,white,.18,.006,.13);break;
case 'apple':mesh(g,new T.SphereGeometry(.075,16,12),mat(0xb3342f),0,.075);cyl(g,wood,.008,.008,.05,0,.155);break;
case 'coin':cyl(g,mat(0xc9a646),.055,.055,.012);break;
case 'chair':for(let x of [-.2,.2])for(let z of [-.2,.2])box(g,wood,.05,.43,.05,x,.215,z);box(g,wood,.48,.07,.48,0,.46);box(g,wood,.48,.42,.06,0,.72,-.22);break;
case 'table':for(let x of [-.65,.65])for(let z of [-.34,.34])box(g,wood,.08,.72,.08,x,.36,z);box(g,wood,1.5,.09,.8,0,.765);break;
case 'door':box(g,wood,.95,2.1,.08);mesh(g,new T.SphereGeometry(.04,10,8),metal,.33,1.05,.08);break;
case 'lamp':cyl(g,metal,.045,.075,4);box(g,metal,.95,.1,.12,.45,4);box(g,white,.4,.15,.25,.85,3.92);break;
case 'train':box(g,green,3.1,3.5,15,0,2.1);for(let z=-6;z<7;z+=2)for(let x of [-1.57,1.57])box(g,glass,.04,1.05,1.35,x,2.6,z);for(let z of [-5,5])for(let x of [-1.1,1.1]){let w=cyl(g,dark,.42,.42,.22,x,.45,z);w.rotation.z=Math.PI/2}break;
case 'bed':box(g,wood,1.2,.35,2.1);box(g,white,1.15,.2,2,0,.45);box(g,grey,1.1,.1,.45,0,.6,-.72);break;
case 'sphere':mesh(g,new T.SphereGeometry(.5,24,16),grey,0,.5);break;default:box(g,grey,1,1,1);
}return g}
async function gameModel(key){const [j,b]=await Promise.all([json('res/mdl/'+key+'.json'),bin('res/mdl/'+key+'.bin')]);const g=new T.Group();for(const p of j.parts){const m=j.mats[p.mat],geo=new T.BufferGeometry();let o=p.off;geo.setAttribute('position',new T.BufferAttribute(new Float32Array(b,o,p.v*3),3));o+=p.v*12;geo.setAttribute('normal',new T.BufferAttribute(new Float32Array(b,o,p.v*3),3));o+=p.v*12;geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(b,o,p.v*2),2));o+=p.v*8;geo.setIndex(new T.BufferAttribute(new Uint32Array(b,o,p.i),1));const material=new T.MeshStandardMaterial({color:new T.Color(...m.color.slice(0,3)),roughness:m.rough??1,metalness:m.metal??0,side:m.alpha||m.double?T.DoubleSide:T.FrontSide});const t=async(s,srgb)=>s?texture('res/mdl/tex/'+s,srgb).catch(()=>null):null;[material.map,material.normalMap,material.roughnessMap]=await Promise.all([t(m.map,true),t(m.nor,false),t(m.arm,false)]);if(material.roughnessMap){material.metalnessMap=material.roughnessMap;material.roughness=1;material.metalness=1}if(m.alpha)material.alphaTest=.45;mesh(g,geo,material)}return g}
async function car(key){const j=await json('res/mdl/'+key+'.json'),g=new T.Group();for(const m of Object.values(j.mats)){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(m.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(m.n,3));mesh(g,geo,mat(new T.Color(...m.c)))}return g}
function normalize(g,target){g.updateMatrixWorld(true);const b=new T.Box3().setFromObject(g),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());const out=new T.Group();if(!b.isEmpty()){if(target){const r=target/Math.max(s.x,s.y,s.z,0.0001);g.scale.multiplyScalar(r);g.position.sub(c.multiplyScalar(r));g.position.y+=s.y*r/2}else{g.position.x-=c.x;g.position.z-=c.z;g.position.y-=b.min.y}}out.add(g);return out}
async function fbx(key){const manager=new T.LoadingManager();manager.setURLModifier(u=>u.toLowerCase().endsWith('.fbx')?u:'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=');const o=await new FBXLoader(manager).loadAsync(url('garages/assets/models/'+key+'.fbx'));const targets={covered_car:4.6,street_lamp_01:6.5,concrete_road_barrier:2,old_tyre:.75,barrel_03:.9};const m=mat(0xffffff,await texture('garages/assets/tex/'+key+'_diff.jpg').catch(()=>null));m.normalMap=await texture('garages/assets/tex/'+key+'_nor.jpg',false).catch(()=>null);o.traverse(n=>{if(n.isMesh)n.material=m});return normalize(o,targets[key]||.8)}
export async function importedModel(asset){if(asset.format==='three'){const o=await new T.ObjectLoader().parseAsync(asset.data);return o}const manager=new T.LoadingManager();manager.setURLModifier(u=>{const n=decodeURIComponent(u.split('/').pop());return asset.files?.[n]||u});if(asset.format==='fbx'){const bytes=await(await fetch(asset.data)).arrayBuffer();return normalize(new FBXLoader(manager).parse(bytes,''))}const loader=new GLTFLoader(manager);const bytes=await(await fetch(asset.data)).arrayBuffer();const out=await loader.parseAsync(asset.format==='gltf'?new TextDecoder().decode(bytes):bytes,'');return normalize(out.scene)}
export async function model(asset){const key=asset.id;if(!cache.has(key)){const p=(async()=>{if(asset.kind==='primitive')return procedural(asset.key);if(asset.kind==='model')return gameModel(asset.key);if(asset.kind==='car')return car(asset.key);if(asset.kind==='fbx')return fbx(asset.key);return importedModel(asset)})();cache.set(key,p);p.catch(()=>cache.delete(key))}
const o=(await cache.get(key)).clone(true);o.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;n.material=Array.isArray(n.material)?n.material.map(m=>m.clone()):n.material.clone();n.userData.original=n.material}});return o}
export function clearAssetCache(){cache.clear()}
export const readFile=file=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r.readAsDataURL(file)});
