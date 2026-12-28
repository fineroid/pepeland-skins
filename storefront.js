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
let route='';
let checkout=null,checkoutId=null;
const categories={
 suit:{title:'Костюмы',type:'suit',description:'Готовые образы для персонажа'},
 band:{title:'Повязки',type:'band',description:'Бесплатные аксессуары'}
};
function authorName(p){return String(p.name||p.author||'').replace(/^Скин от\s+/i,'')}
function tileContents(p){
 const image=p.render;
 return '<span class="ppl-tile-light" aria-hidden="true"></span>'+
   (image?'<img class="ppl-tile-render" src="'+esc(image)+'" alt="" decoding="async">':(window.skinArt?'<span class="ppl-tile-render ppl-item-art">'+window.skinArt(p.id)+'</span>':''))+
   '<span class="ppl-tile-caption"><span class="ppl-tile-kicker">'+(p.type==='skin'?'скин от':'PepeLand')+'</span><span class="ppl-tile-title">'+esc(p.type==='skin'?authorName(p):p.name)+'</span></span>'+
   '<span class="ppl-tile-price">'+(p.price===0?'Бесплатно':esc(Number(p.price).toLocaleString('ru-RU'))+' '+esc(p.currency||'токенов'))+'</span>';
}
window.skinTile=function(p,selected=false){
 const cls='ppl-tile ppl-skin-tile'+(selected?' is-selected':'');
 return selected?'<div class="'+cls+'">'+tileContents(p)+'</div>':
   '<a class="'+cls+'" href="#product/'+encodeURIComponent(p.id)+'" aria-label="Скин от '+esc(authorName(p))+'">'+tileContents(p)+'</a>';
};
function product(p){
 if(p.type==='skin')return window.skinTile(p);
 return '<button type="button" class="ppl-tile ppl-ready-tile" data-open="'+esc(p.id)+'">'+tileContents(p)+'</button>';
}
function categoryCard(type){
 const category=categories[type],example=window.products.find(p=>p.type===type);
 const image=type==='band'?'assets/renders/Tape_Skins.webp':example?.render;
 return '<a class="ppl-tile ppl-category-tile" href="#category/'+type+'"><span class="ppl-tile-light" aria-hidden="true"></span>'+
   (image?'<img class="ppl-category-render" src="'+esc(image)+'" alt="" decoding="async">':(example&&window.skinArt?'<span class="ppl-category-render ppl-category-svg">'+window.skinArt(example.id)+'</span>':''))+
   '<span class="ppl-category-copy"><span class="ppl-category-title">'+esc(category.title)+'</span><span class="ppl-category-description">'+esc(category.description)+'</span><span class="ppl-category-link">Открыть категорию '+icon('arrow')+'</span></span></a>';
}
function render(){
 const parts=route.split('/'),category=parts[0]==='category'?categories[parts[1]]:null;
 const inStaff=['artist','admin','supervisor'].includes(parts[0]);
 const inOrders=route==='orders'||parts[0]==='order'||inStaff;
 const activeOrder=parts[0]==='order'?window.shop.getOrder(parts[1]):null;
 const item=['product','checkout'].includes(parts[0])?window.products.find(p=>p.id===parts[1]&&p.type==='skin'):null;
 document.body.classList.toggle('show-catalog-wave',!inOrders);
 document.querySelectorAll('[data-section]').forEach(a=>{const active=a.dataset.section===(inOrders?'orders':'home');if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(parts[0]==='artist'){
   window.showArtistPanel(main, parts[1]||null);
 }else if(parts[0]==='supervisor'){
   window.showSupervisorPanel(main, parts[1]||null);
 }else if(parts[0]==='admin'){
   window.showAdminPanel(main, parts[1]||null);
 }else if(item){
   main.innerHTML='';
   window.showSkinDetail(main,item);
   const content=main.querySelector('.skin-flow .flow-content');
   if(content){content.classList.add('flow-enter');}
 }else if(activeOrder){
   window.showOrderDetail(main,activeOrder,parts[2]==='manager');
 }else if(route==='orders')window.showOrdersList(main,window.shop.getOrders());
 else if(category)main.innerHTML='<div class="ppl-category-heading"><a href="#home" class="ppl-back-category">← Все товары</a><h1>'+esc(category.title)+'</h1></div><div class="catalog ppl-products ppl-category-products" aria-label="'+esc(category.title)+'">'+window.products.filter(p=>p.type===category.type).map(product).join('')+'</div>';
 else main.innerHTML='<div class="catalog ppl-products ppl-catalog-home" aria-label="Товары">'+window.products.filter(p=>p.type==='skin').map(product).join('')+categoryCard('suit')+categoryCard('band')+'</div>';
 syncAccount();
}
function syncAccount(){
 const count=window.shop.count(),balance=window.shop.balance();
 const counter=document.getElementById('inventory-count');counter.textContent=count;counter.hidden=count===0;
 const balanceEl=document.querySelector('.balance b');balanceEl.textContent=Number(balance).toLocaleString('ru-RU');balanceEl.closest('.balance').setAttribute('aria-label','Кошелёк, '+balanceEl.textContent+' токенов');
 document.getElementById('avatar').innerHTML=window.skinHead(window.shop.equipped()||'gamdav');
}
function openCheckout(id){
 const item=window.products.find(p=>p.type==='skin'&&p.id===id);
 if(!item)return;
 if(!checkout||checkoutId!==id){
   checkout?.dispose();
   checkout=window.showSkinCheckout(main,item);checkoutId=id;
 }
 checkout?.open();
}
window.closeSkinCheckoutRoute=()=>{
 if(!location.hash.startsWith('#checkout/'))return;
 const id=location.hash.slice('#checkout/'.length);
 history.replaceState(null,'','#product/'+id);
 handleRoute();
};
function handleRoute(){
 let next=location.hash.slice(1)||'home';
 const parts=next.split('/');
 const required=({orders:'player',order:'player',checkout:'player',artist:'artist',supervisor:'supervisor',admin:'admin'})[parts[0]];
 const session=window.shop.getSession?.();
 if(required&&session?.role!==required){
   const fallback=session?({player:'orders',artist:'artist',supervisor:'supervisor',admin:'admin'})[session.role]:'home';
   history.replaceState(null,'','#'+fallback);
   if(route!==fallback)handleRoute();
   if(!session)window.shop.profile();
   return;
 }
 const valid=['home','orders','category/suit','category/band','artist','admin','supervisor'].includes(next)||
   (['artist','admin','supervisor'].includes(parts[0])&&parts.length===2&&!!window.shop.getOrder(parts[1]))||
   (parts.length===2&&['product','checkout'].includes(parts[0])&&window.products.some(p=>p.type==='skin'&&p.id===parts[1]))||
   (parts[0]==='order'&&(parts.length===2||(parts.length===3&&parts[2]==='manager'))&&!!window.shop.getOrder(parts[1]));
 if(!valid){next='home';history.replaceState(null,'','#home')}
 const target=next.split('/'),old=route.split('/');
 if(next===route)return;
 const sameProduct=old.length===2&&target.length===2&&old[1]===target[1]&&
   ['product','checkout'].includes(old[0])&&['product','checkout'].includes(target[0]);
 if(sameProduct){
   route=next;
   if(target[0]==='checkout')openCheckout(target[1]);
   else{
     checkout?.close();
     main.querySelector('.flow-order')?.focus({preventScroll:true});
   }
   return;
 }
 if(checkout){checkout.dispose();checkout=null;checkoutId=null;}
 window.shop.close();route=next;render();
 if(window.scrollY>0)window.scrollTo({top:0,behavior:'instant'});
 if(target[0]==='checkout')openCheckout(target[1]);
}
document.addEventListener('click',e=>{
 const orderLink=e.target.closest('a.flow-order');
 if(orderLink&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.button===0){
   if(location.hash===orderLink.hash){
     e.preventDefault();openCheckout(orderLink.hash.slice('#checkout/'.length));
   }
   return;
 }
 const account=e.target.closest('[data-shop]');if(account){if(['inventory','wallet','profile'].includes(account.dataset.shop))window.shop[account.dataset.shop]();return}
 const order=e.target.closest('[data-order-open]');if(order){window.shop.openOrder(order.dataset.orderOpen);return}
 const ready=e.target.closest('[data-open]');if(ready)window.shop.open(ready.dataset.open);
});
const header=document.querySelector('.ppl-site-header');
function measureHeader(){document.documentElement.style.setProperty('--ppl-header-height',Math.ceil(header.getBoundingClientRect().height)+'px')}
measureHeader();
if(typeof ResizeObserver==='function')new ResizeObserver(measureHeader).observe(header);
else window.addEventListener('resize',measureHeader);
window.addEventListener('hashchange',handleRoute);
window.addEventListener('shopchange',()=>{if(route==='orders'||route.startsWith('order/')||/^(artist|admin|supervisor)(\/|$)/.test(route))render();else syncAccount()});
handleRoute();
})();

