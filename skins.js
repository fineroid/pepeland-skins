(function(){
'use strict';
const palettes={
 gamdav:{skin:'#eee9d9',hair:'#ece5d1',dark:'#302b32',shirt:'#73c6eb',coat:'#875333',trim:'#e9ae42',pants:'#343746',boot:'#49352f',kind:'skull'},
 cloudy:{skin:'#c58b73',hair:'#e2d8c1',dark:'#39302e',shirt:'#e8e5dc',coat:'#e8e5dc',trim:'#263c72',pants:'#397b9d',boot:'#30353c',kind:'cloudy'},
 finner:{skin:'#ec8835',hair:'#b95422',dark:'#392d29',shirt:'#f2dbab',coat:'#285a43',trim:'#e9b64d',pants:'#4f4235',boot:'#654431',kind:'fox'},
 mabron:{skin:'#e3ae89',hair:'#29243e',dark:'#292139',shirt:'#aa81d9',coat:'#69409b',trim:'#f1c261',pants:'#38304f',boot:'#473252',kind:'mage'},
 pilot:{skin:'#d7a07d',hair:'#73513a',dark:'#322c31',shirt:'#79a9c5',coat:'#71513d',trim:'#deb965',pants:'#374359',boot:'#483830',kind:'pilot'},
 knight:{skin:'#e2b495',hair:'#a8aabc',dark:'#30364c',shirt:'#9faec2',coat:'#52627d',trim:'#e4b85c',pants:'#384357',boot:'#47536b',kind:'knight'},
 herbal:{skin:'#dca780',hair:'#69503b',dark:'#364039',shirt:'#d4d7a1',coat:'#557348',trim:'#d8b456',pants:'#4b493c',boot:'#604332',kind:'herbal'},
 suit:{skin:'#242b38',hair:'#242b38',dark:'#202633',shirt:'#f4eee3',coat:'#303849',trim:'#e7464d',pants:'#262d3b',boot:'#252936',kind:'suit'},
 band:{skin:'#28c8c0',hair:'#28c8c0',dark:'#138e94',shirt:'#f5f0df',coat:'#23c8c0',trim:'#f5f0df',pants:'#168a92',boot:'#168a92',kind:'band'},
 redband:{skin:'#dc494e',hair:'#dc494e',dark:'#9c303c',shirt:'#f5f0df',coat:'#dc494e',trim:'#f5f0df',pants:'#9c303c',boot:'#9c303c',kind:'band'},
 goldband:{skin:'#e3a736',hair:'#e3a736',dark:'#a76a22',shirt:'#f5f0df',coat:'#e3a736',trim:'#f5f0df',pants:'#a76a22',boot:'#a76a22',kind:'band'}
};
function pal(id,v){let p={...(palettes[id]||palettes.gamdav)};if(v&&p.kind!=='band'){p.coat=v===1?'#286b86':'#a04c61';p.shirt=v===1?'#81bde9':'#f29a82';p.trim=v===1?'#efc465':'#e7b45b';}return p}
function rgb(c){return [1,3,5].map(i=>parseInt(c.slice(i,i+2),16))}
function shade(c,k){return '#'+rgb(c).map(n=>Math.max(0,Math.min(255,Math.round(n*k))).toString(16).padStart(2,'0')).join('')}
function noise(x,y,s){return ((x*37+y*71+s*19+x*y*13)%101)/101}
function face(p,side,x,y,w,h,part){
 let c=p.coat, k=p.kind, a=Math.floor(x*8/w), b=Math.floor(y*8/h), r=noise(x,y,part.length);
 if(part==='head'){
 c=p.skin;
 if(side==='front'){
 if(k==='skull'){
 if(b===1&&(a===1||a===6))return '#c7bfaa';
 if((b===2||b===3)&&(a===1||a===2||a===5||a===6))return b===2?shade(p.dark,.85):p.dark;
 if(b===4&&(a===3||a===4))return '#817c75';
 if(b===5&&(a===1||a===6))return '#a39880';
 if(b===5&&(a===3||a===4))return p.dark;
 if(b===6&&a>=2&&a<=5)return a%2?'#c3b79d':'#8c806c';
 if(b===7&&(a===2||a===5))return '#a89c83';
 }else if(k==='cloudy'){
 if(b<2||(b===2&&(a<2||a>5)))c=p.hair;
 if((b===3||b===4)&&a>=1&&a<=6)c=(a===1||a===6||a===3||a===4)?p.dark:'#d9ac58';
  }else if(k==='fox'){
 if(b>=5&&a>=1&&a<=6)c='#f8dfaf';
 if(b===2&&(a===1||a===2||a===5||a===6))return '#a34620';
 if((b===3||b===4)&&(a===2||a===5))return b===3?'#292936':'#573e2d';
 if(b===4&&(a===1||a===6))return '#f9bc68';
 if(b===6&&a===4)return '#a75131';
 }else{
 if(b<2||(b===2&&(a<2||a>5)))c=p.hair;
 if(b===3&&(a===1||a===2||a===5||a===6))return k==='mage'?'#367481':p.dark;
 if(b===4&&(a===2||a===5)&&k==='mage')return '#69ebee';
 if(b===4&&(a===1||a===6)&&k==='mage')return '#477f91';
 if(b===6&&(a===3||a===4))return '#a16b61';
 }
 }else if(k!=='skull')c=p.hair;
 }else if(part==='arm'){
 if(k==='cloudy'){c=b===0?p.shirt:b===1?p.trim:p.skin;return r<.11?shade(c,.88):r>.87?shade(c,1.10):c;}
 c=p.shirt;if(b>=6)c=p.skin;else if(b===5)c=p.trim;
 if(b===6&&side==='front'&&(a===0||a===7))c=shade(p.skin,.84);
 if(b===7&&side==='front'&&(a===2||a===5))c=shade(p.skin,.88);
 if(b===1&&side==='front'&&(a===0||a===1))c=shade(p.shirt,1.12);
 if(b===4&&side==='front'&&a===6)c=shade(p.shirt,.83);
 if(side==='back'&&b<5&&k==='mage')c=p.coat;
 }else if(part==='leg'){if(k==='cloudy'){c=b>=7?p.boot:p.pants;}else{c=b>=5?p.boot:p.pants;if(b===5)c=p.trim;if(b===7)c=shade(p.boot,.8)}}
 else if(part==='torso'){
 c=p.coat;
 if(side==='front'){
 if(b<2&&a>=2&&a<=5)c=p.shirt;
 if(k==='cloudy'){
 c=p.shirt;
 if(b===0&&a>=2&&a<=5)c=p.trim;
 if(b>=2&&b<=5&&a>=2&&a<=5)c=(a+b)%4===0?'#ab343d':p.trim;
 }else if(k==='skull'){
 c=p.shirt;
 if(a===1||a===6)c=p.coat;
 if(b===1&&(a===1||a===6))c=p.trim;
 if(b===6)c=p.coat;
 if(b===6&&(a===3||a===4))c=p.trim;
 if(b===3&&(a===3||a===4))c=shade(p.shirt,.87);
 }else if(k==='suit'){
 if(b<6&&a>=2&&a<=5)c=p.shirt;
 if(b===2&&(a===2||a===3||a===4||a===5))c=p.trim;
 if(b>=3&&(a===3||a===4))c='#475064';
 }else{
 if(b<4&&a>=2&&a<=5)c=p.shirt;
 if(a===1||a===6)c=p.trim;
 if(b===4&&(a===2||a===5))c=p.trim;
 if(k==='mage'&&b===4&&(a===3||a===4))c='#79e0e6';
 }
 }else if(side==='back'&&b===6)c=p.trim;
 }else if(part==='band'){c=(b===2||b===3||b===4)?p.trim:p.coat}
 else if(part==='hair')c=p.hair;
 else if(part==='ear')c=(a>=2&&a<=5&&b>=2&&b<=5)?p.dark:p.skin;
 else if(part==='trim')c=p.trim;
 if(r<.11)return shade(c,.88);if(r>.87)return shade(c,1.10);return c;
}
window.skinArt=function(id,angle=0,variant=0,model='Classic'){
 let p=pal(id,variant), k=p.kind, faces=[], t=(28+Number(angle||0))*Math.PI/180, co=Math.cos(t), si=Math.sin(t), el=.31;
 function rot(v){return [v[0]*co+v[2]*si,v[1],-v[0]*si+v[2]*co]}
 function proj(v){let [x,y,z]=rot(v);return [x, -y*Math.cos(el)+z*Math.sin(el)]}
 function depth(v){let [x,y,z]=rot(v);return z*Math.cos(el)+y*Math.sin(el)}
 function box(x,y,z,w,h,d,part,col){
 let X=x+w,Y=y+h,Z=z+d;
 let specs=[
 ['front',[[x,Y,Z],[X,Y,Z],[X,y,Z],[x,y,Z]], [0,0,1],w,h,1],
 ['back',[[X,Y,z],[x,Y,z],[x,y,z],[X,y,z]], [0,0,-1],w,h,.78],
 ['right',[[X,Y,Z],[X,Y,z],[X,y,z],[X,y,Z]], [1,0,0],d,h,.72],
 ['left',[[x,Y,z],[x,Y,Z],[x,y,Z],[x,y,z]], [-1,0,0],d,h,.86],
 ['top',[[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]], [0,1,0],w,d,1.16],
 ['bottom',[[x,y,Z],[X,y,Z],[X,y,z],[x,y,z]], [0,-1,0],w,d,.63]];
 for(let [side,q,n,ww,hh,light] of specs){
 let normal=rot(n);if(normal[2]*Math.cos(el)+normal[1]*Math.sin(el)<=.001)continue;
 let nx=Math.max(1,Math.round(ww)),ny=Math.max(1,Math.round(hh));
 function interp(u,v){return [0,1,2].map(i=>q[0][i]*(1-u)*(1-v)+q[1][i]*u*(1-v)+q[2][i]*u*v+q[3][i]*(1-u)*v)}
 let cells=[];
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
 let color=col||face(p,side,i,j,nx,ny,part);
 cells.push([ [interp(i/nx,j/ny),interp((i+1)/nx,j/ny),interp((i+1)/nx,(j+1)/ny),interp(i/nx,(j+1)/ny)],shade(color,light)]);
 }
 faces.push({q,cells,dep:q.reduce((a,v)=>a+depth(v),0)/4,edge:shade(col||face(p,side,0,0,nx,ny,part),light*.68)});
 }
 }
 if(k==='band'){
 // Fabric wraps around an open head opening.
 box(-5,15,3.2,10,3,1.1,'band');
 box(-5,15,-4.3,10,3,1.1,'band');
 box(-5,15,-3.2,1.1,3,6.4,'band');
 box(3.9,15,-3.2,1.1,3,6.4,'band');
 box(-5.08,16.1,3.22,10.16,.65,1.16,'trim',p.trim);
 box(-5.08,16.1,-4.38,1.16,.65,7.6,'trim',p.trim);
 box(3.92,16.1,-4.38,1.16,.65,7.6,'trim',p.trim);
 box(-5.8,15.2,-5.4,3.4,3.3,2.4,'band');
 box(-6.9,14,-7.5,2.4,3.1,2.6,'band');
 box(-8.1,12.8,-9.3,2.2,2.6,2.4,'band');
 box(-8.9,12.2,-10.8,1.8,1.7,2,'band');
 box(-4,13.8,-7.7,2.1,3.4,2.6,'band');
 box(-3.1,12.6,-9.6,2,2.8,2.4,'band');
 box(-2.4,12,-11,1.8,1.8,2,'band');
 box(-5.95,16.3,-5.55,3.6,.65,2.7,'trim',p.trim);
 box(-6.95,15,-7.55,2.5,.55,2.7,'trim',p.trim);
 box(-8.15,13.6,-9.35,2.3,.55,2.5,'trim',p.trim);
 box(-3.15,13.5,-9.65,2.1,.55,2.5,'trim',p.trim);
 }else if(k==='suit'){
 box(-4,9,-2,8,11,4,'torso');
 box(-8,9,-2,4,10,4,'arm',p.coat);box(4,9,-2,4,10,4,'arm',p.coat);
 box(-3,19,-2.3,6,1.4,4.6,'trim',p.shirt);
 // Shirt front, stepped lapels, and folded bow.
 box(-1.7,14,2.02,3.4,5.2,.22,'trim',p.shirt);
 box(-.48,14,2.25,.96,3.8,.22,'trim','#475064');
 box(-3.7,17.1,2.05,1.8,2.5,.42,'trim',shade(p.coat,1.25));
 box(-2.9,15.6,2.05,1.6,1.6,.42,'trim',shade(p.coat,1.25));
 box(-2.1,14.3,2.05,1.3,1.5,.42,'trim',shade(p.coat,1.25));
 box(1.9,17.1,2.05,1.8,2.5,.42,'trim',shade(p.coat,1.25));
 box(1.3,15.6,2.05,1.6,1.6,.42,'trim',shade(p.coat,1.25));
 box(.8,14.3,2.05,1.3,1.5,.42,'trim',shade(p.coat,1.25));
 box(-2.2,17.3,2.1,1.6,1.8,.7,'trim',p.trim);
 box(.6,17.3,2.1,1.6,1.8,.7,'trim',p.trim);
 box(-.8,17.6,2.6,1.6,1.2,.7,'trim',shade(p.trim,.85));
 }else{
 box(-4.05,0,-.3,3.8,11,3.8,'leg');
 box(.3,.6,-2.4,3.8,10.4,3.8,'leg');
 box(-4.25,0,-.3,4.15,2.4,5,'leg',p.boot);
 box(.15,.55,-2.4,4.15,2.4,5,'leg',p.boot);
 box(-4,10.3,-2,8,10.5,4,'torso');
 let aw=model==='Slim'?2.9:3.8;
 box(-4.2-aw,10.8,-1.6,aw,10,3.8,'arm');
 box(4.2,10,-2.3,aw,10,3.8,'arm');
 box(-4.2-aw,12,-1.65,aw,.7,3.9,'trim',p.trim);
 box(4.2,11.2,-2.35,aw,.7,3.9,'trim',p.trim);
 if(k==='mage'||k==='fox'||k==='herbal'){
 box(-4.35,9.4,-2.7,8.7,10.8,1,'trim',p.coat);
 box(-4.5,19.1,-2.7,9,1.7,5.3,'trim',p.coat);
 box(-.8,18.5,2.5,1.6,1.7,.6,'trim',p.trim);
 }
 if(k==='mage'){
 // A stepped cloak hangs from the shoulders and flares behind the left side.
 box(-5.9,8.3,-4.8,10.5,3.8,1.6,'trim',shade(p.coat,.78));
 box(-5.4,11.8,-4.35,9.7,4.2,1.7,'trim',p.coat);
 box(-4.9,15.7,-3.9,9.1,4.6,1.8,'trim',p.coat);
 box(-6,8.25,-4.85,10.6,.65,1.7,'trim',p.trim);
 box(-5.45,11.7,-4.4,.65,4.2,1.8,'trim',p.trim);
 box(-4.95,15.8,-3.95,.65,4.3,1.9,'trim',p.trim);
 box(-4.7,19.5,-4.2,9.4,2.5,1.5,'trim',shade(p.coat,.76));
 box(-4.85,21.4,-4.3,9.7,.6,1.7,'trim',p.trim);
 box(-4.8,19.5,-2.8,1.3,2.2,5.4,'trim',shade(p.coat,.8));
 box(3.5,19.5,-2.8,1.3,2.2,5.4,'trim',shade(p.coat,.8));
 box(-4.85,21.35,-2.8,1.4,.55,5.5,'trim',p.trim);
 box(3.45,21.35,-2.8,1.4,.55,5.5,'trim',p.trim);
 }
 if(k==='skull'){
 // Narrow leather straps leave the shirt visible.
 box(-3.35,11,2.03,1.05,9,.35,'trim',p.coat);
 box(2.3,11,2.03,1.05,9,.35,'trim',p.coat);
 box(-3.35,11,2.03,6.7,1.35,.4,'trim',p.coat);
 box(-1,11.1,2.48,2,1.1,.35,'trim',p.trim);
 box(-2,17.6,2.04,4,1,.28,'trim',shade(p.shirt,1.12));
 box(-.6,16.5,2.34,1.2,1.4,.35,'trim',p.trim);
 box(-3.25,17.8,2.4,.8,.8,.25,'trim',p.trim);
 box(2.4,17.8,2.4,.8,.8,.25,'trim',p.trim);
 }
 box(-4,20.8,-4,8,8,8,'head');
 if(k==='fox'){
 // Tail curves outward from the hip, with a cream tip.
 box(-5.9,10.5,-4.9,3.7,3.8,3.1,'hair',shade(p.skin,.84));
 box(-8.1,11.2,-5.7,3.6,4.3,3.2,'hair',p.skin);
 box(-9.8,12.4,-6,3.2,4.5,3.2,'hair',p.skin);
 box(-10.8,14.4,-6.1,2.8,3.4,3.1,'hair','#f8dfaf');
 box(-11.1,16.9,-6,2.1,2.2,2.7,'trim','#f8dfaf');
 box(-11.1,18.7,-5.8,1.3,1.1,2.1,'trim','#f8dfaf');
 box(-3.9,28.5,-2.6,2.5,2.1,2.5,'ear');
 box(1.4,28.5,-2.6,2.5,2.1,2.5,'ear');
 box(-3.8,30.5,-2.5,1.5,1.4,1.8,'ear');
 box(2.3,30.5,-2.5,1.5,1.4,1.8,'ear');
 box(-2.2,21.8,3.8,4.4,2.3,1.2,'head','#f8dfaf');
 box(-.85,23.1,4.8,1.7,1,1,'trim',p.dark);
 box(-3.7,24.2,3.95,1.15,.8,.55,'trim','#f2a153');
 box(2.55,24.2,3.95,1.15,.8,.55,'trim','#f2a153');
 }else if(k==='mage'||k==='pilot'||k==='herbal'||k==='knight'||k==='cloudy'){
 box(-4.25,28.1,-4.25,8.5,1.1,8.5,'hair');
 box(-4.25,24,-4.3,8.5,4.3,.8,'hair');
 box(-4.25,26.8,2.9,5.6,1.5,1.5,'hair');
 box(-4.35,24,-2.8,.85,4,5.8,'hair');
 if(k==='mage')box(2.4,27.8,2.6,1.1,.8,1,'trim',p.trim);
 if(k==='mage'){
 // Raised, stepped locks and a small swept fringe.
 box(-4.1,28.8,-3.8,5.1,1.05,6.6,'hair');
 box(-2.9,29.5,-2.7,4.2,.65,4.6,'hair',shade(p.hair,1.12));
 box(.8,28.8,-3.6,3.1,.7,5.6,'hair',shade(p.hair,.92));
 box(-4.05,26.2,3.9,1.3,2.2,.65,'hair');
 box(-2.85,27.1,4,2.2,1.6,.65,'hair');
 box(-.7,27.7,4,2.1,1,.65,'hair');
 box(2.5,26.8,3.95,1.45,1.4,.55,'hair');
 box(-.8,18,2.9,1.6,1.8,.7,'trim','#62dedb');
 box(-3.6,20.2,-4.7,7.2,1.2,1.2,'trim',p.trim);
 }
 if(k==='cloudy'){
 box(-4.3,28.5,-4.3,8.6,1.3,8.6,'hair');
 box(-4.1,29.3,-3.6,5.3,.8,6.6,'hair');
 box(-3.9,26.8,3.8,3.6,1.6,.6,'hair');
 box(-.4,27.5,3.8,3.5,1.1,.6,'hair');
 box(-3.7,18.3,2.1,1.2,1.3,.5,'trim',p.trim);
 }
 if(k==='pilot'){
 box(-4.3,26.8,3.8,8.6,.65,.6,'trim',p.boot);
 box(-3.1,26.4,4.1,2.5,2,.8,'trim',p.trim);
 box(.6,26.4,4.1,2.5,2,.8,'trim',p.trim);
 box(-2.7,26.8,4.9,1.7,1.2,.3,'trim','#72b5c3');
 box(1,26.8,4.9,1.7,1.2,.3,'trim','#72b5c3');
 }
 if(k==='knight'){
 box(-4.6,18.3,-2.5,4.2,2.7,5,'trim',p.shirt);
 box(.4,18.3,-2.5,4.2,2.7,5,'trim',p.shirt);
 }
 }else{
 box(-4.03,28.5,-4.03,8.06,.5,8.06,'head',p.skin);
 if(k==='skull'){
 box(-3.6,22.2,3.98,1.25,1.1,.45,'trim','#c6bda8');
 box(2.35,22.2,3.98,1.25,1.1,.45,'trim','#c6bda8');
 box(-1.7,21.2,3.98,3.4,.75,.3,'trim','#d4c9b0');
 }
 }
 }
 faces.sort((a,b)=>a.dep-b.dep);
 let pts=faces.flatMap(f=>f.q.map(proj)),xs=pts.map(v=>v[0]),ys=pts.map(v=>v[1]);
 let minx=Math.min(...xs),maxx=Math.max(...xs),miny=Math.min(...ys),maxy=Math.max(...ys);
 let widthLimit=(k==='fox'||k==='mage')?188:172;
 let scale=Math.min(widthLimit/(maxx-minx),238/(maxy-miny)),cx=100-(minx+maxx)*scale/2,cy=12-miny*scale;
 function points(q){return q.map(v=>{let [x,y]=proj(v);return (cx+x*scale).toFixed(2)+','+(cy+y*scale).toFixed(2)}).join(' ')}
 let item=k==='band'||k==='suit';
 let bounds=item?[cx+minx*scale-7,cy+miny*scale-7,(maxx-minx)*scale+14,(maxy-miny)*scale+14].map(n=>n.toFixed(2)).join(' '):'0 0 200 270';
 let out='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+bounds+'" role="img" aria-label="'+(item?'Предмет':'Персонаж')+'">';
 if(!item)out+='<ellipse cx="100" cy="254" rx="56" ry="9" fill="#19222b" opacity=".13"/><ellipse cx="100" cy="254" rx="39" ry="5" fill="#19222b" opacity=".10"/>';
 for(let f of faces){
 for(let [q,c] of f.cells)out+='<polygon points="'+points(q)+'" fill="'+c+'" stroke="'+c+'" stroke-width=".32" stroke-linejoin="round"/>';
 out+='<polygon points="'+points(f.q)+'" fill="none" stroke="'+f.edge+'" stroke-width=".65" stroke-linejoin="round"/>';
 }
 return out+'</svg>';
};
window.skinHead=function(id){
 if(!id||id==='gamdav')return '<img src="assets/profile.png" alt="" style="width:100%;height:100%;display:block;image-rendering:pixelated">';
 let item=pal(id,0),p=palettes[id]&&(item.kind==='band'||item.kind==='suit')?pal('gamdav',0):item,s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8" shape-rendering="crispEdges">';
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){
 let col=face(p,'front',x,y,8,8,'head');
 if(item.kind==='band'&&y<2)col=y===1&&x%3!==0?item.trim:item.coat;
 if(item.kind==='suit'&&y===7)col=(x===3||x===4)?item.trim:(x===2||x===5)?item.shirt:item.coat;
 s+='<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+col+'"/>';
 }
 return s+'</svg>';
};
window.skinPNG=function(id,variant=0,model='Classic'){
 let p=pal(id,variant);
 const width=64,height=64,pixels=new Uint8Array(width*height*4);
 let clothing=p.kind==='band'||p.kind==='suit', item=p;
 if(clothing)p={...pal('gamdav',0),shirt:item.shirt,coat:item.coat,trim:item.trim};
 function rect(x,y,w,h,col){
  const [r,g,b]=rgb(col);
  for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){
   if(xx<0||xx>=width||yy<0||yy>=height)continue;
   const i=(yy*width+xx)*4;pixels[i]=r;pixels[i+1]=g;pixels[i+2]=b;pixels[i+3]=255;
  }
 }
 function cube(u,v,w,h,d,part){
 let planes=[['top',u+d,v,w,d],['bottom',u+d+w,v,w,d],['right',u,v+d,d,h],['front',u+d,v+d,w,h],['left',u+d+w,v+d,d,h],['back',u+2*d+w,v+d,w,h]];
 for(let [side,x,y,ww,hh] of planes)for(let j=0;j<hh;j++)for(let i=0;i<ww;i++){
 let color=face(p,side,i,j,ww,hh,part);
 if(clothing&&item.kind==='band'&&part==='head'&&(side==='top'||(side!=='bottom'&&j<2)))color=j===1&&i%3!==0?item.trim:item.coat;
 rect(x+i,y+j,1,1,color);
 }
 }
 let aw=model==='Slim'?3:4;
 cube(0,0,8,8,8,'head');cube(16,16,8,12,4,'torso');cube(40,16,aw,12,4,'arm');cube(0,16,4,12,4,'leg');cube(32,48,aw,12,4,'arm');cube(16,48,4,12,4,'leg');
 // PNG scanlines use filter 0. The zlib stream contains uncompressed DEFLATE blocks.
 const raw=[];
 for(let y=0;y<height;y++){
  raw.push(0);
  for(let x=0;x<width*4;x++)raw.push(pixels[y*width*4+x]);
 }
 const be32=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];
 let a=1,b=0;
 for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}
 const z=[0x78,0x01];
 for(let off=0;off<raw.length;){
  const len=Math.min(65535,raw.length-off),last=off+len===raw.length;
  z.push(last?1:0,len&255,(len>>>8)&255,(~len)&255,((~len)>>>8)&255);
  for(let j=0;j<len;j++)z.push(raw[off+j]);
  off+=len;
 }
 z.push(...be32(((b<<16)|a)>>>0));
 function crc32(bytes){
  let crc=0xffffffff;
  for(const v of bytes){
   crc^=v;
   for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
  }
  return (crc^0xffffffff)>>>0;
 }
 const png=[137,80,78,71,13,10,26,10];
 function chunk(type,data){
  const bytes=Array.from(type,ch=>ch.charCodeAt(0)).concat(data);
  png.push(...be32(data.length));
  for(const v of bytes)png.push(v);
  png.push(...be32(crc32(bytes)));
 }
 chunk('IHDR',[...be32(width),...be32(height),8,6,0,0,0]);
 chunk('IDAT',z);chunk('IEND',[]);
 let binary='';
 for(const v of png)binary+=String.fromCharCode(v);
 return 'data:image/png;base64,'+btoa(binary);
};
})();
