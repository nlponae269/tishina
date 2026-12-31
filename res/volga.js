// Координаты в метрах относительно DATA.origin, ось Z направлена на юг.
function volgaNetwork(data) {
  const vertices=new Map(), edges=[], streets=new Map();
  const allowed=new Set(['motorway','trunk','primary','secondary','tertiary','unclassified','residential','living_street','service','track','primary_link','tertiary_link','secondary_link','trunk_link']);
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  function node(x,z){
    const key=x+','+z;
    if(!vertices.has(key))vertices.set(key,{x,z,links:[]});
    return vertices.get(key);
  }
  for(const tile of Object.values(data.tiles))for(const road of tile.r||[]){
    if(!allowed.has(road.k))continue;
    const p=road.p;
    for(let i=2;i<p.length;i+=2){
      const a=node(p[i-2],p[i-1]),b=node(p[i],p[i+1]);
      if(a===b)continue;
      const length=distance(a,b);
      const e={a,b,length,road};
      edges.push(e);a.links.push(e);b.links.push(e);
      if(road.n && (!streets.has(road.n)||streets.get(road.n).length<length))streets.set(road.n,e);
    }
  }
  // Неполные улицы на границе выгрузки не соединяем прямыми через здания.
  let largest=[];
  for(const v of vertices.values()){
    if(v.seen)continue;
    const component=[v]; v.seen=true;
    for(const n of component)for(const e of n.links){
      const other=e.a===n?e.b:e.a;
      if(!other.seen){component.push(other);other.seen=true;}
    }
    if(component.length>largest.length)largest=component;
  }
  for(const v of largest)v.main=true;
  const roads=edges.filter(e=>e.a.main);
  function snap(p){
    let hit=null;
    for(const e of roads){
      const {a,b,length}=e,dx=b.x-a.x,dz=b.z-a.z;
      const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(length*length)));
      const x=a.x+dx*t,z=a.z+dz*t,d=Math.hypot(x-p.x,z-p.z);
      if(!hit||d<hit.d)hit={x,z,d,e};
    }
    return hit;
  }
  // Одно дерево кратчайших путей на открытие карты. При смене метки используем его повторно.
  function from(point){
    const start=snap(point), heap=[];
    for(const n of largest){n.cost=Infinity;n.prev=null;}
    function relax(v,cost,prev){
      if(cost>=v.cost)return;
      v.cost=cost;v.prev=prev;
      let i=heap.length;
      while(i>0){
        const j=(i-1)>>1;
        if(heap[j].cost<=cost)break;
        heap[i]=heap[j];i=j;
      }
      heap[i]={v,cost};
    }
    for(const n of [start.e.a,start.e.b])relax(n,distance(start,n),null);
    while(heap.length){
      const {v,cost}=heap[0],tail=heap.pop();
      if(heap.length){
        let i=0;
        while(2*i+1<heap.length){
          let j=2*i+1;
          if(j+1<heap.length&&heap[j+1].cost<heap[j].cost)j++;
          if(heap[j].cost>=tail.cost)break;
          heap[i]=heap[j];i=j;
        }
        heap[i]=tail;
      }
      if(cost!==v.cost)continue;
      for(const e of v.links)relax(v===e.a?e.b:e.a,cost+e.length,v);
    }
    return target=>{
      const end=snap(target), {a,b}=end.e;
      const points=[end];
      if(end.e!==start.e){
        let v=a.cost+distance(a,end)<b.cost+distance(b,end)?a:b;
        while(v){points.push(v);v=v.prev;}
      }
      points.push(start);points.reverse();
      const path=[{x:start.x,z:start.z,s:0}];
      let length=0;
      for(const p of points.slice(1)){
        const d=distance(path[path.length-1],p);
        if(d<.001)continue;
        length+=d;path.push({x:p.x,z:p.z,s:length});
      }
      return {start,end,target,path,length};
    };
  }
  return {roads,streets,from};
}

