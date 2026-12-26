(() => {
  'use strict';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  // Road-sign symbols for all supported order stages. Keep status text visible.
  const teal='#00d5bc', dark='#10212a', white='#f4fffe';
  const square='<rect x="4" y="4" width="56" height="56" rx="8" fill="'+teal+'" stroke="'+white+'" stroke-width="2"/>';
  const signs={
    'Оформлен':square+'<path d="M32 29v17M32 18v2" stroke="'+dark+'" stroke-width="6" stroke-linecap="round"/>',
    'В очереди':'<path d="M32 4 60 32 32 60 4 32Z" fill="'+teal+'" stroke="'+white+'" stroke-width="2" stroke-linejoin="round"/><rect x="22" y="13" width="20" height="38" rx="6" fill="'+dark+'"/><circle cx="32" cy="21" r="4" fill="'+white+'"/><circle cx="32" cy="32" r="4" fill="'+teal+'"/><circle cx="32" cy="43" r="4" fill="'+white+'"/>',
    'В работе':'<path d="M32 5 61 57H3Z" fill="'+white+'" stroke="'+teal+'" stroke-width="4" stroke-linejoin="round"/><circle cx="32" cy="23" r="4" fill="'+dark+'"/><path d="m31 29-8 9 10 5 5 9m-6-22 8 4 6 12m-13-3-7 9M46 35l5 13m-9 5h12" fill="none" stroke="'+dark+'" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
    'Проверка':'<path d="M32 4 60 32 32 60 4 32Z" fill="'+white+'" stroke="'+teal+'" stroke-width="4" stroke-linejoin="round"/><path d="m20 32 8 8 16-17" stroke="'+dark+'" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    'Предпросмотр':square+'<path d="M12 32c10-15 30-15 40 0-10 15-30 15-40 0Z" fill="'+white+'" stroke="'+dark+'" stroke-width="2"/><circle cx="32" cy="32" r="8" fill="'+dark+'"/><circle cx="29" cy="29" r="2" fill="'+white+'"/>',
    'Выдан':'<path d="M21 4h22l17 17v22L43 60H21L4 43V21Z" fill="'+teal+'" stroke="'+white+'" stroke-width="3" stroke-linejoin="round"/><text x="32" y="38" fill="'+dark+'" font-family="Arial, sans-serif" font-weight="800" text-anchor="middle" font-size="16">STOP</text>'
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
        '<span class="ppl-order-tile-status">'+stage.icon+esc(status)+'</span></a>';
    }).join('');
    main.innerHTML='<section class="ppl-orders-page" aria-label="Мои заказы">'+
      (validOrders.some(o=>o.demo)?'<p class="ppl-orders-demo-note">Пока заказов нет. Ниже демонстрационный пример: можно посмотреть, как будет работать заказ.</p>':'')+
      '<div class="ppl-orders-grid">'+cards+'</div></section>';
  };
})();