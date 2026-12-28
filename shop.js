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
  const product=id=>products.find(p=>p.id===id);
  const key='pepeland-shop-v1';
  const accounts=[
    {id:'demo-player',roles:['player'],name:'Игрок 1'},
    {id:'demo-player2',roles:['player'],name:'Игрок 2'},
    {id:'demo-artist',roles:['artist'],name:'Гамдав',artistId:'gamdav'},
    {id:'demo-artist2',roles:['artist'],name:'Финнер',artistId:'finner'},
    {id:'demo-supervisor',roles:['supervisor'],name:'Супервайзер'},
    {id:'demo-admin',roles:['admin'],name:'Администратор'},
    {id:'demo-combo',roles:['player','artist','supervisor'],name:'Маброн',artistId:'mabron'},
    {id:'demo-admin-player',roles:['player','admin'],name:'Администратор 2'}
  ];
  const artists=[{id:'gamdav',name:'Гамдав'},{id:'finner',name:'Финнер'},{id:'mabron',name:'Маброн'}];
  const accountFor=id=>accounts.find(a=>a.id===id)||null;
  const initial=()=>({balance:6767,items:[],equipped:null,orders:[],demo:null,chats:{},wallets:{}});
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
    const statuses=['В очереди','В работе','Проверка','Доработка','Предпросмотр','Выдан'];
    const orderIndexes=new Map();
    const orders=saved.orders.map((o,index)=>o&&known(o.id)&&products.find(p=>p.id===o.id).type==='skin'?(orderIndexes.set(index,orderIndexes.size),{
      id:o.id,ownerId:accountFor(o.ownerId)?.roles.includes('player')?o.ownerId:'demo-player',variant:variant(o.variant),model:model(o.model),brief:string(o.brief),
      status:o.status==='Предпросмотр'&&!validURL(o.result)?'В работе':statuses.includes(o.status)?o.status:o.status==='В работе (демо)'?'В работе':'В очереди',
      artistId:artistFor(o.artistId||o.id),customer:accountFor(o.ownerId)?.name||'Игрок 1',supervisorId:o.supervisorId,timeline:timeline(o),price:products.find(p=>p.id===o.id).price,
      pausedStatus:statuses.includes(o.pausedStatus)?o.pausedStatus:'',supervisorNote:string(o.supervisorNote),supervisorHistory:history(o.supervisorHistory),result:validURL(o.result)?o.result:'',resultName:string(o.resultName),legacy:o.legacy===true||o.status==='Выдан'&&!o.result,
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
    return {wallets:saved.wallets&&typeof saved.wallets==='object'?saved.wallets:{},demo:saved.demo&&typeof saved.demo==='object'?restoreDemo(saved.demo):null,chats:saved.chats&&typeof saved.chats==='object'?saved.chats:{},balance:Number.isFinite(saved.balance)&&saved.balance>=0?saved.balance:initial().balance,
      items:items.filter((it,i)=>items.findIndex(other=>other.uid===it.uid)===i),orders,
      equipped:items.some(it=>it.uid===equipped)?equipped:null};
  }
  try { state=restore(JSON.parse(localStorage.getItem(key))); } catch {}
  let snapshot=null;
  function refreshFromStorage(raw){
    try{
      state=restore(JSON.parse(raw));if(!state.demo)state.demo=sample();
      [state.demo,...state.orders].forEach(migrateOrder);normalizeCapacity();promote();snapshot=raw;
    }catch{}
  }
  function fresh(){
    try{
      const raw=localStorage.getItem(key), id=localStorage.getItem(sessionKey);
      if(id!==(session?.id||null)){session=accountFor(id);window.dispatchEvent(new Event('shopchange'));return false;}
      if(raw!==snapshot){refreshFromStorage(raw);window.dispatchEvent(new Event('shopchange'));return false;}
      return true;
    }catch{return false;}
  }
  function save(){
    if(!fresh())return false;
    try{const raw=JSON.stringify(state);localStorage.setItem(key,raw);snapshot=raw;}catch{return false;}
    window.dispatchEvent(new Event('shopchange'));return true;
  }
  const sessionKey='ppl-demo-session';
  let session=null;
  try{
    let id=localStorage.getItem(sessionKey);
    if(!id){id=sessionStorage.getItem(sessionKey);if(accountFor(id)){localStorage.setItem(sessionKey,id);sessionStorage.removeItem(sessionKey);}}
    session=accountFor(id);
  }catch{}
  const getSession=()=>session?{...session,roles:[...session.roles]}:null;
  const hasRole=role=>!!session?.roles.includes(role);
  const isPlayer=()=>hasRole('player');
  const getArtists=()=>artists.map(a=>({...a}));
  function walletState(){
    if(session?.id==='demo-player')return state;
    if(isPlayer()){
      if(!state.wallets||typeof state.wallets!=='object')state.wallets={};
      if(!state.wallets[session.id])state.wallets[session.id]={balance:6767,items:[],equipped:null};
      return state.wallets[session.id];
    }
    return {balance:0,items:[],equipped:null};
  }
  function canSee(o,context='player'){
    if(!o||!hasRole(context))return false;
    if(context==='player')return (o.ownerId||'demo-player')===session.id;
    if(context==='artist')return o.artistId===session.artistId;
    if(context==='admin')return true;
    if(context==='supervisor')return (o.supervisorId||'demo-supervisor')===session.id&&o.ownerId!==session.id&&(!session.artistId||o.artistId!==session.artistId);
    return false;
  }
  const onStaffPage=()=>/(?:^|\/)staff\.html$/.test(location.pathname);
  function login(login,password){
    const account=accountFor(String(login).trim().toLowerCase());
    if(!account||password!=='demo1234')return false;
    session=account;
    try{localStorage.setItem(sessionKey,account.id);sessionStorage.removeItem(sessionKey);}catch{}
    close();
    if(onStaffPage()){ /* Staff page renders access guidance for player-only accounts. */ }
    else if(account.roles.includes('player'))location.hash='orders';
    else location.href='staff.html';
    window.dispatchEvent(new Event('shopchange'));return true;
  }
  function logout(){
    session=null;try{localStorage.removeItem(sessionKey);sessionStorage.removeItem(sessionKey);}catch{}
    close();if(!onStaffPage())location.hash='home';window.dispatchEvent(new Event('shopchange'));
  }
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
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
    const owned=walletState().items.some(i=>i.id===id), work=p.type==='skin'&&!!p.render;
    show(p.name,`<div class="plshop-card"><div class="plshop-visual" data-variant="${variant}"><div class="plshop-stage ${work?'plshop-work-stage':''}" id="plshop-art" data-product="${id}">${work?workImage(p):art(id,angle,variant,model)}</div><div class="plshop-rotate" ${work?'hidden':''}>${btn('‹','rotate','data-dir="-45" aria-label="Повернуть влево"')}<span data-angle aria-live="polite">${angle}°</span>${btn('›','rotate','data-dir="45" aria-label="Повернуть вправо"')}</div>${p.type==='skin'?`<div class="plshop-preview-switch">${btn('Примерить на модели','toggle-preview')}<span data-preview-note aria-live="polite">${work?'Пример работы автора':'Условная модель для примерки'}</span></div>`:''}</div><div class="plshop-details"><p class="plshop-muted">${p.type==='skin'?'Автор · '+esc(p.author)+' · Скин на заказ':esc(p.author)}</p><p>${esc(p.description)}</p><p class="plshop-price">${p.price?(p.currency==='₽'?'<span data-rub-price="'+p.price+'">'+esc(window.pplMoney(p.price))+'</span>':money(p.price)+' '+p.currency):'Бесплатно'}</p>${p.type!=='band'?`<label>Оттенок <select data-field="variant">${shades.map((v,i)=>`<option value="${i}" ${i===Number(variant)?'selected':''}>${v}</option>`).join('')}</select></label>`:''}${p.type==='skin'?`<label>Модель<select data-field="model">${['Classic','Slim'].map(v=>`<option ${v===model?'selected':''}>${v}</option>`).join('')}</select></label>`:''}</div></div><div class="plshop-actions plshop-footer">${p.type==='skin'?btn('Оформить заказ','checkout','',true):owned?btn('В инвентарь','inventory','',true):btn(p.type==='band'?'Получить бесплатно':'Купить за токены','buy','',true)}${btn('Закрыть','close')}</div>${cardInfo(p)}`,{view:'card',id,angle,variant,model,preview:work?'work':'model',briefText:values.briefText||''});
    root.onchange=e=>{
      if(e.target.dataset.field==='variant'){current.variant=Number(e.target.value);current.preview='model';updateArt();}
      if(e.target.dataset.field==='model'){current.model=e.target.value;current.preview='model';updateArt();}
    };
  }
  function ordersMarkup(){
    return '<div class="ppl-orders-list">'+getOrders().map(o=>`<article class="ppl-order-card"><div class="ppl-order-art">${art(o.id,0,o.variant,o.model)}</div><div class="ppl-order-text"><b>${esc(name(o.id))}</b><p>Заказ № ${o.number} · ${esc(o.status)}</p></div><button type="button" class="action" data-order-open="${esc(o.key)}">Открыть</button></article>`).join('')+'</div>';
  }
  function orders(){close();if(location.hash!=='#orders')location.hash='orders';else window.dispatchEvent(new Event('shopchange'));}
  function order(i){openOrder(i);}
  function inventory(message=''){
    if(!isPlayer()){profile();return;}
    show('Инвентарь',(message?`<p class="plshop-muted" role="status">${esc(message)}</p>`:'')+(walletState().items.length?walletState().items.map((it,i)=>`<article class="plshop-row"><div class="plshop-item-art">${art(it.id,0,it.variant,it.model)}</div><div class="plshop-item-label"><b>${esc(name(it.id))}</b><p class="plshop-muted">${walletState().equipped===(it.uid||it.id)?'Надето':'В инвентаре'}${it.uid?.startsWith('order-')?' · Заказ № '+(Number(it.uid.slice(6))+1):''}</p></div><div class="plshop-item-actions">${btn(walletState().equipped===(it.uid||it.id)?'Снять':'Надеть','equip',`data-index="${i}"`)}${product(it.id)?.type==='skin'?btn('PNG','item-download',`data-index="${i}" aria-label="Скачать PNG: ${esc(name(it.id))}"`):''}</div></article>`).join(''):'<p class="plshop-muted">Инвентарь пока пуст.</p>'),{view:'inventory'});
  }
  function downloadPNG(item){
    const url=window.skinPNG?.(item.id,item.variant,item.model);
    if(!url)return false;
    const link=document.createElement('a');link.href=url;link.download=item.id+'-demo.png';link.click();return true;
  }
  function profile(){
    if(!session){
      show('Вход в демо',`<p class="plshop-muted">Используйте тестовый логин. Пароль для всех аккаунтов — demo1234.</p>
        <form class="ppl-review-form" id="ppl-login-form">
          <label>Логин<input name="login" required autocomplete="username"></label>
          <label>Пароль<input name="password" type="password" required autocomplete="current-password"></label>
          <button type="submit" class="plshop-btn plshop-primary">Войти</button><p class="plshop-error" role="status"></p>
        </form><p class="plshop-muted">Игроки — demo-player, demo-player2<br>Скинмейкеры — demo-artist, demo-artist2<br>Супервайзер — demo-supervisor<br>Администратор — demo-admin<br>Маброн — demo-combo<br>Администратор с кабинетом игрока — demo-admin-player</p>`,{view:'login'});
      root.onsubmit=e=>{
        e.preventDefault();const f=e.target;if(f.id!=='ppl-login-form')return;
        if(!login(f.elements.login.value,f.elements.password.value))f.querySelector('[role=status]').textContent='Неверный логин или пароль.';
      };
      return;
    }
    const labels={player:'Игрок',artist:'Скинмейкер',supervisor:'Супервайзер',admin:'Администратор'};
    show('Профиль',`<h3>${esc(session.name)}</h3><p class="plshop-muted">${session.roles.map(r=>labels[r]).join(' · ')} · демонстрационный аккаунт</p>
      ${isPlayer()?`<p>Баланс — ${money(walletState().balance)} токенов</p>`:''}
      <div class="plshop-actions">${isPlayer()?'<a class="plshop-btn plshop-primary" data-role-link href="index.html#orders">Кабинет игрока</a>':''}
      ${session.roles.some(r=>r!=='player')?'<a class="plshop-btn" data-role-link href="staff.html">Рабочая панель</a>':''}
      ${isPlayer()?btn('Инвентарь','inventory'):''}${btn('Выйти','logout')}</div>`,{view:'profile'});
  }
  function wallet(){if(!isPlayer()){profile();return;}show('Баланс',`<p class="plshop-price">${money(walletState().balance)} токенов</p><p class="plshop-muted">Демонстрационный баланс. Реальные платежи отключены.</p>`,{view:'wallet'});}
  function add(id,variant=0,model='Classic',uid=id){if(!walletState().items.some(i=>(i.uid||i.id)===uid))walletState().items.push({id,variant,model,uid});}
  function handle(e){
    if(e.target.closest('[data-role-link]')){close();return;}
    const b=e.target.closest('[data-action]');if(!b)return;
    const a=b.dataset.action, c=current;
    if(a==='logout'){logout();return;}
    if(a==='account-route'){const route=c.route;close();location.hash=route;return;}
    if(a==='close')close();
    else if(a==='info-tab')selectInfo(b.dataset.panel);
    else if(a==='toggle-preview'){c.preview=c.preview==='work'?'model':'work';updateArt();}
    else if(a==='rotate'){c.angle=(c.angle+Number(b.dataset.dir)+360)%360;updateArt();}
    else if(a==='checkout'){close();location.hash='checkout/'+c.id;}
    else if(a==='buy'){if(!isPlayer()){profile();return;}const p=product(c.id);if(!p||walletState().items.some(i=>i.id===p.id)){inventory();return;} if(walletState().balance<p.price){show('Недостаточно токенов','<p>Покупка не выполнена.</p>');return;}if(commit(()=>{walletState().balance-=p.price;add(p.id,c.variant,c.model);return true;}))inventory();else show('Не удалось сохранить покупку','<p>Повторите попытку после обновления страницы.</p>');}
    else if(a==='inventory')inventory();
    else if(a==='orders')orders();
    else if(a==='wallet')wallet();
    else if(a==='order')order(b.dataset.index);
    else if(a==='equip'){const it=walletState().items[Number(b.dataset.index)];if(!it)return;const uid=it.uid||it.id;if(commit(()=>{walletState().equipped=walletState().equipped===uid?null:uid;return true;}))inventory();else show('Не удалось сохранить изменение','<p>Повторите попытку после обновления страницы.</p>');}
    else if(a==='item-download'){
      const it=walletState().items[Number(b.dataset.index)];if(!it)return;
      const match=/^order-(\d+)$/.exec(it.uid||'');
      const legacyIndex=state.orders.findIndex(o=>canSee(o,'player')&&o.id===it.id&&o.status==='Выдан'&&o.legacy);
      const orderKey=match?match[1]:legacyIndex>=0?String(legacyIndex):null;
      const record=orderKey===null?null:orderRecord(orderKey);
      const ok=record?downloadOrder(orderKey):false;
      inventory(ok?(record.legacy?'У старого заказа нет сохранённого файла. Подготовлен демонстрационный PNG.':'PNG подготовлен.'):'PNG доступен только для выданного заказа.');
    }
  }
  // The result is a small PNG data URL. Check its signature and IHDR before use.
  function validURL(value){
    if(typeof value!=='string'||value.length>90000||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(value))return false;
    try{
      const bytes=atob(value.slice(22,66));
      const byte=i=>bytes.charCodeAt(i);
      const uint=i=>byte(i)*16777216+byte(i+1)*65536+byte(i+2)*256+byte(i+3);
      return bytes.slice(0,8)==='\x89PNG\r\n\x1a\n'&&bytes.slice(12,16)==='IHDR'&&uint(16)===64&&[32,64].includes(uint(20));
    }catch{return false;}
  }
  function artistFor(id){return artists.some(a=>a.id===id)?id:['finner','cloudy'].includes(id)?'finner':'gamdav';}
  function supervisorFor(artistId,ownerId){
    return artistId==='finner'&&ownerId!=='demo-combo'?'demo-combo':'demo-supervisor';
  }
  function transition(o,status){
    o.status=status;
    o.timeline=[...(o.timeline||[]),{status,time:new Date().toISOString()}];
  }
  function timeline(o){
    const allowed=['В очереди','В работе','Проверка','Доработка','Предпросмотр','Выдан'];
    return Array.isArray(o.timeline)?o.timeline.filter(t=>t&&allowed.includes(t.status)&&typeof t.time==='string').slice(-100):[];
  }
  function migrateOrder(o){
    if(!o)return o;
    o.supervisorId=['demo-supervisor','demo-combo'].includes(o.supervisorId)&&o.supervisorId!==o.ownerId&&!(o.supervisorId==='demo-combo'&&o.artistId==='mabron')?o.supervisorId:'demo-supervisor';
    o.timeline=timeline(o);
    if(!o.timeline.length)o.timeline=[{status:o.status,time:''}];
    return o;
  }
  function history(value){
    return Array.isArray(value)?value.filter(m=>m&&typeof m.text==='string').slice(-100).map(m=>({text:m.text.slice(0,800),time:typeof m.time==='string'?m.time:''})):[];
  }
  function reviewNote(o,comment){
    const text=String(comment||'').trim().slice(0,800);
    o.supervisorNote=text;
    if(text)o.supervisorHistory=[...history(o.supervisorHistory),{text,time:new Date().toISOString()}].slice(-100);
  }
  function restoreDemo(o){
    const p=product(o.id);
    if(!p||p.type!=='skin')return null;
    return {id:o.id,ownerId:accountFor(o.ownerId)?.roles.includes('player')?o.ownerId:'demo-player',artistId:artistFor(o.artistId||o.id),customer:'Игрок 1',price:p.price,
      supervisorId:o.supervisorId,timeline:timeline(o),variant:0,model:o.model==='Slim'?'Slim':'Classic',brief:String(o.brief||'').slice(0,800),
      status:['Проверка','Предпросмотр'].includes(o.status)&&!validURL(o.result)?'В работе':['В очереди','В работе','Проверка','Доработка','Предпросмотр','Выдан'].includes(o.status)?o.status:'В работе',
      revisions:Math.min(2,Math.max(0,Number(o.revisions)||0)),revisionText:String(o.revisionText||'').slice(0,800),
      pausedStatus:typeof o.pausedStatus==='string'?o.pausedStatus:'',supervisorNote:String(o.supervisorNote||'').slice(0,800),supervisorHistory:history(o.supervisorHistory),result:validURL(o.result)?o.result:'',resultName:String(o.resultName||'').slice(0,120),references:[]};
  }
  function sample(){
    return {id:'gamdav',ownerId:'demo-player',artistId:'gamdav',customer:'Демо-игрок',price:700,variant:0,model:'Classic',
      brief:'Скин персонажа: бирюзовые рукава, рабочий комбинезон и выразительная маска.',
      status:'В работе',revisions:0,references:[],revisionText:'',supervisorNote:'',supervisorHistory:[],result:'',resultName:''};
  }
  if(!state.demo)state.demo=sample();
  [state.demo,...state.orders].forEach(migrateOrder);
  const active=o=>['В работе','Проверка','Доработка','Предпросмотр'].includes(o.status);
  // The example predates new purchases. Each artist has an independent FIFO.
  const ordered=()=>[state.demo,...state.orders].filter(Boolean);
  function normalizeCapacity(){
    const counts={};
    for(const o of ordered()){
      if(!active(o))continue;
      const n=counts[o.artistId]||0;
      if(n>=2){o.pausedStatus=o.status;transition(o,'В очереди');}
      else counts[o.artistId]=n+1;
    }
  }
  function promote(){
    const counts={};
    for(const o of ordered())if(active(o))counts[o.artistId]=(counts[o.artistId]||0)+1;
    for(const o of ordered()){
      if(o.status!=='В очереди'||(counts[o.artistId]||0)>=2)continue;
      transition(o,['В работе','Проверка','Доработка','Предпросмотр'].includes(o.pausedStatus)?o.pausedStatus:'В работе');
      o.pausedStatus='';counts[o.artistId]=(counts[o.artistId]||0)+1;
    }
  }
  normalizeCapacity();promote();
  // Persist the migrated records and the independent example without changing the wallet.
  try{snapshot=JSON.stringify(state);localStorage.setItem(key,snapshot);}catch{snapshot=null;}
  function commit(change){
    if(!fresh())return false;
    const previous=JSON.stringify(state);
    try{
      if(!change())return false;
      promote();
      const raw=JSON.stringify(state);localStorage.setItem(key,raw);snapshot=raw;
    }catch{state=JSON.parse(previous);return false;}
    window.dispatchEvent(new Event('shopchange'));return true;
  }
  function placeSkinOrder(id,model,brief,references){
    const p=product(id);
    if(!isPlayer()||!p||p.type!=='skin'||!['Classic','Slim'].includes(model)||typeof brief!=='string'||!brief.trim()||walletState().balance<p.price)return false;
    const ok=commit(()=>{
      walletState().balance-=p.price;
      state.orders.push({id,ownerId:session.id,artistId:artistFor(id),supervisorId:supervisorFor(artistFor(id),session.id),timeline:[{status:'В очереди',time:new Date().toISOString()}],customer:session.name,price:p.price,variant:0,model,brief:brief.trim().slice(0,800),references:Array.isArray(references)?references:[],status:'В очереди',revisions:0,revisionText:'',supervisorNote:'',supervisorHistory:[],result:'',resultName:''});
      return true;
    });
    if(ok)location.hash='orders';return ok;
  }
  function orderRecord(key){
    const value=String(key);
    if(value==='demo')return state.demo;
    if(!/^(0|[1-9]\d*)$/.test(value))return null;
    const i=Number(value);return Number.isSafeInteger(i)?state.orders[i]||null:null;
  }
  function publicOrder(key,context='player'){
    const value=String(key),o=orderRecord(value);if(!canSee(o,context))return null;
    const references=Array.isArray(o.references)?o.references.filter(r=>r&&typeof r.id==='string'&&typeof r.name==='string').slice(0,5).map(r=>({id:r.id,name:r.name,type:typeof r.type==='string'?r.type:'',size:Number.isFinite(r.size)?r.size:0,storage:r.storage==='idb'?'idb':'local'})):[];
    const waiting=ordered().filter(x=>x.status==='В очереди'&&x.artistId===o.artistId);
    const result={...o,key:value,number:value==='demo'?'ДЕМО':Number(value)+1,references,queuePosition:o.status==='В очереди'?waiting.indexOf(o)+1:0,demo:value==='demo'};
    if(context==='player'&&!['Предпросмотр','Выдан'].includes(o.status)){result.result='';result.resultName='';}
    if(context==='artist'&&o.status==='В очереди'){result.brief='';result.references=[];result.result='';result.resultName='';result.revisionText='';result.supervisorNote='';result.supervisorHistory=[];}
    return result;
  }
  function getOrders(context='player'){return [...state.orders.map((o,i)=>publicOrder(String(i),context)),publicOrder('demo',context)].filter(Boolean);}
  function orderAction(key,action,text=''){
    const o=orderRecord(key);if(!isPlayer()||!canSee(o,'player')||o.status!=='Предпросмотр'||!validURL(o.result)&&!o.legacy)return false;
    if(action==='approve')return commit(()=>{transition(o,'Выдан');if(String(key)!=='demo')add(o.id,o.variant,o.model,'order-'+key);return true;});
    if(action==='revision'&&o.revisions<2&&typeof text==='string'&&text.trim())return commit(()=>{
      o.revisionText=text.trim().slice(0,800);o.revisions++;transition(o,'Доработка');o.result='';o.resultName='';o.supervisorNote='';o.legacy=false;return true;
    });
    return false;
  }
  async function submitResult(key,file,artistId){
    const o=orderRecord(key);
    if(!hasRole('artist')||session.artistId!==artistId||!o||!['В работе','Доработка'].includes(o.status)||o.artistId!==artistId)throw new Error('Заказ недоступен для отправки.');
    if(!file||file.size>65536||file.size<24)throw new Error('Выберите PNG размером до 64 КБ.');
    const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).replace(/^data:[^,]*;base64,/, 'data:image/png;base64,'));reader.onerror=()=>reject(new Error('Не удалось прочитать файл.'));reader.readAsDataURL(file);});
    if(!validURL(data))throw new Error('Нужен PNG размером 64×64 или 64×32.');
    await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>img.naturalWidth===64&&[32,64].includes(img.naturalHeight)?resolve():reject(new Error('Неверный размер PNG.'));img.onerror=()=>reject(new Error('PNG повреждён.'));img.src=data;});
    if(!hasRole('artist')||session.artistId!==artistId||orderRecord(key)!==o||!['В работе','Доработка'].includes(o.status)||o.artistId!==artistId)throw new Error('Состояние заказа изменилось.');
    if(!commit(()=>{o.result=data;o.resultName=String(file.name||'skin.png').slice(0,120);o.legacy=false;transition(o,'Проверка');return true;}))throw new Error('Не удалось сохранить PNG. Хранилище заполнено.');
    return true;
  }
  function staffAction(key,action,payload={}){
    const o=orderRecord(key);if(!o)return false;
    if(action==='assign'&&canSee(o,'admin')&&payload.role==='admin'&&o.status==='В очереди'&&artists.some(a=>a.id===payload.artistId))return commit(()=>{
      o.artistId=payload.artistId;o.supervisorId=supervisorFor(o.artistId,o.ownerId);o.pausedStatus='';return true;
    });
    if(!canSee(o,'supervisor')||payload.role!=='supervisor'||o.status!=='Проверка'||!validURL(o.result))return false;
    if(action==='return'&&typeof payload.comment==='string'&&payload.comment.trim())return commit(()=>{
      reviewNote(o,payload.comment);transition(o,'Доработка');o.result='';o.resultName='';return true;
    });
    if(action==='approve')return commit(()=>{reviewNote(o,payload.comment||'Результат одобрен супервайзером.');transition(o,'Предпросмотр');return true;});
    return false;
  }
  function getMessages(key,channel,context='player'){
    const o=orderRecord(key);
    if(!canSee(o,context)||!['artist','manager'].includes(channel)||context==='supervisor'||context==='artist'&&(channel!=='artist'||o.status==='В очереди')||context==='admin'&&channel!=='manager')return [];
    const k=String(key)+':'+channel, list=state.chats[k];
    if(Array.isArray(list))return list.filter(m=>m&&typeof m.text==='string').slice(-200);
    try{
      const old=JSON.parse(localStorage.getItem('ppl-order-chats-v1')||'{}')[k];
      return Array.isArray(old)?old.filter(m=>m&&typeof m.text==='string').slice(-200).map(m=>({text:m.text.slice(0,2000),time:m.time,actor:m.actor||'player'})):[];
    }catch{return [];}
  }
  function sendOrderMessage(key,channel,text,actor,artistId){
    const o=orderRecord(key);
    if(!canSee(o,actor)||!['player','artist','admin'].includes(actor)||!['artist','manager'].includes(channel)||typeof text!=='string'||!text.trim())return false;
    if(actor==='artist'&&(channel!=='artist'||artistId!==o.artistId||o.status==='В очереди'))return false;
    if(actor==='admin'&&channel!=='manager')return false;
    const k=String(key)+':'+channel, messages=getMessages(key,channel,actor);
    return commit(()=>{state.chats[k]=[...messages,{text:text.trim().slice(0,2000),time:new Date().toISOString(),actor}].slice(-200);return true;});
  }
  function downloadOrder(key){
    const o=orderRecord(key);if(!isPlayer()||!canSee(o,'player')||o.status!=='Выдан')return false;
    const url=validURL(o.result)?o.result:o.legacy?window.skinPNG?.(o.id,o.variant,o.model):null;
    if(!url)return false;
    const link=document.createElement('a');link.href=url;link.download=validURL(o.result)?(o.resultName||'skin.png'):o.id+'-legacy-demo.png';link.click();return true;
  }
  function openOrder(key){
    if(!canSee(orderRecord(key),'player'))return;
    close();location.hash='order/'+encodeURIComponent(String(key));
  }
  window.addEventListener('storage',event=>{
    if(event.key===sessionKey){session=accountFor(event.newValue);close();window.dispatchEvent(new Event('shopchange'));return;}
    if(event.key!==key||!event.newValue)return;
    try{
      const before=JSON.stringify(state);
      refreshFromStorage(event.newValue);
      normalizeCapacity();promote();
      if(before!==JSON.stringify(state))window.dispatchEvent(new Event('shopchange'));
    }catch{}
  });
  window.shop={getSession,hasRole,getArtists,login,logout,getOrders,getOrder:publicOrder,orderAction,staffAction,submitResult,getMessages,sendOrderMessage,downloadOrder,placeSkinOrder,open:(id)=>{const p=product(id);if(p?.type==='skin')location.hash='product/'+id;else card(id);},openOrder,ordersMarkup,inventory,orders,profile,wallet,balance:()=>walletState().balance,count:()=>walletState().items.length,equipped:()=>walletState().items.find(i=>(i.uid||i.id)===walletState().equipped)?.id||'gamdav',close};
})();

