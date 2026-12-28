(function(){
 'use strict';
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const key='pepeland-item-reviews-v1';
 const demos={
  gamdav:[['PixelFox',5,'Отлично читается в игре. Особенно понравились бирюзовые детали.'],['Лисёнок',5,'Аккуратная палитра и выразительный силуэт. Спасибо за работу!'],['Arctic',4,'Красивый образ, хотелось бы ещё тёмный вариант.']],
  finner:[['SunByte',5,'Очень понравились тёплые оттенки и детали костюма.'],['РыжийКот',5,'Образ получился цельным даже на маленьком экране.']],
  mabron:[['NightWave',5,'Чёрный костюм и красный галстук отлично смотрятся вместе.'],['Кубик',4,'Хорошая работа, особенно сочетание цветов.']],
  cloudy:[['CloudFox',5,'Чистая работа, детали хорошо видны в игре.'],['Moss',5,'Очень понравился итоговый образ.']]
 };
 function read(){
  try{
   const data=JSON.parse(localStorage.getItem(key)||'{}');
   if(!data||typeof data!=='object'||Array.isArray(data))return {};
   const out={};
   for(const p of window.products||[])if(Array.isArray(data[p.id]))out[p.id]=data[p.id].filter(r=>Array.isArray(r)&&r.length===3&&typeof r[0]==='string'&&/^[1-5]$/.test(String(r[1]))&&typeof r[2]==='string').slice(0,100).map(([a,s,b])=>[a.slice(0,32),String(s),b.slice(0,500)]);
   return out;
  }catch{return {}}
 }
 const image=p=>p.render?'<img src="'+esc(p.render)+'" alt="Пример работы автора '+esc(p.author)+'">':(window.skinArt?.(p.id,0,0)||'');
 function reviewMarkup(p){
  const reviews=[...(read()[p.id]||[]),...(demos[p.id]||[['PixelFox',5,'Аккуратный образ и интересные детали.']])];
  return reviews.map(([a,s,b])=>'<article class="sd-review"><header><b>'+esc(a)+'</b><span class="sd-rating" role="img" aria-label="Оценка '+esc(s)+' из 5">'+Array.from({length:5},(_,i)=>'<span class="sd-rating-frog'+(i<Number(s)?' is-filled':'')+'" aria-hidden="true"></span>').join('')+'</span></header><p>'+esc(b)+'</p></article>').join('');
 }
 window.showSkinDetail=function(main,p){
  if(!main||!p)return;
  main.innerHTML='<section class="skin-flow skin-detail" aria-label="Товар '+esc(p.name)+'">'+
   '<a class="flow-back" href="#home">← Все товары</a>'+
   '<div class="flow-grid"><aside class="flow-side"><div class="flow-card">'+(window.skinTile?.(p,true)||'')+'</div>'+
   '<div class="flow-purchase"><div class="flow-mobile-info"><span class="flow-mobile-kicker">скин от</span><strong class="flow-mobile-title">'+esc(String(p.name||p.author||'').replace(/^Скин от\s+/i,''))+'</strong><span class="flow-mobile-price">'+(p.price===0?'Бесплатно':esc(Number(p.price).toLocaleString('ru-RU'))+' '+esc(p.currency||'токенов'))+'</span></div>'+
   '<a class="flow-order" href="#checkout/'+encodeURIComponent(p.id)+'">Заказать</a></div></aside>'+
   '<div class="flow-content"><div class="portfolio-host"></div>'+
   '<section class="flow-panel sd-reviews"><h2>Отзывы</h2><p class="sd-demo-note">Демонстрационные отзывы</p>'+
   '<div class="sd-review-list">'+reviewMarkup(p)+'</div></section></div></div></section>';
  const host=main.querySelector('.portfolio-host');
  if(window.mountPortfolio)window.mountPortfolio(host,p);
  else {
   const title=document.createElement('h2');title.textContent='Портфолио';host.append(title);
   const preview=document.createElement('div');preview.className='sd-portfolio-fallback';preview.innerHTML=image(p);host.append(preview);
  }
 };
})();
