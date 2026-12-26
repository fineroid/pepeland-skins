(function(){
'use strict';
const paths={
 wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 9h18m0 4h-5a2 2 0 0 0 0 4h5"/><path d="M16 15h.1"/>',
 box:'<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 5v9l9 5 9-5V8m-9 5v9"/>',
 grid:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="14" y="3" width="7" height="8" rx="2"/><rect x="3" y="14" width="8" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
 layers:'<path d="m12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
 message:'<path d="M21 11a8 8 0 0 1-8 8H8l-5 3V7a4 4 0 0 1 4-4h6a8 8 0 0 1 8 8Z"/><path d="M8 9h8m-8 4h5"/>',
 receipt:'<path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3Zm4 5h6m-6 4h6"/>',
 heart:'<path d="M20.8 8.6c0 4.2-5.8 8.3-8.8 10.4-3-2.1-8.8-6.2-8.8-10.4a4.8 4.8 0 0 1 8.8-2.7 4.8 4.8 0 0 1 8.8 2.7Z"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
 filter:'<path d="M3 6h18M6 12h12m-8 6h4"/>',
 arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>'
};
function icon(name){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[name]+'</svg>'}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const main=document.getElementById('main'), dialog=document.getElementById('dialog');
function readList(key,valid){
 try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value.filter(valid):[]}catch{return []}
}
function persist(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
let favorites=[...new Set(readList('pepeland-favorites',id=>typeof id==='string'&&window.products.some(p=>p.id===id)))];
let ownReviews=readList('pepeland-reviews',r=>Array.isArray(r)&&r.length===3&&typeof r[0]==='string'&&/^[1-5]$/.test(String(r[1]))&&typeof r[2]==='string');
let query='', filter='all', route='home', expanded=false, toastTimer;
const accountRoutes=['wallet','inventory','profile','orders'];
let accountRoute=null, underRoute='home', navigating=false, pendingFilter=false;
const normalize=s=>String(s??'').trim().toLocaleLowerCase('ru-RU').replace(/\s+/g,' ');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(msg){const el=document.getElementById('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2200)}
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
function favoriteLabel(p){return (favorites.includes(p.id)?'Удалить из избранного: ':'Добавить в избранное: ')+p.name}
function product(p){return '<article class="product" data-card="'+esc(p.id)+'"><div class="art">'+art(p)+'<button class="heart '+(favorites.includes(p.id)?'selected':'')+'" data-favorite="'+esc(p.id)+'" aria-label="'+esc(favoriteLabel(p))+'" aria-pressed="'+favorites.includes(p.id)+'">'+icon('heart')+'</button></div><div class="product-info"><h3>'+esc(p.name)+'</h3><div class="bottom"><span class="price">'+(p.price===0?'Бесплатно':p.currency==='₽'?'<span data-rub-price="'+esc(p.price)+'">'+esc(window.pplMoney(p.price))+'</span>':esc(p.price)+' '+esc(p.currency))+'</span><button class="icon-btn arrow" data-open="'+esc(p.id)+'" aria-label="Открыть '+esc(p.name)+'">'+icon('arrow')+'</button></div></div></article>'}
function category(id,label,type){const p=window.products.find(x=>x.id===id);return '<a class="category" href="#category/'+type+'">'+art(p)+'<div class="category-label"><span>'+label+(type==='band'?'<small>Бесплатно</small>':'')+'</span>'+icon('arrow')+'</div></a>'}
const filterNames={all:'Все товары',skin:'Скины',suit:'Костюмы',band:'Повязки'};
function toolbar(title){return '<div class="toolbar"><h1>'+title+'</h1><div class="tools"><label class="search">'+icon('search')+'<input id="search" type="search" placeholder="Поиск товаров" aria-label="Поиск товаров" value="'+esc(query)+'"></label><button class="icon-btn '+(filter!=='all'?'selected':'')+'" id="filter" aria-label="Фильтры" aria-haspopup="dialog">'+icon('filter')+'</button></div></div><div id="active-filter">'+filterChip()+'</div>'}
function filterChip(){return filter==='all'&&!expanded?'':'<button class="filter-chip" data-reset-filter aria-label="Сбросить фильтр: '+filterNames[filter]+'">'+filterNames[filter]+' '+icon('close')+'</button>'}
function listing(){
 const terms=normalize(query).split(' ').filter(Boolean);
 let items=window.products.filter(p=>route==='home' ? (terms.length||expanded||p.type==='skin') : route==='category/suit' ? p.type==='suit' : route==='category/band' ? p.type==='band' : route==='favorites' ? favorites.includes(p.id) : false);
 if(filter!=='all')items=items.filter(p=>p.type===filter);
 if(terms.length)items=items.filter(p=>{const haystack=normalize(p.name+' '+p.author+' '+filterNames[p.type]);return terms.every(t=>haystack.includes(t))});
 let cards=items.map(product).join('');
 if(route==='home'&&!terms.length&&!expanded&&filter==='all')return '<div class="catalog">'+cards+'<div class="category-column">'+category('suit','Костюмы','suit')+category('band','Повязки','band')+'</div></div>';
 return cards?'<div class="catalog results">'+cards+'</div>':route==='favorites'&&!favorites.length?'<div class="empty">В избранном пока ничего нет. Нажмите на сердце в карточке товара, чтобы сохранить его здесь. <a href="#home">Перейти к товарам</a></div>':'<div class="empty">Товары не найдены. '+(filter!=='all'?'<button class="filter-chip" data-reset-filter>Сбросить фильтр</button>':'')+'</div>';
}
function info(title,paragraphs){return '<h1>'+title+'</h1><div class="content-panel">'+paragraphs.map(p=>'<p>'+p+'</p>').join('')+'</div>'}
const pages={
 about:['О сервере',['PepeLand — сеть игровых серверов. Здесь можно выбрать скин, костюм или повязку для своего персонажа.']],
 rules:['Правила',['Уважайте других игроков и авторов. Используйте приобретённые работы в соответствии с правилами сервера.','Не публикуйте материалы, нарушающие права других пользователей.']],
 wiki:['Вики',['Classic использует стандартные руки шириной 4 пикселя, Slim — узкие руки шириной 3 пикселя. Выберите модель, соответствующую вашему персонажу.','После одобрения результата откройте «Мои заказы» и скачайте PNG 64 × 64 из выданного заказа. Затем откройте профиль Minecraft, выберите смену скина и загрузите файл. Укажите Classic или Slim и сохраните изменения.','Костюмы и повязки можно выбрать в инвентаре. Сердце сохраняет товар в избранное.']],
 offer:['Оферта',['Стоимость услуг и индивидуальных скинов указывается в рублях. Готовые костюмы доступны за игровые токены, бесплатные повязки доступны без оплаты.','В демонстрационном магазине реальные платежи не принимаются. Условия оказания услуг согласуются с автором до заказа.']],
 agreement:['Пользовательское соглашение',['Используя каталог, соблюдайте правила сервера и уважайте авторские права. Данные магазина сохраняются в этом браузере.']]
};
function render(){
 const hashRoute=location.hash.slice(1)||'home';
 route=accountRoutes.includes(hashRoute)?underRoute:hashRoute;
 syncWave();
 document.querySelectorAll('[data-top]').forEach(a=>{let active=a.dataset.top===route||(a.dataset.top==='home'&&!['about','rules','wiki'].includes(route));a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 document.querySelectorAll('[data-side]').forEach(a=>{let active=a.dataset.side===route||(a.dataset.side==='home'&&route.startsWith('category/'));a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(['home','category/suit','category/band','favorites'].includes(route)){
 const title={'home':'Товары','category/suit':'Костюмы','category/band':'Повязки','favorites':'Избранное'}[route];
 main.innerHTML=toolbar(title)+'<div id="listing">'+listing()+'</div>';
 }else if(route==='portfolio'){
 const works=[
 ['gamdav','Скелет в бирюзовом','Гамдав','Скелет с бирюзовыми рукавами и коричневым рабочим комбинезоном.'],
 ['finner','Белое золото','Финнер','Белый образ с золотой отделкой на шлеме, груди и манжетах.'],
 ['mabron','Бело-фиолетовый дуэт','Маброн','Два образа в белой и фиолетовой палитре с контрастными деталями.']
 ];
 main.innerHTML='<div class="toolbar"><h1>Портфолио</h1></div><div class="portfolio-grid">'+works.map(([id,title,author,desc],i)=>{
 const p=window.products.find(x=>x.id===id);
 return '<article class="work"><div class="work-art">'+art(p)+'</div><div class="work-text"><h2>'+title+'</h2><div class="muted">Автор · '+author+'</div><p>'+desc+'</p><button class="action" data-open="'+id+'">Заказать '+icon('arrow')+'</button></div></article>'
 }).join('')+'</div>';
 }else if(route==='reviews'){
 const reviews=[
 ['ЛисийКуб','5','Скин хорошо читается даже издалека. Особенно понравилась проработка капюшона и бирюзовые детали.'],
 ['MikaCraft','5','Заказ получила быстро. На модели Slim рукава выглядят аккуратно, цвета совпали с ожиданиями.'],
 ['StoneFox','4','У костюма выразительный силуэт. Хотелось бы ещё вариант с более тёмными перчатками.'],
 ['ТихийГость','5','Повязка отлично дополнила образ. Установил через инвентарь за пару минут.']
 ];
 const own=ownReviews;
 main.innerHTML='<h1>Отзывы</h1><div class="review-list">'+own.concat(reviews).map(([name,stars,body])=>'<article class="content-panel"><div class="review-head"><h3>'+esc(name)+'</h3><span class="stars" aria-label="Рейтинг '+esc(stars)+' из 5">'+'★'.repeat(Math.max(0,Math.min(5,Number(stars))))+'</span></div><p>'+esc(body)+'</p></article>').join('')+'</div><form id="review-form" class="content-panel"><h2>Оставить отзыв</h2><div class="review-fields"><input name="name" required maxlength="32" placeholder="Псевдоним" aria-label="Псевдоним"><select name="stars" aria-label="Оценка"><option value="5">5 звёзд</option><option value="4">4 звезды</option><option value="3">3 звезды</option><option value="2">2 звезды</option><option value="1">1 звезда</option></select><textarea name="body" required maxlength="500" placeholder="Ваш отзыв" aria-label="Ваш отзыв"></textarea><button class="action primary">Опубликовать</button></div></form>';
 }else if(Object.hasOwn(pages,route)){main.innerHTML=info(...pages[route])}
 else{main.innerHTML=info('Страница не найдена',['Вернитесь в <a href="#home">каталог</a>.'])}
 syncAccount();
}
function syncWave(){
 document.body.classList.toggle('show-catalog-wave',['home','category/suit','category/band'].includes(route)||(route==='favorites'&&favorites.length>0));
}
function syncAccount(){
 const count=window.shop.count(),balance=window.shop.balance();
 document.getElementById('inventory-count').textContent=count;
 const balanceEl=document.querySelector('.balance b');balanceEl.textContent=Number(balance).toLocaleString('ru-RU');
 balanceEl.closest('.balance').setAttribute('aria-label','Кошелёк, '+balanceEl.textContent+' токенов');
 const avatar=document.getElementById('avatar');avatar.innerHTML=window.skinHead(window.shop.equipped()||'gamdav');
}
function modal(title,body){document.getElementById('dialog-content').innerHTML='<div class="dialog-head"><h2>'+title+'</h2><button class="icon-btn" data-close aria-label="Закрыть">'+icon('close')+'</button></div>'+body;dialog.showModal()}
document.addEventListener('click',e=>{
 const homeLink=e.target.closest('a[href="#home"]');if(homeLink&&route==='home'&&!accountRoute){e.preventDefault();query='';filter='all';expanded=false;render();return}
 const fav=e.target.closest('[data-favorite]'),open=e.target.closest('[data-open]'),filterBtn=e.target.closest('#filter'),opt=e.target.closest('[data-filter]');
 if(fav){let id=fav.dataset.favorite;favorites=favorites.includes(id)?favorites.filter(x=>x!==id):favorites.concat(id);persist('pepeland-favorites',favorites);fav.classList.toggle('selected',favorites.includes(id));fav.setAttribute('aria-pressed',favorites.includes(id));fav.setAttribute('aria-label',favoriteLabel(window.products.find(p=>p.id===id)));toast(favorites.includes(id)?'Добавлено в избранное':'Удалено из избранного');if(route==='favorites'){document.getElementById('listing').innerHTML=listing();syncWave()}}
 if(open)window.shop.open(open.dataset.open);
 const card=e.target.closest('[data-card]');if(card&&!fav&&!open)window.shop.open(card.dataset.card);
 if(filterBtn)modal('Фильтры','<div class="stack">'+Object.entries(filterNames).map(([v,n])=>'<button class="filter-option '+(filter===v?'selected':'')+'" data-filter="'+v+'" aria-pressed="'+(filter===v)+'">'+n+'</button>').join('')+'</div>');
 if(opt){filter=opt.dataset.filter;expanded=filter==='all'?route==='home':true;dialog.close();if(route.startsWith('category/')&&(filter==='all'||route!=='category/'+filter)){expanded=true;pendingFilter=true;location.hash='home';return}if(route.startsWith('category/')){filter='all';expanded=false}updateListing()}
 if(e.target.closest('[data-reset-filter]')){filter='all';expanded=false;updateListing()}
 if(e.target.closest('[data-close]'))dialog.close();
 const shop=e.target.closest('[data-shop]');if(shop)window.shop[shop.dataset.shop]();
});
function updateListing(){
 const el=document.getElementById('listing'),chip=document.getElementById('active-filter');
 if(el)el.innerHTML=listing();
 if(chip)chip.innerHTML=filterChip();
 const button=document.getElementById('filter');if(button)button.classList.toggle('selected',filter!=='all');
}
document.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;updateListing()}});
function handleRoute(){
 const next=location.hash.slice(1)||'home';
 if(dialog.open)dialog.close();
 if(!accountRoutes.includes(next)&&!accountRoute)window.shop.close();
 if(accountRoutes.includes(next)){
   if(!accountRoute)underRoute=route||'home';
   accountRoute=next;render();window.shop[next]();return;
 }
 if(accountRoute){accountRoute=null;navigating=true;window.shop.close();navigating=false}
 const returning=next===route;
 if(!returning&&!pendingFilter){query='';filter='all';expanded=false}
 pendingFilter=false;
 render();if(!returning)window.scrollTo(0,0);
}
window.addEventListener('hashchange',handleRoute);
window.addEventListener('shopclose',()=>{
 if(!accountRoute||navigating)return;
 accountRoute=null;
 const hash='#'+underRoute;
 try{history.replaceState(null,'',hash)}catch{location.hash=hash}
 render();
});
document.addEventListener('submit',e=>{if(e.target.id!=='review-form')return;e.preventDefault();const data=new FormData(e.target);const name=String(data.get('name')||'').trim(),body=String(data.get('body')||'').trim(),stars=String(data.get('stars'));if(!name||!body||!/^[1-5]$/.test(stars)){toast('Заполните имя и текст отзыва');return}ownReviews.unshift([name,stars,body]);persist('pepeland-reviews',ownReviews);render();toast('Отзыв опубликован')});
window.addEventListener('shopchange',syncAccount);
handleRoute();
})();
