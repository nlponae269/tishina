(() => {
  'use strict';
  // Register at the game's own directory, never replace an unrelated worker.
  if (window === window.top && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    const base = new URL('../',document.currentScript.src);
    const worker = new URL('tishina-cache.js',base);
    navigator.serviceWorker.getRegistration(base).then(reg => {
      if (reg?.scope === base.href && [reg.active,reg.waiting,reg.installing].some(w=>w && w.scriptURL!==worker.href)) return;
      return navigator.serviceWorker.register(worker,{scope:base.href,updateViaCache:'none'});
    }).catch(()=>{});
  }
  const by = id => document.getElementById(id);
  const el = (tag, cls, label) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (label) node.textContent = label;
    return node;
  };
  const page = location.pathname.split('/').pop().replace(/\.html$/,'');
  const menu = !!by('deck') && !!by('strip');
  const body = document.body;
  body.classList.add('film');
  body.dataset.chapter = by('gm') ? 'garages' : page;
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  let quiet = false;
  try { quiet = localStorage.getItem('tishina_quiet_ui') === '1'; } catch {}
  const reduced = () => quiet || system.matches;
  let motion;
  function preference() {
    document.documentElement.classList.toggle('still', reduced());
    if (motion) {
      motion.textContent = system.matches ? 'Анимация · выкл. в системе' : 'Анимация · '+ (quiet ? 'выкл.' : 'вкл.');
      motion.disabled = system.matches;
      motion.setAttribute('aria-pressed',String(!reduced()));
    }
  }
  preference();
  system.addEventListener?.('change',preference);
  const ease = 'cubic-bezier(.19,1,.28,1)';
  function rise(node, delay=0, offset=10) {
    if (!node?.animate || reduced()) return;
    node.animate([{opacity:0,translate:'0 '+offset+'px'},{opacity:1,translate:'0 0'}],{duration:420,delay,easing:ease,fill:'backwards'});
  }
  // Никаких изменений игровых таймеров или координат камеры.
  function menuUI() {
    const top = by('top'), hero = by('hero'), strip = by('strip');
    const config = el('dialog','options');
    const toggle = el('button','options-toggle','Настройки');
    toggle.setAttribute('aria-haspopup','dialog');
    toggle.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 7h6m4 0h8M3 17h10m4 0h4"/><circle cx="11" cy="7" r="2.4"/><circle cx="15" cy="17" r="2.4"/></svg>Настройки';
    const close = el('button','options-close','Готово');
    motion = el('button','motion');
    motion.onclick = () => {
      quiet = !quiet;
      try { localStorage.setItem('tishina_quiet_ui',quiet?'1':'0'); } catch {}
      preference();
    };
    preference();
    const heading=el('h2','','Настройки игры');
    heading.id='options-title';
    config.setAttribute('aria-labelledby',heading.id);
    const storage=el('button','storage-open','Данные и кэш');
    storage.onclick=()=>location.replace('storage.html');
    config.append(heading,top.querySelector('.age-choice'),by('gfx'),by('far'),motion,storage,close);
    body.append(config);top.append(toggle);
    toggle.onclick=()=>config.showModal();
    close.onclick=()=>config.close();
    config.onclick=e=>{
      const r=config.getBoundingClientRect();
      if(e.target===config&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))config.close();
    };
    config.addEventListener('keydown',e=>e.stopPropagation());
    const time=el('div','film-time','14:50');
    time.setAttribute('aria-hidden','true');
    hero.append(time);
    const pos = el('span','chapter-count');
    by('worlds-title').append(pos);
    const search=el('input','world-search');
    search.type='search';search.placeholder='Найти мир';search.setAttribute('aria-label','Найти мир');
    const none=el('p','no-match','Такого мира нет. Попробуйте другое название.');
    none.hidden=true;
    strip.before(search,none);
    const count=n=>String(n).padStart(2,'0');
    TILES.forEach((card,i)=>{
      const num=el('span','tile-index',count(i+1));
      num.setAttribute('aria-hidden','true');card.append(num);
      card.style.setProperty('--delay',Math.min(i,5)*48+'ms');
    });
    function update(){
      pos.textContent=count(sel+1)+' / '+count(TILES.length);
      const text=by('hname').textContent;
      by('hname').classList.toggle('wide-name',text.split(' ').some(s=>s.length>10));
      if(!by('htag').textContent)by('htag').textContent='Мир '+count(sel+1);
      if(!reduced()){
        for(const [i,n] of ['htag','hname','hdesc','hstat'].entries())rise(by(n),i*42,13);
      }
    }
    update();
    new MutationObserver(update).observe(by('hname'),{childList:true});
    const norm=s=>s.toLowerCase().replaceAll('ё','е');
    let wasMore=false;
    function filter(){
      const q=norm(search.value.trim());
      if(q&&!body.classList.contains('finding'))wasMore=body.classList.contains('more');
      if(!q&&body.classList.contains('finding'))showMoreWorlds(wasMore||!MAIN.includes(WORLDS[sel].id));
      body.classList.toggle('finding',!!q);
      if(q)showMoreWorlds(true);
      const found=TILES.filter((card,i)=>{
        const world=WORLDS[i];
        const match=!q||norm(world.name+' '+(world.id==='tramvay'?'трамвай':'')).includes(q);
        card.hidden=!match;return match;
      });
      none.hidden=found.length!==0;
      if(q&&found.length&&!found.includes(TILES[sel]))select(TILES.indexOf(found[0]),false);
      strip.scrollTop=0;strip.scrollLeft=0;
    }
    search.oninput=filter;
    search.onkeydown=e=>{
      e.stopPropagation();
      if(e.key==='Escape'){e.preventDefault();search.value='';filter();search.blur();}
      if(e.key==='Enter'&&none.hidden){e.preventDefault();enter(sel);}
      if(['ArrowDown','ArrowUp'].includes(e.key)){
        e.preventDefault();
        const matches=vis().filter(i=>!TILES[i].hidden);
        if(matches.length)select(matches[(matches.indexOf(sel)+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length],true);
      }
    };
    window.addEventListener('keydown',e=>{
      if(config.open||e.target===search||e.target.tagName==='SELECT'||e.metaKey||e.ctrlKey||e.altKey)return;
      if(e.key==='/'){e.preventDefault();search.focus();}
      if(body.classList.contains('finding')&&e.key.startsWith('Arrow')){
        e.stopImmediatePropagation();e.preventDefault();
        const matches=vis().filter(i=>!TILES[i].hidden);
        if(!matches.length)return;
        const i=matches[(matches.indexOf(sel)+(/Left|Up/.test(e.key)?-1:1)+matches.length)%matches.length];
        select(i,true);TILES[i].focus({preventScroll:true});
      }
    },true);
    if(matchMedia('(pointer:fine)').matches){
      hero.onpointermove=e=>{
        if(reduced())return;
        const b=hero.getBoundingClientRect();
        hero.style.setProperty('--px',((e.clientX-b.left)/b.width-.5)*-17+'px');
        hero.style.setProperty('--py',((e.clientY-b.top)/b.height-.5)*-11+'px');
      };
      hero.onpointerleave=()=>{hero.style.removeProperty('--px');hero.style.removeProperty('--py');};
    }
    rise(top);rise(by('worlds-title'),70);rise(search,95);
  }
  if(menu){menuUI();return;}
  const intro=by('start')||by('gm');
  if(intro){
    const heading=intro.querySelector('h1');
    body.classList.add('at-intro');
    const syncIntro=()=>{
      const visible=!intro.hidden && !intro.classList.contains('out') && getComputedStyle(intro).display!=='none';
      body.classList.toggle('at-intro',visible);
    };
    new MutationObserver(syncIntro).observe(intro,{attributes:true,attributeFilter:['class','style','hidden']});
    syncIntro();
    if (intro.id==='start' && page!=='pochta') {
      const shot={school121:'shkola',sadik:'shkola',kvartira:'podezd'}[page]||page;
      const bg=el('div','scene-photo');
      bg.setAttribute('aria-hidden','true');
      bg.style.backgroundImage='url("res/scenes/'+shot+'.jpg")';
      intro.prepend(bg);
      if(page==='dvory'){
        const help=intro.querySelector('.shint');
        if(help)help.append(' · Q — разговор · T — попутка');
      }
    }
    const flag=el('div','chapter-label',page==='tishina'?'Волга':'Тишина');
    if(heading){
      heading.before(flag);
      rise(flag);rise(heading,55,18);
      [...intro.querySelectorAll('p')].slice(0,5).forEach((p,i)=>rise(p,105+i*38));
    }
    const play=by('play')||by('gplay');
    if(play){
      let ready=false;
      const check=()=>{
        const available=!play.disabled&&!/Загруз|%/.test(play.textContent);
        if(available&&!ready)rise(play,0,6);
        ready=available;
      };
      new MutationObserver(check).observe(play,{attributes:true,attributeFilter:['disabled'],childList:true});
      check();
      play.addEventListener('click',()=>{
        if(play.disabled)return;
        rise(by('hud'),260,-10);
        rise(by('where'),280);
      });
    }
  }
  // Встроенные браузеры иногда не разрешают захват. Сохраняем обзор перетаскиванием.
  const canvas=document.querySelector('canvas[data-engine]');
  if(window.__tropa && canvas){
    const player=window.__tropa.P;
    let drag=null,tip;
    function explain(){
      if(tip || document.pointerLockElement)return;
      tip=el('div','camera-tip','Зажмите левую кнопку мыши и ведите для обзора');
      body.append(tip);rise(tip);
      setTimeout(()=>tip.remove(),4800);
    }
    const original=canvas.requestPointerLock;
    canvas.requestPointerLock=function(...args){
      // Проверяем метод на прототипе при вызове, чтобы не мешать автозапуску после поездки.
      const request=Element.prototype.requestPointerLock||original;
      if(!request){explain();return;}
      try { return request.apply(this,args)?.catch(explain); } catch { explain(); }
    };
    document.addEventListener('pointerlockerror',explain);
    document.addEventListener('pointerlockchange',()=>{drag=null;if(document.pointerLockElement)tip?.remove();});
    canvas.addEventListener('pointerdown',e=>{
      if(e.button!==0||e.pointerType!=='mouse'||document.pointerLockElement||body.classList.contains('at-intro')||window.__drone?.on)return;
      drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove',e=>{
      if(!drag||document.pointerLockElement||!(e.buttons&1))return;
      player.yaw-=(e.clientX-drag.x)*.0021;
      player.pitch=Math.max(-1.45,Math.min(1.45,player.pitch-(e.clientY-drag.y)*.0021));
      drag={x:e.clientX,y:e.clientY};
    });
    canvas.addEventListener('lostpointercapture',()=>{drag=null;});
  }
  // Короткое появление динамических панелей, без повторного запуска при смене счётчиков.
  for(const id of ['rideMenu','taxi','travel','detail','note','map']){
    const panel=by(id);if(!panel)continue;
    let visible=false;
    const show=()=>{
      const next=!panel.hidden&&getComputedStyle(panel).display!=='none';
      if(next&&!visible)rise(panel.querySelector('.paper')||panel,0,14);
      visible=next;
    };
    new MutationObserver(show).observe(panel,{attributes:true,attributeFilter:['open','hidden','style','class']});
  }
})();
