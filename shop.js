(() => {
  'use strict';
  const renders={
    gamdav:'telegram-cloud-document-2-5366261452497769845 1.png',
    finner:'\u041f\u0412\u0411\u044d\u0434 1.png',
    mabron:'\u0428\u0435\u0438\u0306\u043f \u0442\u0435\u0441\u0442 1.png'
  };
  const products = [
    ['gamdav','Скин от Гамдава','Гамдав','skin',700,'₽'],
    ['finner','Скин от Финнера','Финнер','skin',700,'₽'],
    ['mabron','Скин от Маброна','Маброн','skin',700,'₽'],
    ['suit','Городской костюм','PepeLand','suit',850,'токенов'],
    ['pilot','Костюм пилота','PepeLand','suit',1200,'токенов'],
    ['knight','Костюм рыцаря','PepeLand','suit',1500,'токенов'],
    ['herbal','Лесной костюм','PepeLand','suit',950,'токенов'],
    ['band','Повязка','PepeLand','band',0,'токенов'],
    ['redband','Красная повязка','PepeLand','band',0,'токенов'],
    ['goldband','Золотая повязка','PepeLand','band',0,'токенов']
  ].map(([id,name,author,type,price,currency]) => ({id,name,author,type,price,currency,render:renders[id]||null,description:type==='skin'?'Авторский скин по индивидуальному ТЗ.':type==='suit'?'Готовый костюм для инвентаря.':'Бесплатный аксессуар для персонажа.'}));
  window.products = products;
  const key='pepeland-shop-v1';
  const initial=()=>({balance:6767,items:[],equipped:null,orders:[]});
  let state=initial();
  function restore(saved){
    if(!saved||!Array.isArray(saved.items)||!Array.isArray(saved.orders))return initial();
    const known=id=>typeof id==='string'&&products.some(p=>p.id===id);
    const variant=v=>Number.isInteger(v)&&v>=0&&v<=2?v:0;
    const model=v=>v==='Slim'?'Slim':'Classic';
    const string=v=>typeof v==='string'?v.slice(0,800):'';
    const items=[],uids=new Set();
    for(const it of saved.items){
      if(!it||!known(it.id))continue;
      const uid=typeof it.uid==='string'&&(it.uid===it.id||/^order-\d+$/.test(it.uid))?it.uid:it.id;
      if(uids.has(uid))continue;
      uids.add(uid);
      items.push({id:it.id,uid,variant:variant(it.variant),model:model(it.model)});
    }
    const statuses=['В работе (демо)','Предпросмотр','Выдан'];
    const orderIndexes=new Map();
    const orders=saved.orders.map((o,index)=>o&&known(o.id)&&products.find(p=>p.id===o.id).type==='skin'?(orderIndexes.set(index,orderIndexes.size),{
      id:o.id,variant:variant(o.variant),model:model(o.model),brief:string(o.brief),
      status:statuses.includes(o.status)?o.status:statuses[0],
      revisions:Number.isInteger(o.revisions)?Math.max(0,Math.min(2,o.revisions)):0,
      revisionText:string(o.revisionText),support:string(o.support)
    }):null).filter(Boolean);
    let equipped=saved.equipped;
    for(const item of items){
      if(!item.uid.startsWith('order-'))continue;
      const oldUid=item.uid, index=Number(oldUid.slice(6));
      item.uid=orderIndexes.has(index)&&orders[orderIndexes.get(index)].id===item.id?'order-'+orderIndexes.get(index):item.id;
      if(equipped===oldUid)equipped=item.uid;
    }
    return {balance:Number.isFinite(saved.balance)&&saved.balance>=0?saved.balance:initial().balance,
      items:items.filter((it,i)=>items.findIndex(other=>other.uid===it.uid)===i),orders,
      equipped:items.some(it=>it.uid===equipped)?equipped:null};
  }
  try { state=restore(JSON.parse(localStorage.getItem(key))); } catch {}
  function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch{} window.dispatchEvent(new Event('shopchange'));}
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const product=id=>products.find(p=>p.id===id);
  const name=id=>product(id)?.name||id;
  const money=n=>n.toLocaleString('ru-RU');
  const btn=(label,action,extra='',primary=false)=>`<button type="button" class="plshop-btn ${primary?'plshop-primary':''}" data-action="${action}" ${extra}>${label}</button>`;
  let overlay=null, lastFocus=null, current={}, root=null;
  function show(title,body,ctx={}){
    if(!overlay){
      lastFocus=document.activeElement;
      overlay=document.createElement('div'); overlay.className='plshop-overlay';
      overlay.innerHTML='<section class="plshop-dialog" role="dialog" aria-modal="true" aria-labelledby="plshop-title" tabindex="-1"></section>';
      document.body.append(overlay); root=overlay.firstElementChild; document.body.classList.add('plshop-locked');
      overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
      document.addEventListener('keydown',keys);
    }
    current=ctx; root.onchange=null; root.scrollTop=0;
    root.innerHTML=`<header class="plshop-head"><h2 id="plshop-title">${esc(title)}</h2><button type="button" class="plshop-close" data-action="close" aria-label="Закрыть">×</button></header><div class="plshop-body">${body}</div>`;
    root.onclick=handle; root.onsubmit=e=>{e.preventDefault();};
    root.scrollTop=0; root.focus({preventScroll:true});
  }
  function close(){if(!overlay)return; overlay.remove();document.body.classList.remove('plshop-locked');overlay=null;root=null;document.removeEventListener('keydown',keys);lastFocus?.focus?.();window.dispatchEvent(new Event('shopclose'));}
  function keys(e){if(e.key==='Escape'){e.preventDefault();close();} if(e.key==='Tab'&&root){const all=[...root.querySelectorAll('button:not(:disabled),input,select,textarea,a[href]')]; if(!all.length)return; if(e.shiftKey&&(document.activeElement===all[0]||document.activeElement===root)){e.preventDefault();all.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===all.at(-1)){e.preventDefault();all[0].focus();}}}
  const art=(id,angle,variant,model='Classic')=>window.skinArt?.(id,angle,variant,model)||'';
  const shades=['Оригинал','Холодный','Тёплый'];
  const shadeLabel=v=>'<span class="plshop-chip"><i class="plshop-swatch" data-variant="'+Number(v||0)+'"></i>'+(shades[Number(v)]||shades[0])+'</span>';
  function workImage(p){
    return `<img class="plshop-work-image" src="${esc(encodeURI(p.render))}" alt="Пример работы автора ${esc(p.author)}">`;
  }
  function updateArt(){
    if(!root||current.view!=='card')return;
    const c=current, stage=root.querySelector('#plshop-art'), work=c.preview==='work';
    stage.classList.toggle('plshop-work-stage',work);
    stage.dataset.product=c.id;
    stage.innerHTML=work?workImage(product(c.id)):art(c.id,c.angle,c.variant,c.model);
    stage.parentElement.dataset.variant=c.variant;
    root.querySelector('[data-angle]').textContent=c.angle+'°';
    root.querySelector('.plshop-rotate').hidden=work;
    const toggle=root.querySelector('[data-action=toggle-preview]');
    if(toggle){
      toggle.textContent=work?'Примерить на модели':'Пример работы';
      root.querySelector('[data-preview-note]').textContent=work?'Пример работы автора':'Условная модель для примерки';
    }
  }
  function card(id,angle=0,variant=0,model='Classic',values={}){
    const p=product(id); if(!p)return;
    const owned=state.items.some(i=>i.id===id), work=p.type==='skin'&&!!p.render;
    show(p.name,`<div class="plshop-card"><div class="plshop-visual" data-variant="${variant}"><div class="plshop-stage ${work?'plshop-work-stage':''}" id="plshop-art" data-product="${id}">${work?workImage(p):art(id,angle,variant,model)}</div><div class="plshop-rotate" ${work?'hidden':''}>${btn('‹','rotate','data-dir="-45" aria-label="Повернуть влево"')}<span data-angle aria-live="polite">${angle}°</span>${btn('›','rotate','data-dir="45" aria-label="Повернуть вправо"')}</div>${p.type==='skin'?`<div class="plshop-preview-switch">${btn('Примерить на модели','toggle-preview')}<span data-preview-note aria-live="polite">${work?'Пример работы автора':'Условная модель для примерки'}</span></div>`:''}</div><div class="plshop-details"><p class="plshop-muted">${p.type==='skin'?'Автор · '+esc(p.author)+' · Скин на заказ':esc(p.author)}</p><p>${esc(p.description)}</p><p class="plshop-price">${p.price?(p.currency==='₽'?'<span data-rub-price="'+p.price+'">'+esc(window.pplMoney(p.price))+'</span>':money(p.price)+' '+p.currency):'Бесплатно'}</p>${p.type!=='band'?`<label>Оттенок <select data-field="variant">${shades.map((v,i)=>`<option value="${i}" ${i===Number(variant)?'selected':''}>${v}</option>`).join('')}</select></label>`:''}${p.type==='skin'?`<label>Модель<select data-field="model">${['Classic','Slim'].map(v=>`<option ${v===model?'selected':''}>${v}</option>`).join('')}</select></label>`:''}</div></div><div class="plshop-actions plshop-footer">${p.type==='skin'?btn('Оформить заказ','brief','',true):owned?btn('В инвентарь','inventory','',true):btn(p.type==='band'?'Получить бесплатно':'Купить за токены','buy','',true)}${btn('Закрыть','close')}</div>`,{view:'card',id,angle,variant,model,preview:work?'work':'model',briefText:values.briefText||''});
    root.onchange=e=>{
      if(e.target.dataset.field==='variant'){current.variant=Number(e.target.value);current.preview='model';updateArt();}
      if(e.target.dataset.field==='model'){current.model=e.target.value;current.preview='model';updateArt();}
    };
  }
  function brief(id,variant,model,values={}){
    show('Короткий бриф',`<p class="plshop-muted">${esc(name(id))} · демозаявка</p><p>${shadeLabel(variant)}</p><label>Идея и детали<textarea data-field="brief" maxlength="800" placeholder="Например, тёмная куртка и бирюзовые акценты">${esc(values.briefText||'')}</textarea></label><label>Модель<select data-field="model">${['Classic','Slim'].map(v=>`<option ${v===model?'selected':''}>${v}</option>`).join('')}</select></label><p class="plshop-error" role="alert"></p><div class="plshop-actions">${btn('Согласовать ТЗ','review','',true)}${btn('Назад к карточке','back-card')}</div>`,{view:'brief',id,variant,model,angle:values.angle||0,briefText:values.briefText||''});
  }
  function review(id,variant,model,briefText,angle=0){
    show('Согласование ТЗ',`<p><b>${esc(name(id))}</b></p><p class="plshop-quote">${esc(briefText)}</p><ul><li>Оттенок — ${shadeLabel(variant)}</li><li>Модель — ${esc(model)}</li><li>Слот — доступен (демо)</li><li>Цена — <span data-rub-price="700">${esc(window.pplMoney(700))}</span></li><li>Срок — 3 дня (демо)</li><li>Правки — до 2 по согласованному ТЗ</li></ul><p class="plshop-muted">Оплата демонстрационная. Реальных списаний и заявок нет.</p><div class="plshop-actions">${btn('Подтвердить демооплату','pay','',true)}${btn('Изменить бриф','edit-brief')}</div>`,{view:'review',id,variant,model,briefText,angle});
  }
  function orders(){
    show('Мои заказы',state.orders.length?state.orders.map((o,i)=>`<article class="plshop-row"><div><b>${esc(name(o.id))}</b><p class="plshop-muted">№ ${i+1} · ${esc(o.status)}</p></div>${btn('Открыть','order',`data-index="${i}"`)}</article>`).join(''):'<p class="plshop-muted">Заказов пока нет. Выберите автора в каталоге.</p>',{view:'orders'});
  }
  function order(i){
    const o=state.orders[i];if(!o)return;
    const ready=o.status==='Выдан';
    show(`Заказ № ${i+1}`,`<p><b>${esc(name(o.id))}</b></p><p class="plshop-status">${esc(o.status)}</p><p class="plshop-muted">Контакт — демонстрационный канал заказа · Срок — 3 дня (демо)</p><p class="plshop-quote">${esc(o.brief)}</p><p>Оттенок — ${shadeLabel(o.variant)} · Модель — ${esc(o.model)} · Правок — ${o.revisions}/2</p>${o.revisionText?`<p class="plshop-muted">Последняя правка</p><p class="plshop-quote">${esc(o.revisionText)}</p>`:''}${o.support?`<p class="plshop-muted">Последнее обращение</p><p class="plshop-quote">${esc(o.support)}</p>`:''}${['Предпросмотр','Выдан'].includes(o.status)?`<div class="plshop-stage plshop-preview">${art(o.id,0,o.variant,o.model)}</div>`:''}<div class="plshop-actions">${o.status==='В работе (демо)'?btn('Открыть предпросмотр','preview','',true):''}${o.status==='Предпросмотр'?btn('Одобрить и получить PNG','approve','',true)+(o.revisions<2?btn('Запросить правку','revision'):''):''}${ready?btn('Скачать PNG','download','',true):''}${btn('Поддержка','support')}${btn('Все заказы','orders')}</div>`,{view:'order',index:i});
  }
  function inventory(message=''){
    show('Инвентарь',(message?`<p class="plshop-muted" role="status">${esc(message)}</p>`:'')+(state.items.length?state.items.map((it,i)=>`<article class="plshop-row"><div class="plshop-item-art">${art(it.id,0,it.variant,it.model)}</div><div class="plshop-item-label"><b>${esc(name(it.id))}</b><p class="plshop-muted">${state.equipped===(it.uid||it.id)?'Надето':'В инвентаре'}${it.uid?.startsWith('order-')?' · Заказ № '+(Number(it.uid.slice(6))+1):''}</p></div><div class="plshop-item-actions">${btn(state.equipped===(it.uid||it.id)?'Снять':'Надеть','equip',`data-index="${i}"`)}${product(it.id)?.type==='skin'?btn('PNG','item-download',`data-index="${i}" aria-label="Скачать PNG: ${esc(name(it.id))}"`):''}</div></article>`).join(''):'<p class="plshop-muted">Инвентарь пока пуст.</p>'),{view:'inventory'});
  }
  function downloadPNG(item){
    const url=window.skinPNG?.(item.id,item.variant,item.model);
    if(!url)return false;
    const link=document.createElement('a');link.href=url;link.download=item.id+'-demo.png';link.click();return true;
  }
  function profile(){
    const item=state.items.find(i=>(i.uid||i.id)===state.equipped);
    const wornId=item?.id||'gamdav';
    show('Профиль',`<div class="plshop-profile"><div class="plshop-avatar">${window.skinHead?.(wornId)||''}</div><div><h3>Gamdav_</h3><p class="plshop-muted">Демонстрационный профиль игрока</p></div></div><div class="plshop-profile-worn"><div class="plshop-stage plshop-profile-art" data-variant="${item?.variant||0}">${art(wornId,0,item?.variant||0,item?.model||'Classic')}</div><div><p class="plshop-muted">${item?'Надето сейчас':'Внешний вид по умолчанию'}</p><b>${esc(name(wornId))}</b>${item&&product(item.id)?.type!=='band'?`<p>${shadeLabel(item.variant)}</p>`:''}</div></div><div class="plshop-actions">${btn('Инвентарь','inventory','',true)}${btn('Мои заказы','orders')}${btn('Баланс','wallet')}</div>`,{view:'profile'});
  }
  function wallet(){show('Баланс',`<p class="plshop-price">${money(state.balance)} токенов</p><p class="plshop-muted">Демонстрационный баланс. Реальные платежи отключены.</p>`,{view:'wallet'});}
  function add(id,variant=0,model='Classic',uid=id){if(!state.items.some(i=>(i.uid||i.id)===uid))state.items.push({id,variant,model,uid});}
  function handle(e){
    const b=e.target.closest('[data-action]');if(!b)return;
    const a=b.dataset.action, c=current;
    if(a==='close')close();
    else if(a==='toggle-preview'){c.preview=c.preview==='work'?'model':'work';updateArt();}
    else if(a==='rotate'){c.angle=(c.angle+Number(b.dataset.dir)+360)%360;updateArt();}
    else if(a==='brief')brief(c.id,c.variant,c.model,{briefText:c.briefText,angle:c.angle});
    else if(a==='back-card')card(c.id,c.angle,c.variant,root.querySelector('[data-field=model]').value,{briefText:root.querySelector('[data-field=brief]').value});
    else if(a==='review'){const t=root.querySelector('[data-field=brief]').value.trim();if(!t){root.querySelector('.plshop-error').textContent='Опишите идею скина.';return;} review(c.id,c.variant,root.querySelector('[data-field=model]').value,t,c.angle);}
    else if(a==='edit-brief')brief(c.id,c.variant,c.model,{briefText:c.briefText,angle:c.angle});
    else if(a==='pay'){state.orders.push({id:c.id,variant:c.variant,model:c.model,brief:c.briefText,status:'В работе (демо)',revisions:0});save();order(state.orders.length-1);}
    else if(a==='buy'){const p=product(c.id);if(!p||state.items.some(i=>i.id===p.id)){inventory();return;} if(state.balance<p.price){show('Недостаточно токенов','<p>Покупка не выполнена.</p>');return;}state.balance-=p.price;add(p.id,c.variant,c.model);save();inventory();}
    else if(a==='inventory')inventory();
    else if(a==='orders')orders();
    else if(a==='wallet')wallet();
    else if(a==='order')order(Number(b.dataset.index));
    else if(a==='equip'){const it=state.items[Number(b.dataset.index)];if(!it)return;const uid=it.uid||it.id;state.equipped=state.equipped===uid?null:uid;save();inventory();}
    else if(a==='preview'){state.orders[c.index].status='Предпросмотр';save();order(c.index);}
    else if(a==='approve'){const o=state.orders[c.index];o.status='Выдан';add(o.id,o.variant,o.model,'order-'+c.index);save();order(c.index);}
    else if(a==='revision')show('Запрос правки',`<label>Что исправить по ТЗ<textarea data-field="revision" maxlength="800"></textarea></label><p class="plshop-error" role="alert"></p><div class="plshop-actions">${btn('Отправить демозапрос','send-revision','',true)}${btn('Назад','order',`data-index="${c.index}"`)}</div>`,c);
    else if(a==='send-revision'){const t=root.querySelector('[data-field=revision]').value.trim();if(!t){root.querySelector('.plshop-error').textContent='Опишите правку.';return;}const o=state.orders[c.index];o.revisionText=t;o.revisions++;o.status='В работе (демо)';save();order(c.index);}
    else if(a==='support')show('Поддержка',`<p class="plshop-muted">Демообращение остаётся на этом устройстве.</p><label>Сообщение<textarea data-field="support" maxlength="800"></textarea></label><p class="plshop-error" role="alert"></p><div class="plshop-actions">${btn('Сохранить обращение','send-support','',true)}${btn('Назад','order',`data-index="${c.index}"`)}</div>`,c);
    else if(a==='send-support'){const t=root.querySelector('[data-field=support]').value.trim();if(!t){root.querySelector('.plshop-error').textContent='Введите сообщение.';return;}state.orders[c.index].support=t;save();show('Поддержка',`<p>Демообращение сохранено.</p>${btn('Вернуться к заказу','order',`data-index="${c.index}"`)}`,c);}
    else if(a==='item-download'){const it=state.items[Number(b.dataset.index)];if(!it)return;inventory(downloadPNG(it)?'PNG подготовлен. Загрузите файл в настройках профиля Minecraft и выберите согласованную модель Classic или Slim.':'Не удалось подготовить PNG.');}
    else if(a==='download'){const o=state.orders[c.index];if(!downloadPNG(o)){show('PNG недоступен','<p>Не удалось подготовить изображение.</p>');return;}show('Получение PNG','<p>PNG подготовлен для скачивания. Для установки скина откройте настройки профиля Minecraft и загрузите файл. Выберите согласованную модель Classic или Slim.</p>'+btn('К заказам','orders'),{view:'orders'});}
  }
  window.shop={open:card,inventory,orders,profile,wallet,balance:()=>state.balance,count:()=>state.items.length,equipped:()=>state.items.find(i=>(i.uid||i.id)===state.equipped)?.id||'gamdav',close};
})();
