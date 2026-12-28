(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const CHAT_KEY = 'ppl-order-chats-v1';
  const draftKey = key => CHAT_KEY + ':draft:' + key;
  const artistName = order => (window.products||[]).find(p=>p.id===order.artistId)?.author || 'Скинмейкер';
  const indexFor = status => status === 'Выдан' ? 2 : status === 'Предпросмотр' ? 1 : 0;
  const routeFor = order => '#order/' + encodeURIComponent(order.key);
  const titleFor = order => 'Заказ № ' + order.number;
  const channelKey = (order, manager) => String(order.key) + ':' + (manager ? 'manager' : 'artist');
  function readChats() {
    try {
      const data = JSON.parse(localStorage.getItem(CHAT_KEY) || '{}');
      if (data && typeof data === 'object' && !Array.isArray(data)) return data;
    } catch {}
    return {};
  }
  function messagesFor(chats, key) {
    return Array.isArray(chats[key]) ? chats[key].filter(m => m && typeof m.text === 'string').slice(-200).map(m => ({
      text:m.text.slice(0,2000), time:typeof m.time === 'string' ? m.time : ''
    })) : [];
  }
  function clock(time) {
    const d = new Date(time);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('ru-RU',{day:'numeric', month:'short',hour:'2-digit',minute:'2-digit'});
  }
  function chatMarkup(order, manager) {
    return '<section class="od-panel od-chat" aria-label="'+ (manager?'Чат с менеджером':'Чат со скинмейкером') +'">'+
      '<header class="od-chat-head"><div class="od-chat-person"><div class="od-chat-icon" aria-hidden="true">'+
      (manager?'М':esc(artistName(order).slice(0,1)))+'</div><div><h2>'+(manager?'Чат с менеджером':esc(artistName(order)))+'</h2>'+
      '<p>'+(manager?'Демонстрационная переписка':'Скинмейкер · демочат')+'</p></div></div>'+
      (manager?'':'<a class="od-secondary" href="'+routeFor(order)+'/manager">Связаться с менеджером</a>')+
      '</header><div class="od-messages" role="log" aria-live="polite" aria-relevant="additions text" aria-label="Сообщения"></div>'+
      '<form class="od-composer"><label class="od-visually-hidden" for="od-message">Сообщение</label>'+
      '<textarea id="od-message" name="message" rows="2" maxlength="2000" placeholder="Написать сообщение…" required></textarea>'+
      '<button class="od-primary" type="submit">Отправить</button><p class="od-composer-note" role="status">Сообщения хранятся на этом устройстве и никому не отправляются.</p></form></section>';
  }
  function bindChat(root, order, manager) {
    const key=channelKey(order, manager), log=root.querySelector('.od-messages'), form=root.querySelector('.od-composer'), status=form.querySelector('[role=status]');
    function renderMessages(items) {
      log.replaceChildren();
      const intro = document.createElement('p');
      intro.className='od-chat-info';
      intro.textContent=manager?'Здесь можно описать вопрос по заказу для менеджера. Это отдельная демонстрационная переписка.':'Здесь можно уточнять детали скина и обсуждать правки. Это демонстрационная переписка.';
      log.append(intro);
      if(order.demo){
        const examples=manager?['Привет! Здесь можно обсудить вопросы по заказу и условиям.']:['Привет! Здесь можно будет обсудить твоё ТЗ.','Если есть важная деталь образа, можешь добавить её в чат.'];
        for(const example of examples){
          const bubble=document.createElement('article');
          bubble.className='od-bubble od-bubble-incoming';
          const message=document.createElement('p');message.textContent=example;
          const meta=document.createElement('span');meta.textContent=(manager?'Менеджер':artistName(order))+' · пример сообщения';
          bubble.append(message,meta);log.append(bubble);
        }
      }
      for(const item of items) {
        const bubble = document.createElement('article');
        bubble.className='od-bubble';
        const text=document.createElement('p');text.textContent=item.text;
        const meta=document.createElement('span');meta.textContent=[item.actor==='artist'?artistName(order):item.actor==='admin'?'Менеджер':'Вы',clock(item.time)].filter(Boolean).join(' · ');
        bubble.append(text,meta);log.append(bubble);
      }
      log.scrollTop=log.scrollHeight;
    }
    renderMessages(window.shop.getMessages(order.key,manager?'manager':'artist'));
    const field=form.elements.message;
    try{field.value=(localStorage.getItem(draftKey(key))||'').slice(0,2000);}catch{}
    field.addEventListener('input',()=>{try{localStorage.setItem(draftKey(key),field.value);}catch{}});
    form.addEventListener('submit',e=>{
      e.preventDefault();
      const field=form.elements.message, text=field.value.trim();
      if(!text)return;
      if(!window.shop.sendOrderMessage(order.key,manager?'manager':'artist',text,'player')){
        status.textContent='Не удалось сохранить сообщение. Ваш текст остался в поле.';return;
      }
      const items=window.shop.getMessages(order.key,manager?'manager':'artist');
      field.value='';
      try{localStorage.removeItem(draftKey(key));}catch{}
      status.textContent='Сохранено только на этом устройстве.';
      renderMessages(items.slice(-200));
      field.focus();
    });
  }
  function currentStatus(order) {
    const stage=window.pplOrderStage(order.status);
    return '<div class="od-current-stage" aria-label="Текущий этап: '+esc(stage.label)+'">'+stage.icon+'<strong>'+esc(stage.label)+'</strong></div>';
  }
  function actions(order) {
    const active=indexFor(order.status), remaining=Math.max(0,2-(Number(order.revisions)||0));
    if(active===2)return (order.result?'<div class="od-preview-art"><img src="'+esc(order.result)+'" alt="Выданный PNG скина" style="image-rendering:pixelated;max-width:100%;width:320px"></div>':'')+(order.legacy?'<p>У старого заказа нет сохранённого файла. Доступен демонстрационный PNG.</p>':'')+(order.result?'<a class="od-primary" href="'+esc(order.result)+'" download="'+esc(order.resultName||'skin.png')+'">Скачать PNG</a>':'<button type="button" class="od-primary" data-order-action="download">Скачать PNG</button>');
    if(order.status!=='Предпросмотр'||!order.result)return '<p>Предпросмотр появится после проверки результата.</p>';
    return '<div class="od-preview-art"><img src="'+esc(order.result)+'" alt="PNG скина после проверки" style="image-rendering:pixelated;max-width:100%;width:320px"></div><div class="od-actions"><button type="button" class="od-primary" data-order-action="approve">Одобрить и получить PNG</button>'+
      (remaining?'<button type="button" class="od-secondary" data-order-action="revision">Запросить правку</button>':'<small>Лимит правок исчерпан</small>')+
      '</div>'+(remaining?'<form class="od-revision-form" hidden><label for="od-revision">Что исправить по ТЗ?</label><textarea id="od-revision" name="revision" maxlength="800" required rows="3"></textarea><div class="od-actions"><button class="od-primary" type="submit">Отправить запрос</button><button type="button" class="od-secondary" data-order-action="cancel-revision">Отмена</button></div></form>':'');
  }
  const glyphs={
    box:'<path d="m3 7 9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    sliders:'<path d="M4 7h16 M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>'
  };
  function glyph(name){
    return '<svg class="od-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyphs[name]+'</svg>';
  }
  function cardHead(icon,title){
    return '<header class="od-card-head"><span class="od-card-icon">'+glyph(icon)+'</span><h2>'+title+'</h2></header>';
  }
  function priceFor(p){
    if(p?.price===null || p?.price===undefined || p.price==='')return 'Не указана';
    return String(p.price)+(p.currency?' '+String(p.currency):'');
  }
  function summary(order,p,manager=false){
    const preview=order.status==='Предпросмотр';
    const actionPanel=manager||preview?'':'<div class="od-action-panel">'+actions(order)+'<p class="od-error" role="status"></p></div>';
    return '<div class="od-cards"><section class="od-panel od-product">'+cardHead('box','Товар')+
      '<div class="od-product-body"><div class="od-tile">'+(p?.render ? '<img src="'+esc(p.render)+'" alt="" class="od-product-render">' : '<div class="od-card-fallback">Скин</div>')+'</div>'+
      '<div class="od-summary-text"><h3>'+esc(p?.name||'Скин на заказ')+'</h3></div></div>'+
      '<div class="od-field od-price"><span>Стоимость</span><strong>'+esc(priceFor(p))+'</strong></div></section>'+
      '<section class="od-panel od-tracking">'+cardHead('clock','Статус заказа')+currentStatus(order)+(order.queuePosition?'<p>Место в очереди · '+esc(order.queuePosition)+'</p>':'')+(preview?'':actionPanel)+'</section>'+
      '<section class="od-panel od-parameters">'+cardHead('sliders','Параметры')+
      '<div class="od-field"><span>Модель рук</span><strong>'+(order.model==='Slim'?'Тонкие руки':'Классические руки')+'</strong></div>'+
      '<div class="od-field"><span>Правки</span><strong>'+Math.max(0,Math.min(2,Number(order.revisions)||0))+' из 2</strong></div></section></div>'+
      (preview&&!manager?'<section class="od-panel od-action-panel" aria-label="Действия с заказом">'+actions(order)+'<p class="od-error" role="status"></p></section>':'');
  }
  function orderMarkup(order) {
    return '<section class="od-panel od-brief"><h2>Техническое задание</h2><p class="od-brief-text">'+esc(order.brief||'Описание не указано.')+'</p>'+(order.revisionText?'<h3>Последняя правка</h3><p class="od-brief-text">'+esc(order.revisionText)+'</p>':'')+'</section>';
  }
  window.showOrderDetail=function(main,order,manager=false) {
    if(!main||!order)return;
    const product=(window.products||[]).find(p=>p.id===order.id);
    main.innerHTML='<section class="skin-flow od-page" aria-label="'+esc(titleFor(order))+'">'+
      '<div class="od-page-navigation"><a class="flow-back" href="'+(manager?routeFor(order):'#orders')+'">← '+(manager?'Назад к заказу':'Все заказы')+'</a>'+
      '<header class="od-page-head"><div><h1>'+esc(titleFor(order))+(manager?' · Менеджер':'')+'</h1></div></header></div>'+
      '<p class="ppl-orders-demo-note">Демо — данные остаются в этом браузере</p>' +
      (manager?'<div class="od-workspace"><div class="od-details">'+summary(order,product,true)+'</div>'+chatMarkup(order,true)+'</div>':
        '<div class="od-workspace"><div class="od-details">'+summary(order,product)+orderMarkup(order)+'</div>'+chatMarkup(order,false)+'</div>')+'</section>';
    const root=main.querySelector('.od-page');
    if(!manager && Array.isArray(order.references) && order.references.length)window.showOrderReferences?.(root.querySelector('.od-brief'),order.references);
    bindChat(root,order,manager);
    if(manager)return;
    const track=root.querySelector('.od-action-panel')||root.querySelector('.od-tracking .od-action-panel'), revision=track?.querySelector('.od-revision-form'), status=track?.querySelector('.od-error');
    if(!track)return;
    function act(action,text='') {
      if(!window.shop?.orderAction?.(String(order.key),action,text)){
        status.textContent='Не удалось изменить заказ.';return;
      }
      if(root.isConnected)window.showOrderDetail(main,window.shop.getOrder(order.key),false);
    }
    track.addEventListener('click',event=>{
      const action=event.target.closest('[data-order-action]')?.dataset.orderAction;
      if(action==='download'){
        if(!window.shop?.downloadOrder?.(String(order.key)))status.textContent='Не удалось подготовить PNG.';
      } else if(action==='revision'&&revision){
        revision.hidden=false;revision.elements.revision.focus();
      } else if(action==='cancel-revision'&&revision){
        revision.hidden=true;track.querySelector('[data-order-action=revision]')?.focus();
      } else if(action==='approve'||action==='preview')act(action);
    });
    revision?.addEventListener('submit',event=>{
      event.preventDefault();
      const value=revision.elements.revision.value.trim();
      if(!value)return;
      act('revision',value);
    });
  };
})();

