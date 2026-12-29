'use strict';
(() => {
  const URL_CATALOG = 'https://raw.githubusercontent.com/personalpro24-rgb/Recipes-PRO-Updates/main/catalog.json';
  const DATA_CACHE = 'recipes-pro-ios-catalog-v1';
  const CACHE_KEY = new URL('./saved-catalog.json', location.href).href;
  let snapshot = '{}', last = 0, pending = null, registration = null;
  let version = window.SEED.version;
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Speech) document.documentElement.classList.add('no-voice');
  const validCatalog = data => {
    if (!data || !Number.isInteger(data.version) || data.version < version || !Array.isArray(data.recipes) || data.recipes.length < 1 || data.recipes.length > 20000) throw Error('Неверный каталог');
    const ids = new Set();
    for(const r of data.recipes){
      if(!r || !/^[a-z0-9_-]{1,80}$/.test(r.id) || ids.has(r.id) || typeof r.title !== 'string' || !r.title.trim() || typeof r.category !== 'string' || typeof r.emoji !== 'string' || typeof r.cost !== 'string' || !Number.isFinite(r.minutes) || r.minutes < 1 || !Number.isFinite(r.portions) || r.portions < 1 || !Array.isArray(r.ingredients) || !r.ingredients.length || !r.ingredients.every(i=>i && typeof i.name==='string' && i.name.trim() && typeof i.unit==='string' && i.unit.trim() && Number.isFinite(i.amount) && i.amount>0) || !Array.isArray(r.steps) || !r.steps.length || !r.steps.every(s=>typeof s==='string')) throw Error('Неверный рецепт');
      ids.add(r.id);
    }
    return data;
  };
  function apply(raw, data, manual) {
    snapshot = raw; version = data.version; last = Date.now();
    window.onCatalog?.(raw,true,manual);
  }
  async function restore(){
    try{
      const cache = await caches.open(DATA_CACHE);
      const response = await cache.match(CACHE_KEY);
      if(response){const raw=await response.text();apply(raw,validCatalog(JSON.parse(raw)),false);}
    }catch{}
  }
  const startup = restore();
  async function sync(manual=false){
    if(pending){if(manual) await pending;return;}
    pending=(async()=>{
      await startup;
      const controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),25000);
      try{
        const response=await fetch(URL_CATALOG,{cache:'no-store',signal:controller.signal});
        if(!response.ok) throw Error('HTTP '+response.status);
        const raw=await response.text();
        if(raw.length>32*1024*1024)throw Error('Большой каталог');
        const data=validCatalog(JSON.parse(raw));
        apply(raw,data,manual);
        try{await (await caches.open(DATA_CACHE)).put(CACHE_KEY,new Response(raw,{headers:{'Content-Type':'application/json'}}));}catch{}
      }catch{window.onCatalog?.(null,false,manual);}
      finally{clearTimeout(timeout);}
    })();
    try{await pending;}finally{pending=null;}
  }
  const notifyUser=(s)=>window.notify?.(s);
  async function share(text){
    try{
      if(navigator.share){await navigator.share({text});return;}
      if(navigator.clipboard){await navigator.clipboard.writeText(text);notifyUser('Скопировано');return;}
      prompt('Скопируйте текст',text);
    }catch(e){if(e.name!=='AbortError')prompt('Скопируйте текст',text);}
  }
  async function checkUpdate(manual){
    try{
      if(!registration){if(manual) notifyUser('Обновление при следующем открытии');return;}
      await registration.update();
      if(manual)notifyUser('Проверка обновлений завершена');
    }catch{if(manual)notifyUser('Нет связи. Попробуйте позже.');}
  }
  window.Native={
    appVersion:()=> '1.2.1 PWA',
    localCatalog:()=>snapshot,lastSync:()=>last,sync,checkUpdate,share,
    openCreator:()=>window.open('https://t.me/AlexProApps','_blank','noopener'),
    openPhotoSource:url=>{try{const u=new URL(url);if(u.protocol==='https:'&&['theunitools.com','commons.wikimedia.org'].includes(u.hostname))window.open(u.href,'_blank','noopener');}catch{}},
    voice:()=>{if(!Speech)return;try{const engine=new Speech();engine.lang='ru-RU';engine.onresult=e=>window.voiceResult?.(e.results[0][0].transcript);engine.onerror=()=>notifyUser('Голосовой поиск недоступен. Используйте клавиатуру.');engine.start();}catch{notifyUser('Используйте диктовку на клавиатуре.');}}
  };
  if('serviceWorker' in navigator){
    let controlled=!!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange',()=>{if(controlled){location.reload();}else controlled=true;});
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{registration=reg;}).catch(()=>{});
  }
  function resume(){if(!document.hidden){window.resumeCatalog?.();checkUpdate(false);}}
  document.addEventListener('visibilitychange',resume);
  window.addEventListener('online',resume);
  setInterval(()=>{if(!document.hidden){sync(false);checkUpdate(false);}},300000);
})();
