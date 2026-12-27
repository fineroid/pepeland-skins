(() => {
  'use strict';
  const MAX_COUNT=5, MAX_FILE=5*1024*1024, MAX_FALLBACK=1024*1024;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  function database(){
    return new Promise((resolve,reject)=>{
      if(!window.indexedDB){reject(new Error('IndexedDB недоступна'));return;}
      const req=indexedDB.open('pepeland-references-v1',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('files');
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
      req.onblocked=()=>reject(new Error('Хранилище занято'));
    });
  }
  async function dbOp(mode,action){
    const db=await database();
    try{return await new Promise((resolve,reject)=>{
      const tx=db.transaction('files',mode), req=action(tx.objectStore('files'));
      let result;req.onsuccess=()=>{result=req.result;};
      tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Хранилище недоступно'));
    });}finally{db.close();}
  }
  function dataURL(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Не удалось прочитать файл. Выберите его заново.'));reader.readAsDataURL(file);});}
  async function storeFiles(files){
    const refs=[];
    try{
      for(const file of files){
        const id=uid();
        const meta={id,name:file.name,type:file.type,size:file.size};
        try{await dbOp('readwrite',store=>store.put(file,id));meta.storage='idb';}
        catch{
          if(file.size>MAX_FALLBACK)throw new Error('Без IndexedDB файл не может превышать 1 МБ.');
          const value=await dataURL(file);
          try{localStorage.setItem('pepeland-ref-'+id,value);}catch{throw new Error('Недостаточно места в локальном хранилище.');}
          meta.storage='local';
        }
        refs.push(meta);
      }
      return refs;
    }catch(error){await removeStored(refs);throw error;}
  }
  async function removeStored(refs){
    await Promise.all(refs.map(async ref=>{
      try{if(ref.storage==='idb')await dbOp('readwrite',s=>s.delete(ref.id));else localStorage.removeItem('pepeland-ref-'+ref.id);}catch{}
    }));
  }
  async function readRef(ref){
    if(ref.storage==='idb')return dbOp('readonly',s=>s.get(ref.id));
    if(ref.storage==='local'){
      const url=localStorage.getItem('pepeland-ref-'+ref.id);
      if(!url)return null;
      const match=/^data:(image\/[a-z0-9.+-]+|application\/pdf);base64,([A-Za-z0-9+/]*={0,2})$/i.exec(url);
      if(!match||match[1].toLowerCase()!==String(ref.type).toLowerCase())return null;
      const binary=atob(match[2]),bytes=new Uint8Array(binary.length);
      for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
      return new Blob([bytes],{type:match[1]});
    }
    return null;
  }
  window.showOrderReferences=(host,refs)=>{
    const section=document.createElement('section');section.className='ppl-order-refs';
    section.innerHTML='<h3>Референсы</h3>';
    host.append(section);
    for(const ref of refs){
      const row=document.createElement('div');row.className='ppl-ref-row';row.textContent=ref.name;section.append(row);
      readRef(ref).then(blob=>{
        if(!blob){row.append(' · Файл недоступен на этом устройстве');return;}
        const url=URL.createObjectURL(blob);
        if(blob.type.startsWith('image/')){
          const preview=document.createElement('button');preview.type='button';preview.className='ppl-ref-preview';
          preview.setAttribute('aria-label','Увеличить изображение '+ref.name);
          const img=document.createElement('img');img.src=url;img.alt='';preview.append(img);row.prepend(preview);
          preview.onclick=()=>{
            const dialog=document.createElement('dialog');dialog.className='ppl-ref-dialog';
            dialog.setAttribute('aria-label',ref.name);
            const close=document.createElement('button');close.type='button';close.textContent='Закрыть';
            const full=document.createElement('img');full.src=url;full.alt=ref.name;
            dialog.append(close,full);section.append(dialog);
            close.onclick=()=>dialog.close();
            dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
            dialog.addEventListener('close',()=>{dialog.remove();if(preview.isConnected)preview.focus();},{once:true});
            dialog.showModal();
          };
        }
        const link=document.createElement('a');link.href=url;link.download=ref.name;link.textContent='Скачать';row.append(link);
        const observer=new MutationObserver(()=>{if(!row.isConnected){URL.revokeObjectURL(url);observer.disconnect();}});
        observer.observe(document.body,{childList:true,subtree:true});
      }).catch(()=>{row.append(' · Файл недоступен');});
    }
  };
  window.showSkinCheckout=(main,p)=>{
    if(!main||!p||p.type!=='skin')return;
    const files=[];let busy=false,committed=false;
    const urls=new Set();
    const author=typeof p.author==='string'?p.author:(p.author?.name||p.author?.nickname||'');
    main.innerHTML=`<section class="ppl-checkout">
      <a class="ppl-checkout-back" href="#product/${esc(p.id)}">← Назад к скину</a>
      <form class="ppl-checkout-form">
      <header class="ppl-checkout-header"><span class="ppl-checkout-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg></span><h1>Оформление заказа</h1></header>
      <div class="ppl-checkout-product"><div class="ppl-checkout-thumb"><img alt="" src="${esc(p.render)}"></div><div class="ppl-checkout-product-text"><strong>${esc(p.name||author||'Скин')}</strong><span>Индивидуальный скин</span></div><strong class="ppl-checkout-price">${esc(p.price)} ${esc(p.currency)}</strong></div>
      <div class="ppl-checkout-section"><fieldset><legend>Модель рук</legend>
      <div class="ppl-model-options"><label><input type="radio" name="model" value="Classic" checked><img class="ppl-model-head" src="assets/model-steve.png" alt=""><span>Стив · классические</span></label><label><input type="radio" name="model" value="Slim"><img class="ppl-model-head" src="assets/model-alex.png" alt=""><span>Алекс · тонкие</span></label></div></fieldset></div>
      <label class="ppl-checkout-label">Описание<textarea name="brief" required maxlength="800" placeholder="Опишите цвета, детали и идею скина" aria-describedby="ppl-brief-count"></textarea><span class="ppl-brief-count" id="ppl-brief-count">0/800</span></label>
      <div class="ppl-checkout-label">Референсы <span class="ppl-checkout-hint">Необязательно</span></div>
      <div class="ppl-drop"><input type="file" multiple accept="image/*,application/pdf" hidden><button type="button" class="ppl-file-button">Выбрать файлы</button><span>или перетащите сюда</span></div>
      <p class="ppl-checkout-hint">До 5 изображений или PDF, до 5 МБ каждый. Файлы остаются на этом устройстве.</p>
      <div class="ppl-ref-list"></div><p class="ppl-checkout-error" role="alert"></p>
      <button class="ppl-confirm" type="submit">Перейти к оплате</button>
      <p class="ppl-checkout-hint">Стоимость спишется с демобаланса. Реальных платежей нет.</p>
      </form></section>`;
    const form=main.querySelector('form'), input=form.querySelector('input[type=file]'), drop=form.querySelector('.ppl-drop'), list=form.querySelector('.ppl-ref-list'), error=form.querySelector('[role=alert]'), submit=form.querySelector('[type=submit]');
    const briefInput=form.elements.brief, count=form.querySelector('.ppl-brief-count');
    briefInput.addEventListener('input',()=>{count.textContent=briefInput.value.length+'/800';});
    const clean=()=>{for(const url of urls)URL.revokeObjectURL(url);urls.clear();};
    function draw(){
      clean();list.replaceChildren();
      files.forEach((file,index)=>{
        const row=document.createElement('div');row.className='ppl-ref-row';
        if(file.type.startsWith('image/')){const img=document.createElement('img');const url=URL.createObjectURL(file);urls.add(url);img.src=url;img.alt='';row.append(img);}
        const name=document.createElement('span');name.textContent=file.name;row.append(name);
        const remove=document.createElement('button');remove.type='button';remove.textContent='Удалить';remove.setAttribute('aria-label','Удалить '+file.name);
        remove.onclick=()=>{files.splice(index,1);draw();};row.append(remove);list.append(row);
      });
    }
    function add(incoming){
      if(busy)return;
      error.textContent='';
      for(const file of incoming){
        if(files.length>=MAX_COUNT){error.textContent='Можно добавить до 5 файлов.';break;}
        if(!file.type.startsWith('image/')&&file.type!=='application/pdf'){error.textContent='Поддерживаются изображения и PDF.';continue;}
        if(file.size>MAX_FILE||file.size===0){error.textContent='Файл должен быть непустым и не больше 5 МБ.';continue;}
        files.push(file);
      }
      draw();
    }
    form.querySelector('.ppl-file-button').onclick=()=>input.click();
    input.onchange=()=>{add(input.files);input.value='';};
    drop.ondragover=e=>{e.preventDefault();drop.classList.add('is-over');};
    drop.ondragleave=e=>{if(!drop.contains(e.relatedTarget))drop.classList.remove('is-over');};
    drop.ondrop=e=>{e.preventDefault();drop.classList.remove('is-over');add(e.dataTransfer.files);};
    const observer=new MutationObserver(()=>{if(!form.isConnected){clean();observer.disconnect();}});
    observer.observe(document.body,{childList:true,subtree:true});
    const pay=document.createElement('dialog');
    pay.className='ppl-pay-dialog';
    pay.setAttribute('aria-labelledby','ppl-pay-title');
    pay.innerHTML=`<div class="ppl-pay-head">
      <span class="ppl-pay-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg></span>
      <h2 id="ppl-pay-title">${esc(p.name||author||'Скин')}</h2>
      <button class="ppl-pay-close" type="button" aria-label="Закрыть">×</button></div>
      <div class="ppl-pay-body">
      <div class="ppl-pay-person"><img src="assets/profile.png" alt=""><div><strong>Gamdav_</strong><span>Покупка для себя</span></div></div>
      <div class="ppl-pay-wallet"><span class="ppl-wallet-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="15" rx="3"/><path d="M21 11h-6a2 2 0 0 0 0 4h6"/></svg></span><div><span>Кошелёк</span><strong class="ppl-pay-balance"></strong></div></div>
      <div class="ppl-pay-cost"><span>Стоимость</span><strong>${esc(p.price)} ${esc(p.currency)}</strong></div>
      <p class="ppl-pay-warning" role="status" hidden></p>
      <p class="ppl-pay-error" role="alert" hidden></p>
      <button type="button" class="ppl-pay-submit">Купить за ${esc(p.price)} ${esc(p.currency)}</button>
      <button type="button" class="ppl-pay-return" hidden>Вернуться к заказу</button>
      <p class="ppl-pay-note">Демооплата токенами. Реальных платежей нет.</p></div>`;
    form.parentElement.append(pay);
    const close=pay.querySelector('.ppl-pay-close'), buy=pay.querySelector('.ppl-pay-submit'),
      back=pay.querySelector('.ppl-pay-return'), wallet=pay.querySelector('.ppl-pay-wallet'),
      balance=pay.querySelector('.ppl-pay-balance'), warning=pay.querySelector('.ppl-pay-warning'),
      payError=pay.querySelector('.ppl-pay-error');
    let pending=null;
    function demoTokens(n){
      const last=n%10, lastTwo=n%100;
      return n+' '+(lastTwo>=11&&lastTwo<=14?'демотокенов':last===1?'демотокен':last>=2&&last<=4?'демотокена':'демотокенов');
    }
    function refreshBalance(){
      const available=window.shop.balance(), deficit=Math.max(0,p.price-available);
      balance.textContent='Доступно '+demoTokens(available);
      wallet.classList.toggle('is-short',deficit>0);
      warning.hidden=deficit===0;
      warning.textContent=deficit?'Недостаточно средств. Не хватает '+demoTokens(deficit)+'.':'';
      buy.hidden=deficit>0;back.hidden=deficit===0;
      return deficit===0;
    }
    function dismiss(){if(!busy)pay.close();}
    close.onclick=dismiss;back.onclick=dismiss;
    pay.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
    pay.addEventListener('click',e=>{if(e.target===pay)dismiss();});
    pay.addEventListener('close',()=>{if(pay.open)return;pending=null;if(submit.isConnected)submit.focus();});
    form.onsubmit=e=>{
      e.preventDefault();if(busy||pay.open)return;
      const brief=form.elements.brief.value.trim(),model=form.elements.model.value;
      if(!brief){error.textContent='Добавьте описание скина.';briefInput.focus();return;}
      if(!['Classic','Slim'].includes(model)){error.textContent='Выберите модель рук.';return;}
      pending={brief,model};error.textContent='';payError.hidden=true;
      refreshBalance();pay.showModal();close.focus();
    };
    buy.onclick=async ()=>{
      if(busy||!pending||!pay.open)return;
      if(!refreshBalance())return;
      const {brief,model}=pending;
      busy=true;buy.disabled=true;close.disabled=true;submit.disabled=true;payError.hidden=true;
      let refs=[];
      try{
        refs=await storeFiles(files);
        if(!form.isConnected){await removeStored(refs);return;}
        if(!refreshBalance()){await removeStored(refs);return;}
        if(!window.shop.placeSkinOrder(p.id,model,brief,refs)){
          await removeStored(refs);throw new Error('Не удалось оформить заказ. Проверьте баланс.');
        }
        committed=true;clean();observer.disconnect();
        if(pay.open)pay.close();
      }catch(err){
        payError.textContent=err.message||'Не удалось сохранить файлы.';payError.hidden=false;
      }finally{
        if(!committed){busy=false;buy.disabled=false;close.disabled=false;submit.disabled=false;}
      }
    };
  };
})();
