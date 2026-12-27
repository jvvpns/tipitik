'use strict';
// Tuldok: one screen of dots passes through every picture, then sharpens into the first photo.
const dots=painter($('back'),FRAG),PICS=DRAWINGS.map(d=>pic(d,960,540,585,222,.8));
if(dots)for(const k of ['photo','prev'])dots.tex(k,blank());
let sized='',shown=-1;
stage({
 ms:2800,
 rail:(W,H)=>Math.min(H*.335,W*.27),
 area(W,H){return {x:0,y:0,w:W-this.rail(W,H),h:H}},
 build(){
   const n=Math.max(11,Math.ceil(Math.max(T.copy.headline.length,T.copy.accent.length)/2)+3);
   $('headline').replaceChildren(...[[T.copy.headline,''],[T.copy.accent,'accent']].flatMap(([text,name])=>wrap(text,n).map(row=>{const s=document.createElement('span');s.textContent=row;s.className=name;return s})));
   sized='';
 },
 reset(){sized=''},
 photo(){dots?.tex('prev',(S.prev||S.photo).small);dots?.tex('photo',S.photo.small)},
 layout(W,H){
   const rail=this.rail(W,H),t=S.t;
   if(sized!==W+'x'+H){sized=W+'x'+H;fit($('headline'),W-rail-H*.09,H*.5,H*.205);$('invitation').style.bottom=H*.072+$('headline').offsetHeight+'px'}
   [...$('headline').children].forEach((el,i)=>el.style.transform=`translateX(${-seg(t,.02+i*.04,.22+i*.04)*130}%)`);
   $('invitation').style.opacity=$('eyebrow').style.opacity=t>.12?0:1;
   $('event').style.opacity=t>.12?seg(t,.75,.95):1;
 },
 frame(time){
   let i=0,morph=0;
   if(S.t===0&&!still()){const c=time/9;i=Math.floor(c)%4;morph=clamp((c%1-.72)/.28)}else if(shown>=0)i=shown;
   if(shown!==i){shown=i;dots?.tex('a',PICS[i]);dots?.tex('b',PICS[(i+1)%4])}
   const r=S.g||{x:-9999,y:0,w:10,h:10};
   if(S.photo&&S.t<1)S.photo.el.style.opacity=dots?seg(S.t,.86,1):seg(S.t,.3,.9);
   dots?.set({time:time%3600,t:S.t,morph,cell:innerHeight/50,pr:[r.x,r.y,r.w,r.h],pk:S.prev?seg(S.k,0,1):1,shade:T.shade});dots?.draw();
 }
});
