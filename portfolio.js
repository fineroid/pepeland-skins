(() => {
  'use strict';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const DRAG_SENSITIVITY=.024;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icons={
    reset:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 1 3 6.7M3 5v7h7"/></svg>',
    walk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="14" cy="4" r="2"/><path d="m8 21 4-7-2-4 3-3 3 5 4 1M12 14l5 3 1 4M10 10l-4 3"/></svg>'
  };
  function rotateX(v,t){const c=Math.cos(t),s=Math.sin(t);return [v[0],v[1]*c-v[2]*s,v[1]*s+v[2]*c];}
  function rotateY(v,t){const c=Math.cos(t),s=Math.sin(t);return [v[0]*c+v[2]*s,v[1],-v[0]*s+v[2]*c];}
  const add=(a,b)=>a.map((v,i)=>v+b[i]);
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  function mountPortfolio(host,p,explicit=null){
    if(!host||!p)return;
    const provided=explicit||window.portfolioSkins?.[p.id];
    const skins=Array.isArray(provided)&&provided.length?provided.slice(0,4):Array.from({length:4},(_,i)=>({name:p.author||p.name,slim:false}));
    const ids=['gamdav','finner','mabron','cloudy'];
    const first=Math.max(0,ids.indexOf(p.id));
    const demos=new Map();
    function demoSource(i){
      if(!demos.has(i))demos.set(i,window.skinPNG?.(ids[(first+i)%ids.length],0,skins[i].slim?'Slim':'Classic'));
      return demos.get(i);
    }
    const loads=skins.map(()=>({image:null,demo:false,failed:false}));
    host.innerHTML=`<section class="ppl-portfolio"><div class="ppl-portfolio-head"><h2>Портфолио</h2><span class="pf-count"></span></div>
      <div class="pf-layout"><div class="pf-view"><canvas class="pf-canvas" tabindex="0" aria-label="Трёхмерная модель скина. Поворачивайте перетаскиванием или стрелками."></canvas>
      <div class="pf-view-bar"><span class="pf-name"></span><div class="pf-actions">
      <button type="button" class="pf-walk" aria-pressed="false">${icons.walk}<span>Ходьба</span></button>
      <button type="button" class="pf-reset" aria-label="Сбросить вид" title="Сбросить вид">${icons.reset}</button></div></div></div>
      <div class="pf-thumbs" role="group" aria-label="Образы"></div></div></section>`;
    const root=host.querySelector('.ppl-portfolio'),canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');
    if(!ctx)return;
    const thumbs=root.querySelector('.pf-thumbs'),walkButton=root.querySelector('.pf-walk');
    root.querySelector('.pf-count').textContent=skins.length+' '+(skins.length===1?'образ':'образа');
    if(explicit){root.querySelector('.ppl-portfolio-head h2').textContent='3D-предпросмотр';root.querySelector('.pf-count').hidden=true;root.querySelector('.pf-layout').style.gridTemplateColumns='minmax(0,1fr)';thumbs.hidden=true;thumbs.style.display='none';}
    const shades=new Map();
    let index=0, yaw=.45,pitch=-.18,walking=false,raf=0,texture=null,drag=null,disposed=false,phase=0;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    function view(v){return rotateX(rotateY(v,yaw),pitch);}
    function draw(){
      if(disposed||!root.isConnected)return;
      const rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height;
      if(!w||!h)return;
      const dpr=Math.min(window.devicePixelRatio||1,2);
      const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
      if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=false;
      const scale=Math.min(h/39,w/22),cx=w/2,cy=h*.50;
      ctx.save();ctx.translate(cx,h*.89);ctx.scale(1,.24);
      const shadow=ctx.createRadialGradient(0,0,0,0,0,scale*7);
      shadow.addColorStop(0,'rgba(0,0,0,.40)');shadow.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=shadow;ctx.beginPath();ctx.arc(0,0,scale*7,0,Math.PI*2);ctx.fill();ctx.restore();
      if(!texture){ctx.fillStyle='#a1a1aa';ctx.font='14px Inter, sans-serif';ctx.textAlign='center';ctx.fillText(loads[index].failed?'Скин недоступен':'Загрузка скина…',cx,cy);return;}
      const slim=!!skins[index].slim,aw=slim?3:4,faces=[];
      function part(center,dims,uv,outerUV,inflate,pivot,turn){
        const [bw,bh,bd]=dims;
        function transform(v){
          const q=add(center,v);
          const turned=pivot?add(pivot,rotateX(sub(q,pivot),turn)):q;
          return view(sub(turned,[0,16,0]));
        }
        function normal(n){return view(pivot?rotateX(n,turn):n);}
        function layer(extra,origin){
          if(!origin)return;
          const x=bw/2+extra,y=bh/2+extra,z=bd/2+extra;
          const specs=[
            [[[-x,-y,z],[x,-y,z],[-x,y,z]], [0,0,1], [bd,bd,bw,bh]],
            [[[x,-y,-z],[-x,-y,-z],[x,y,-z]], [0,0,-1], [bd+bw+bd,bd,bw,bh]],
            [[[-x,-y,-z],[-x,-y,z],[-x,y,-z]], [-1,0,0], [0,bd,bd,bh]],
            [[[x,-y,z],[x,-y,-z],[x,y,z]], [1,0,0], [bd+bw,bd,bd,bh]],
            [[[-x,-y,-z],[x,-y,-z],[-x,-y,z]], [0,-1,0], [bd,0,bw,bd]],
            [[[-x,y,z],[x,y,z],[-x,y,-z]], [0,1,0], [bd+bw,0,bw,bd]]
          ];
          for(const [corners,n,uvRect] of specs){
            const norm=normal(n);if(norm[2]<=.001)continue;
            const q=corners.map(transform),r=uvRect.slice();r[0]+=origin[0];r[1]+=origin[1];
            faces.push({q,r,depth:(q[1][2]+q[2][2])/2,light:clamp(.81+.19*(-norm[1])+.11*norm[2]+.05*(-norm[0]),.62,1.08)});
          }
        }
        layer(0,uv);layer(inflate,outerUV);
      }
      const swing=walking?Math.sin(phase)*.72:0;
      part([0,4,0],[8,8,8],[0,0],[32,0],.5,null,0);
      part([0,14,0],[8,12,4],[16,16],[16,32],.25,null,0);
      part([-4-aw/2,14,0],[aw,12,4],[40,16],[40,32],.25,[-4-aw/2,8,0],-swing);
      part([4+aw/2,14,0],[aw,12,4],[32,48],[48,48],.25,[4+aw/2,8,0],swing);
      part([-2,26,0],[4,12,4],[0,16],[0,32],.25,[-2,20,0],swing);
      part([2,26,0],[4,12,4],[16,48],[0,48],.25,[2,20,0],-swing);
      faces.sort((a,b)=>a.depth-b.depth);
      for(const {q,r,light} of faces){
        const [u,v,sw,sh]=r;
        const pt=q.map(a=>[cx+a[0]*scale,cy+a[1]*scale]);
        const [a,b,c]=pt;
        ctx.save();
        ctx.transform((b[0]-a[0])/sw,(b[1]-a[1])/sw,(c[0]-a[0])/sh,(c[1]-a[1])/sh,a[0],a[1]);
        const level=Math.round(light*20)/20;
        let shaded=shades.get(level);
        if(!shaded){
          shaded=document.createElement('canvas');shaded.width=64;shaded.height=64;
          const paint=shaded.getContext('2d');paint.imageSmoothingEnabled=false;
          paint.drawImage(texture,0,0,64,64);
          if(level<1){paint.globalCompositeOperation='source-atop';paint.fillStyle='rgba(0,0,0,'+((1-level)*.65)+')';paint.fillRect(0,0,64,64);}
          shades.set(level,shaded);
        }
        ctx.drawImage(shaded,u,v,sw,sh,0,0,sw,sh);
        ctx.restore();
      }
    }
    function stop(){if(raf)cancelAnimationFrame(raf);raf=0;}
    let last=0;
    function frame(t){
      raf=0;if(!root.isConnected){dispose();return;}
      if(!walking||document.hidden)return;
      if(last)phase+=(Math.min(t-last,50)/1000)*5.5;
      last=t;draw();raf=requestAnimationFrame(frame);
    }
    function animate(){stop();last=0;if(walking&&!document.hidden)raf=requestAnimationFrame(frame);else draw();}
    function setWalk(value){walking=value;walkButton.setAttribute('aria-pressed',String(value));animate();}
    function label(i){
      const skin=skins[i],nick=skin.name||p.name||p.author||'Скин';
      return explicit?nick:nick+' · Образ '+(i+1)+(loads[i].demo?' · Демо':'');
    }
    function updateLabels(i){
      const button=thumbs.children[i];
      if(button){button.title=label(i);button.setAttribute('aria-label',label(i));}
      if(index===i){
        root.querySelector('.pf-name').textContent=label(i);
        root.querySelector('.pf-name').title=label(i);
      }
    }
    function select(i){
      index=i;texture=loads[i].image;shades.clear();phase=0;
      [...thumbs.children].forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
      updateLabels(i);draw();
    }
    skins.forEach((skin,i)=>{
      const button=document.createElement('button');button.type='button';button.className='pf-thumb';
      const preview=document.createElement('canvas');preview.width=32;preview.height=32;preview.setAttribute('aria-hidden','true');
      const name=document.createElement('span');name.textContent=String(i+1).padStart(2,'0');
      button.append(preview,name);thumbs.append(button);updateLabels(i);
      button.onclick=()=>select(i);
      function load(src,isDemo){
        if(disposed)return;
        loads[i].demo=isDemo;updateLabels(i);
        if(!src){loads[i].failed=true;return;}
        const img=new Image();
        img.referrerPolicy='no-referrer';
        img.onload=()=>{
          if(disposed)return;
          loads[i].image=img;
          const c=preview.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,32,32);
          c.drawImage(img,8,8,8,8,0,0,32,32);c.drawImage(img,40,8,8,8,0,0,32,32);
          updateLabels(i);
          if(index===i){texture=img;shades.clear();draw();}
        };
        img.onerror=()=>{
          if(disposed)return;
          if(!isDemo&&!explicit)load(demoSource(i),true);
          else{loads[i].failed=true;updateLabels(i);if(index===i)draw();}
        };
        img.src=src;
      }
      load(skin.src||demoSource(i),!skin.src);
    });
    canvas.addEventListener('pointerdown',e=>{
      if(e.button!==0||drag)return;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.classList.add('is-dragging');
    });
    canvas.addEventListener('pointermove',e=>{
      if(!drag||drag.id!==e.pointerId)return;
      yaw+=(e.clientX-drag.x)*DRAG_SENSITIVITY;pitch=clamp(pitch-(e.clientY-drag.y)*DRAG_SENSITIVITY,-1.25,1.25);
      drag.x=e.clientX;drag.y=e.clientY;draw();
    });
    function end(e){if(drag?.id===e.pointerId){drag=null;canvas.classList.remove('is-dragging');}}
    canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('lostpointercapture',end);
    canvas.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
      e.preventDefault();
      if(e.key==='Home'){yaw=.45;pitch=-.18;}
      if(e.key==='ArrowLeft')yaw-=.15;if(e.key==='ArrowRight')yaw+=.15;
      if(e.key==='ArrowUp')pitch=clamp(pitch+.15,-1.25,1.25);
      if(e.key==='ArrowDown')pitch=clamp(pitch-.15,-1.25,1.25);draw();
    });
    walkButton.onclick=()=>setWalk(!walking);
    root.querySelector('.pf-reset').onclick=()=>{yaw=.45;pitch=-.18;phase=0;draw();};
    const resize=new ResizeObserver(draw);resize.observe(canvas);
    const visibility=()=>animate();document.addEventListener('visibilitychange',visibility);
    const observer=new MutationObserver(()=>{if(!root.isConnected)dispose();});
    function dispose(){
      if(disposed)return;disposed=true;stop();resize.disconnect();observer.disconnect();
      document.removeEventListener('visibilitychange',visibility);
    }
    observer.observe(document.body,{childList:true,subtree:true});
    select(0);
  }
  window.mountPortfolio=mountPortfolio;
  window.mountOrderSkinPreview=(host,order)=>{
    if(!host||!order||!/^data:image\/png;base64,/.test(order.result||''))return;
    const img=new Image();
    img.onload=()=>{
      if(!host.isConnected)return;
      if(img.naturalHeight!==64){host.textContent='Для PNG 64×32 доступен просмотр текстуры выше.';return;}
      mountPortfolio(host,{id:order.id,name:'Результат'},[{name:'Результат заказа',src:order.result,slim:order.model==='Slim'}]);
    };img.src=order.result;
  };
})();

