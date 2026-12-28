(() => {
  'use strict';
  const root=document.getElementById('staff-root'), shop=window.shop;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const names={artist:'Скинмейкер',supervisor:'Супервайзер',admin:'Администратор'};
  const filters={
    artist:[['active','Активные'],['queue','Очередь'],['all','Все'],['archive','Архив']],
    supervisor:[['review','На проверке'],['returned','Возвращённые'],['all','Все']],
    admin:[['all','Все'],['queue','Очередь'],['active','Активные'],['working','В работе'],['review','Проверка'],['returned','Доработка'],['preview','Предпросмотр'],['archive','Архив']]
  };
  const draft=new Map();
  let role='',filter='',key='',view='list',channel='artist',artistFilter='',busy=false,notice='';
  const session=()=>shop?.getSession?.();
  function roles(){
    const s=session();return (s?.roles||[s?.role]).filter(r=>Object.hasOwn(names,r)&&(!shop.hasRole||shop.hasRole(r)));
  }
  const artists=()=>shop.getArtists?.()||[{id:'gamdav',name:'Гамдав'},{id:'finner',name:'Финнер'}];
  const artistName=id=>artists().find(a=>a.id===id)?.name||'Не назначен';
  const chip=s=>'<span class="staff-chip" data-status="'+esc(s)+'">'+(window.pplOrderStage?.(s)?.icon||'')+esc(s||'Не задано')+'</span>';
  const field=(label,value)=>'<div class="staff-field"><span>'+esc(label)+'</span><strong>'+esc(value??'Не задано')+'</strong></div>';
  const btn=(label,action,extra='')=>'<button type="button" class="staff-btn" data-action="'+action+'" '+extra+'>'+esc(label)+'</button>';
  function matches(o,f){
    if(f==='queue')return o.status==='В очереди';
    if(f==='working')return o.status==='В работе';
    if(f==='preview')return o.status==='Предпросмотр';
    if(f==='review')return o.status==='Проверка';
    if(f==='returned')return o.status==='Доработка';
    if(f==='archive')return o.status==='Выдан';
    if(f==='active')return ['В работе','Доработка','Проверка','Предпросмотр'].includes(o.status);
    return true;
  }
  function all(){try{return shop.getOrders(role)||[];}catch{return [];}}
  function list(){
    return all().filter(o=>matches(o,filter)&&(!artistFilter||role!=='admin'||o.artistId===artistFilter))
      .sort((a,b)=>a.status==='В очереди'&&b.status==='В очереди'?Number(a.queuePosition||999)-Number(b.queuePosition||999):0);
  }
  function readRoute(){
    const parts=location.hash.slice(1).split('/').map(x=>{try{return decodeURIComponent(x)}catch{return ''}});
    const allowed=roles();
    role=allowed.includes(parts[0])?parts[0]:allowed[0]||'';
    filter=filters[role]?.some(f=>f[0]===parts[2])?parts[2]:filters[role]?.[0][0]||'';
    key=parts[1]||'';view=key?'detail':'list';channel='artist';artistFilter='';
  }
  function route(){
    const defaultFilter=filters[role]?.[0][0];
    const hash=role?'#'+role+(key||filter!==defaultFilter?'/'+encodeURIComponent(key):'')+(filter!==defaultFilter?'/'+filter:''):'';
    if(hash&&location.hash!==hash)history.replaceState(null,'',hash);
  }
  function nav(){
    return '<header class="staff-nav"><div class="staff-brand"><img class="staff-logo" src="ppl-full-logo.svg" alt="PepeLand"> <span class="staff-muted">/ Работа</span></div>'+
      (role?'<nav class="staff-tabs" aria-label="Роль">'+roles().map(r=>'<button type="button" class="staff-tab" data-role="'+r+'" aria-selected="'+(role===r)+'">'+names[r]+'</button>').join('')+'</nav>':'')+
      '<div class="staff-nav-end"><a class="staff-store" href="index.html">Магазин ↗</a>'+
      (session()?'<details class="staff-user"><summary>'+esc(session().name)+' ▾</summary><div class="staff-user-menu">'+btn('Профиль','profile')+btn('Выйти','logout')+'</div></details>':btn('Войти','profile'))+'</div></header>';
  }
  function sidebar(items){
    const load=role==='admin'?'<section class="staff-load"><strong>Загрузка исполнителей</strong>'+artists().map(a=>{
      const orders=all().filter(o=>o.artistId===a.id),active=orders.filter(o=>matches(o,'active')).length,queued=orders.filter(o=>matches(o,'queue')).length;
      return '<div class="staff-field"><span>'+esc(a.name)+'</span><strong>'+active+'/2 · '+queued+' в очереди</strong></div>';
    }).join('')+'</section>':role==='artist'?'<section class="staff-load"><strong>Активных: '+all().filter(o=>matches(o,'active')).length+'/2</strong> · '+all().filter(o=>matches(o,'queue')).length+' в очереди</section>':'';
    return '<aside class="staff-panel staff-sidebar"><header class="staff-side-head"><h2>Заказы · '+items.length+'</h2><div class="staff-filters" aria-label="Фильтры">'+
      filters[role].map(([id,label])=>'<button class="staff-tab" type="button" data-filter="'+id+'" aria-selected="'+(id===filter)+'">'+label+'</button>').join('')+'</div>'+
      (role==='admin'?'<div class="staff-form"><select aria-label="Скинмейкер" data-artist-filter><option value="">Все исполнители</option>'+artists().map(a=>'<option value="'+esc(a.id)+'" '+(artistFilter===a.id?'selected':'')+'>'+esc(a.name)+'</option>').join('')+'</select></div>':'')+
      '</header>'+load+'<div class="staff-order-list">'+(items.length?items.map(o=>'<button type="button" class="staff-order" data-order="'+esc(o.key)+'" aria-current="'+(key===String(o.key))+'"><span class="staff-order-top">№ '+esc(o.number)+(o.queuePosition?' <small>Очередь · '+esc(o.queuePosition)+'</small>':'')+'</span>'+
      (role==='artist'&&o.status==='В очереди'?'':role==='admin'?'<small>'+esc(artistName(o.artistId))+'</small>':'')+'<span>'+chip(o.status)+'</span></button>').join(''):'<p class="staff-empty">Заказов в этом разделе нет.</p>')+'</div></aside>';
  }
  function actions(o){
    if(role==='artist'&&['В работе','Доработка'].includes(o.status))return '<form class="staff-form" data-upload><label>PNG 64×64 или 64×32, до 64 КБ<input type="file" name="file" accept="image/png" required></label><button class="staff-btn primary" type="submit">Отправить на проверку</button></form>';
    if(role==='supervisor'&&o.status==='Проверка')return '<form class="staff-form" data-review><label>Комментарий к проверке<textarea name="comment" maxlength="800" placeholder="Обязателен при возврате"></textarea></label><div class="staff-actions"><button type="submit" class="staff-btn" name="decision" value="return">Вернуть</button><button type="submit" class="staff-btn primary" name="decision" value="approve" '+(!o.result?'disabled':'')+'>Одобрить</button></div></form>';
    if(role==='admin'&&o.status==='В очереди')return '<form class="staff-form" data-assign><label>Исполнитель<select name="artistId">'+artists().map(a=>'<option value="'+esc(a.id)+'" '+(a.id===o.artistId?'selected':'')+'>'+esc(a.name)+'</option>').join('')+'</select></label><button type="submit" class="staff-btn">Назначить</button></form>';
    return '';
  }
  function detail(o){
    if(!o)return '<section class="staff-detail"><div class="staff-panel staff-empty">Выберите заказ из списка.</div></section>';
    if(role==='artist'&&o.status==='В очереди')return '<section class="staff-detail"><header class="staff-detail-head"><h1>Заказ № '+esc(o.number)+'</h1></header><section class="staff-panel staff-card"><h2>Очередь</h2>'+field('Позиция',o.queuePosition||'Не задано')+'<p class="staff-muted">Детали появятся, когда заказ перейдёт в работу.</p></section></section>';
    const p=(window.products||[]).find(p=>p.id===o.id);
    return '<section class="staff-detail"><header class="staff-detail-head"><h1>Заказ № '+esc(o.number)+'</h1>'+chip(o.status)+'</header>'+
      '<div class="staff-cards"><section class="staff-panel staff-card"><h2>Информация</h2>'+field('Товар',p?.name||o.id)+field('Игрок',o.customer)+field('Исполнитель',artistName(o.artistId))+field('Супервайзер',o.supervisorId||'Не задано')+'</section>'+
      '<section class="staff-panel staff-card"><h2>Параметры</h2>'+field('Модель',o.model==='Slim'?'Тонкие руки':'Классические руки')+field('Срок',o.deadline||'Не задано')+field('Выплата',o.payout??'Не задано')+field('Стоимость',o.price==null?'Не задано':String(o.price)+' токенов')+field('Правки',Math.min(2,Math.max(0,Number(o.revisions)||0))+' / 2')+'</section></div>'+
      '<section class="staff-panel staff-card" data-brief><h2>Техническое задание</h2><p class="staff-brief">'+esc(o.brief||'Не задано')+'</p>'+
      (o.revisionText?'<h3>Запрос правки</h3><p class="staff-brief">'+esc(o.revisionText)+'</p>':'')+'</section>'+
      '<section class="staff-panel staff-card staff-result"><h2>Результат</h2>'+
      (/^data:image\/png;base64,/.test(o.result||'')?'<img src="'+esc(o.result)+'" alt="Промежуточный PNG"><div class="staff-result-host" data-preview></div>':'<p class="staff-muted">PNG пока не загружен.</p>')+
      actions(o)+'</section>'+
      '<section class="staff-panel staff-card"><h2>История</h2>'+
      (Array.isArray(o.timeline)&&o.timeline.length?o.timeline.map(t=>field(t.status,format(t.time)) ).join(''):'<p class="staff-muted">История пока недоступна.</p>')+
      (Array.isArray(o.supervisorHistory)?o.supervisorHistory.map(h=>'<p class="staff-brief">'+esc(typeof h==='string'?h:(format(h.time)+' · '+(h.text||h.comment||h.note||'')))+'</p>').join(''):'')+'</section></section>';
  }
  function format(t){const d=new Date(t);return t&&!Number.isNaN(d.getTime())?d.toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'Не задано';}
  function chat(o){
    if(!o||role==='supervisor'||role==='artist'&&o.status==='В очереди')return '<section class="staff-panel staff-chat"><header class="staff-chat-head"><h2>Чат</h2></header><p class="staff-empty">Переписка недоступна в этом разделе.</p></section>';
    const c=role==='admin'?'manager':'artist';
    const messages=shop.getMessages(o.key,c,role)||[];
    return '<section class="staff-panel staff-chat"><header class="staff-chat-head"><h2>'+((c==='manager'?'Чат менеджера с игроком':'Чат с игроком'))+'</h2><span class="staff-muted">Заказ № '+esc(o.number)+'</span></header>'+
      '<div class="staff-chat-log" role="log" aria-live="polite">'+(messages.length?messages.map(m=>'<article class="staff-bubble '+(m.actor===role?'own':'')+'"><p>'+esc(m.text)+'</p><small>'+esc(m.actor===role?'Вы':m.actor==='player'?'Игрок':names[m.actor]||'Участник')+' · '+esc(format(m.time))+'</small></article>').join(''):'<p class="staff-muted">Сообщений пока нет.</p>')+'</div>'+
      '<form class="staff-compose" data-chat><textarea name="message" maxlength="2000" rows="2" placeholder="Написать сообщение…" aria-label="Сообщение" required>'+esc(draft.get(role+':'+o.key)||'')+'</textarea><button type="submit" class="staff-btn primary">Отправить</button></form></section>';
  }
  function render(){
    const allowed=roles();
    if(!allowed.includes(role)){role=allowed[0]||'';filter=filters[role]?.[0][0]||'';key='';view='list';}
    if(!role){root.innerHTML=nav()+'<section class="staff-panel staff-empty"><h1>Рабочее пространство</h1><p>Для доступа нужна учётная запись сотрудника.</p>'+(!session()?btn('Войти','profile'):btn('Выйти и сменить аккаунт','logout'))+'</section>';return;}
    if(key){
      const selected=shop.getOrder(key,role);
      if(!selected){key='';view='list';}
      else if(!matches(selected,filter)){
        const compatible=filters[role].find(([f])=>f!=='all'&&matches(selected,f));
        filter=compatible?.[0]||'all';
      }
    }
    const items=list();
    const o=key?(shop.getOrder(key,role)||null):null;
    route();
    root.innerHTML=nav()+'<p class="staff-demo-note">Демо · Данные и переписка хранятся в этом браузере.</p><main class="staff-work" data-view="'+view+'"><nav class="staff-mobile" aria-label="Раздел заказа">'+
      [['list','Список'],['detail','Детали'],['chat','Чат']].map(([v,l])=>'<button type="button" class="staff-tab" data-view="'+v+'" aria-selected="'+(view===v)+'" '+(v!=='list'&&!o?'disabled':'')+'>'+l+'</button>').join('')+'</nav>'+
      sidebar(items)+detail(o)+chat(o)+'</main>';
    if(notice){const el=document.createElement('p');el.className='staff-error';el.setAttribute('role','status');el.textContent=notice;root.querySelector('.staff-detail')?.prepend(el);notice='';}
    if(o&&!(role==='artist'&&o.status==='В очереди')){
      if(o.references?.length)window.showOrderReferences?.(root.querySelector('[data-brief]'),o.references);
      const host=root.querySelector('[data-preview]');if(host)window.mountOrderSkinPreview?.(host,o);
    }
    const log=root.querySelector('.staff-chat-log');if(log)log.scrollTop=log.scrollHeight;
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if(d.action==='profile'){shop.profile();return;}
    if(d.action==='logout'){shop.logout();history.replaceState(null,'',location.pathname);readRoute();render();return;}
    if(d.role&&roles().includes(d.role)){role=d.role;filter=filters[role][0][0];if(key&&!shop.getOrder(key,role)){key='';view='list';}artistFilter='';render();}
    else if(d.filter){filter=d.filter;key='';view='list';render();}
    else if(d.order!==undefined){key=d.order;view='detail';render();}
    else if(d.view){view=d.view;render();}
  });
  root.addEventListener('change',e=>{if(e.target.matches('[data-artist-filter]')){artistFilter=e.target.value;key='';view='list';render();}});
  root.addEventListener('input',e=>{if(e.target.name==='message')draft.set(role+':'+key,e.target.value);});
  root.addEventListener('submit',async e=>{
    e.preventDefault();const form=e.target;if(busy||!key)return;
    const data=new FormData(form),currentKey=key,currentRole=role;
    try{
      if(form.matches('[data-chat]')){
        const text=String(data.get('message')||'').trim();if(!text)return;
        if(!shop.sendOrderMessage(key,role==='admin'?'manager':'artist',text,role,session()?.artistId))throw Error('Не удалось сохранить сообщение.');
        draft.delete(role+':'+key);render();return;
      }
      busy=true;
      if(form.matches('[data-upload]')){
        const file=data.get('file');if(!file?.size)throw Error('Выберите PNG.');
        if(await shop.submitResult(key,file,session()?.artistId)===false)throw Error('Не удалось отправить PNG на проверку.');
        notice='PNG отправлен на проверку.';
      }else if(form.matches('[data-review]')){
        const decision=e.submitter?.value,comment=String(data.get('comment')||'').trim();
        if(!decision)return;
        if(decision==='return'&&!comment)throw Error('Укажите причину возврата.');
        if(!shop.staffAction(key,decision,{role,comment}))throw Error('Не удалось изменить заказ.');
        notice=decision==='return'?'Заказ возвращён на доработку.':'Результат одобрен для предпросмотра.';
      }else if(form.matches('[data-assign]')){
        if(!shop.staffAction(key,'assign',{role,artistId:data.get('artistId')}))throw Error('Не удалось назначить исполнителя.');
        notice='Исполнитель назначен.';
      }
      render();
    }catch(err){
      if(currentKey===key&&currentRole===role){
        const p=document.createElement('p');p.className='staff-error';p.setAttribute('role','alert');p.textContent=err.message||'Ошибка';form.append(p);
      }
    }finally{busy=false;}
  });
  window.addEventListener('hashchange',()=>{readRoute();render();});
  window.addEventListener('shopchange',()=>{if(!busy){if(!role&&roles().length)readRoute();render();}});
  readRoute();render();
})();
