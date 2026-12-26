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
  return reviews.map(([a,s,b])=>'<article class="sd-review"><header><b>'+esc(a)+'</b><span aria-label="Оценка '+esc(s)+' из 5">'+'★'.repeat(Number(s))+'☆'.repeat(5-Number(s))+'</span></header><p>'+esc(b)+'</p></article>').join('');
 }
 window.showSkinDetail=function(main,p){
  if(!main||!p)return;
  main.innerHTML='<section class="skin-detail" aria-label="Товар '+esc(p.name)+'">'+
   '<a class="sd-back" href="#home">← Все товары</a>'+
   '<div class="sd-top"><div class="sd-tile">'+(window.skinTile?.(p,true)||'')+'</div>'+
   '<section class="sd-reviews"><header class="sd-review-heading"><h2>Отзывы</h2><button class="sd-add" type="button" aria-expanded="false">Добавить отзыв</button></header>'+
   '<div class="sd-review-scroll" tabindex="0"><div class="sd-review-list">'+reviewMarkup(p)+'</div></div>'+
   '<form class="sd-form" hidden><label>Псевдоним<input name="name" required maxlength="32" autocomplete="off"></label><label>Оценка<select name="stars">'+[5,4,3,2,1].map(n=>'<option value="'+n+'">'+n+' из 5</option>').join('')+'</select></label><label>Отзыв<textarea name="body" required maxlength="500"></textarea></label><button type="submit">Сохранить</button><small role="status">Демоотзыв хранится на этом устройстве.</small></form></section></div>'+
   '<div class="sd-bottom"><button class="sd-portfolio" type="button" aria-expanded="false"><span class="sd-thumbs">'+[0,1,2,3].map((n)=>'<span class="sd-thumb sd-thumb-'+n+'">'+(n===0&&p.render?image(p):(window.skinArt?.(p.id,n*45,n%3)||image(p)))+'</span>').join('')+'</span><span class="sd-portfolio-label">Портфолио <span aria-hidden="true">⌄</span></span></button>'+
   '<a class="sd-order" href="#checkout/'+encodeURIComponent(p.id)+'">Заказать</a></div>'+
   '<section class="sd-gallery" hidden><h2>Портфолио</h2><p class="sd-gallery-note" aria-live="polite"></p><div class="sd-gallery-view"></div><div class="sd-gallery-controls"><button type="button" data-step="-1" aria-label="Предыдущий пример">←</button><span class="sd-count" aria-live="polite"></span><button type="button" data-step="1" aria-label="Следующий пример">→</button></div></section></section>';
  const root=main.querySelector('.skin-detail'),add=root.querySelector('.sd-add'),form=root.querySelector('.sd-form'),scroll=root.querySelector('.sd-review-scroll');
  add.addEventListener('click',()=>{form.hidden=!form.hidden;add.setAttribute('aria-expanded',String(!form.hidden));if(!form.hidden)form.elements.name.focus()});
  form.addEventListener('submit',e=>{
   e.preventDefault();
   const data=new FormData(form),a=String(data.get('name')||'').trim(),b=String(data.get('body')||'').trim(),s=String(data.get('stars'));
   if(!a||!b||!/^[1-5]$/.test(s))return;
   const reviews=read();reviews[p.id]=[[a.slice(0,32),s,b.slice(0,500)],...(reviews[p.id]||[])].slice(0,100);
   try{localStorage.setItem(key,JSON.stringify(reviews))}catch{form.querySelector('[role=status]').textContent='Не удалось сохранить отзыв на устройстве.';return}
   root.querySelector('.sd-review-list').innerHTML=reviewMarkup(p);form.reset();form.hidden=true;add.setAttribute('aria-expanded','false');scroll.scrollTop=0;add.focus();
  });
  const toggle=root.querySelector('.sd-portfolio'),gallery=root.querySelector('.sd-gallery'),view=root.querySelector('.sd-gallery-view');
  let index=0;
  function showExample(){
   view.innerHTML=index===0&&p.render?image(p):(window.skinArt?.(p.id,index*45,index%3)||image(p));
   root.querySelector('.sd-count').textContent=(index+1)+' / 4';
   root.querySelector('.sd-gallery-note').textContent=index===0&&p.render?'Работа автора · '+p.author:'Демо-пример · вариант '+index;
   root.querySelectorAll('.sd-thumb').forEach((el,n)=>el.classList.toggle('sd-active',n===index));
  }
  toggle.addEventListener('click',()=>{gallery.hidden=!gallery.hidden;toggle.setAttribute('aria-expanded',String(!gallery.hidden));if(!gallery.hidden){showExample();gallery.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}});
  root.querySelectorAll('[data-step]').forEach(btn=>btn.addEventListener('click',()=>{index=(index+Number(btn.dataset.step)+4)%4;showExample()}));
 };
})();
