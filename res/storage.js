(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const scope = new URL('./',location.href);
  const prefix = 'tishina-assets:' + encodeURIComponent(scope.pathname) + ':';
  const workerURL = new URL('tishina-cache.js',scope).href;
  const dialog = by('confirm');
  let full = false, busy = false;

  // GitHub Pages shares an origin across projects. Never clear all origin storage.
  const keys = new Set(`ach_state best dream_done dream_final dream_keys dvory_cards dvory_home_route
    dvory_mand farlands gfx gp_owned hero_age menu_last music_idx music_mode pochta_done snow tablet
    tishina_quiet_ui tropa_money ui_bright ui_dev ui_maxdepth ui_opened ui_stack ui_t_theme
    ui_t_clicks ui_t_autotime ui_s_vol_dvor vorota_fruit`.split(/\s+/));
  for (const world of `dvory alt school121 sadik kvartira tropa vorota dom podezd ostanovka shkola
    bolnica metro magazin plyazh lager pole elektrichka stroyka zima tishina`.split(/\s+/)) {
    keys.add(world+'_items');
    keys.add(world+'_trash');
  }
  function forgetProgress() {
    for (const k of Object.keys(localStorage)) {
      if (keys.has(k) || /^ui_[ts]_.+#\d+$/.test(k)) localStorage.removeItem(k);
    }
    for (const key of ['mag_list','pod_home']) sessionStorage.removeItem(key);
  }
  const names = async () => (await caches.keys()).filter(k=>k.startsWith(prefix));
  async function measure() {
    try {
      let total = 0;
      for (const key of await names()) {
        const cache = await caches.open(key);
        total += (await cache.keys()).length;
      }
      by('count').textContent='Файлов в кэше игры · '+total;
    } catch { by('count').textContent='Хранилище недоступно'; }
  }
  function report(message) {
    by('result').textContent=message;
    by('result').focus();
  }
  async function registration() {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return null;
    const reg = await navigator.serviceWorker.getRegistration(scope.href);
    if (!reg || reg.scope!==scope.href) return null;
    const workers=[reg.active,reg.installing,reg.waiting].filter(Boolean);
    return workers.length && workers.every(w=>w.scriptURL===workerURL) ? reg : null;
  }
  function drain(worker) {
    return new Promise((resolve,reject)=>{
      const channel = new MessageChannel();
      const timer = setTimeout(()=>{channel.port1.close();reject(new Error('timeout'));},15000);
      channel.port1.onmessage = ({data})=>{
        clearTimeout(timer);
        channel.port1.close();
        if (data==='ok') resolve(); else reject(new Error(data));
      };
      worker.postMessage('clear-game-cache',[channel.port2]);
    });
  }
  async function clearCache() {
    const reg=await registration();
    if (reg?.active) await drain(reg.active);
    if ('caches' in window) {
      for (const name of await names()) await caches.delete(name);
      if ((await names()).length) throw new Error('incomplete');
    }
    if (full && reg) await reg.unregister();
  }
  function deleteProject() {
    return new Promise((resolve,reject)=>{
      const req=indexedDB.deleteDatabase('tishina-world-editor');
      req.onsuccess=()=>resolve();
      req.onerror=()=>reject(req.error);
      req.onblocked=()=>report('Закройте редактор в других вкладках. Удаление продолжится автоматически.');
    });
  }
  function ask(all) {
    if (busy) return;
    full=all;
    by('question').textContent=all?'Удалить все данные «Тишины»?':'Очистить кэш всех миров?';
    by('warning').textContent=all
      ? 'Кэш, прогресс, настройки и локальный проект с импортированными файлами будут удалены без возможности восстановления.'
      : 'Для повторной загрузки ресурсов понадобится интернет. Ваши сохранения и проект редактора останутся.';
    by('erase').className=all?'danger':'';
    by('erase').textContent=all?'Удалить навсегда':'Очистить кэш';
    dialog.showModal();
  }
  by('cache').onclick=()=>ask(false);
  by('reset').onclick=()=>ask(true);
  by('cancel').onclick=()=>dialog.close();
  by('back').onclick=e=>{if(busy)e.preventDefault();};
  by('erase').onclick=async()=>{
    if (busy || !dialog.open) return;
    dialog.close();
    busy=by('cache').disabled=by('reset').disabled=true;
    report('Идёт очистка…');
    try {
      const failed=[];
      try { await clearCache(); } catch (e) {
        if (e.message==='busy') {
          report('Закройте другие вкладки «Тишины» и повторите очистку. Данные не удалены.');
          return;
        }
        failed.push('кэш ресурсов');
      }
      if (full) {
        try { await deleteProject(); } catch { failed.push('проект редактора'); }
        try { forgetProgress(); } catch { failed.push('прогресс и настройки'); }
      }
      if (failed.length) report('Не удалось удалить: '+failed.join(', ')+'. Проверьте доступ к хранилищу и повторите попытку.');
      else if (full) report('Данные игры и локальный проект удалены. При следующем входе игра начнётся заново.');
      else if (!('caches' in window)) report('Кэш игры здесь недоступен. Для очистки браузерных копий откройте инструкцию ниже.');
      else report('Кэш всех миров очищен. Прогресс и проект редактора сохранены.');
    } finally {
      await measure();
      busy=by('cache').disabled=by('reset').disabled=false;
    }
  };
  measure();
})();
