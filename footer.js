(()=> {
  'use strict';
  // Illustrative display-only rates for the static prototype, not a payment quote.
  const currencies={KZT:{symbol:'₸',label:'Казахстанский тенге',rate:7.3,digits:0},RUB:{symbol:'₽',label:'Российский рубль',rate:1,digits:0},BYN:{symbol:'Br',label:'Белорусский рубль',rate:.035,digits:2},EUR:{symbol:'€',label:'Евро',rate:.0105,digits:2},USD:{symbol:'$',label:'Доллар США',rate:.012,digits:2}};
  const read=(key,fallback)=>{try{return localStorage.getItem(key)||fallback}catch{return fallback}};
  const save=(key,value)=>{try{localStorage.setItem(key,value)}catch{}};
  let currency=read('pepeland-display-currency','RUB');
  if(!Object.hasOwn(currencies,currency))currency='RUB';
  window.pplMoney=(rub)=>{const c=currencies[currency];return (currency==='RUB'?'':'≈ ')+new Intl.NumberFormat('ru-RU',{maximumFractionDigits:c.digits}).format(Number(rub)*c.rate)+' '+c.symbol};
  const currencyButton=document.getElementById('ppl-currency'),currencyMenu=document.getElementById('ppl-currency-menu');
  const languageButton=document.getElementById('ppl-language'),languageMenu=document.getElementById('ppl-language-menu');
  const pairs=[[currencyButton,currencyMenu],[languageButton,languageMenu]];
  function closeMenus(except){for(const [button,menu] of pairs){if(menu!==except){menu.hidden=true;button.setAttribute('aria-expanded','false')}}}
  function toggle(button,menu){const open=menu.hidden;closeMenus();menu.hidden=!open;button.setAttribute('aria-expanded',String(open));if(open){const selected=menu.querySelector('[aria-pressed="true"]')||menu.querySelector('button');selected?.focus({preventScroll:true})}}
  for(const [button,menu] of pairs)button.addEventListener('click',()=>toggle(button,menu));
  function displayCurrency(){const c=currencies[currency];currencyButton.textContent=c.symbol;currencyButton.setAttribute('aria-label','Валюта отображения цен: '+c.label);currencyMenu.querySelectorAll('[data-currency]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.currency===currency)));document.querySelectorAll('[data-rub-price]').forEach(el=>{el.textContent=window.pplMoney(Number(el.dataset.rubPrice))})}
  currencyMenu.addEventListener('click',e=>{const pick=e.target.closest('[data-currency]');if(!pick)return;currency=pick.dataset.currency;save('pepeland-display-currency',currency);displayCurrency();closeMenus();currencyButton.focus({preventScroll:true})});
  languageMenu.addEventListener('click',e=>{if(e.target.closest('[data-language]')){closeMenus();languageButton.focus({preventScroll:true})}});
  document.addEventListener('click',e=>{if(!e.target.closest('.ppl-control-wrap'))closeMenus()});
  document.addEventListener('keydown',e=>{const entry=pairs.find(([,menu])=>!menu.hidden);if(!entry)return;const [button,menu]=entry;if(e.key==='Escape'){e.preventDefault();closeMenus();button.focus({preventScroll:true})}else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)&&menu.contains(document.activeElement)){e.preventDefault();const items=[...menu.querySelectorAll('button')];let i=items.indexOf(document.activeElement);i=e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;items[i].focus({preventScroll:true})}});
  displayCurrency();
  const scheme=window.matchMedia('(prefers-color-scheme: dark)');
  let mode=read('pepeland-theme-mode','dark');if(!['system','light','dark'].includes(mode))mode='dark';
  function applyTheme(){document.documentElement.dataset.pplTheme=mode==='system'?(scheme.matches?'dark':'light'):mode;document.querySelectorAll('[data-theme-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeMode===mode)))}
  document.querySelectorAll('[data-theme-mode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.themeMode;save('pepeland-theme-mode',mode);applyTheme()}));
  scheme.addEventListener?.('change',()=>{if(mode==='system')applyTheme()});applyTheme();
})();
