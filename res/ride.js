(() => {
'use strict';
const $ = id => document.getElementById(id);
const id = new URLSearchParams(location.search).get('to');
if (!Object.hasOwn(window.rideStops,id)) { location.replace('dvory.html'); return; }
const name = rideStops[id], path = id === 'garages' ? 'garages/index.html' : id+'.html';
$('direct').href = path;
document.title = 'Тишина · '+name;
const duration = 300;
const snow = id==='zima', strange = id==='alt', water = ['plyazh','tishina'].includes(id);
const country = water || ['lager','pole','tropa','dom','vorota','zima'].includes(id);
const night = strange || ['dom','lager','tramvay','voditel','metro','garages','nastroyki','magazin','podezd'].includes(id);
const rail = ['tramvay','elektrichka','metro'].includes(id);
const T=THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(68,1,.025,330);
const renderer=new T.WebGLRenderer({antialias:true});
const canvas=renderer.domElement;
document.body.prepend(canvas);
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
function size(){
  camera.aspect=innerWidth/innerHeight;
  camera.fov=camera.aspect<1?86:67;
  camera.updateProjectionMatrix(); renderer.setSize(innerWidth,innerHeight);
}
addEventListener('resize',size); size();
const fog=new T.FogExp2(0xa6b2b7,.009);
scene.fog=fog; scene.background=fog.color;
const sky=new T.HemisphereLight(0xfff8eb,0x64666d,1.8);
const sun=new T.DirectionalLight(0xffdeb2,1.15);
sun.position.set(-5,7,3); scene.add(sky,sun);
const unit=new T.BoxGeometry(), loader=new T.TextureLoader();
function material(color,file,x=1,y=1){
  const m=new T.MeshLambertMaterial({color});
  if(file){
    const map=loader.load('res/tex/ai/'+file);
    map.colorSpace=T.SRGBColorSpace; map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(x,y); map.anisotropy=4; m.map=map;
  }
  return m;
}
function box(parent,m,x,y,z,w,h,d){
  const mesh=new T.Mesh(unit,m); mesh.position.set(x,y,z); mesh.scale.set(w,h,d);
  parent.add(mesh); return mesh;
}
const black=material(0x17191b), steel=material(0x52565a);
const road=material(0xbcbfc0,'dv2_asph.jpg',2,48), earth=material(0x96917d,'dv2_grass.jpg',100,106);
const stripe=material(0xd4cdb0), concrete=material(0xa39e91,'dv2_conc.jpg',3,10);
const terrain=box(scene,earth,0,-.17,-98,360,.2,380);
const asphalt=box(scene,road,0,-.06,-98,10,.12,380);
for (const x of [-4.6,4.6]) box(scene,stripe,x,.005,-98,.12,.01,380);
const buildings=['dom13_facade_tile.jpg','facade_5et.jpg','facade_brick2.jpg','facade_school.jpg','facade_sad.jpg'].map((f,i)=>material(0xe4dfd4,f,4,i===0?4:i<3?2.5:2));
const light=new T.MeshBasicMaterial({color:0xffdd94}), red=new T.MeshBasicMaterial({color:0xe94321});
const glass=material(0x253644);
const snowCover=box(scene,new T.MeshLambertMaterial({color:0xe9eff5,transparent:true,opacity:0}),0,-.045,-98,360,.02,380);
const river=box(scene,material(0x64879a),96,.01,-96,162,.02,380);
function sign(text){
  const c=document.createElement('canvas');c.width=768;c.height=144;
  const g=c.getContext('2d'); g.fillStyle='#194568';g.fillRect(0,0,768,144);
  g.strokeStyle='#eeeada';g.lineWidth=5;g.strokeRect(6,6,756,132);
  g.fillStyle='#fff9eb';g.font='600 55px system-ui';g.textAlign='center';
  g.fillText(text,384,91,714);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map});
}
const signs=['415-й микрорайон','ВЫЕЗД   ↑',name+'   3 км',name+'   2 км',name+'   1 км',name+'   ↑'].map(sign);
let seed=123;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
function group(parent){const g=new T.Group();parent.add(g);return g;}
const spacing=32;
// Ветки и крона собираются один раз на породу, без отдельных вызовов отрисовки на каждую ветку.
function treeShape(evergreen) {
  const pos=[], colors=[];
  function triangle(a,b,c,color){
    for(const v of [a,b,c]){pos.push(v.x,v.y,v.z);colors.push(color.r,color.g,color.b);}
  }
  function limb(a,b,r,tint){
    const d=b.clone().sub(a).normalize();
    const u=d.clone().cross(new T.Vector3(1,0,0)).normalize().multiplyScalar(r);
    const v=d.clone().cross(u);
    for(let i=0;i<5;i++){
      const side=j=>u.clone().multiplyScalar(Math.cos(j*1.257)).addScaledVector(v,Math.sin(j*1.257));
      const x=side(i),y=side(i+1);
      const f=a.clone().add(x),g=b.clone().addScaledVector(y,.58);
      triangle(f,a.clone().add(y),g,tint);triangle(f,g,b.clone().addScaledVector(x,.58),tint);
    }
  }
  const trunk=new T.Color(evergreen?0x594a40:0xb5aba0);
  const wood=new T.Color(0x493a2d);
  const height=evergreen?8:7;
  limb(new T.Vector3(),new T.Vector3(0,height,0),.14,trunk);
  for(let i=0;i<40;i++){
    const a=2.4*i, t=i/40, h=1.6+t*(height-1.6);
    const radius=(evergreen?2.3*(1-t):1.9*Math.sin(.53+2.55*t))*(.8+random()*.32);
    const start=new T.Vector3(0,h,0);
    const end=new T.Vector3(Math.cos(a)*radius,h+(evergreen?-.5:1.45)*(1-t*.58),Math.sin(a)*radius);
    limb(start,end,.045*(1-t*.65),wood);
    for(let j=0;j<5;j++){
      const fork=start.clone().lerp(end,.35+j*.15);
      const tip=fork.clone().add(new T.Vector3(random()-.5,evergreen?-.26:.28+random()*.6,random()-.5));
      if(!evergreen)limb(fork,tip,.017,wood);
      const tint=new T.Color(evergreen?0x263e31:(i%3?0xac7834:0xd19c44)).multiplyScalar(.52+random()*.64);
      if(evergreen){
        const edge=new T.Vector3(-Math.sin(a)*.5,0,Math.cos(a)*.5);
        triangle(fork.clone().add(edge),fork.clone().sub(edge),tip.clone().lerp(end,.6),tint);
      }else if(random()<.53){
        for(let l=0;l<9;l++){
          const leaf=tip.clone().add(new T.Vector3(random()-.5,random()-.5,random()-.5));
          triangle(leaf,leaf.clone().add(new T.Vector3(.13,.1,0)),leaf.clone().add(new T.Vector3(0,.15,.13)),tint);
        }
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  return geo;
}
const trees=[treeShape(false),treeShape(true)];
const twigs=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
function block(){
  const g=group(scene), parts=[];
  for(let i=0;i<4;i++) box(g,stripe,0,.01,-i*8,.14,.012,3.8);
  const board=group(g);
  box(board,steel,8,1.25,5,.11,2.5,.11);
  const label=box(board,signs[0],8,2.9,5,5.2,.98,.08);
  for(const s of [-1,1]){
    const town=group(g), woods=group(g), lamps=group(g), track=group(g);
    const house=box(town,buildings[0],s*23,10,-10,14,20,27);
    box(town,concrete,s*10,.05,-12,10,.15,32);
    const windows=group(town);
    for(let i=0;i<6;i++) box(windows,light,s*15.96,3+(i%3)*3.2,-19+i*3.7,.06,1.2,1.4);
    box(lamps,steel,s*5.6,3.8,-7,.14,7.6,.14);
    box(lamps,steel,s*4.85,7.6,-7,1.6,.1,.13);
    box(lamps,light,s*4.1,7.48,-7,.8,.14,.32);
    box(track,steel,s*9,4,-6,.2,8,.2);
    box(track,black,s*9,7.8,-12,.055,.055,32);
    for(const x of [7.2,8.65])box(track,steel,s*x,.025,-12,.11,.08,32);
    for(let i=0;i<5;i++){
      const x=s*(i?10+random()*11:7.8), z=-i*6+random()*3;
      const tree=group(i?woods:g);tree.position.set(x,0,z);
      tree.add(new T.Mesh(trees[i%2],twigs));
      tree.rotation.y=random()*6.28;
      tree.scale.setScalar(.68+random()*.72);
    }
    parts.push({s,town,woods,lamps,track,house,windows});
  }
  return {g,parts,board,label};
}
const blocks=Array.from({length:11},block);
// Навесы у остановок, опоры и огни вдоль обочины.
const shelters=[];
for(let i=0;i<2;i++){
  const stop=group(scene), enamel=material(0x426369);
  box(stop,enamel,0,2.7,0,2.8,.14,5.4);
  box(stop,enamel,1.3,1.35,0,.1,2.7,5.2);
  box(stop,steel,.8,.55,0,.75,.1,4.7);
  for(const z of [-2.5,2.5])box(stop,steel,-1,1.34,z,.07,2.7,.07);
  box(stop,sign(i?name:'Ул. Героев Тулы'),0,2.41,2.54,2.64,.52,.1);
  shelters.push(stop);
}
const markers=new Map([[2,0],[20,1],[43,2],[77,3],[110,4],[141,5]]);
function recycle(b,k){
  b.k=k; seed=(k+200)*911;
  const p=k/145;
  b.board.visible=markers.has(k);
  if(b.board.visible)b.label.material=signs[markers.get(k)];
  for(const a of b.parts){
    const bank=water && p>.62 && a.s===1;
    const density=country?1-p*1.6:.74+.22*Math.cos(p*8);
    a.town.visible=!bank && random()<density && !(rail && p>.55 && a.s===1);
    a.woods.visible=!bank && !a.town.visible;
    a.track.visible=rail && a.s===1 && p>.48;
    a.lamps.visible=!country || p<.43 || k%4===0;
    const school=p>.75 && ['shkola','school121','sadik'].includes(id);
    const type=school?(id==='sadik'?4:3):Math.floor(random()*3);
    a.house.material=buildings[type];
    const h=type===0?26:type>=3?10:15;
    a.house.scale.y=h;a.house.position.y=h/2;
    a.windows.visible=night && p>.46 && random()>.3;
  }
}
// Машины на встречной полосе.
const traffic=Array.from({length:5},(_,i)=>{
  const g=group(scene), paint=material([0x71352c,0x868988,0x395265,0xb4a888,0x343233][i]);
  box(g,paint,0,.58,0,1.85,.68,4.3);box(g,glass,0,1.14,0,1.65,.53,2.35);
  box(g,paint,0,1.43,0,1.72,.09,2.45);
  for(const s of [-1,1]){
    box(g,light,s*.65,.62,2.17,.37,.18,.05);
    box(g,red,s*.66,.68,-2.17,.35,.2,.05);
    for(const z of [-1.4,1.4])box(g,black,s*.86,.31,z,.2,.6,.62);
  }
  return g;
});
// Вид с пассажирского места. Салон движется вместе с камерой, взгляд свободен.
const cabin=group(scene); cabin.add(camera);
const dash=material(0x232528), trim=material(0x43403d);
box(cabin,dash,-.39,-.52,-.73,2.04,.46,.54);
box(cabin,trim,-.39,-.31,-.68,2.05,.045,.58);
box(cabin,black,-.4,.61,.03,2.1,.16,1.95);
for(const x of [-1.34,.56]){
  box(cabin,black,x,.08,-.78,.084,1.24,.105).rotation.x=.4;
  box(cabin,trim,x,-.53,0,.1,.52,2.12);
  box(cabin,black,x,.04,.45,.12,1.35,.17);
}
box(cabin,black,-.39,.33,-.77,.35,.102,.056);
box(cabin,glass,-.39,.33,-.737,.33,.083,.01);
box(cabin,black,-.39,.44,-.8,.028,.21,.03);
const wheel=new T.Mesh(new T.TorusGeometry(.194,.018,8,36),black);
wheel.position.set(-.81,-.245,-.47);wheel.rotation.x=-.35;cabin.add(wheel);
box(cabin,dash,-.8,-.25,-.47,.36,.065,.045);
for(let i=0;i<12;i++)box(cabin,black,-.19+.019*i,-.321,-.396,.012,.06,.012);
// Фактура торпедо, утопленная крышка бардачка и решётки обдува.
const leather=material(0x252629), groove=material(0x101113);
box(cabin,leather,.05,-.36,-.35,.76,.14,.12);
box(cabin,groove,.05,-.307,-.282,.7,.006,.02);
box(cabin,steel,.05,-.335,-.28,.13,.025,.02);
for(let i=0;i<18;i++)box(cabin,groove,-.08+i*.018,-.279,-.66,.011,.01,.095);
for(let i=0;i<5;i++)box(cabin,steel,.36,-.327+i*.013,-.356,.132,.007,.08);
box(cabin,black,.79,-.105,-.62,.24,.14,.07);
box(cabin,glass,.79,-.105,-.58,.22,.115,.014);
box(cabin,black,.67,-.17,-.62,.22,.045,.04);
const lamp=box(cabin,light,-.29,-.34,-.394,.04,.009,.01);
const flakeGeo=new T.BufferGeometry(), dots=new Float32Array(1700*3);
for(let i=0;i<dots.length;i++)dots[i]=random()*38-19;
flakeGeo.setAttribute('position',new T.BufferAttribute(dots,3));
const crystal=document.createElement('canvas');
crystal.width=crystal.height=32;
const ctx=crystal.getContext('2d');
const gradient=ctx.createRadialGradient(16,16,0,16,16,16);
gradient.addColorStop(0,'#fff');gradient.addColorStop(.52,'#ffffffaa');gradient.addColorStop(1,'#ffffff00');
ctx.fillStyle=gradient;ctx.fillRect(0,0,32,32);
const flakes=new T.Points(flakeGeo,new T.PointsMaterial({
  map:new T.CanvasTexture(crystal),size:.078,transparent:true,depthWrite:false
}));
scene.add(flakes);
const dawn=new T.Color(0xa5afb4), sunset=new T.Color(0xe5ae85);
const endColor=new T.Color(snow?0xd4dde3:strange?0x672b27:night?0x18202d:water?0x9cadbe:0x939e98);
let yaw=0,pitch=0,drag=null,elapsed=0,last=performance.now(),done=false;
const keys=new Set();
function look(dx,dy){
  yaw=T.MathUtils.clamp(yaw-dx*.004,-1.62,1.5);
  pitch=T.MathUtils.clamp(pitch-dy*.004,-.36,.42);
}
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);sound();};
canvas.onpointermove=e=>{if(drag){look(e.clientX-drag[0],e.clientY-drag[1]);drag=[e.clientX,e.clientY];}};
canvas.onlostpointercapture=()=>drag=null;
canvas.ondblclick=()=>{yaw=pitch=0;};
function key(e){
  keys.add(e.code);sound();
  if(e.code==='Escape')location.replace('dvory.html');
}
addEventListener('keydown',key);addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>keys.clear());
let audio, gain, engine;
function sound(){
  if(!window.AudioContext)return;
  if(!audio){
    audio=new AudioContext(); gain=audio.createGain(); gain.gain.value=.035;gain.connect(audio.destination);
    engine=audio.createOscillator();engine.type='triangle';engine.frequency.value=42;engine.connect(gain);engine.start();
    const noise=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate), data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    const source=audio.createBufferSource(),filter=audio.createBiquadFilter();
    source.buffer=noise;source.loop=true;filter.frequency.value=460;source.connect(filter);filter.connect(gain);source.start();
  }
  if(audio.state==='suspended')audio.resume().catch(()=>{});
}
sound();
// Готовим локацию за последним поворотом. Для обычного входа через меню ничего не меняется.
let destination, loaded=false, started=false, arrivalTime=0;
function preload(){
  destination=document.createElement('iframe');
  destination.title=name; destination.allow='autoplay; fullscreen';
  destination.onload=()=>{loaded=true;};
  destination.src=path; document.body.appendChild(destination);
}
function arrive(now){
  if(!arrivalTime)arrivalTime=now;
  if(now-arrivalTime>2000){
    $('status').style.zIndex=6;
    $('status').textContent='Приехали · '+name;
  }
  if(now-arrivalTime>45000){
    $('error').hidden=false; return;
  }
  if(!loaded)return;
  const doc=destination.contentDocument, win=destination.contentWindow;
  if(!doc){$('error').hidden=false;return;}
  if(!started){
    if(id!=='nastroyki'){
      const button=doc.getElementById(id==='garages'?'gplay':'play');
      if(!button || button.disabled || /загруз|loading/i.test(button.textContent))return;
      if(id==='garages' && !win.__game)return;
      // Захват мыши браузер разрешает только после настоящего клика.
      const proto=win.Element.prototype, lock=proto.requestPointerLock;
      if(lock)proto.requestPointerLock=()=>Promise.resolve();
      try { button.click(); } finally { if(lock)proto.requestPointerLock=lock; }
    }
    started=now;
    return;
  }
  if(now-started<1350)return;
  done=true;
  destination.style.opacity='1'; destination.style.pointerEvents='auto';
  destination.focus();win.focus();
  $('veil').style.opacity=0;
  $('status').remove();$('hint').remove();
  removeEventListener('keydown',key);removeEventListener('resize',size);
  if(audio)audio.close();
  renderer.dispose();renderer.forceContextLoss();canvas.remove();
  try{localStorage.setItem('menu_last',id);}catch{}
  // При перезагрузке открываем уже выбранный мир, а не новую поездку.
  history.replaceState(null,'',path);
}
function frame(now){
  const dt=Math.max(0,(now-last)/1000);last=now;
  if(!document.hidden)elapsed=Math.min(duration,elapsed+dt);
  const t=elapsed, p=t/duration;
  // 16 м/с, плавный разгон и торможение по восемь секунд.
  const distance=t<8?t*t:t>292?4672-(300-t)**2:16*(t-4);
  const speed=Math.min(1,t/8,(duration-t)/8);
  if(engine){engine.frequency.value=39+speed*(27+2*Math.sin(t*.6));gain.gain.value=(.025+.04*speed)*Math.min(1,(duration-t)/3);}
  const idx=Math.floor(distance/spacing);
  for(let i=0;i<blocks.length;i++){
    const k=idx-2+i, b=blocks[(k+blocks.length)%blocks.length];
    if(b.k!==k)recycle(b,k);
    b.g.position.z=distance-k*spacing;
  }
  terrain.material.map.offset.y=distance*106/380;
  road.map.offset.y=distance*48/380;
  traffic.forEach((g,i)=>g.position.set(-2.2,0,(distance+t*(9+i)+i*114)%590-520));
  const blend=T.MathUtils.smoothstep(p,.25,1), warmth=Math.sin(Math.PI*p);
  fog.color.copy(dawn).lerp(sunset,warmth*.55).lerp(endColor,blend);
  fog.density=.008+blend*(snow ? .024 : strange ? .019 : night ? .007 : .002);
  sun.intensity=1.1*(1-.86*blend);sky.intensity=1.65-(night ? 1.32 : .25)*blend;
  shelters.forEach((g,i)=>g.position.set(6.7,0,distance-(i?4640:410)));
  river.visible=water && p>.62;
  snowCover.visible=snow;
  snowCover.material.opacity=blend*.94;
  if(snow)road.color.setScalar(.52+blend*.47);
  flakes.visible=snow&&p>.42;
  if(flakes.visible){
    flakes.material.opacity=T.MathUtils.smoothstep(p,.42,.76);
    for(let i=0;i<dots.length;i+=3){
      dots[i+1]=((dots[i+1]+19-dt*1.6)%38+38)%38-19;
      dots[i+2]=(dots[i+2]+19+dt*speed*16)%38-19;
      if(Math.abs(dots[i]-2.42)<1.55 && Math.abs(dots[i+2])<2.1 && dots[i+1]<2.5) dots[i+2]=-19;
    }
    flakeGeo.attributes.position.needsUpdate=true;
  }
  const input=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
  look(310*dt*input('ArrowRight','ArrowLeft'),230*dt*input('ArrowDown','ArrowUp'));
  cabin.position.set(2.42+.18*Math.sin(t*.32),1.27+speed*(.009*Math.sin(t*7)+.004*Math.sin(t*19)),0);
  camera.rotation.set(pitch+.005*speed*Math.sin(t*3),yaw,0,'YXZ');
  wheel.rotation.z=.06*Math.sin(t*.32);lamp.visible=t%2<1;
  $('hint').style.opacity=t<8?1:0;
  const left=Math.ceil(duration-t);
  $('status').textContent=name+'   ·   '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
  if(t>0 && t<298)$('veil').style.opacity=0;
  if(t>=280&&!destination)preload();
  if(t>=298)$('veil').style.opacity=1;
  if(t>=duration)arrive(now);
  if(!done){if(t<duration)renderer.render(scene,camera);requestAnimationFrame(frame);}
}
document.addEventListener('visibilitychange',()=>{last=performance.now();});
requestAnimationFrame(frame);
})();
