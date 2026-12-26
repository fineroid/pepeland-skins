(function(){
'use strict';
const paths={
 wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 9h18m0 4h-5a2 2 0 0 0 0 4h5"/><path d="M16 15h.1"/>',
 box:'<path d="M5 4h14v16H5zM8 16h8v4H8z"/>',
 arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>'
};
function icon(name){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[name]+'</svg>'}
document.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=icon(el.dataset.icon)});
const main=document.getElementById('main');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let route='home';
let sceneId=0;
function art(p,variant=0){
 const palette={gamdav:['#123f53','#217e92','#67e3e1'],finner:['#494035','#8c7654','#ffe0a2'],mabron:['#30204e','#68479a','#c6a5ff']};
 const [dark,mid,light]=palette[p.id]||['#163b40','#277b76','#8cebd1'];
 const id='scene-'+(++sceneId);
 let grid='',sparks='';
 for(let i=-12;i<18;i++){let x=i*22;grid+='<path d="M'+x+' 254l190 -100 M'+x+' 254l-190 -100"/>'}
 const constellations={
   gamdav:[[20,49],[35,43],[45,55],[63,39],[187,70],[201,62],[211,79]],
   finner:[[19,82],[28,69],[44,74],[51,55],[170,39],[189,46],[205,36]],
   mabron:[[22,40],[39,53],[51,44],[64,59],[181,53],[197,43],[208,59]]
 };
 (constellations[p.id]||[[22,45],[40,56],[195,65]]).forEach(([x,y],i)=>{
   const size=i%3===0?2.5:1.5;
   sparks+='<rect x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" opacity="'+(.45+i%3*.17)+'"/>';
 });
 const stars=p.id==='finner'?[[36,105],[192,91]]:p.id==='mabron'?[[27,90],[190,83]]:[[31,81],[200,104]];
 stars.forEach(([x,y])=>{sparks+='<path d="M'+(x-3)+' '+y+'h6m-3-3v6" stroke="'+light+'" stroke-width="1" opacity=".8"/>'});
 return '<div class="artwork'+(p.render?' has-render':'')+'" style="--art-dark:'+dark+';--art-mid:'+mid+';--art-light:'+light+'"><svg class="scene" viewBox="0 0 230 290" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="'+id+'-fade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="white" stop-opacity="0"/><stop offset=".25" stop-color="white"/><stop offset=".78" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient><mask id="'+id+'-mask"><rect x="0" y="157" width="230" height="103" fill="url(#'+id+'-fade)"/></mask><radialGradient id="'+id+'-glow"><stop stop-color="'+light+'" stop-opacity=".34"/><stop offset="1" stop-color="'+light+'" stop-opacity="0"/></radialGradient></defs><g fill="'+light+'">'+sparks+'</g><g mask="url(#'+id+'-mask)" stroke="'+light+'" stroke-width=".65" opacity=".24" fill="none">'+grid+'</g><g class="platform"><ellipse cx="115" cy="227" rx="91" ry="35" fill="url(#'+id+'-glow)"/><path d="M52 218l63-29 65 29-65 31z" fill="'+mid+'" opacity=".8"/><path d="M52 218v6l63 32 65-32v-6l-65 31z" fill="'+dark+'"/><path d="m52 218 63 31 65-31" fill="none" stroke="'+light+'" opacity=".65"/></g></svg><div class="hero-art">'+(p.render?'<div class="raster-art '+esc(p.id)+'"><div class="render-frame"><img src="'+esc(p.render)+'" alt="" decoding="async"></div></div>':window.skinArt(p.id,0,variant))+'</div></div>';
}

function product(p){return '<article class="product" data-card="'+esc(p.id)+'"><div class="art">'+art(p)+'</div><div class="product-info"><h3>'+esc(p.name)+'</h3><div class="bottom"><span class="price">'+(p.price===0?'Бесплатно':p.currency==='₽'?'<span data-rub-price="'+esc(p.price)+'">'+esc(window.pplMoney(p.price))+'</span>':esc(p.price)+' '+esc(p.currency))+'</span><button type="button" class="icon-btn arrow" data-open="'+esc(p.id)+'" aria-label="Открыть '+esc(p.name)+'">'+icon('arrow')+'</button></div></div></article>'}
const categories={
 suit:{title:'Костюмы',type:'suit',description:'Готовые образы для персонажа'},
 band:{title:'Повязки',type:'band',description:'Бесплатные аксессуары'}
};
function categoryCard(type){
 const category=categories[type],items=window.products.filter(p=>p.type===type),example=items[0];
 return '<a class="ppl-category-card" href="#category/'+type+'" aria-label="'+esc(category.title)+' — '+items.length+' товара"><div class="ppl-category-art">'+art(example)+'</div><div class="ppl-category-label"><h2>'+esc(category.title)+'</h2><p>'+esc(category.description)+'</p><span class="ppl-category-link">Открыть категорию '+icon('arrow')+'</span></div></a>';
}
function render(){
 const category=route.startsWith('category/')?categories[route.split('/')[1]]:null;
 document.body.classList.toggle('show-catalog-wave',route!=='orders');
 document.querySelectorAll('[data-section]').forEach(a=>{const active=a.dataset.section===(route==='orders'?'orders':'home');if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(route==='orders')main.innerHTML=window.shop.ordersMarkup();
 else if(category)main.innerHTML='<div class="ppl-category-heading"><a href="#home" class="ppl-back-category">← Все товары</a><h1>'+esc(category.title)+'</h1></div><div class="catalog ppl-products" aria-label="'+esc(category.title)+'">'+window.products.filter(p=>p.type===category.type).map(product).join('')+'</div>';
 else main.innerHTML='<div class="catalog ppl-products ppl-catalog-home" aria-label="Товары">'+window.products.filter(p=>p.type==='skin').map(product).join('')+categoryCard('suit')+categoryCard('band')+'</div>';
 syncAccount();
}
function syncAccount(){
 const count=window.shop.count(),balance=window.shop.balance();
 const counter=document.getElementById('inventory-count');counter.textContent=count;counter.hidden=count===0;
 const balanceEl=document.querySelector('.balance b');balanceEl.textContent=Number(balance).toLocaleString('ru-RU');balanceEl.closest('.balance').setAttribute('aria-label','Кошелёк, '+balanceEl.textContent+' токенов');
 document.getElementById('avatar').innerHTML=window.skinHead(window.shop.equipped()||'gamdav');
}
function handleRoute(){
 let next=location.hash.slice(1)||'home';if(!['home','orders','category/suit','category/band'].includes(next)){next='home';history.replaceState(null,'','#home')}
 if(next!==route){window.shop.close();route=next;render();window.scrollTo(0,0)}else render();
}
document.addEventListener('click',e=>{
 const account=e.target.closest('[data-shop]');if(account){if(['inventory','wallet','profile'].includes(account.dataset.shop))window.shop[account.dataset.shop]();return}
 const order=e.target.closest('[data-order-open]');if(order){window.shop.openOrder(Number(order.dataset.orderOpen));return}
 const card=e.target.closest('[data-card]');if(card)window.shop.open(card.dataset.card);
});
const header=document.querySelector('.ppl-site-header');
function measureHeader(){document.documentElement.style.setProperty('--ppl-header-height',Math.ceil(header.getBoundingClientRect().height)+'px')}
measureHeader();
if(typeof ResizeObserver==='function')new ResizeObserver(measureHeader).observe(header);
else window.addEventListener('resize',measureHeader);
window.addEventListener('hashchange',handleRoute);
window.addEventListener('shopchange',()=>{if(route==='orders')render();else syncAccount()});
handleRoute();
})();
