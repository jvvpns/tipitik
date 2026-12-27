'use strict';
// Host artwork. The photo stays whole inside the chosen window, in front of the artwork, so nothing can cover a face.
const art=new Image(),pane=document.createElement('div'),words=document.createElement('div');
art.id='art';art.alt='';pane.id='window';words.id='words';
words.append($('eyebrow'),$('headline'),$('invitation'));$('scene').prepend(art,pane,words);
art.onload=()=>{sized='';wake()};
let sized='';
// Codes sit in a column beside the artwork unless the host placed them on it.
const loose=()=>T.opening&&T.codes,CARD=1/1.25;
stage({
 ms:900,idle:false,
 board(W,H){
   if(loose())return fitRect({x:0,y:0,w:W,h:H},(art.naturalWidth||16)/(art.naturalHeight||9));
   const free={x:0,y:0,w:W-Math.min(H*.308,W*.27),h:H};
   if(!T.opening)return {x:0,y:0,w:W,h:H,free};
   const pad=H*.02;
   return fitRect({x:pad,y:pad,w:free.w-pad*1.4,h:H-pad*2},(art.naturalWidth||16)/(art.naturalHeight||9));
 },
 area(W,H){
   const b=this.board(W,H);
   if(!T.opening){const m=H*.04;return {x:m,y:m,w:b.free.w-m*1.5,h:H-m*2}}
   const [x,y,w,h]=T.opening;return {x:b.x+b.w*x,y:b.y+b.h*y,w:b.w*w,h:b.h*h};
 },
 build(){
   if(T.frame&&art.getAttribute('src')!==T.frame)art.src=T.frame;
   art.classList.toggle('wash',!T.opening);art.style.objectFit=T.opening?'fill':'cover';
   pane.hidden=!T.opening;sized='';
   document.body.classList.toggle('loose',!!loose());
   if(loose())words.prepend($('event'));else $('scene').append($('event'));
 },
 reset(){sized=''},
 layout(W,H){
   words.style.opacity=1-seg(S.t,0,.45);
   if(S.photo&&S.t<1){const k=seg(S.t,.3,1);S.photo.el.style.opacity=k;S.photo.el.style.transform=`scale(${mix(.965,1,k)})`}
   else if(S.photo)S.photo.el.style.transform='';
   if(sized===W+'x'+H)return;sized=W+'x'+H;
   const a=this.area(W,H),b=this.board(W,H);place(art,b);
   ['wifi','share'].forEach((id,i)=>{
     const el=$(id);el.removeAttribute('style');if(!loose())return;
     const [x,y,w,h]=T.codes[i],r=fitRect({x:b.x+b.w*x,y:b.y+b.h*y,w:b.w*w,h:b.h*h},CARD);
     place(el,r);el.style.setProperty('--u',r.w+'px');
   });
   place(pane,a);place(words,a);
   const wide=a.w/a.h>1.15,n=Math.max(8,Math.ceil(Math.max(T.copy.headline.length,T.copy.accent.length)/(wide?1:2)));
   $('headline').replaceChildren(...[[T.copy.headline,''],[T.copy.accent,'accent']].flatMap(([t,c])=>wrap(t,n).map(r=>{const s=document.createElement('span');s.textContent=r;s.className=c;return s})));
   const small=Math.min(H*.026,a.w*.05);$('event').style.fontSize=loose()?small*1.25+'px':'';$('eyebrow').style.fontSize=$('invitation').style.fontSize=small+'px';
   $('headline').style.whiteSpace='nowrap';fit($('headline'),a.w*.86,a.h-small*(loose()?9:6),H*.2);
 },
 frame(){}
});
