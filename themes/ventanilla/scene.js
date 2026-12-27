'use strict';
// Ventanilla: the party seen as shadows through a capiz window. The first photo slides it open.
function leaf(){const k=document.createElement('canvas');k.id='leaf';k.setAttribute('aria-hidden','true');k.width=k.height=900;const c=k.getContext('2d');c.translate(890,900); // one anahaw fan, out of focus
 const n=17;for(let i=0;i<n;i++){const a=-2.95+i/(n-1)*1.75,L=640+90*Math.sin(i/(n-1)*Math.PI);c.save();c.rotate(a);const g=c.createLinearGradient(0,0,L,0);g.addColorStop(0,'#050c1c');g.addColorStop(.6,'#071326');g.addColorStop(1,'#0d1e38');c.fillStyle=g;c.beginPath();c.moveTo(60,0);c.lineTo(L*.62,-44);c.lineTo(L,0);c.lineTo(L*.62,44);c.fill();c.strokeStyle='#e0803c';c.lineWidth=5;c.globalAlpha=.8;c.beginPath();c.moveTo(L*.45,-40);c.lineTo(L*.64,-46);c.lineTo(L*.98,-2);c.stroke();c.restore()}$('front').before(k)}
leaf();
const glass=painter($('back'),FRAG);
if(glass){glass.tex('shad',shadows());glass.tex('carve',carving());glass.tex('photo',blank());glass.tex('prev',blank())}
let sized='';
stage({
 ms:2600,
 rail:(W,H)=>Math.min(H*.341,W*.26),
 area(W,H){const x=this.rail(W,H)+H*.014;return {x,y:H*.022,w:W-x-H*.016,h:H*.956}},
 build(){
   const rows=[];
   for(const [text,bold] of [[T.copy.headline,0],[T.copy.accent,1]])for(const row of wrap(text,text.length>30?14:8))rows.push([row,bold]);
   $('headline').replaceChildren(...rows.map(([text,bold],i)=>{const s=document.createElement('span');s.textContent=text;s.className=(i%2?'in ':'')+(bold?'accent':'');return s}));
   sized='';
 },
 reset(){sized=''},
 photo(){glass?.tex('prev',(S.prev||S.photo).small);glass?.tex('photo',S.photo.small)},
 layout(W,H){
   const t=S.t,k=seg(t,.12,.62),rail=this.rail(W,H),x0=Math.min(W*.405,H*.72);
   // The window is built to the height of the photo, so nothing but the photo shows between the sashes.
   const top=S.g?S.g.y:H*.022,end=S.g?S.g.y+S.g.h:H*.978;
   this.win=[mix(x0,rail,k),mix(H*.165,top,k),W+2,mix(H*.925,end,k)];
   this.open=seg(t,.18,.86);
   if(sized!==W+'x'+H){sized=W+'x'+H;fit($('headline'),x0-H*.092,H*.48,H*.19)}
   $('eyebrow').style.top=Math.max(H*.09,$('event').offsetTop+$('event').offsetHeight+H*.006)+'px';
   $('headline').style.opacity=$('invitation').style.opacity=$('eyebrow').style.opacity=1-seg(t,0,.2);
   const m=seg(t,.2,.6),up=seg(t,.1,.42),q=H*.23,left=Math.min(H*.06,(rail-q)/2);
   // The Wi-Fi code clears the way before the upload code moves under it.
   const move=(id,x,y0,y1,a,b)=>{$(id).style.left=mix(x,left,a)+'px';$(id).style.top=H*mix(y0,y1,b)+'px'};
   move('wifi',H*.06,.68,.145,m,up);move('share',H*.06+q*1.16,.68,.575,seg(t,.38,.66),m);
   $('event').style.maxWidth=mix(x0-H*.1,rail-left-H*.02,m)+'px';
 },
 frame(time){
   const w=this.win,H=innerHeight;let cx=(w[0]+w[2])/2,open=0,pr=[0,0,1,1];
   if(S.g){
     const r=S.g,center=r.x+r.w/2;cx=mix(cx,center,this.open);open=this.open*(r.w/2+H*.004);pr=[r.x,r.y,r.w,r.h];
     // Clip each photograph to the gap between the sashes while they move.
     const clip=S.t<1,b=seg(S.t,.3,1),el=S.photo.el;
     if(clip){const c=Math.max(0,r.w/2-open),d=cx-center;el.style.clipPath=`inset(0 ${c-d}px 0 ${c+d}px)`;el.style.filter=`brightness(${mix(1.32,1,b)}) saturate(${mix(.92,1,b)})`;el.style.visibility=S.t>.18?'':'hidden'}
     else el.style.clipPath=el.style.filter=el.style.visibility='';
   }
   $('leaf').style.transform=`translate(${seg(S.t,0,.5)*110}%,${Math.sin(time*.4)*.6}%) rotate(${Math.sin(time*.5)*1.1}deg)`;
   glass?.set({time:time%3600,open,lit:seg(S.t,.45,1),win:w,pr,pk:S.prev?seg(S.k,0,1):1,cell:H*.1085,cx,flash:seg(S.t,.15,.4)*(1-seg(S.t,.5,1)),tr:1-seg(S.t,0,.35),shade:T.shade});glass?.draw();
 }
});
