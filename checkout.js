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
        if(blob.type.startsWith('image/')){const img=document.createElement('img');img.src=url;img.alt='';row.prepend(img);}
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
    main.innerHTML=`<section class="skin-flow ppl-checkout"><a class="flow-back" href="#product/${esc(p.id)}">← Назад к скину</a>
      <div class="flow-grid"><aside class="flow-side"><div class="flow-card">${window.skinTile?window.skinTile(p,true):'<img alt="" src="'+esc(p.render)+'">'}</div>
      <div class="flow-selected-note"><strong>Выбранный скин</strong><span>${esc(p.name)}</span></div></aside>
      <div class="flow-content"><form class="ppl-checkout-form flow-panel">
      <h1>Оформление заказа</h1>
      <h2>Параметры скина</h2><fieldset><legend>Модель рук</legend>
      <div class="ppl-model-options"><label><input type="radio" name="model" value="Classic" checked><img class="ppl-model-head" src="assets/model-steve.png" alt=""><span>Классические</span></label><label><input type="radio" name="model" value="Slim"><img class="ppl-model-head" src="assets/model-alex.png" alt=""><span>Тонкие</span></label></div></fieldset>
      <label class="ppl-checkout-label">Описание<textarea name="brief" required maxlength="800" placeholder="Опишите цвета, детали и идею скина"></textarea></label>
      <div class="ppl-checkout-label">Референсы <span class="ppl-checkout-hint">Необязательно</span></div>
      <div class="ppl-drop"><input type="file" multiple accept="image/*,application/pdf" hidden><button type="button" class="ppl-file-button">Выбрать файлы</button><span>или перетащите сюда</span></div>
      <p class="ppl-checkout-hint">До 5 изображений или PDF, до 5 МБ каждый. Файлы остаются на этом устройстве.</p>
      <div class="ppl-ref-list"></div><p class="ppl-checkout-error" role="alert"></p>
      <div class="ppl-checkout-total"><span>Стоимость</span><strong>${p.price} ${esc(p.currency)}</strong></div>
      <button class="ppl-confirm" type="submit">Подтвердить демозаказ</button>
      <p class="ppl-checkout-hint">С демобаланса спишется ${p.price} токенов. Реальных платежей нет.</p>
      </form></div></div></section>`;
    const form=main.querySelector('form'), input=form.querySelector('input[type=file]'), drop=form.querySelector('.ppl-drop'), list=form.querySelector('.ppl-ref-list'), error=form.querySelector('[role=alert]'), submit=form.querySelector('[type=submit]');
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
    form.onsubmit=async e=>{
      e.preventDefault();if(busy)return;
      const brief=form.elements.brief.value.trim(),model=form.elements.model.value;
      if(!brief){error.textContent='Добавьте описание скина.';return;}
      if(window.shop.balance()<p.price){error.textContent='Недостаточно токенов.';return;}
      busy=true;submit.disabled=true;error.textContent='';
      let refs=[];
      try{
        refs=await storeFiles(files);
        if(!form.isConnected){await removeStored(refs);return;}
        if(!window.shop.placeSkinOrder(p.id,model,brief,refs)){await removeStored(refs);throw new Error('Не удалось оформить заказ. Проверьте баланс.');}
        committed=true;clean();observer.disconnect();
      }catch(err){error.textContent=err.message||'Не удалось сохранить файлы.';}
      finally{if(!committed){busy=false;submit.disabled=false;}}
    };
  };
})();
