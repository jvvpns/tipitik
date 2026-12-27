'use strict';
/* Moves the artwork on the upload page. The still picture underneath remains whenever this cannot or should not run. */
(()=>{
 const canvas=document.getElementById('art'),body=document.body;
 let draw,last=0,drawn=0,slow=0,asleep=0,queued=false,clock=0,motion=body.dataset.motion==='true',failed=false;
 const allowed=()=>motion&&!failed&&!quiet.matches;
 const awake=()=>allowed()&&!document.hidden&&!body.classList.contains('busy')&&performance.now()<asleep;
 function wake(){if(draw&&!queued&&awake()){queued=true;last=0;requestAnimationFrame(tick)}}
 function tick(now){
   queued=false;
   if(!awake())return;
   const gap=last?now-last:40;
   if(gap>=36){
     // A phone that cannot keep up goes back to the still picture.
     slow=slow*.9+Math.min(gap,300)*.1;if(++drawn>30&&slow>85){failed=true;canvas.classList.remove('on');return}
     last=now;clock+=Math.min(gap,60)/1000;draw(clock%3600);
     if(drawn===2)canvas.classList.add('on');
   }
   queued=true;requestAnimationFrame(tick);
 }
 function start(){
   if(draw||!allowed()||typeof phoneArt!=='function')return;
   draw=phoneArt(canvas);if(!draw)failed=true;
 }
 // Saves battery: rests after a minute without a touch, while photos are chosen or sent, and in the background.
 // Opening the camera can take the graphics away. Never reload here, because chosen photos would be lost.
 canvas.addEventListener('webglcontextlost',()=>{failed=true;canvas.classList.remove('on')});
 function touch(){asleep=performance.now()+60000;wake()}
 for(const type of ['pointerdown','scroll','keydown'])addEventListener(type,touch,{passive:true});
 document.addEventListener('visibilitychange',touch);
 new MutationObserver(touch).observe(body,{attributes:true,attributeFilter:['class']});
 new ResizeObserver(()=>{if(draw&&drawn&&!failed)draw(clock%3600)}).observe(canvas);
 function apply(){canvas.classList.toggle('on',allowed()&&drawn>1);start();touch()}
 quiet.addEventListener('change',apply);
 window.phoneMotion=on=>{motion=on;apply();if(draw&&drawn&&allowed())draw(clock%3600)};
 addEventListener('load',()=>setTimeout(apply,250));
})();
