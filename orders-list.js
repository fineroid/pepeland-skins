(() => {
  'use strict';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  // Simple road-sign silhouettes: no inner pictograms or lettering.
  const teal='#00d5bc', soft='#73e6d5', dark='#12332f';
  const square=fill=>'<rect x="7" y="7" width="50" height="50" rx="3" fill="'+fill+'" stroke="'+teal+'" stroke-width="4"/>';
  const triangle=fill=>'<path d="M32 6 59 56H5Z" fill="'+fill+'" stroke="'+teal+'" stroke-width="4" stroke-linejoin="round"/>';
  const octagon=fill=>'<path d="M21 5H43L59 21V43L43 59H21L5 43V21Z" fill="'+fill+'" stroke="'+teal+'" stroke-width="4" stroke-linejoin="round"/>';
  const signs={
    'Оформлен':square(soft),
    'В очереди':square(dark),
    'В работе':triangle(teal),
    'Доработка':triangle(soft),
    'Проверка':triangle(dark),
    'Предпросмотр':square(teal),
    'Выдан':octagon(teal)
  };
  window.pplOrderStage=function(status){
    const value=String(status||'').replace(/\s*\(демо\)\s*$/i,'');
    const label=Object.prototype.hasOwnProperty.call(signs,value)?value:'В работе';
    const icon='<svg class="ppl-order-sign" aria-hidden="true" focusable="false" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">'+signs[label]+'</svg>';
    return {label,icon};
  };
  window.showOrdersList=function(main,orders){
    const validOrders=Array.isArray(orders)?orders.filter(o=>o&&typeof o==='object'):[];
    const cards=validOrders.map(o=>{
      const p=window.products.find(item=>item.id===o.id);
      if(!p)return '';
      const stage=window.pplOrderStage(o.status),status=stage.label;
      const render=p.render?'<img src="'+esc(p.render)+'" alt="" class="ppl-order-tile-render" decoding="async">':'';
      return '<a class="ppl-tile ppl-order-tile" href="#order/'+encodeURIComponent(o.key)+'" aria-label="'+esc((o.demo?'Демонстрационный заказ':'Заказ № '+o.number)+' · '+p.name+' · '+status)+'">'+
        '<span class="ppl-tile-light" aria-hidden="true"></span>'+render+
        '<span class="ppl-order-tile-top"><span class="ppl-order-tile-kicker">'+(o.demo?'Пример · Заказ № ':'Заказ № ')+esc(o.number)+'</span><span class="ppl-order-tile-name">'+esc(p.name)+'</span></span>'+
        '<span class="ppl-order-tile-status">'+stage.icon+'<span class="ppl-order-tile-status-label">'+esc(status)+(o.queuePosition?' · № '+esc(o.queuePosition):'')+'</span></span></a>';
    }).join('');
    main.innerHTML='<section class="ppl-orders-page" aria-label="Мои заказы">'+
      '<p class="ppl-orders-demo-note">Демо — данные остаются в этом браузере</p>'+
      (cards?'<div class="ppl-orders-grid">'+cards+'</div>':'<div class="ppl-empty-orders"><h2>Пока заказов нет</h2><a class="flow-back" href="#home">Перейти к товарам →</a></div>')+'</section>';
  };
})();
