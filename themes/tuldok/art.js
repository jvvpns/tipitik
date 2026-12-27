'use strict';
// Tuldok artwork: one field of halftone dots and the drawings it passes through.
const FRAG=`
bool INP;uniform vec2 res;uniform float dpr,time,t,morph,cell;uniform vec4 pr;uniform float pk,shade;uniform sampler2D a,b,photo,prev;out vec4 o;
vec3 dots(vec2 p,float s,vec3 bg,float ph){mat2 m=mat2(.7071,-.7071,.7071,.7071);vec2 g=m*p/s;vec2 id=floor(g)+.5;vec3 col=bg;
 vec2 c=(id*s)*m;vec2 u=(g-id);vec2 q=c/res;
 float d=length(q*res-pr.xy-pr.zw*.5)/res.y;float loc=clamp(ph*1.9-d*.9,0.,1.);
 float w=smoothstep(0.,1.,clamp(morph*1.7-(q.x*.5+q.y*.2)-.0*h1(id),0.,1.));
 float v=mix(textureLod(a,q,2.).r,textureLod(b,q,2.).r,w);v*=.93+.07*sin(time*1.3+id.x*.35+id.y*.22);
 vec2 f=(c-pr.xy)/pr.zw;vec2 fm=clamp(1.-abs(1.-abs(f)),0.02,.98);bool in_=INP;
 float lod=in_?log2(max(s*1024./max(pr.z,pr.w),1.)):3.4;vec3 pc=mix(textureLod(prev,in_?f:fm,lod).rgb,textureLod(photo,in_?f:fm,lod).rgb,pk);float lum=dot(pc,vec3(.3,.59,.11));
 float od=length(max(max(pr.xy-c,c-pr.xy-pr.zw),0.))/res.y;
 float pv=in_?mix(.25+.95*lum,1.55,smoothstep(.62,1.,loc)):lum*1.05*exp(-od*1.7)*(1.+.34*sin(time*.55+id.x*.21-id.y*.15)*sin(time*.31+id.y*.19));v=mix(v,pv,loc);
 float r=.70*sqrt(clamp(v*mix(.80,1.,loc),0.,2.3));float aa=1.1/s;float k=smoothstep(r+aa,r-aa,length(u))*step(.035,r);
 vec3 ink=mix(vec3(1.),in_?mix(vec3(1.),pc,smoothstep(.15,.7,loc)):mix(vec3(.45,.60,1.),vec3(.10,.25,.83),shade*1.1),loc);return mix(col,ink,k);}
void main(){vec2 p=vec2(gl_FragCoord.x,res.y*dpr-gl_FragCoord.y)/dpr;vec3 bg=vec3(.059,.208,.788);
 float L=smoothstep(.25,.85,t)*2.;float l0=floor(L),fr=smoothstep(.35,.65,fract(L));bool in_=all(greaterThan(p,pr.xy))&&all(lessThan(p,pr.xy+pr.zw));INP=in_;if(!in_){l0=0.;fr=0.;}
 vec3 c=mix(dots(p,cell/exp2(l0),bg,t*1.05),dots(p,cell/exp2(l0+1.),bg,t*1.05),fr);o=vec4(c,1.);}`;
