(() => {
  'use strict';
  const renders={gamdav:'assets/renders/Gamdav_Skins.webp',finner:'assets/renders/Finner_Skins.webp',mabron:'assets/renders/Mabron_Skins.webp',cloudy:'assets/renders/Cloudy_Skins.webp'};
  const products = [
    ['gamdav','Скин от Гамдава','Гамдав','skin',700,'токенов'],
    ['finner','Скин от Финнера','Финнер','skin',700,'токенов'],
    ['mabron','Скин от Маброна','Маброн','skin',700,'токенов'],
    ['cloudy','Скин от Клауди','Клауди','skin',700,'токенов'],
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
      revisionText:string(o.revisionText),support:string(o.support),references:Array.isArray(o.references)?o.references.filter(r=>r&&typeof r.id==='string'&&typeof r.name==='string').slice(0,5):[]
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
    root.onclick=handle; root.onsubmit=submitReview;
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
  const samples={
    gamdav:{title:'Скелет в бирюзовом',description:'Скелет с бирюзовыми рукавами и коричневым рабочим комбинезоном.'},
    finner:{title:'Белое золото',description:'Белый образ с золотой отделкой на шлеме, груди и манжетах.'},
    mabron:{title:'Бело-фиолетовый дуэт',description:'Два образа в белой и фиолетовой палитре с контрастными деталями.'}
  };
  const demoReviews={
    gamdav:[['ЛисийКуб','5','Скин хорошо читается даже издалека. Особенно понравилась проработка капюшона и бирюзовые детали.']],
    finner:[['MikaCraft','5','На модели Slim рукава выглядят аккуратно, цвета совпали с ожиданиями.']],
    suit:[['StoneFox','4','У костюма выразительный силуэт. Хотелось бы вариант с более тёмными перчатками.']],
    band:[['ТихийГость','5','Повязка отлично дополнила образ.']]
  };
  const itemReviewKey='pepeland-item-reviews-v1';
  let itemReviews={};
  try{
    const saved=JSON.parse(localStorage.getItem(itemReviewKey)||'{}');
    if(saved&&typeof saved==='object'&&!Array.isArray(saved))for(const p of products){
      if(Array.isArray(saved[p.id])) itemReviews[p.id]=saved[p.id].filter(r=>Array.isArray(r)&&r.length===3&&typeof r[0]==='string'&&/^[1-5]$/.test(String(r[1]))&&typeof r[2]==='string').slice(0,100).map(([name,stars,body])=>[name.slice(0,32),String(stars),body.slice(0,500)]);
    }
  }catch{}
  function infoContent(p,panel){
    if(panel==='portfolio'){
      const sample=samples[p.id];
      return `<article class="ppl-work-sample"><div class="ppl-work-thumb">${p.render?'<img src="'+esc(encodeURI(p.render))+'" alt="Пример работы автора '+esc(p.author)+'">':art(p.id,0,0)}</div><div><h3>${esc(sample?.title||p.name)}</h3><p>${esc(sample?.description||p.description)}</p><p>Автор · ${esc(p.author)}</p></div></article>`;
    }
    const reviews=(itemReviews[p.id]||[]).concat(demoReviews[p.id]||[]);
    return `<p class="plshop-muted">Демонстрационные отзывы. Реальные отзывы пока не подключены.</p>${reviews.length?reviews.map(([author,stars,body])=>`<article class="ppl-card-review"><div class="ppl-card-review-head"><b>${esc(author)}</b><span aria-label="Оценка ${esc(stars)} из 5">${'★'.repeat(Number(stars))}${'☆'.repeat(5-Number(stars))}</span></div><p>${esc(body)}</p></article>`).join(''):'<p class="plshop-muted">Отзывов пока нет.</p>'}<form class="ppl-review-form" id="ppl-item-review-form"><label>Псевдоним<input name="name" required maxlength="32" autocomplete="off"></label><label>Оценка<select name="stars">${[5,4,3,2,1].map(n=>`<option value="${n}">${n} из 5</option>`).join('')}</select></label><label>Отзыв<textarea name="body" required maxlength="500" placeholder="Напишите отзыв"></textarea></label><button type="submit" class="plshop-btn">Сохранить демоотзыв</button><p class="plshop-muted" role="status">Отзыв сохраняется только на этом устройстве.</p></form>`;
  }
  function cardInfo(p){
    return `<section class="ppl-card-extra" aria-label="Информация о товаре"><div class="ppl-card-tabs" role="group" aria-label="Информация о товаре"><button type="button" data-action="info-tab" data-panel="portfolio" aria-pressed="true">${p.type==='skin'?'Портфолио':'Примеры'}</button><button type="button" data-action="info-tab" data-panel="reviews" aria-pressed="false">Отзывы</button></div><div data-info-content>${infoContent(p,'portfolio')}</div></section>`;
  }
  function selectInfo(panel){
    if(!['portfolio','reviews'].includes(panel)||current.view!=='card')return;
    current.infoPanel=panel;root.querySelectorAll('[data-panel]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.panel===panel)));
    root.querySelector('[data-info-content]').innerHTML=infoContent(product(current.id),panel);
  }
  function submitReview(e){
    e.preventDefault();if(e.target.id!=='ppl-item-review-form'||current.view!=='card')return;
    const data=new FormData(e.target),author=String(data.get('name')||'').trim(),body=String(data.get('body')||'').trim(),stars=String(data.get('stars'));
    if(!author||!body||!/^[1-5]$/.test(stars))return;
    let fresh={};
    try{const saved=JSON.parse(localStorage.getItem(itemReviewKey)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))fresh=saved;}catch{}
    const existing=Array.isArray(fresh[current.id])?fresh[current.id].filter(r=>Array.isArray(r)&&r.length===3&&typeof r[0]==='string'&&/^[1-5]$/.test(String(r[1]))&&typeof r[2]==='string').slice(0,99):(itemReviews[current.id]||[]);
    itemReviews[current.id]=[[author.slice(0,32),stars,body.slice(0,500)],...existing].slice(0,100);
    try{localStorage.setItem(itemReviewKey,JSON.stringify({...fresh,[current.id]:itemReviews[current.id]}))}catch{}
    selectInfo('reviews');root.querySelector('[data-panel="reviews"]')?.focus({preventScroll:true});
  }
  function card(id,angle=0,variant=0,model='Classic',values={}){
    const p=product(id); if(!p)return;
    const owned=state.items.some(i=>i.id===id), work=p.type==='skin'&&!!p.render;
    show(p.name,`<div class="plshop-card"><div class="plshop-visual" data-variant="${variant}"><div class="plshop-stage ${work?'plshop-work-stage':''}" id="plshop-art" data-product="${id}">${work?workImage(p):art(id,angle,variant,model)}</div><div class="plshop-rotate" ${work?'hidden':''}>${btn('‹','rotate','data-dir="-45" aria-label="Повернуть влево"')}<span data-angle aria-live="polite">${angle}°</span>${btn('›','rotate','data-dir="45" aria-label="Повернуть вправо"')}</div>${p.type==='skin'?`<div class="plshop-preview-switch">${btn('Примерить на модели','toggle-preview')}<span data-preview-note aria-live="polite">${work?'Пример работы автора':'Условная модель для примерки'}</span></div>`:''}</div><div class="plshop-details"><p class="plshop-muted">${p.type==='skin'?'Автор · '+esc(p.author)+' · Скин на заказ':esc(p.author)}</p><p>${esc(p.description)}</p><p class="plshop-price">${p.price?(p.currency==='₽'?'<span data-rub-price="'+p.price+'">'+esc(window.pplMoney(p.price))+'</span>':money(p.price)+' '+p.currency):'Бесплатно'}</p>${p.type!=='band'?`<label>Оттенок <select data-field="variant">${shades.map((v,i)=>`<option value="${i}" ${i===Number(variant)?'selected':''}>${v}</option>`).join('')}</select></label>`:''}${p.type==='skin'?`<label>Модель<select data-field="model">${['Classic','Slim'].map(v=>`<option ${v===model?'selected':''}>${v}</option>`).join('')}</select></label>`:''}</div></div><div class="plshop-actions plshop-footer">${p.type==='skin'?btn('Оформить заказ','checkout','',true):owned?btn('В инвентарь','inventory','',true):btn(p.type==='band'?'Получить бесплатно':'Купить за токены','buy','',true)}${btn('Закрыть','close')}</div>${cardInfo(p)}`,{view:'card',id,angle,variant,model,preview:work?'work':'model',briefText:values.briefText||''});
    root.onchange=e=>{
      if(e.target.dataset.field==='variant'){current.variant=Number(e.target.value);current.preview='model';updateArt();}
      if(e.target.dataset.field==='model'){current.model=e.target.value;current.preview='model';updateArt();}
    };
  }
  function ordersMarkup(){
    if(!state.orders.length)return '<section class="ppl-empty-orders"><h2>Пока нет заказов</h2><p>Выберите скин в каталоге и оформите первый заказ.</p><a class="action" href="#home">Перейти к товарам</a></section>';
    return '<div class="ppl-orders-list">'+state.orders.map((o,i)=>`<article class="ppl-order-card"><div class="ppl-order-art">${art(o.id,0,o.variant,o.model)}</div><div class="ppl-order-text"><b>${esc(name(o.id))}</b><p>Заказ № ${i+1} · ${esc(o.status)}</p></div><button type="button" class="action" data-order-open="${i}">Открыть</button></article>`).join('')+'</div>';
  }
  function orders(){close();if(location.hash!=='#orders')location.hash='orders';else window.dispatchEvent(new Event('shopchange'));}
  function order(i){
    const o=state.orders[i];if(!o)return;
    const ready=o.status==='Выдан';
    show(`Заказ № ${i+1}`,`<p><b>${esc(name(o.id))}</b></p><p class="plshop-status">${esc(o.status)}</p><p class="plshop-muted">Контакт — демонстрационный канал заказа · Срок — 3 дня (демо)</p><p class="plshop-quote">${esc(o.brief)}</p><p>Оттенок — ${shadeLabel(o.variant)} · Модель — ${esc(o.model)} · Правок — ${o.revisions}/2</p>${o.revisionText?`<p class="plshop-muted">Последняя правка</p><p class="plshop-quote">${esc(o.revisionText)}</p>`:''}${o.support?`<p class="plshop-muted">Последнее обращение</p><p class="plshop-quote">${esc(o.support)}</p>`:''}${['Предпросмотр','Выдан'].includes(o.status)?`<div class="plshop-stage plshop-preview">${art(o.id,0,o.variant,o.model)}</div>`:''}<div class="plshop-actions">${o.status==='В работе (демо)'?btn('Открыть предпросмотр','preview','',true):''}${o.status==='Предпросмотр'?btn('Одобрить и получить PNG','approve','',true)+(o.revisions<2?btn('Запросить правку','revision'):''):''}${ready?btn('Скачать PNG','download','',true):''}${btn('Поддержка','support')}${btn('Все заказы','orders')}</div>`,{view:'order',index:i});
    const host=root?.querySelector('.plshop-body');
    if(host&&o.references?.length)window.showOrderReferences?.(host,o.references);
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
    else if(a==='info-tab')selectInfo(b.dataset.panel);
    else if(a==='toggle-preview'){c.preview=c.preview==='work'?'model':'work';updateArt();}
    else if(a==='rotate'){c.angle=(c.angle+Number(b.dataset.dir)+360)%360;updateArt();}
    else if(a==='checkout'){close();location.hash='checkout/'+c.id;}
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
  function placeSkinOrder(id,model,brief,references){
    const p=product(id);
    if(!p||p.type!=='skin'||!['Classic','Slim'].includes(model)||!brief.trim()||state.balance<p.price)return false;
    const next={...state,balance:state.balance-p.price,orders:[...state.orders,{id,variant:0,model,brief:brief.trim().slice(0,800),references,status:'В работе (демо)',revisions:0}]};
    try{localStorage.setItem(key,JSON.stringify(next));}catch{return false;}
    state=next;window.dispatchEvent(new Event('shopchange'));location.hash='orders';return true;
  }

  // The example stays separate from purchased demo orders and never changes the wallet.
  const sampleOrder={id:'gamdav',variant:0,model:'Classic',brief:'Скин персонажа: бирюзовые рукава, рабочий комбинезон и выразительная маска.',status:'В работе (демо)',revisions:0,references:[],revisionText:''};
  function orderRecord(key){
    const value=String(key);
    if(value==='demo')return sampleOrder;
    if(!/^(0|[1-9]\d*)$/.test(value))return null;
    const i=Number(value);
    return Number.isSafeInteger(i)?state.orders[i]||null:null;
  }
  function publicOrder(key){
    const value=String(key),o=orderRecord(value);if(!o)return null;
    const references=Array.isArray(o.references)?o.references.filter(r=>r&&typeof r.id==='string'&&typeof r.name==='string').slice(0,5).map(r=>({id:r.id,name:r.name,type:typeof r.type==='string'?r.type:'',size:Number.isFinite(r.size)?r.size:0,storage:r.storage==='idb'?'idb':'local'})):[];
    return {key:value,number:value==='demo'?1:Number(value)+1,id:o.id,status:o.status,model:o.model,variant:o.variant,brief:o.brief,revisions:o.revisions,references,revisionText:o.revisionText||'',demo:value==='demo'};
  }
  function getOrders(){
    return state.orders.length?state.orders.map((o,i)=>publicOrder(String(i))).filter(Boolean):[publicOrder('demo')];
  }
  function orderAction(key,action,text=''){
    const value=String(key),o=orderRecord(value);if(!o)return false;
    if(action==='preview'&&o.status==='В работе (демо)')o.status='Предпросмотр';
    else if(action==='approve'&&o.status==='Предпросмотр'){
      o.status='Выдан';
      if(value!=='demo')add(o.id,o.variant,o.model,'order-'+value);
    }else if(action==='revision'&&o.status==='Предпросмотр'&&o.revisions<2){
      const revision=typeof text==='string'?text.trim().slice(0,800):'';
      if(!revision)return false;
      o.revisionText=revision;o.revisions++;o.status='В работе (демо)';
    }else return false;
    if(value==='demo')window.dispatchEvent(new Event('shopchange'));
    else save();
    return true;
  }
  function downloadOrder(key){
    const o=orderRecord(key);return !!o&&o.status==='Выдан'&&downloadPNG(o);
  }
  function openOrder(key){
    if(!orderRecord(key))return;
    close();location.hash='order/'+encodeURIComponent(String(key));
  }
  window.shop={getOrders,getOrder:publicOrder,orderAction,downloadOrder,placeSkinOrder,open:(id)=>{const p=product(id);if(p?.type==='skin')location.hash='product/'+id;else card(id);},openOrder,ordersMarkup,inventory,orders,profile,wallet,balance:()=>state.balance,count:()=>state.items.length,equipped:()=>state.items.find(i=>(i.uid||i.id)===state.equipped)?.id||'gamdav',close};
})();
