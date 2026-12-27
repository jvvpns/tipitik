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
let state,theme,accent,background,image,dirty=false,wifiDirty=false,saving=false,view='welcome',assetURL='',lastPhotos='',ready=false;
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
function sample(name){
 const button=document.createElement('button');
 button.dataset.theme=name;button.setAttribute('aria-label',label(name));
 const thumb=document.createElement('span');
 thumb.className='thumb';
 if(name==='custom'){
   thumb.classList.add('custom');
   thumb.innerHTML=icon('upload');
   button.onclick=()=>$('image').click();
 }else{
   const pack=packs.get(name);
   thumb.style.setProperty('--scene',pack.scene);
   thumb.style.setProperty('--gold',pack.gold);
   if(pack.art)thumb.style.setProperty('--art','url(/studio/pack/'+name+'/art.svg)');
   thumb.innerHTML='<b aria-hidden="true">Aa</b>';
   button.onclick=()=>{
     theme=name;
     resetImage();
     accent='';
     mark();
   };
 }
 button.append(thumb,label(name));
 $('themes').append(button);
}
async function getPacks(names){
 await Promise.all(names.map(async name=>{
   const css=(await (await load('pack/'+name+'/theme.css')).text()).replaceAll('/theme/art.svg','/studio/pack/'+name+'/art.svg');
   const token=k=>css.match(new RegExp('--'+k+':([^;]+)'))?.[1];
   packs.set(name,{css,scene:token('scene')||'#164b47',gold:token('gold')||'#ffda86',art:css.includes('/art.svg')});
 }));
 for(const name of ['capiz',...names.filter(n=>n!=='capiz')]){
   if(!packs.has(name))continue;
   sample(name);
   $('newTheme').add(new Option(label(name),name));
 }
 sample('custom');
}
function resetImage(){
 if(assetURL)URL.revokeObjectURL(assetURL);
 assetURL='';background='';image=null;$('image').value='';
}
$('image').onchange=async()=>{
 const file=$('image').files[0];
 if(!file)return;
 if(file.size>8388608){message('Choose a background up to 8 MiB.');return}
 const probe=new Image(),url=URL.createObjectURL(file);
 probe.src=url;
 try{await probe.decode()}catch{URL.revokeObjectURL(url);message('Choose a valid image.');return}
 resetImage();
 image=file;assetURL=url;message();mark();
};
$('removeBg').onclick=()=>{resetImage();mark()};
$('accentColor').oninput=()=>{accent=$('accentColor').value;mark()};
$('resetColor').onclick=()=>{accent='';mark()};
for(const key of ['font','motion','shade'])$(key).oninput=mark;
function wifiChange(){
 wifiDirty=true;
 $('passLabel').hidden=$('security').value==='nopass';
 mark();
}
$('network').oninput=wifiChange;
$('clearWifi').onclick=()=>{
 $('password').value=$('ssid').value='';
 $('hiddenNetwork').checked=false;
 $('security').value='WPA';wifiChange();
};
function resize(){
 const box=$('canvas'),phone=view==='phone',w=phone?390:1280,h=phone?800:720;
 frame.width=w;frame.height=h;
 frame.style.setProperty('--scale',Math.min(box.clientWidth/w,box.clientHeight/h));
}
new ResizeObserver(resize).observe($('canvas'));
function paint(){
 if(!state)return;
 const pack=packs.get(theme);
 const color=accent||pack.gold;
 $('accentColor').value=color;
 $('accentColor').parentElement.style.setProperty('--accent',color);
 $('hex').textContent=color.toUpperCase();
 $('resetColor').hidden=!accent;
 $('percent').textContent=$('shade').value+'%';
 $('imageRow').hidden=!image&&!background;
 $('filename').textContent=image?.name||'Custom background';
 setButtons('themes','theme',image||background?'custom':theme);
 $('title').textContent=fields.title.value||'Untitled event';
 if(!ready)return;
 const doc=frame.contentDocument;
 if(!doc?.body)return;
 doc.documentElement.dataset.theme=theme;
 let style=doc.querySelector('#draft');
 if(!style){
   doc.querySelector('link[href="/theme.css"]')?.remove();
   style=doc.createElement('style');style.id='draft';doc.head.append(style);
 }
 const face={classic:'Georgia,serif',modern:'system-ui,sans-serif',book:'Palatino,serif'}[$('font').value];
 const bg=image?assetURL:background?'/theme/background':'';
 style.textContent=pack.css+'\n:root{--gold:'+color+';--shade:'+$('shade').value+'%;'+(face?'--serif:'+face:'')+'}'+
 (bg?'#stage,.phone{background:linear-gradient(#080b18a8,#080b18a8),url("'+bg+'") center/cover}.sky{display:none}':'')+
 state.override+
 (!$('motion').checked?'*,*::before,*::after{animation:none!important}':'')+
 (view==='welcome'?'.display{padding:0;display:block}header,footer{display:none}#stage{height:100dvh;border:0;border-radius:0}':'');
 const put=(sel,text)=>{const el=doc.querySelector(sel);if(el)el.textContent=text};
 if(view==='phone'){
   put('.caps',fields.title.value);put('h1',fields.uploadHeading.value);put('main p',fields.uploadMessage.value);
 }else{
   put('h1',fields.title.value);
   put('#welcome .caps','✦   '+fields.eyebrow.value+'   ✦');
   const text=doc.querySelector('strong');
   if(text)text.firstChild.nodeValue=fields.headline.value||' ';
   put('strong i',fields.accent.value);put('#welcome p',fields.invitation.value);
   put('#status',state.count+' photos');
   put('#link',state.url.slice(7));
   put('#ssid',state.configured?state.wifi.ssid:'Wi-Fi not set up');
   if(state.configured&&doc.getElementById('network')){
     const img=doc.createElement('img');img.className='code';img.src='/wifi.svg';img.alt='Wi-Fi QR';
     doc.getElementById('network').replaceWith(img);
   }
   if(view==='screen'&&state.recent.length){
     doc.querySelector('#welcome').hidden=true;
     const stage=doc.querySelector('#stage');
     stage.classList.add('playing');
     const img=stage.querySelector('img')||doc.createElement('img');
     const src='/slides/'+state.recent[0];
     if(img.getAttribute('src')!==src)img.src=src;
     if(!img.isConnected)stage.append(img);
   }
 }
}
function changeView(next){
 view=next;ready=false;
 setButtons('views','view',view);
 $('canvas').classList.toggle('phone',view==='phone');
 $('format').textContent={welcome:'Welcome screen',screen:'Slideshow preview',phone:'Guest upload page'}[view];
 frame.onload=()=>{ready=true;paint()};
 frame.src=view==='phone'?'/upload':'/studio/view';
 resize();
}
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
 theme=data.event.theme;accent=data.design.accent;background=data.design.background;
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
 message();changeView(view);stats(data);paint();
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
 const command={action:'save',event,design};
 if(wifiDirty)command.wifi={ssid:$('ssid').value,password:$('password').value,security:$('security').value,hidden:$('hiddenNetwork').checked};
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