function volgaCoordinates(value){
  let s=value.trim();
  try{s=decodeURIComponent(s);}catch{return null;}
  const pair=/^\s*([-+]?\d{1,2}\.\d+)\s*[,;\s]\s*([-+]?\d{1,3}\.\d+)\s*$/;
  const m=s.match(pair)||s.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/)||s.match(/(?:[?&](?:q|query|ll|destination)=|\/place\/|@)(-?[\d.]+),\+?\s*(-?[\d.]+)/);
  if(!m)return null;
  const lat=Number(m[1]),lon=Number(m[2]);
  return Math.abs(lat)<=90&&Math.abs(lon)<=180?{lat,lon}:null;
}

function createVolgaTaxi({data,player,places,addresses,toXZ,coords,scene,camera,blocked,board,finish,sound}){
  const $=id=>document.getElementById(id);
  const dlg=$('taxi'),map=$('cityMap'),ctx=map.getContext('2d'),query=$('destination'),list=$('matches');
  const prompt='Выберите точку на карте или найдите адрес. Из Google Карт можно вставить широту и долготу.';
  const format=m=>m>=1000?(m/1000).toFixed(1).replace('.',',')+' км':Math.round(m)+' м';
  const network=volgaNetwork(data), tiles=Object.values(data.tiles);
  const names=[...network.streets].map(([n,{a,b}])=>({n,x:(a.x+b.x)/2,z:(a.z+b.z)/2}));
  const index=[...names,...places,...addresses];
  const normal=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[,\.]/g,' ').replace(/\s+/g,' ').trim();
  let cx=0,cz=0,scale=1,w=0,h=0,plan=null,route=null,drag=null,journey=null;
  function link(p){$('google').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(coords(p));}
  function line(g,points){
    g.beginPath();
    for(let i=0;i<points.length;i+=2)i?g.lineTo(points[i],points[i+1]):g.moveTo(points[i],points[i+1]);
  }
  function trace(g,r,s=0){
    g.beginPath();g.moveTo(s?player.x:r.start.x,s?player.z:r.start.z);
    for(const p of r.path)if(p.s>s)g.lineTo(p.x,p.z);
    g.stroke();
  }
  function draw(){
    if(!dlg.open)return;
    const d=Math.min(2,devicePixelRatio);
    w=map.clientWidth;h=map.clientHeight;
    if(!w||!h)return;
    if(map.width!==Math.round(w*d)||map.height!==Math.round(h*d)){
      map.width=Math.round(w*d);map.height=Math.round(h*d);
    }
    ctx.setTransform(d,0,0,d,0,0);ctx.fillStyle='#e5e5dd';ctx.fillRect(0,0,w,h);
    ctx.save();ctx.translate(w/2,h/2);ctx.scale(scale,scale);ctx.translate(-cx,-cz);
    for(const t of tiles)for(const a of t.a||[]){
      const col={water:'#95cbe4',wood:'#b3ccac',park:'#c1d9b7',dacha:'#d8d9bc'}[a.k];
      if(col){ctx.fillStyle=col;line(ctx,a.p);ctx.fill();}
    }
    ctx.lineCap=ctx.lineJoin='round';
    for(const t of tiles)for(const r of t.r||[]){
      if(r.k==='water')continue;
      ctx.strokeStyle=r.w>=10?'#f9c66c':r.w>=4?'#fff':'#d0cfbf';
      ctx.lineWidth=Math.max(r.w,(r.w>=10?3:1.3)/scale);line(ctx,r.p);ctx.stroke();
    }
    if(scale>.22)for(const t of tiles)for(const b of t.b||[]){
      ctx.fillStyle='#c2b9ae';line(ctx,b.p);ctx.fill();
    }
    if(route){
      ctx.strokeStyle='#1563c3';ctx.lineWidth=5/scale;trace(ctx,route);
      ctx.setLineDash([4/scale,5/scale]);ctx.lineWidth=2/scale;ctx.strokeStyle='#7d4e33';
      for(const [a,b] of [[player,route.start],[route.end,route.target]]){line(ctx,[a.x,a.z,b.x,b.z]);ctx.stroke();}
      ctx.setLineDash([]);
    }
    ctx.restore();
    const xy=p=>[(p.x-cx)*scale+w/2,(p.z-cz)*scale+h/2];
    ctx.font='600 12px system-ui';ctx.textAlign='center';ctx.lineWidth=3;
    const labels=[];
    for(const p of names){
      const [x,y]=xy(p);if(x<12||x>w-12||y<8||y>h-8||labels.some(([a,b])=>Math.abs(a-x)<164&&Math.abs(b-y)<22))continue;
      ctx.strokeStyle='#fff';ctx.fillStyle='#394451';ctx.strokeText(p.n,x,y);ctx.fillText(p.n,x,y);labels.push([x,y]);
    }
    function pin(p,color,r){
      const [x,y]=xy(p);ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#fff';ctx.stroke();
    }
    pin(player,'#1466dc',7);
    if(route){pin(route.end,'#16334f',6);pin(route.target,'#df4737',7);}
  }
  function clear(msg){
    route=null;$('order').disabled=true;$('summary').textContent=msg;link(player);draw();
  }
  function select(p){
    list.hidden=true;query.blur();
    query.value=p.n||coords(p);
    const r=plan(p);
    if(r.end.d>400){clear('Точка за пределами игровой дорожной сети. Выберите место ближе к отмеченным улицам.');return;}
    route=r;link(p);
    const xs=r.path.map(v=>v.x).concat(player.x,p.x),zs=r.path.map(v=>v.z).concat(player.z,p.z);
    const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...zs),bottom=Math.max(...zs);
    cx=(left+right)/2;cz=(top+bottom)/2;
    scale=Math.min(3,w*.78/Math.max(1,right-left),h*.73/Math.max(1,bottom-top));
    $('summary').textContent=r.length<2?'Вы уже у ближайшей точки высадки.':
      'На машине '+format(r.length)+' · около '+Math.ceil(r.length/12/60)+' мин'+
      (r.start.d>5?' · до посадки '+format(r.start.d):'')+
      (r.end.d>5?'\nОт высадки пешком '+format(r.end.d):'');
    $('order').disabled=r.length<2;draw();
  }
  function search(){
    const raw=query.value.trim(),geo=volgaCoordinates(raw);
    list.replaceChildren();list.hidden=true;
    if(geo){select(toXZ(geo.lat,geo.lon));return;}
    clear(prompt);
    if(!raw)return;
    if(/^https?:/i.test(raw)){clear('Ссылка не содержит координат. Скопируйте широту и долготу выбранной точки в Google Картах.');return;}
    const words=normal(raw).split(' ');
    const found=index.filter(p=>words.every(k=>normal(p.n).includes(k)));
    if(!found.length){clear('Адрес не найден. Попробуйте выбрать точку на карте.');return;}
    for(const p of found.slice(0,40)){
      const b=document.createElement('button');b.textContent=p.n;b.onclick=()=>select(p);list.append(b);
    }
    list.hidden=false;
  }
  query.oninput=search;
  query.onkeydown=e=>{if(e.key==='Enter'&&!list.hidden)list.firstChild?.click();};
  function zoom(k,x=w/2,y=h/2){
    const s=Math.max(.035,Math.min(7,scale*k));
    cx+=(x-w/2)*(1/scale-1/s);cz+=(y-h/2)*(1/scale-1/s);scale=s;draw();
  }
  $('plus').onclick=()=>zoom(1.7);$('minus').onclick=()=>zoom(1/1.7);
  $('homeMap').onclick=()=>{cx=player.x;cz=player.z;scale=.85;draw();};
  map.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.2:1/1.2,e.offsetX,e.offsetY);};
  map.onpointerdown=e=>{
    if(!e.isPrimary)return;
    list.hidden=true;map.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,cx,cz};
  };
  map.onpointermove=e=>{
    if(!drag||!e.isPrimary)return;
    cx=drag.cx-(e.clientX-drag.x)/scale;cz=drag.cz-(e.clientY-drag.y)/scale;draw();
  };
  map.onpointercancel=()=>drag=null;
  map.onpointerup=e=>{
    if(!drag||!e.isPrimary)return;
    const click=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5;drag=null;
    if(click)select({x:cx+(e.offsetX-w/2)/scale,z:cz+(e.offsetY-h/2)/scale});
  };
  new ResizeObserver(draw).observe(map);
  $('leaveTaxi').onclick=()=>dlg.close();
  function open(){
    if(document.pointerLockElement)document.exitPointerLock();
    plan=network.from(player);cx=player.x;cz=player.z;scale=.46;
    query.value='';list.hidden=true;dlg.showModal();clear(prompt);
  }
  // Ось движения автомобиля — локальная -Z.
  const car=new THREE.Group(),cube=new THREE.BoxGeometry(),wheels=[];
  const paint=new THREE.MeshStandardMaterial({color:0xeab43d,roughness:.36,metalness:.18});
  const dark=new THREE.MeshStandardMaterial({color:0x20232b}), glass=new THREE.MeshStandardMaterial({color:0x354858,roughness:.2});
  const tail=new THREE.MeshBasicMaterial({color:0xdb3422}),white=new THREE.MeshBasicMaterial({color:0xfff6d5});
  function box(mat,x,y,z,w,h,d){
    const m=new THREE.Mesh(cube,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=true;car.add(m);return m;
  }
  // Боковой профиль седана с наклонными стёклами. Длина машины 4,4 м.
  function profile(points,width,mat){
    const shape=new THREE.Shape(points.map(([z,y])=>new THREE.Vector2(-z,y)));
    const geo=new THREE.ExtrudeGeometry(shape,{depth:width,bevelThickness:.035,bevelSize:.034,bevelSegments:3});
    geo.translate(0,0,-width/2);geo.rotateY(Math.PI/2);
    const mesh=new THREE.Mesh(geo,mat);mesh.castShadow=true;car.add(mesh);
  }
  profile([[-2.15,.36],[-2.13,.69],[-1.85,.78],[-1.32,.84],[1.35,.9],[2.12,.84],[2.16,.41],[1.85,.33]],1.71,paint);
  profile([[-1.36,.83],[-.65,1.34],[-.37,1.4],[.59,1.39],[1.42,.88]],1.49,glass);
  box(paint,0,1.423,.05,1.55,.055,1.16);
  box(dark,0,.36,0,1.66,.14,4.14);
  box(dark,0,.42,2.13,1.76,.115,.12);
  box(dark,0,.48,-2.16,1.65,.16,.07);
  box(white,0,1.54,.12,.64,.15,.23);
  for(let i=-2;i<=2;i++)box(dark,i*.107,1.54,.24,.055,.07,.012);
  const plate=document.createElement('canvas');plate.width=256;plate.height=60;
  const ink=plate.getContext('2d');ink.fillStyle='#efece6';ink.fillRect(0,0,256,60);
  ink.fillStyle='#111';ink.font='bold 45px sans-serif';ink.fillText('Т 413 ТА',8,46);
  ink.fillRect(187,0,3,60);ink.font='bold 32px sans-serif';ink.fillText('34',202,38);
  const plateMap=new THREE.CanvasTexture(plate);plateMap.colorSpace=THREE.SRGBColorSpace;
  box(dark,0,.617,2.183,.55,.157,.028);
  box(new THREE.MeshBasicMaterial({map:plateMap}),0,.617,2.201,.51,.12,.01);
  box(tail,0,.955,1.36,.36,.025,.02);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1.95,4.55),new THREE.MeshBasicMaterial({color:0x101018,transparent:true,opacity:.36,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=.008;car.add(shadow);
  for(const s of [-1,1]){
    box(tail,.644*s,.738,2.16,.404,.15,.055);
    box(white,.51*s,.736,2.193,.074,.091,.012);
    box(white,.654*s,.698,-2.15,.36,.13,.055);
    box(dark,s*.91,1,-.99,.23,.118,.185);
    box(paint,s*.78,1.14,.11,.05,.54,.085);
    box(paint,s*.77,1.14,.987,.068,.92,.123).rotation.x=-1.01;
    box(paint,s*.77,1.115,-1,.064,.85,.063).rotation.x=.94;
    box(dark,s*.9,.64,.1,.018,.091,1.95);
    for(const z of [-.1,.81])box(dark,s*.9,.786,z,.028,.03,.165);
    for(const z of [-1.34,1.37]){
      const axle=new THREE.Group();axle.position.set(s*.842,.317,z);car.add(axle);wheels.push(axle);
      for(const [radius,depth,mat] of [[.327,.205,dark],[.195,.214,white],[.088,.22,dark]]){
        const m=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,depth,20),mat);
        m.rotation.z=Math.PI/2;axle.add(m);
      }
    }
  }
  car.visible=false;scene.add(car);
  function point(s){
    const path=route.path;s=Math.max(0,Math.min(s,route.length));
    let lo=1,hi=path.length-1;
    while(lo<hi){const mid=(lo+hi)>>1;if(path[mid].s<s)lo=mid+1;else hi=mid;}
    const a=path[lo-1],b=path[lo],t=(s-a.s)/(b.s-a.s);
    return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
  }
  function heading(s){
    const a=point(s-1.6),b=point(s+1.6);
    return Math.atan2(a.x-b.x,a.z-b.z);
  }
  const angle=v=>Math.atan2(Math.sin(v),Math.cos(v));
  function stop(){
    if(!journey)return;
    const {ac,engine,volume}=journey;
    if(engine){volume.gain.setTargetAtTime(0,ac.currentTime,.04);engine.stop(ac.currentTime+.25);}
    const arrived=route.length-journey.s<.1;
    journey=null;car.visible=false;player.pitch=-.03;
    $('cab').textContent='T · Такси';
    finish(arrived?'Приехали. '+(route.end.d>5?'До точки пешком '+format(route.end.d):route.target.n||'Вы на месте.'):'Машина остановилась.');
  }
  $('order').onclick=()=>{
    if(!route||route.length<2||journey)return;
    dlg.close();
    const [ac,out]=sound();
    journey={s:0,v:0,ac,yaw:heading(0)};
    if(ac){
      const o=journey.engine=ac.createOscillator(),gain=journey.volume=ac.createGain();
      o.type='triangle';o.frequency.value=40;gain.gain.value=.03;o.connect(gain);gain.connect(out);o.start();
    }
    player.x=route.start.x;player.z=route.start.z;player.yaw=journey.yaw;player.pitch=-.24;
    car.visible=true;board();move(0);
  };
  function move(dt){
    if(!journey)return;
    const j=journey,left=route.length-j.s;
    const bend=Math.max(...[3,7,13,21].map(d=>Math.abs(angle(heading(j.s+d)-heading(j.s)))));
    const goal=Math.min(15/(1+1.45*bend),Math.sqrt(7*left));
    j.v+=Math.min(2.6*dt,Math.max(-5*dt,goal-j.v));
    const delta=Math.min(left,j.v*dt);j.s+=delta;
    const p=point(j.s);player.x=p.x;player.z=p.z;
    const turn=angle(heading(j.s)-j.yaw)*(1-Math.exp(-dt*9));j.yaw+=turn;player.yaw+=turn;
    car.position.set(p.x,.07,p.z);car.rotation.y=j.yaw;
    for(const axle of wheels)axle.rotation.x-=delta/.33;
    tail.color.setHex(goal<j.v?0xff1100:0xb62b22);
    if(j.engine)j.engine.frequency.value=39+j.v*2.35;
    $('cab').textContent='T · Выйти · '+format(route.length-j.s);
    $('mode').textContent='такси · '+Math.round(j.v*3.6)+' км/ч';
    if(route.length-j.s<.05)stop();
  }
  function follow(){
    const a=player.yaw,dx=Math.sin(a),dz=Math.cos(a);
    const pitch=Math.max(.08,Math.min(.88,-player.pitch));
    let d=6.9;
    for(let i=1.5;i<7;i+=.45)if(blocked(player.x+dx*i,player.z+dz*i)){d=Math.max(.8,i-.6);break;}
    camera.position.set(player.x+dx*d,1.8+d*Math.tan(pitch),player.z+dz*d);
    camera.lookAt(player.x-dx*3,1.05,player.z-dz*3);
  }
  function mini(g){
    if(!journey)return;
    g.strokeStyle='#ffbc28';g.lineWidth=5;trace(g,route,journey.s);
    g.fillStyle='#ffbc28';g.beginPath();g.arc(route.end.x,route.end.z,6,0,Math.PI*2);g.fill();
  }
  return {open,move,follow,mini,stop,get active(){return !!journey;}};
}
