(() => {
  'use strict';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  window.showOrdersList=function(main,orders){
    const cards=orders.map(o=>{
      const p=window.products.find(item=>item.id===o.id);
      if(!p)return '';
      const state=o.status==='Выдан'?'done':o.status==='Предпросмотр'?'preview':'work';
      const status=o.status==='В работе (демо)'?'В работе':o.status;
      const render=p.render?'<img src="'+esc(p.render)+'" alt="" class="ppl-order-tile-render" decoding="async">':'';
      return '<a class="ppl-tile ppl-order-tile" href="#order/'+encodeURIComponent(o.key)+'" aria-label="'+esc((o.demo?'Демонстрационный заказ':'Заказ № '+o.number)+' · '+p.name+' · '+status)+'">'+
        '<span class="ppl-tile-light" aria-hidden="true"></span>'+render+
        '<span class="ppl-order-tile-top"><span class="ppl-order-tile-kicker">'+(o.demo?'Пример · Заказ № ':'Заказ № ')+esc(o.number)+'</span><span class="ppl-order-tile-name">'+esc(p.name)+'</span></span>'+
        '<span class="ppl-order-tile-status" data-status="'+state+'"><span aria-hidden="true" class="ppl-order-tile-dot"></span>'+esc(status)+'</span></a>';
    }).join('');
    main.innerHTML='<section class="ppl-orders-page" aria-label="Мои заказы">'+
      (orders.some(o=>o.demo)?'<p class="ppl-orders-demo-note">Пока заказов нет. Ниже демонстрационный пример: можно посмотреть, как будет работать заказ.</p>':'')+
      '<div class="ppl-orders-grid">'+cards+'</div></section>';
  };
})();