'use strict';
const $ = id => document.getElementById(id);
const icons = {
 play:'M5 3L21 12 5 21Z',plus:'M12 4V20M4 12H20',down:'M5 9L12 16 19 9',
 expand:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
 photo:'M3 3H21V21H3ZM3 17L9 11 14 16 17 13 21 17M15 8a1.3 1.3 0 1 0 2.6 0 1.3 1.3 0 1 0-2.6 0',
 upload:'M12 16V3M6 9L12 3 18 9M3 15V21H21V15',
 disk:'M2 14L6 5H18L22 14V20H2ZM2 14H22M6 17H7M10 17H11',
 palette:'M12 21a9 9 0 1 1 9-9c0 6-8 0-7 5 1 3 0 4-2 4ZM7 12h.2M9 8h.2M14 7h.2M17 11h.2',
 text:'M4 8V4H20V8M12 4V20M8 20H16',
 wifi:'M2 8Q12-1 22 8M5 12Q12 5 19 12M8 16Q12 12 16 16M12 20h.1'
};
function icon(key){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[key]+'"/></svg>';
}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const labels={title:'Event name',seconds:'Seconds per slide',eyebrow:'Opening line',headline:'Welcome headline',accent:'Highlighted line',invitation:'Invitation',uploadHeading:'Phone headline',uploadMessage:'Photo sharing notice'};
const fields={};
let state,theme,accent,background,image,opening=null,backdrop='',dirty=false,wifiDirty=false,saving=false,view='welcome',assetURL='',lastPhotos='',ready=false,turn=0,placement=null,adjusting=false,wifiFrom='',codes=null,moving=false;
const frame=$('preview'), packs=new Map();
function message(text=''){
 $('notice').textContent=text;
 $('notice').hidden=!text;
}
function error(e){message(e.message);$('saved').textContent='Check settings'}
async function load(path){
 const res=await fetch('/studio/'+path);
 if(!res.ok)throw Error('Studio is unavailable. Check the local server.');
 return res;
}
function mark(){
 dirty=true;
 $('save').disabled=false;
 $('saved').textContent='Unsaved changes';
 paint();
}
function label(text){return text.charAt(0).toUpperCase()+text.slice(1)}
function setButtons(group,prop,value){
 for(const button of $(group).querySelectorAll('button'))button.setAttribute('aria-pressed',button.dataset[prop]===value);
}
for(const [key,name] of Object.entries(labels)){
 const el=fields[key]=document.createElement('input');
 el.required=true;
 el.maxLength=250;
 if(key==='seconds'){el.type='number';el.min=2;el.max=60}
 const wrapper=document.createElement('label');
 wrapper.append(name,el);
 $('fields').append(wrapper);
 el.oninput=mark;
}
const about={ventanilla:'Capiz window at night',telon:'Ticket on checked cloth',tuldok:'Living dots',custom:'Upload a PNG or photo'};
function sample(name){
 const button=document.createElement('button');
 button.dataset.theme=name;
 const thumb=document.createElement('span');
 thumb.className='thumb';
 if(name==='custom'){
   thumb.classList.add('custom');thumb.innerHTML=icon('upload');
   button.onclick=()=>$('image').click();
 }else{
   const picture=new Image();picture.alt='';picture.src='/studio/pack/'+name+'/thumb.jpg';thumb.append(picture);
   button.onclick=()=>{theme=name;resetImage();accent='';message();mark()};
 }
 const title=document.createElement('b'),note=document.createElement('small');
 title.textContent=name==='custom'?'Your own frame':label(name);note.textContent=about[name]||'';
 button.append(thumb,title,note);
 $('themes').append(button);
}
async function getPacks(names){
 const order=[...new Set(['ventanilla','telon','tuldok',...names])].filter(n=>names.includes(n));
 await Promise.all([...order,'frame'].map(async name=>{
   const css=await (await load('pack/'+name+'/theme.css')).text();
   packs.set(name,css.match(/--gold:([^;]+)/)?.[1]||'#ffc37a');
 }));
 for(const name of order){sample(name);$('newTheme').add(new Option(label(name),name))}
 sample('custom');
}
function resetImage(){
 if(assetURL)URL.revokeObjectURL(assetURL);
 assetURL='';background='';image=null;opening=null;codes=null;moving=false;backdrop='';$('image').value='';
}
// Largest clear rectangle in a grid of 0s and 1s.
function largest(mask,w,h){
 const tall=new Array(w).fill(0);let best={area:0};
 for(let y=0;y<h;y++){
   for(let x=0;x<w;x++)tall[x]=mask[y*w+x]?tall[x]+1:0;
   const stack=[];
   for(let x=0;x<=w;x++){
     const now=x<w?tall[x]:0;let from=x;
     while(stack.length&&stack.at(-1)[1]>=now){
       const [start,height]=stack.pop(),area=height*(x-start);
       if(area>best.area)best={area,x:start,y:y-height+1,w:x-start,h:height};
       from=start;
     }
     stack.push([from,now]);
   }
 }
 return best;
}
function flood(mask,w,h,seeds){
 const seen=new Uint8Array(w*h),queue=seeds.filter(i=>mask[i]);queue.forEach(i=>seen[i]=1);
 while(queue.length){
   const i=queue.pop(),x=i%w;
   for(const n of [x&&i-1,x<w-1&&i+1,i-w,i+w])if(n!==false&&n>=0&&n<w*h&&mask[n]&&!seen[n]&&(n!==0||i===1||i===w)){seen[n]=1;queue.push(n)}
 }
 return seen;
}
// Finds the see-through window, or a white one, and a surround color from the artwork's edge.
function inspect(picture){
 const scale=Math.min(1,260/Math.max(picture.naturalWidth,picture.naturalHeight)),w=Math.max(8,Math.round(picture.naturalWidth*scale)),h=Math.max(8,Math.round(picture.naturalHeight*scale));
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const q=c.getContext('2d',{willReadFrequently:true});q.drawImage(picture,0,0,w,h);
 const d=q.getImageData(0,0,w,h).data,edge=[],n=w*h;
 for(let i=0;i<n;i++)if(i<w||i>=n-w||i%w===0||i%w===w-1)edge.push(i);
 const clear=new Uint8Array(n);let any=0;
 for(let i=0;i<n;i++)if(d[i*4+3]<40){clear[i]=1;any++}
 let mask=clear;
 if(any>n*.03){
   const outside=flood(clear,w,h,edge),inside=clear.map((v,i)=>v&&!outside[i]?1:0);
   if(largest(inside,w,h).area>n*.04)mask=inside;
 }else{
   const white=clear.map((v,i)=>Math.min(d[i*4],d[i*4+1],d[i*4+2])>232?1:0);
   mask=flood(white,w,h,[Math.floor(h/2)*w+Math.floor(w/2)]);
 }
 const r=largest(mask,w,h),round=v=>Math.round(v*1e4)/1e4;
 const found=r.area>n*.04&&r.w>w*.12&&r.h>h*.12?[round((r.x+.6)/w),round((r.y+.6)/h),round((r.w-1.2)/w),round((r.h-1.2)/h)]:null;
 const solid=edge.filter(i=>d[i*4+3]>200),mean=k=>solid.length?Math.round(solid.reduce((s,i)=>s+d[i*4+k],0)/solid.length):[23,25,29][k];
 return {found,color:'#'+[0,1,2].map(k=>mean(k).toString(16).padStart(2,'0')).join('')};
}
async function choose(file){
 if(!file)return;
 if(file.size>8388608){message('Choose an image up to 8 MiB.');return}
 const probe=new Image(),url=URL.createObjectURL(file);
 probe.src=url;
 try{await probe.decode()}catch{URL.revokeObjectURL(url);message('Choose a valid image.');return}
 resetImage();
 image=file;assetURL=url;
 const {found,color}=inspect(probe);
 opening=found;backdrop=color;
 message(found?'':'No clear photo window found, so this fills the background. Choose Frame to set a window yourself.');
 mark();
}
$('image').onchange=()=>choose($('image').files[0]);
$('canvas').ondragover=e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()};
$('canvas').ondrop=e=>{e.preventDefault();if(!saving)choose(e.dataTransfer.files[0])};
$('replaceArt').onclick=()=>$('image').click();
$('removeBg').onclick=()=>{resetImage();message();mark()};
for(const b of $('kind').children)b.onclick=()=>{opening=b.dataset.kind==='frame'?opening||[.1,.1,.8,.8]:null;message();mark()};
$('backdropColor').oninput=()=>{backdrop=$('backdropColor').value;mark()};
// An outline is moved by its body and resized by its corner, with a pointer or arrow keys.
// A shape fixes height to width, and fits() can refuse a position; the outline then slides along whatever blocks it.
function outline(el,area,min,get,set,fits=()=>true,shape){
 const hold=(v,a,b)=>Math.min(b,Math.max(a,v)),middle=(at,size)=>Math.abs(at+size/2-.5)<.012?.5-size/2:at;
 function move(dx,dy,resize,from,snap){
   let [x,y,w,h]=from;
   if(resize&&shape){const s=shape();w=hold(w+dx+dy/s.ratio,s.min,Math.min(1-x,(1-y)/s.ratio,s.max));h=w*s.ratio}
   else if(resize){w=hold(w+dx,min,1-x);h=hold(h+dy,min,1-y)}else{x=hold(x+dx,0,1-w);y=hold(y+dy,0,1-h);if(snap){x=middle(x,w);y=middle(y,h)}}
   const now=get(),free=[[x,y,w,h],[x,now[1],w,h],[now[0],y,w,h]].map(r=>r.map(v=>Math.floor(v*1e4+.01)/1e4)).find(fits);
   if(free){set(free);mark()}
 }
 el.onpointerdown=e=>{
   e.preventDefault();el.focus();el.setPointerCapture(e.pointerId);
   const box=area(),from=[...get()],resize=e.target.className==='corner',x=e.clientX,y=e.clientY;
   el.onpointermove=m=>move((m.clientX-x)/box.width,(m.clientY-y)/box.height,resize,from,true);
   el.onpointerup=el.onpointercancel=()=>{el.onpointermove=null};
 };
 el.onkeydown=e=>{
   const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
   if(d){e.preventDefault();move(d[0]*.01,d[1]*.01,e.shiftKey,get())}
 };
}
outline($('window'),()=>$('cut').getBoundingClientRect(),.1,()=>opening,v=>opening=v,r=>!codes||codes.every(c=>apart(r,c)));
// Codes on the artwork: white cards a quarter taller than wide, at least 22% of the artwork's height across.
const apart=(a,b,gap=.01)=>a[0]>=b[0]+b[2]+gap||b[0]>=a[0]+a[2]+gap||a[1]>=b[1]+b[3]+gap||b[1]>=a[1]+a[3]+gap;
const aspect=()=>$('art').naturalWidth/$('art').naturalHeight||16/9;
const card=()=>({ratio:1.25*aspect(),min:.2205/aspect(),max:.45/aspect()});
// Finds room for both codes in the widest margin around the photo window.
function roomForCodes(){
 const [x,y,w,h]=opening,round=v=>Math.round(v*1e4)/1e4,edge=[0,0,1,1];
 for(let u=.3;u>=.2205;u-=.0099){
   const cw=u/aspect(),ch=u*1.25,right=(x+w+1)/2,left=x/2,below=(y+h+1)/2,above=y/2;
   for(const spots of [[[right,.28],[right,.72]],[[left,.28],[left,.72]],[[.3,below],[.7,below]],[[.3,above],[.7,above]]]){
     const pair=spots.map(([cx,cy])=>[cx-cw/2,cy-ch/2,cw,ch].map(round));
     if(pair.every(c=>c[0]>=.01&&c[1]>=.01&&c[0]+cw<=.99&&c[1]+ch<=.99&&apart(c,opening))&&apart(...pair))return pair;
   }
 }
 return null;
}
for(const b of $('codeKind').children)b.onclick=()=>{
 if(b.dataset.codes==='beside'){codes=null;moving=false;message();mark();return}
 if(codes)return;
 if(aspect()<1.3||aspect()>2){message('Codes can go on landscape artwork close to 16:9. This one keeps them beside it.');return}
 codes=roomForCodes();moving=!!codes;
 message(codes?'':'There is no room for both codes around the photo window. Make the window smaller, or leave more space in your design.');
 if(codes){mark();if(view==='phone')changeView('welcome')}
};
$('moveCodes').onclick=()=>{moving=!moving;if(moving&&view==='phone')changeView('welcome');else showSpot()};
function onPreview(a){const r=frame.getBoundingClientRect(),k=r.width/frame.width;return {left:r.left+a.x*k,top:r.top+a.y*k,width:a.w*k,height:a.h*k}}
const codeSpots=[...document.querySelectorAll('.codeSpot')];
codeSpots.forEach((el,i)=>outline(el,()=>onPreview(frame.contentWindow.Tipitik.board()),0,()=>codes[i],v=>codes=codes.map((c,n)=>n===i?v:c),r=>apart(r,opening)&&apart(r,codes[1-i]),card));
// The theme's safe area on the preview, in screen pixels.
function safe(){
 return onPreview(frame.contentWindow.Tipitik.area());
}
outline($('spot'),safe,.4,()=>placement||[0,0,1,1],v=>placement=v);
function put(el,a,[x,y,w,h]){
 const box=$('canvas').getBoundingClientRect();
 Object.assign(el.style,{left:a.left-box.left+a.width*x+'px',top:a.top-box.top+a.height*y+'px',width:a.width*w+'px',height:a.height*h+'px'});
}
function showSpot(){
 const live=ready&&view!=='phone'&&frame.contentWindow.Tipitik?.ready,loose=!!(artwork()&&opening&&codes);
 $('moveCodes').hidden=!loose;$('moveCodes').setAttribute('aria-pressed',moving);$('moveCodes').textContent=moving?'Done':'Adjust';
 codeSpots.forEach((el,i)=>{el.hidden=!(loose&&moving&&live);if(!el.hidden)put(el,onPreview(frame.contentWindow.Tipitik.board()),codes[i])});
 const on=adjusting&&view==='screen'&&ready&&frame.contentWindow.Tipitik?.ready&&!(artwork()&&opening);
 $('spot').hidden=!on;$('adjust').setAttribute('aria-pressed',adjusting);$('adjust').textContent=adjusting?'Done':'Adjust';
 $('resetPlace').hidden=!placement;
 if(!on)return;
 put($('spot'),safe(),placement||[0,0,1,1]);
}
$('adjust').onclick=()=>{adjusting=!adjusting;if(adjusting)changeView('screen');else showSpot()};
$('resetPlace').onclick=()=>{placement=null;mark()};
// Stands in for a guest photo until the first one arrives.
let example;
function samplePhoto(){
 if(example)return example;
 const c=document.createElement('canvas');c.width=1200;c.height=800;const g=c.getContext('2d'),sky=g.createLinearGradient(0,0,0,800);
 sky.addColorStop(0,'#7fa3b5');sky.addColorStop(.62,'#f0c9a0');g.fillStyle=sky;g.fillRect(0,0,1200,800);
 g.fillStyle='#fff1d6';g.beginPath();g.arc(820,430,74,0,7);g.fill();
 for(const [color,y,h] of [['#8a8f8c',520,120],['#59706c',600,90],['#2f4a4a',690,60]]){g.fillStyle=color;g.beginPath();g.moveTo(0,800);for(let x=0;x<=1200;x+=20)g.lineTo(x,y+Math.sin(x/170+y)*h*.5+Math.sin(x/61+y)*h*.12);g.lineTo(1200,800);g.fill()}
 return example=c.toDataURL('image/jpeg',.86);
}
$('accentColor').oninput=()=>{accent=$('accentColor').value;mark()};
$('resetColor').onclick=()=>{accent='';mark()};
for(const key of ['font','motion','shade'])$(key).oninput=mark;
function wifiChange(){
 wifiDirty=true;
 $('passLabel').hidden=$('security').value==='nopass';
 mark();
}
$('network').oninput=()=>{forget();wifiChange()};
function forget(){
 wifiFrom='';
 for(const b of $('networks').children)b.setAttribute('aria-pressed','false');
 $('password').placeholder=state.configured?'Leave blank to keep saved password':'Enter locally';
}
// Reuse copies the saved password between event folders on the server. It never reaches this page.
function showNetworks(){
 $('reuse').hidden=!state.networks.length;
 $('networks').replaceChildren(...state.networks.map(n=>{
   const b=document.createElement('button'),name=document.createElement('span'),from=document.createElement('small');
   name.textContent=n.ssid;from.textContent=n.title;b.append(name,from);b.setAttribute('aria-pressed','false');
   b.onclick=()=>{
     forget();wifiFrom=n.id;b.setAttribute('aria-pressed','true');
     $('ssid').value=n.ssid;$('password').value='';$('password').placeholder='Saved password will be used';
     $('wifiHint').textContent='Save to use this network for '+(fields.title.value||'this event')+'.';wifiChange();
   };
   return b;
 }));
}
$('clearWifi').onclick=()=>{
 $('password').value=$('ssid').value='';
 $('hiddenNetwork').checked=false;forget();
 $('security').value='WPA';wifiChange();
};
function resize(){
 const box=$('canvas'),phone=view==='phone',w=phone?390:1280,h=phone?800:720;
 frame.width=w;frame.height=h;
 frame.style.setProperty('--scale',Math.min(box.clientWidth/w,box.clientHeight/h));
 showSpot();
}
new ResizeObserver(resize).observe($('canvas'));
const palettes=new Map();
async function palette(...colors){
 const key=colors.map(c=>c.replace('#','')).join('/');
 if(!palettes.has(key))palettes.set(key,(await load('palette/'+key)).text());
 return palettes.get(key);
}
const artwork=()=>image?assetURL:background?'/theme/background':'';
function paint(){draw().catch(error)}
async function draw(){
 if(!state)return;
 showSpot();
 const own=!!artwork(),pack=own?'frame':theme,color=accent||packs.get(pack);
 $('accentColor').value=color;
 $('accentColor').parentElement.style.setProperty('--accent',color);
 $('hex').textContent=color.toUpperCase();
 $('resetColor').hidden=!accent;
 $('percent').textContent=$('shade').value+'%';
 $('shadeRow').hidden=own;
 $('own').hidden=!own;$('placeRow').hidden=!!(own&&opening);
 setButtons('themes','theme',own?'custom':theme);
 $('themes').querySelector('.custom').style.backgroundImage=own?'url("'+artwork()+'")':'';
 if(own){
   $('filename').textContent=image?.name||'Saved artwork';
   setButtons('kind','kind',opening?'frame':'background');
   if($('art').getAttribute('src')!==artwork())$('art').src=artwork();
   $('window').hidden=!opening;$('backdropRow').hidden=!opening;
   $('cutHint').textContent=opening?'Drag the outline to where photos belong. Pull its corner to resize.':'Photos and codes sit on top of this picture.';
   if(opening)['left','top','width','height'].forEach((side,i)=>$('window').style[side]=opening[i]*100+'%');
   $('codesBox').hidden=!opening;setButtons('codeKind','codes',codes?'on':'beside');
   document.querySelectorAll('.mark').forEach((el,i)=>{el.hidden=!(opening&&codes);if(!el.hidden)['left','top','width','height'].forEach((side,n)=>el.style[side]=codes[i][n]*100+'%')});
   $('backdropColor').value=backdrop||'#17191d';$('backdropColor').parentElement.style.setProperty('--accent',backdrop||'#17191d');
   $('backdropHex').textContent=(backdrop||'#17191d').toUpperCase();
 }
 $('title').textContent=fields.title.value||'Untitled event';
 const mine=++turn,recent=view==='screen'&&(state.recent[0]||'sample'),src='/studio/'+(view==='phone'?'phone/':'view/')+pack+(recent?'?photo':'');
 if(frame.getAttribute('src')!==src){ready=false;frame.src=src;return}
 if(!ready)return;
 const colors=await palette(accent,own?backdrop:'');
 if(mine!==turn||!ready)return;
 const doc=frame.contentDocument,page=frame.contentWindow;
 if(!doc?.body)return;
 let style=doc.querySelector('#draft');
 if(!style){style=doc.createElement('style');style.id='draft';doc.head.append(style)}
 const face={classic:'Georgia,serif',modern:'system-ui,sans-serif',book:'Palatino,serif'}[$('font').value];
 style.textContent=(face?':root{--serif:'+face+'}':'')+colors+(own?'.phone .hero{background-image:url("'+artwork()+'")}':'')+state.override;
 const put=(sel,text)=>{const el=doc.querySelector(sel);if(el)el.textContent=text};
 if(view==='phone'){
   put('.event',fields.title.value);put('#heading',fields.uploadHeading.value);put('.notice',fields.uploadMessage.value);page.phoneMotion?.($('motion').checked);return;
 }
 const copy=Object.fromEntries(['title','eyebrow','headline','accent','invitation'].map(k=>[k,fields[k].value||' ']));
 page.Tipitik.update({shade:$('shade').value/100,motion:$('motion').checked,frame:artwork(),opening,codes,backdrop,placement},copy);
 page.network(state.configured?state.wifi.ssid:'');
 put('#link',state.url.slice(7));
 if(recent&&doc.body.dataset.shown!==recent){
   doc.body.dataset.shown=recent;
   while(!page.Tipitik.ready){await new Promise(r=>setTimeout(r,60));if(mine!==turn&&!ready)return}
   await page.Tipitik.show(recent==='sample'?samplePhoto():'/slides/'+recent,state.count||1);
 }
 showSpot();
}
function changeView(next){
 view=next;
 setButtons('views','view',view);
 $('canvas').classList.toggle('phone',view==='phone');
 $('format').textContent={welcome:'Welcome screen',screen:state.recent.length?'Latest photo':'Example photo',phone:'Guest upload page'}[view];
 resize();paint();
}
frame.onload=()=>{ready=true;paint()};
for(const b of $('views').children)b.onclick=()=>changeView(b.dataset.view);
for(const b of $('tools').children)b.onclick=()=>{
 setButtons('tools','panel',b.dataset.panel);
 document.querySelectorAll('.panel').forEach(p=>p.hidden=p.id!==b.dataset.panel);
};
function stats(data){
 Object.assign(state,data);
 $('count').textContent=data.count;
 $('busy').textContent=data.uploading;
 $('free').textContent=(data.free/1e9).toFixed(1)+' GB';
 if(lastPhotos!==data.recent.join()){
   lastPhotos=data.recent.join();
   $('recent').replaceChildren(...data.recent.map(id=>{
     const img=new Image();img.alt='Recent upload';img.src='/slides/'+id;return img;
   }));
   paint();
 }
}
function populate(data){
 state=data;
 resetImage();
 theme=data.event.theme;accent=data.design.accent;background=data.design.background;opening=data.design.opening||null;codes=data.design.codes||null;backdrop=data.design.backdrop||'';placement=data.design.placement||null;
 for(const key in fields)fields[key].value=data.event[key];
 $('font').value=data.design.font||'theme';
 $('motion').checked=data.design.motion;
 $('shade').value=data.design.frameShade;
 $('ssid').value=data.wifi.ssid;
 $('password').value='';
 $('password').placeholder=data.configured?'Leave blank to keep saved password':'Enter locally';
 $('security').value=data.wifi.security;
 $('passLabel').hidden=data.wifi.security==='nopass';
 $('hiddenNetwork').checked=data.wifi.hidden;
 wifiFrom='';showNetworks();
 $('wifiHint').textContent=data.configured?'Wi-Fi code enabled. Save to apply changes.':'Save network details to show the Wi-Fi code.';
 $('mode').textContent=data.sample?'Sample event · Temporary':data.local?'This Mac only':'On local network';
 $('url').textContent=$('url').href=data.url;
 $('guestHint').textContent=data.local?'This address works only on this Mac. Start without preview or loopback for phones.':'Guests on the same network can open this link.';
 $('events').replaceChildren(...data.events.map(e=>new Option(e.title+' ('+e.id+')',e.id)));
 $('events').value=data.id;
 $('saved').textContent='Saved';
 $('present').disabled=false;
 $('save').disabled=true;
 dirty=wifiDirty=false;
 message();lastPhotos='';frame.removeAttribute('src');stats(data);changeView(view);
}
function encode(file){
 return new Promise((resolve,reject)=>{
   const reader=new FileReader();
   reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;reader.readAsDataURL(file);
 });
}
async function edit(command){
 if(saving)return;
 saving=true;
 $('save').disabled=true;
 $('saved').textContent='Saving…';
 document.querySelector('main').inert=true;
 $('newForm').inert=true;
 try{
   const res=await fetch('/studio/edit',{method:'POST',headers:{'Content-Type':'application/json','X-Studio':'edit'},body:JSON.stringify({...command,revision:state.revision})});
   if(!res.ok)throw Error(await res.text());
   populate(await res.json());
   if($('newEvent').open)$('newEvent').close();
 }catch(e){
   $('saved').textContent='Save failed';
   if($('newEvent').open)$('formError').textContent=e.message;
   else error(e);
 }finally{
   saving=false;
   $('save').disabled=!dirty;
   document.querySelector('main').inert=false;
   $('newForm').inert=false;
   if(command.action==='create'&&!$('newEvent').open)$('create').focus();
 }
}
$('save').onclick=async()=>{
 const event={theme};
 for(const [key,input] of Object.entries(fields)){
   if(!input.value.trim()||!input.checkValidity()){
     $('tools').children[1].click();input.focus();input.reportValidity();message('Check '+labels[key].toLowerCase()+'.');return;
   }
   event[key]=key==='seconds'?Number(input.value):input.value.trim();
 }
 const design={accent,background,font:$('font').value,frameShade:Number($('shade').value),motion:$('motion').checked};
 if(image||background)Object.assign(design,{opening,backdrop});
 if((image||background)&&opening&&codes)design.codes=codes;
 if(placement)design.placement=placement;
 const command={action:'save',event,design};
 if(wifiDirty)command.wifi=wifiFrom?{from:wifiFrom}:{ssid:$('ssid').value,password:$('password').value,security:$('security').value,hidden:$('hiddenNetwork').checked};
 if(image){try{command.image=await encode(image)}catch{message('Could not read this file. Choose it again.');return}}
 await edit(command);
};
function proceed(){return !dirty||confirm('Discard unsaved changes to leave this event?')}
$('events').onchange=()=>{
 const id=$('events').value;$('events').value=state.id;
 if(proceed())edit({action:'switch',id});
};
$('create').onclick=()=>{
 if(!state||!proceed())return;
 $('newForm').reset();$('formError').textContent='';$('newEvent').showModal();
};
$('cancel').onclick=()=>$('newEvent').close();
$('newForm').onsubmit=e=>{
 e.preventDefault();edit({action:'create',title:$('newTitle').value,theme:$('newTheme').value});
};
$('expand').onclick=()=>{
 const big=$('canvas').classList.toggle('large');
 $('expand').setAttribute('aria-label',big?'Close preview':'Expand preview');
};
function closeShow(){
 $('show').hidden=true;$('live').src='about:blank';
 document.querySelector('main').inert=false;document.querySelector('header').inert=false;
 if(document.fullscreenElement)document.exitFullscreen();
 $('present').focus();
}
$('present').onclick=()=>{
 if(saving)return;
 if(dirty){message('Save changes before presenting.');$('save').focus();return}
 $('show').hidden=false;$('live').src='/';
 document.querySelector('main').inert=true;document.querySelector('header').inert=true;
 $('show').requestFullscreen?.().catch(()=>{});
};
$('exit').onclick=closeShow;
document.onfullscreenchange=()=>{if(!document.fullscreenElement&&!$('show').hidden)closeShow()};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
   if(!$('show').hidden)closeShow();
   if($('canvas').classList.contains('large'))$('expand').click();
 }
});
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=''}};
async function poll(){
 try{
   const data=await (await load('stats')).json();
   if(!saving&&data.revision!==state.revision){
     if(dirty)message('Another window changed this event. Reload to get the saved version.');
     else populate(await (await load('state')).json());
   }else if(!saving)stats(data);
   if($('saved').textContent==='Offline')$('saved').textContent=dirty?'Unsaved changes':'Saved';
 }catch{$('saved').textContent='Offline'}
 setTimeout(poll,2000);
}
(async()=>{
 const data=await (await load('state')).json();
 await getPacks(data.themes);
 populate(data);poll();
})().catch(error);