// Tonal drawings the dots are read from.
function pic(draw,w,h,x,y,size){const k=document.createElement('canvas');k.width=w;k.height=h;const c=k.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,w,h);c.save();c.translate(x,y);c.scale(size,size);c.translate(-600,-262);draw(c);c.restore();return k}
const G=(c,x,y,r,st)=>{const g=c.createRadialGradient(x,y,0,x,y,r);st.forEach(([p,v])=>g.addColorStop(p,`rgb(${v},${v},${v})`));return g};
const DRAWINGS=[
 c=>{ // the shell, hinge at lower left, growth rings outward
  c.translate(620,250);c.fillStyle='#fff';const R=a=>262*(1+.05*Math.sin(a*2+1)+.03*Math.sin(a*5));c.beginPath();for(let i=0;i<=90;i++){const a=i/90*6.283;c.lineTo(Math.cos(a)*R(a)*1.06,Math.sin(a)*R(a))}c.save();c.clip();c.fillStyle=G(c,90,-110,520,[[0,255],[.45,190],[1,30]]);c.fillRect(-400,-400,800,800);
  for(let k=1;k<8;k++){c.strokeStyle='rgba(0,0,0,.72)';c.lineWidth=6+k*1.5;c.beginPath();const s=k/8,ox=-150*(1-s),oy=165*(1-s);for(let i=0;i<=90;i++){const a=i/90*6.283;c.lineTo(ox+Math.cos(a)*R(a)*1.06*s,oy+Math.sin(a)*R(a)*s)}c.stroke()}
  c.strokeStyle='rgba(0,0,0,.42)';c.lineWidth=7;for(let i=0;i<15;i++){const a=-2.25+i/14*3.1;c.beginPath();c.moveTo(-150,165);c.lineTo(-150+Math.cos(a)*640,165+Math.sin(a)*640);c.stroke()}c.restore()},
 c=>{ // alimango, claws up
  c.translate(610,285);c.fillStyle=c.strokeStyle='#eee';c.lineCap='round';c.lineJoin='round';for(const s of[-1,1]){c.lineWidth=21;for(let i=0;i<4;i++){c.beginPath();c.moveTo(s*110,30+i*22);c.lineTo(s*(205+i*4),0+i*52);c.lineTo(s*(262-i*22),64+i*52);c.stroke()}c.lineWidth=40;c.beginPath();c.moveTo(s*118,-30);c.lineTo(s*205,-70);c.lineTo(s*196,-132);c.stroke();
   c.beginPath();c.moveTo(s*160,-120);c.bezierCurveTo(s*120,-215,s*170,-265,s*215,-262);c.bezierCurveTo(s*190,-225,s*196,-200,s*206,-185);c.bezierCurveTo(s*222,-215,s*240,-235,s*262,-240);c.bezierCurveTo(s*285,-180,s*262,-120,s*222,-105);c.fill();
   c.lineWidth=11;c.beginPath();c.moveTo(s*34,-70);c.lineTo(s*40,-108);c.stroke();c.beginPath();c.arc(s*41,-116,13,0,7);c.fill()}
  c.fillStyle=G(c,-30,-50,230,[[0,255],[.5,215],[1,95]]);c.beginPath();c.moveTo(-168,-14);c.bezierCurveTo(-120,-92,120,-92,168,-14);c.bezierCurveTo(130,110,-130,110,-168,-14);c.fill();c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=11;c.beginPath();c.arc(0,-60,70,.55,2.6);c.stroke()},
 c=>{ // banca from the bow quarter, outriggers wide
  c.translate(600,270);c.fillStyle='#777';for(let i=0;i<6;i++){c.fillRect(-330+i*33,150+i*21,560-i*60,7)}c.strokeStyle='#ddd';c.lineCap='round';c.lineWidth=15;c.beginPath();c.moveTo(-150,60);c.quadraticCurveTo(-255,20,-318,130);c.moveTo(120,60);c.quadraticCurveTo(245,20,300,130);c.stroke();c.lineWidth=20;c.beginPath();c.moveTo(-362,128);c.lineTo(-232,152);c.moveTo(232,152);c.lineTo(352,122);c.stroke();
  c.fillStyle='#eee';c.beginPath();c.moveTo(-215,52);c.quadraticCurveTo(0,104,235,30);c.quadraticCurveTo(170,165,30,166);c.quadraticCurveTo(-130,164,-215,52);c.fill();c.fillStyle=G(c,60,-160,330,[[0,255],[.6,190],[1,90]]);c.beginPath();c.moveTo(-10,-248);c.quadraticCurveTo(185,-120,176,28);c.lineTo(-6,46);c.fill();c.fillStyle='#999';c.beginPath();c.moveTo(-26,-215);c.quadraticCurveTo(-140,-60,-132,40);c.lineTo(-26,48);c.fill()},
 c=>{ // the camera, lens forward
  c.translate(600,280);c.fillStyle=G(c,90,-120,560,[[0,255],[.5,205],[1,70]]);c.beginPath();c.moveTo(-250,-120);c.lineTo(-120,-120);c.lineTo(-78,-190);c.lineTo(78,-190);c.lineTo(120,-120);c.lineTo(250,-120);c.quadraticCurveTo(286,-120,286,-84);c.lineTo(286,150);c.quadraticCurveTo(286,186,250,186);c.lineTo(-250,186);c.quadraticCurveTo(-286,186,-286,150);c.lineTo(-286,-84);c.quadraticCurveTo(-286,-120,-250,-120);c.fill();
  const ring=(r,v)=>{c.fillStyle=`rgb(${v},${v},${v})`;c.beginPath();c.arc(0,24,r,0,7);c.fill()};ring(138,0);ring(116,235);ring(88,0);c.fillStyle=G(c,-26,-6,100,[[0,255],[.5,110],[1,10]]);c.beginPath();c.arc(0,24,72,0,7);c.fill();c.fillStyle='#000';c.fillRect(178,-86,64,34)}
];
// The same dots on the phone page, in a square.
function phoneArt(canvas){
 const dots=painter(canvas,FRAG,false,2);if(!dots)return;
 const pics=DRAWINGS.map(d=>pic(d,540,540,262,276,.86));let shown=-1;
 for(const k of ['photo','prev'])dots.tex(k,blank());
 return time=>{
   const c=time/6,i=Math.floor(c)%4;
   if(shown!==i){shown=i;dots.tex('a',pics[i]);dots.tex('b',pics[(i+1)%4])}
   dots.set({time,t:0,morph:clamp((c%1-.68)/.32),cell:canvas.clientHeight/38,pr:[-9999,0,10,10],pk:1,shade:0});dots.draw();
 };
}
