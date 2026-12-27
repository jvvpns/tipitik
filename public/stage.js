'use strict';
/* Display runtime. Uses gl.js. Each theme's scene.js draws; this file owns photos, timing and the album.
   A scene provides: ms, area(W,H), layout(W,H), frame(seconds) and optionally build(), photo(). */
const $ = id => document.getElementById(id);
const page = document.body.dataset;
const PREVIEW = page.mode === 'preview';
const S = {t:0, k:1, photo:null, prev:null, g:null, count:0, wide:0};
const T = {
 copy:{title:$('event').textContent, eyebrow:$('eyebrow').textContent, headline:page.headline, accent:page.accent, invitation:$('invitation').textContent},
 shade:Number(page.shade)/100, motion:page.motion === 'true',
 placement:JSON.parse(page.placement || 'null'), frame:page.frame, opening:JSON.parse(page.opening || 'null'), codes:JSON.parse(page.codes || 'null'), backdrop:page.backdrop
};
const still = () => quiet.matches || !T.motion;
function fitRect(box,a){
 let w=box.w,h=w/a;if(h>box.h){h=box.h;w=h*a}
 return {x:box.x+(box.w-w)/2,y:box.y+(box.h-h)/2,w,h};
}
function place(el,r){Object.assign(el.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'})}
// Largest type size at which the whole element fits.
function fit(el,w,h,cap){
 let lo=8,hi=cap;
 for(let i=0;i<14;i++){const m=(lo+hi)/2;el.style.fontSize=m+'px';if(el.scrollWidth<=w+1&&el.scrollHeight<=h+1)lo=m;else hi=m}
 el.style.fontSize=lo+'px';
}
// Greedy lines of about n characters.
function wrap(text,n){
 const rows=[];
 for(const word of text.trim().split(/\s+/)){
   if(rows.length&&(rows.at(-1)+' '+word).length<=n)rows[rows.length-1]+=' '+word;else rows.push(word);
 }
 return rows;
}
let scene=null,ready=false,queued=false,go=0,fade=0,last=0;
function wake(){if(ready&&!queued){queued=true;requestAnimationFrame(tick)}}
function tick(now){
 queued=false;
 if(go){S.t=clamp((now-go)/scene.ms);if(S.t===1)go=0}
 if(fade){S.k=clamp((now-fade)/700);if(S.k===1){fade=0;drop()}}
 const live=!still()&&scene.idle!==false;
 // The empty album breathes at about 30 frames a second. Around a settled photo it slows to about 20.
 if(go||fade||!live||now-last>(S.t?45:30)){last=now;paint(now/1000)}
 if(go||fade||live)wake();
}
// Space for photos: the theme's safe area, or the part of it the host chose. Codes are always outside it.
function space(W,H){
 const a=scene.area(W,H),p=!T.opening&&T.placement;
 return p?{x:a.x+a.w*p[0],y:a.y+a.h*p[1],w:a.w*p[2],h:a.h*p[3]}:a;
}
function drop(){S.prev?.el.remove();S.prev=null}
function paint(seconds){
 const W=innerWidth,H=innerHeight,k=seg(S.k,0,1);
 S.g=null;
 if(S.photo){
   const box=space(W,H),to=fitRect(box,S.photo.a),from=S.prev?fitRect(box,S.prev.a):to;
   S.g={x:mix(from.x,to.x,k),y:mix(from.y,to.y,k),w:mix(from.w,to.w,k),h:mix(from.h,to.h,k)};
   place(S.photo.el,to);S.photo.el.style.opacity=S.prev?seg(S.k,0,.65):1;
   if(S.prev){place(S.prev.el,from);S.prev.el.style.opacity=1-seg(S.k,.35,1)}
 }
 document.body.classList.toggle('playing',S.t>=.5);
 scene.layout(W,H);scene.frame(still()?8:seconds);
}
// Shows one decoded photograph. The first one opens the scene; later ones dissolve.
async function show(src,number,instant=false){
 const el=new Image();el.alt='Event photo '+number;el.src=src;await el.decode();
 const a=el.naturalWidth/el.naturalHeight,size=Math.min(1,1024/Math.max(el.naturalWidth,el.naturalHeight));
 const small=document.createElement('canvas');small.width=Math.max(1,el.naturalWidth*size);small.height=Math.max(1,el.naturalHeight*size);
 small.getContext('2d').drawImage(el,0,0,small.width,small.height);
 return ()=>{
   drop();S.prev=S.photo;S.photo={el,a,small,number};$('photos').append(el);scene.photo?.();
   const first=S.t===0,jump=instant||still();
   if(first){if(jump)S.t=1;else go=performance.now()}
   if(S.prev&&!jump){S.k=0;fade=performance.now()}else{S.k=1;drop()}
   wake();
   return first&&!jump?scene.ms:0;
 };
}
async function stage(definition){
 scene=definition;
 const face=css('--serif');
 await Promise.race([Promise.all(['400','600','900'].map(w=>document.fonts.load(w+' 40px '+face))),new Promise(r=>setTimeout(r,3000))]).catch(()=>{});
 for(const id of ['back','front']){
   $(id).addEventListener('webglcontextlost',e=>e.preventDefault());
   $(id).addEventListener('webglcontextrestored',()=>location.reload());
 }
 scene.build?.();
 ready=true;wake();
 addEventListener('resize',()=>{scene.reset?.();wake()});
 quiet.addEventListener('change',wake);
 document.documentElement.classList.add('ready');
 if(!PREVIEW)poll();
}
// Used only by the same-origin Studio preview.
window.Tipitik={
 update(changes,copy){Object.assign(T,changes);Object.assign(T.copy,copy);$('event').textContent=T.copy.title;$('eyebrow').textContent=T.copy.eyebrow;$('invitation').textContent=T.copy.invitation;if(ready){scene.build?.();scene.reset?.();wake()}},
 async show(src,number){(await show(src,number,true))()},
 area(){return scene.area(innerWidth,innerHeight)},
 board(){return scene.board(innerWidth,innerHeight)},
 get ready(){return ready}
};
function network(ssid){
 $('ssid').textContent=ssid||'Ask the host for access';
 if(ssid&&!$('wifi').querySelector('img')){
   const img=new Image();img.className='code';img.alt='Scan to join Wi-Fi';img.src='/wifi.svg';$('network').replaceWith(img);
 }
}
let album=[],fresh=[],cursor=0,current='',due=0,paused=false,joined=false,failed='';
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Resume':'Pause';due=0};
let sleeping;
function reveal(){document.body.classList.add('awake');clearTimeout(sleeping);sleeping=setTimeout(()=>document.body.classList.remove('awake'),3000)}
for(const type of ['pointermove','pointerdown','keydown'])addEventListener(type,reveal);
async function advance(opening){
 let next=fresh.shift();
 if(!next){next=album[cursor++%album.length];if(next===current&&album.length>1)next=album[cursor++%album.length]}
 if(next===current)return;
 const start=await show('/slides/'+next,album.indexOf(next)+1,opening);
 if(paused){fresh.unshift(next);return}
 current=next;due=Date.now()+Number(page.seconds)*1000+start();
}
async function poll(){
 let opening=false;
 try{
   const data=await (await fetch('/album')).json();
   if(data.session!==page.session||data.revision!==page.revision){location.reload();return}
   if(!joined){$('link').textContent=data.url.replace('http://','');network(data.ssid);joined=opening=true}
   if(album.length)fresh.push(...data.photos.slice(album.length));
   album=data.photos;S.count=album.length;failed='';
   $('pause').disabled=!album.length;
 }catch{failed='Reconnecting…'}
 if(!paused&&album.length&&Date.now()>=due){try{await advance(opening)}catch{failed='Photo unavailable'}}
 $('status').textContent=failed||(album.length+(album.length===1?' photo':' photos'));
 $('controls').classList.toggle('alert',!!failed);
 setTimeout(poll,500);
}
