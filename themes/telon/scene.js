'use strict';
// Telon: a ticket on heavy checked cloth. The first photo is unveiled by hauling the cloth away.
// headline: every line is cut to the full width of the ticket by changing the letter width, not the size
function lines(box,rows,maxH){box.innerHTML='';const NS='http://www.w3.org/2000/svg';const W=box.clientWidth-(parseFloat(getComputedStyle(box).paddingLeft)*2||0),gap=parseFloat(getComputedStyle(box).rowGap)||8;const each=(maxH-gap*(rows.length-1))/rows.length;
 rows.forEach((r,i)=>{const s=document.createElementNS(NS,'svg'),t=document.createElementNS(NS,'text');s.classList.add('ln');s.append(t);box.append(s);t.textContent=r.toUpperCase().replace(/,$/,'');
  let size=each/.735,st=50;const m=()=>{t.style.fontSize=size+'px';t.style.fontStretch=st+'%';t.style.fontWeight=900;return t.getBBox().width};
  if(m()>W){size*=W/m();m()}else{let lo=50,hi=150;for(let k=0;k<12;k++){st=(lo+hi)/2;m()>W?hi=st:lo=st}st=lo;m()}
  const h=size*.735;s.setAttribute('height',h);s.setAttribute('viewBox',`0 0 ${W} ${h}`);s.style.height=h+'px';t.setAttribute('y',h);t.setAttribute('x',-size*.03);const f=W/(t.getBBox().width);if(f>1&&f<1.3)t.setAttribute('transform',`scale(${f},1)`)})}
function split(t){const w=t.split(' ');if(w.length<2)return[t];let best,bd=1e9;for(let i=1;i<w.length;i++){const a=w.slice(0,i).join(' '),b=w.slice(i).join(' ');const d=Math.abs(a.length-b.length);if(d<bd){bd=d;best=[a,b]}}return best}

const ticket=document.createElement('div');ticket.id='ticket';
ticket.innerHTML='<div class="paper"></div><div class="rule"></div><div class="fields"><div class="name"></div><div><small>Photo no.</small><b id="next">001</b></div></div><div class="tear"></div><div id="stub"><span></span><small id="number"></small></div>';
$('scene').prepend(ticket);
ticket.querySelector('.name').append($('eyebrow'),$('event'));ticket.append($('headline'),$('invitation'),$('wifi'),$('share'));
const cloth=painter($('back'),FRAG),front=painter($('front'),FRAG,true);
let sized='',dye=[.486,.027,.07];
stage({
 ms:2300,
 area(W,H){const stub=H*.315,m=H*.026;return {x:H*.061,y:H*.016+m,w:W-stub-H*.122,h:H*.968-m*2}},
 build(){dye=rgb(css('--gold'));document.querySelector('#stub span').textContent=T.copy.title;sized=''},
 reset(){sized=''},
 photo(){$('number').textContent='Photo no. '+String(S.photo.number).padStart(3,'0');sized=''},
 layout(W,H){
   const play=S.t>=.5,stub=H*.315,g=S.g;
   ticket.classList.toggle('play',play);
   const key=(play?'p':'w')+W+'x'+H;
   if(!play){
     if(key===sized)return;sized=key;
     const w=Math.min(W*.86,H*1.5),h=H*.748;
     Object.assign(ticket.style,{width:w+'px',height:h+'px',left:(W-w)/2+'px',top:(H-h)/2+'px'});
     const rows=(T.copy.headline+T.copy.accent).length>26?[...split(T.copy.headline),...split(T.copy.accent)]:[T.copy.headline,...split(T.copy.accent)];
     const box=$('headline');lines(box,rows,box.clientHeight);
   }else{
     if(sized===key&&S.k===1)return;sized=key;
     // The ticket is trimmed to the photograph and shifts so the pair stays centered.
     const m=H*.026,edge=H*.044,h=edge*Math.round(Math.max(g.h+m*2,H*.92)/edge),w=g.w+stub+H*.036+m;
     // A placed photo stays where the host put it and the ticket follows.
     const placed=!!T.placement,x=placed?clamp(g.x-H*.036,0,W-w):(W-w)/2,y=placed?clamp(g.y+g.h/2-h/2,H*.016,H*.984-h):(H-h)/2;
     Object.assign(ticket.style,{width:w+'px',height:h+'px',left:x+'px',top:y+'px'});
     for(const [p,k] of [[S.photo,seg(S.k,0,1)],[S.prev,1]])if(p)p.el.style.left=x+H*.036+(g.w-parseFloat(p.el.style.width))/2+'px';
   }
 },
 frame(time){
   time%=3600;const pull=S.t>0&&S.t<1?S.t:0,play=S.t>=.5;
   if(S.photo)S.photo.el.style.visibility=play?'':'hidden';
   cloth?.set({time,mode:0,pull:0,rows:7.2,dim:play?mix(.8,1,T.shade):0,dye});cloth?.draw();
   $('front').hidden=!pull;if(pull){front?.set({time,mode:1,pull,rows:7.2,dim:0,dye});front?.draw()}
 }
});
