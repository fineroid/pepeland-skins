(() => {
  'use strict';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const route=key=>'#artist/'+encodeURIComponent(String(key));
  const active=o=>['В работе','Проверка','Доработка','Предпросмотр'].includes(o.status);
  const field=(label,value)=>'<div class="od-field"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>';
  function stage(o){
    const s=window.pplOrderStage?.(o.status)||{label:o.status,icon:''};
    return '<div class="od-current-stage">'+s.icon+'<strong>'+esc(s.label)+'</strong></div>';
  }
  function orderCard(o){
    return '<article class="od-panel"><div class="od-card-head"><h2>Заказ № '+esc(o.number)+'</h2></div>'+stage(o)+
      '<div class="od-actions artist-actions"><a class="od-secondary" href="'+route(o.key)+'">Открыть заказ</a></div></article>';
  }
  function clock(t){
    const d=new Date(t);
    return Number.isNaN(d.getTime())?'':d.toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  }
  function chat(o){
    const messages=window.shop.getMessages(o.key,'artist')||[];
    return '<section class="od-panel od-chat artist-chat" aria-label="Чат с покупателем">'+
      '<header class="od-chat-head"><div class="od-chat-person"><div class="od-chat-icon" aria-hidden="true">Ч</div><div><h2>Чат с покупателем</h2><p>'+esc(o.customer||'Покупатель')+'</p></div></div></header>'+
      '<div class="od-messages" role="log" aria-live="polite">'+(messages.length?messages.map(m=>
        '<article class="od-bubble '+(m.actor==='artist'?'':'od-bubble-incoming')+'"><p>'+esc(m.text)+'</p><span>'+
        esc(({artist:'Скинмейкер',player:'Покупатель',admin:'Менеджер'})[m.actor]||'Участник')+' · '+esc(clock(m.time))+'</span></article>'
      ).join(''):'<p class="od-chat-info">Сообщений пока нет.</p>')+'</div>'+
      '<form class="od-composer" data-artist-chat><label class="od-visually-hidden" for="artist-message">Сообщение покупателю</label><textarea id="artist-message" name="message" rows="2" maxlength="2000" placeholder="Написать сообщение…" required></textarea><button class="od-primary" type="submit">Отправить</button><p class="od-composer-note" role="status">Переписка хранится в этом браузере.</p></form></section>';
  }
  function detail(o){
    const p=(window.products||[]).find(p=>p.id===o.id);
    const canSubmit=['В работе','Доработка'].includes(o.status);
    return '<div class="od-workspace"><div class="od-details">'+
      '<section class="od-panel"><h2>Заказ № '+esc(o.number)+'</h2>'+stage(o)+
      field('Покупатель',o.customer||'Покупатель')+field('Товар',p?.name||o.id)+
      field('Стоимость',o.price!=null?String(o.price)+' '+(p?.currency||'токенов'):'Не указана')+
      field('Модель рук',o.model==='Slim'?'Тонкие руки':'Классические руки')+
      field('Правки',Math.max(0,Number(o.revisions)||0)+' из 2')+'</section>'+
      '<section class="od-panel od-brief artist-brief"><h2>Техническое задание</h2><p class="od-brief-text">'+esc(o.brief||'Описание не указано.')+'</p>'+
      (o.revisionText?'<h3>Последняя правка покупателя</h3><p class="od-brief-text">'+esc(o.revisionText)+'</p>':'')+
      (Array.isArray(o.supervisorHistory)&&o.supervisorHistory.length?'<h3>Комментарии супервайзера</h3>'+o.supervisorHistory.filter(n=>n&&typeof n.text==='string').map(n=>'<p class="od-brief-text">'+esc(n.text)+'</p><p class="od-muted">'+esc(clock(n.time))+'</p>').join(''):(o.supervisorNote?'<h3>Комментарий супервайзера</h3><p class="od-brief-text">'+esc(o.supervisorNote)+'</p>':''))+'</section>'+
      '<section class="od-panel"><h2>Результат</h2>'+
      (typeof o.result==='string'&&/^data:image\/png[;,]/i.test(o.result)?'<div class="od-preview-art"><img alt="Последний загруженный скин" src="'+esc(o.result)+'"></div><p class="od-muted">'+esc(o.resultName||'PNG')+'</p>':'<p class="od-muted">PNG пока не загружен.</p>')+
      (canSubmit?'<form class="od-revision-form" data-artist-upload><label for="artist-png">Файл скина PNG</label><input id="artist-png" type="file" name="png" accept="image/png,.png" required><button class="od-primary" type="submit">Отправить на проверку</button><p class="od-error" role="status"></p></form>':'<p class="od-muted">Отправка доступна на этапах работы и доработки.</p>')+
      '</section></div>'+chat(o)+'</div>';
  }
  window.showArtistPanel=function(main,orderKey){
    const session=window.shop?.getSession?.();
    if(!session||session.role!=='artist'){main.innerHTML='<section class="skin-flow od-page"><p>Войдите в профиль скинмейкера.</p><a class="od-secondary" href="#home">На главную</a></section>';return;}
    const id=session.artistId, orders=(window.shop?.getOrders?.()||[]).filter(o=>o.artistId===id);
    const working=orders.filter(active);
    const queued=orders.filter(o=>o.status==='В очереди').sort((a,b)=>Number(a.queuePosition)-Number(b.queuePosition));
    const requested=orderKey!=null&&orderKey!=='';
    const order=requested?working.find(o=>String(o.key)===String(orderKey)):null;
    main.innerHTML='<section class="skin-flow od-page artist-page"><div class="od-page-navigation">'+
      '<a class="flow-back" href="'+(requested?'#artist':'#home')+'">← '+(requested?'Панель скинмейкера':'На главную')+'</a>'+
      '<header class="od-page-head"><h1>Панель скинмейкера</h1></header></div>'+
      '<p class="od-muted artist-demo">Демо — данные остаются в этом браузере</p>'+
      '<section class="od-panel artist-selector"><div><strong>'+esc(session.name)+'</strong><p class="od-muted">Скинмейкер</p></div><button class="od-secondary" type="button" data-artist-logout>Выйти из профиля</button></section>'+
      (requested?(order?detail(order):'<section class="od-panel"><h2>Заказ недоступен</h2><p>Заказ не находится в работе у выбранного скинмейкера.</p><a class="od-secondary" href="#artist">К панели</a></section>'):
      '<section class="od-panel artist-list"><h2>Активные заказы · '+working.length+' из 2</h2>'+
      (working.length?working.map(orderCard).join(''):'<p class="od-muted">Активных заказов нет.</p>')+'</section>'+
      '<section class="od-panel artist-list"><h2>Очередь</h2>'+
      (queued.length?queued.map(o=>'<div class="od-field"><span>Заказ № '+esc(o.number)+'</span><strong>Позиция '+esc(o.queuePosition)+'</strong></div>').join(''):'<p class="od-muted">Очередь пуста.</p>')+'</section>')+'</section>';
    const root=main.querySelector('.artist-page');
    root.querySelector('[data-artist-logout]').addEventListener('click',()=>{
      window.shop.logout();location.hash='home';
    });
    if(!order)return;
    if(Array.isArray(order.references)&&order.references.length)window.showOrderReferences?.(root.querySelector('.artist-brief'),order.references);
    const log=root.querySelector('.od-messages');
    if(log)log.scrollTop=log.scrollHeight;
    root.querySelector('[data-artist-chat]')?.addEventListener('submit',e=>{
      e.preventDefault();
      const form=e.currentTarget, text=form.elements.message.value.trim();
      if(!text)return;
      if(!window.shop.sendOrderMessage(order.key,'artist',text,'artist',id)){
        form.querySelector('[role=status]').textContent='Не удалось сохранить сообщение.';return;
      }
      if(root.isConnected){form.elements.message.value='';window.showArtistPanel(main,order.key);}
    });
    root.querySelector('[data-artist-upload]')?.addEventListener('submit',async e=>{
      e.preventDefault();
      const form=e.currentTarget, file=form.elements.png.files[0], error=form.querySelector('[role=status]'), button=form.querySelector('button');
      if(!file)return;
      button.disabled=true;error.textContent='';
      try{
        const signature=new Uint8Array(await file.slice(0,8).arrayBuffer());
        if(signature.length!==8||![137,80,78,71,13,10,26,10].every((v,i)=>signature[i]===v))throw new Error('Выберите корректный файл PNG.');
        const ok=await window.shop.submitResult(order.key,file,id);
        if(!ok)throw new Error('Не удалось отправить PNG на проверку.');
        if(root.isConnected)window.showArtistPanel(main,order.key);
      }catch(err){error.textContent=err?.message||'Не удалось отправить PNG.';}
      finally{button.disabled=false;}
    });
  };
})();
