(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const statuses=['В очереди','В работе','Проверка','Доработка','Предпросмотр','Выдан'];
  let artistFilter='',statusFilter='';
  const artists=()=> (window.products||[]).filter(p=>p.type==='skin');
  const demoArtists=()=>artists().filter(a=>['gamdav','finner'].includes(a.id));
  const artistName=id=>artists().find(p=>p.id===id)?.author||'Скинмейкер';
  const orders=()=>window.shop?.getOrders?.()||[];
  const active=o=>['В работе','Проверка','Доработка','Предпросмотр'].includes(o.status);
  const load=(id,all)=>all.filter(o=>o.artistId===id&&active(o)).length;
  const route=key=>'#admin/'+encodeURIComponent(String(key));
  const stage=status=>window.pplOrderStage?.(status)||{label:status,icon:''};
  const badge=status=>{const s=stage(status);return '<span class="ap-stage">'+s.icon+'<span>'+esc(status)+'</span></span>';};
  const queue=o=>o.status==='В очереди'&&o.queuePosition?'№ '+esc(o.queuePosition):'—';
  const options=(values,current)=>values.map(([id,label])=>'<option value="'+esc(id)+'"'+(String(id)===String(current)?' selected':'')+'>'+esc(label)+'</option>').join('');
  const session=()=>window.shop?.getSession?.()||null;
  const banner=()=>{const account=session();return '<p class="ap-demo">Демо — данные остаются в этом браузере</p>'+(account?'<p class="ap-account">'+esc(account.name)+' · '+esc(({admin:'Администратор',supervisor:'Проверяющий'}[account.role]||account.role))+'</p>':'');};
  const nav='<div class="od-page-navigation"><a class="flow-back" href="#home">← На главную</a><button type="button" class="od-secondary" data-shop="profile">Профиль</button></div>';
  function field(label,value){return '<div class="od-field"><span>'+esc(label)+'</span><strong>'+esc(value||'—')+'</strong></div>';}
  function list(root){
    const all=orders();
    root.innerHTML=nav+'<header class="od-page-head"><div><h1>Панель администратора</h1></div></header>'+banner()+
      '<section class="od-panel"><h2>Загрузка скинмейкеров</h2><div class="ap-load">'+demoArtists().map(a=>{
        const n=load(a.id,all);
        return '<div class="ap-load-item"><strong>'+esc(a.author)+'</strong><span>'+n+' / 2 в работе</span><meter min="0" max="2" value="'+Math.min(n,2)+'" aria-label="Загрузка '+esc(a.author)+'">'+n+'/2</meter></div>';
      }).join('')+'</div></section>'+
      '<section class="od-panel ap-list"><h2>Все заказы</h2><div class="ap-filters"><label>Скинмейкер<select name="artist">'+options([['','Все скинмейкеры'],...demoArtists().map(a=>[a.id,a.author])],artistFilter)+'</select></label>'+
      '<label>Статус<select name="status">'+options([['','Все статусы'],...statuses.map(s=>[s,s])],statusFilter)+'</select></label></div><div class="ap-results"></div></section>';
    function renderRows(){
      const filtered=all.filter(o=>(!artistFilter||o.artistId===artistFilter)&&(!statusFilter||o.status===statusFilter));
      root.querySelector('.ap-results').innerHTML=filtered.length?'<div class="ap-table-wrap"><table class="ap-table"><thead><tr><th>Заказ</th><th>Игрок</th><th>Скинмейкер</th><th>Статус</th><th>Очередь FIFO</th></tr></thead><tbody>'+
        filtered.map(o=>'<tr><td><a href="'+route(o.key)+'">№ '+esc(o.number)+'</a></td><td>'+esc(o.customer)+'</td><td>'+esc(artistName(o.artistId))+'</td><td>'+badge(o.status)+'</td><td>'+queue(o)+'</td></tr>').join('')+'</tbody></table></div>':'<p class="od-muted">Заказов по выбранным фильтрам нет.</p>';
    }
    root.querySelector('[name=artist]').addEventListener('change',e=>{artistFilter=e.target.value;renderRows();});
    root.querySelector('[name=status]').addEventListener('change',e=>{statusFilter=e.target.value;renderRows();});
    renderRows();
  }
  function history(o){
    const entries=Array.isArray(o.supervisorHistory)?o.supervisorHistory.filter(h=>h&&typeof h.text==='string'&&h.text.trim()):[];
    if(!entries.length&&o.supervisorNote)entries.push({text:o.supervisorNote});
    if(!entries.length)return '';
    return '<h3>История замечаний супервайзера</h3>'+entries.map(h=>{
      const date=new Date(h.time);
      return '<p class="od-brief-text">'+esc(h.text)+'</p>'+(!Number.isNaN(date.getTime())?'<small class="od-muted">'+esc(date.toLocaleString('ru-RU'))+'</small>':'');
    }).join('');
  }
  function detail(root,o,supervisor=false){
    const all=orders(), product=(window.products||[]).find(p=>p.id===o.id);
    const png=typeof o.result==='string'&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(o.result)?o.result:'';
    const review=supervisor&&o.status==='Проверка';
    if(supervisor)root.classList.add('ap-supervisor');
    const others=demoArtists().filter(a=>a.id!==o.artistId);
    root.innerHTML='<div class="od-page-navigation"><a class="flow-back" href="'+(supervisor?'#supervisor':'#admin')+'">← '+(supervisor?'Очередь проверки':'Все заказы администратора')+'</a></div>'+
      '<header class="od-page-head"><div><h1>Заказ № '+esc(o.number)+'</h1></div></header>'+banner()+
      '<div class="od-workspace ap-workspace"><div class="od-details">'+
      '<section class="od-panel"><h2>Заказ</h2><div class="od-current-stage">'+badge(o.status)+'</div>'+
      field('Игрок',o.customer)+field('Скинмейкер',artistName(o.artistId))+field('Очередь FIFO',queue(o))+
      field('Стоимость',o.price==null?'—':String(o.price)+(product?.currency?' '+product.currency:''))+field('Модель рук',o.model==='Slim'?'Тонкие руки':'Классические руки')+field('Правки',(Number(o.revisions)||0)+' из 2')+'</section>'+
      '<section class="od-panel od-brief"><h2>Техническое задание</h2><p class="od-brief-text">'+esc(o.brief||'Описание не указано.')+'</p>'+
      (o.revisionText?'<h3>Последняя правка игрока</h3><p class="od-brief-text">'+esc(o.revisionText)+'</p>':'')+
      (history(o))+'</section>'+
      (supervisor&&png?'<section class="od-panel"><h2>Загруженный PNG</h2><div class="od-preview-art ap-result"><img src="'+esc(png)+'" alt="Результат работы скинмейкера"></div><div data-order-3d></div><p class="od-muted">'+esc(o.resultName||'skin.png')+'</p></section>':'')+
      (review?'<section class="od-panel"><h2>Проверка работы</h2><form class="od-revision-form ap-return"><label for="ap-comment">Комментарий к проверке (обязателен при возврате)</label><textarea id="ap-comment" name="comment" rows="3" maxlength="800" required></textarea><div class="od-actions"><button class="od-secondary" type="submit">Вернуть на доработку</button><button class="od-primary" type="button" data-approve '+(!png?'disabled':'')+'>Одобрить для предпросмотра игроком</button></div></form></section>':'')+
      (!supervisor&&o.status==='В очереди'?'<section class="od-panel"><h2>Назначение</h2><form class="od-revision-form ap-assign"><label for="ap-artist">Другой скинмейкер</label><select id="ap-artist" name="artistId" required>'+options([['','Выберите скинмейкера'],...others.map(a=>[a.id,a.author+' · '+load(a.id,all)+'/2'])],'')+'</select><button class="od-primary" type="submit">Переназначить</button></form></section>':'')+
      '<p class="od-error ap-error" role="status"></p></div>'+
      (supervisor?'':'<section class="od-panel od-chat"><header class="od-chat-head"><div class="od-chat-person"><div class="od-chat-icon">М</div><div><h2>Чат с менеджером</h2><p>Доступ администратора</p></div></div></header>'+
      '<div class="od-messages" role="log" aria-live="polite"></div><form class="od-composer"><label class="od-visually-hidden" for="ap-message">Сообщение</label><textarea id="ap-message" name="message" rows="2" maxlength="2000" placeholder="Написать сообщение…" required></textarea><button class="od-primary" type="submit">Отправить</button><p class="od-composer-note" role="status">Сообщения хранятся в этом браузере.</p></form></section>')+'</div>';
    if(supervisor&&png)window.mountOrderSkinPreview?.(root.querySelector('[data-order-3d]'),o);
    if(Array.isArray(o.references)&&o.references.length)window.showOrderReferences?.(root.querySelector('.od-brief'),o.references);
    const error=root.querySelector('.ap-error');
    function act(action,payload){
      payload={...payload,role:supervisor?'supervisor':'admin'};
      if(!window.shop?.staffAction?.(o.key,action,payload)){error.textContent='Не удалось изменить заказ.';return;}
      if(supervisor){location.hash='supervisor';return;}
      if(root.isConnected){const fresh=window.shop.getOrder(o.key);if(fresh)(supervisor?window.showSupervisorPanel:window.showAdminPanel)(root.parentElement,o.key);}
    }
    root.querySelector('.ap-return')?.addEventListener('submit',e=>{e.preventDefault();const comment=e.currentTarget.elements.comment.value.trim();if(comment)act('return',{comment});});
    root.querySelector('[data-approve]')?.addEventListener('click',()=>act('approve',{comment:root.querySelector('[name=comment]')?.value.trim()||''}));
    root.querySelector('.ap-assign')?.addEventListener('submit',e=>{e.preventDefault();const artistId=e.currentTarget.elements.artistId.value;if(artistId&&artistId!==o.artistId)act('assign',{artistId});});
    if(supervisor)return;
    const log=root.querySelector('.od-messages'),form=root.querySelector('.od-composer');
    function messages(){
      log.replaceChildren();
      const items=window.shop?.getMessages?.(o.key,'manager')||[];
      if(!items.length){const p=document.createElement('p');p.className='od-chat-info';p.textContent='Переписка по вопросам заказа с менеджером.';log.append(p);}
      for(const m of items){
        const bubble=document.createElement('article');bubble.className='od-bubble'+(m.actor==='admin'?'':' od-bubble-incoming');
        const p=document.createElement('p');p.textContent=m.text;
        const meta=document.createElement('span');const date=new Date(m.time);
        meta.textContent=({admin:'Администратор',player:'Игрок',artist:'Скинмейкер'}[m.actor]||'Участник')+(!Number.isNaN(date.getTime())?' · '+date.toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'');
        bubble.append(p,meta);log.append(bubble);
      }
      log.scrollTop=log.scrollHeight;
    }
    messages();
    form.addEventListener('submit',e=>{
      e.preventDefault();const text=form.elements.message.value.trim();if(!text)return;
      if(!window.shop?.sendOrderMessage?.(o.key,'manager',text,'admin')){form.querySelector('[role=status]').textContent='Не удалось сохранить сообщение.';return;}
      form.elements.message.value='';if(root.isConnected){messages();form.elements.message.focus();}
    });
  }
  window.showSupervisorPanel=(main,orderKey)=>{
    if(!main)return;
    main.innerHTML='<section class="skin-flow od-page ap-page" aria-label="Кабинет супервайзера"></section>';
    const root=main.querySelector('.ap-page');
    if(orderKey!==undefined&&orderKey!==null&&orderKey!==''){
      const o=window.shop?.getOrder?.(orderKey);
      if(o&&o.status==='Проверка')detail(root,o,true);
      else root.innerHTML='<a class="flow-back" href="#supervisor">← Очередь проверки</a><section class="od-panel"><h2>Заказ недоступен для проверки</h2></section>';
      return;
    }
    const queue=orders().filter(o=>o.status==='Проверка');
    root.innerHTML=nav+
      '<header class="od-page-head"><div><h1>Кабинет супервайзера</h1></div></header>'+banner()+
      '<section class="od-panel"><h2>Очередь проверки · '+queue.length+'</h2>'+
      (queue.length?'<div class="ap-table-wrap"><table class="ap-table"><thead><tr><th>Заказ</th><th>Игрок</th><th>Скинмейкер</th></tr></thead><tbody>'+
        queue.map(o=>'<tr><td><a href="#supervisor/'+encodeURIComponent(String(o.key))+'">№ '+esc(o.number)+'</a></td><td>'+esc(o.customer)+'</td><td>'+esc(artistName(o.artistId))+'</td></tr>').join('')+'</tbody></table></div>':'<p class="od-muted">Работ на проверке пока нет.</p>')+'</section>';
  };
  window.showAdminPanel=(main,orderKey)=>{
    if(!main)return;
    main.innerHTML='<section class="skin-flow od-page ap-page" aria-label="Панель администратора"></section>';
    const root=main.querySelector('.ap-page');
    if(orderKey!==undefined&&orderKey!==null&&orderKey!==''){
      const o=window.shop?.getOrder?.(orderKey);
      if(o)detail(root,o);
      else root.innerHTML='<a class="flow-back" href="#admin">← Все заказы</a><section class="od-panel"><h2>Заказ не найден</h2></section>';
    }else list(root);
  };
})();
