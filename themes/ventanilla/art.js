'use strict';
// Ventanilla artwork: lit capiz panes, party shadows and carved wood.
const FRAG=`
uniform vec2 res;uniform float dpr,time,open,lit;uniform vec4 win;uniform float tr;uniform vec4 pr;uniform float cell,cx,flash;uniform float pk,shade;uniform sampler2D shad,photo,prev,carve;out vec4 o;
vec3 lamp(vec2 p){ // light on the far side of the shell
 vec2 q=(p-win.xy)/(win.zw-win.xy);
 float g=exp(-pow(length((q-vec2(.52,.60))*vec2(1.15,1.)),2.)*2.1);
 vec3 c=mix(vec3(.60,.20,.085),vec3(1.,.56,.24),smoothstep(0.,.5,g));c=mix(c,vec3(1.08,.90,.66),smoothstep(.35,1.,g));
 vec2 a=q;a.x+=.010*sin(time*.5+q.y*2.);vec2 b=q;b.x+=.016*sin(time*.33+2.)+.004*sin(time*.9+q.y*3.);
 float s1=texture(shad,a).r,s2=texture(shad,b).g;
 float fl=smoothstep(.62,1.05,q.y);c=mix(c,c*vec3(.60,.42,.40),s2*(1.-.6*fl));c=mix(c,mix(vec3(.115,.04,.055),vec3(.34,.12,.075),fl),s1*(.95-.25*fl));
 vec2 f=clamp((p-pr.xy)/pr.zw+.05*vec2(sin(time*.21),cos(time*.17)),.02,.98);vec3 ph=mix(textureLod(prev,f,4.7).rgb,textureLod(photo,f,4.7).rgb,pk);float d=length(max(max(pr.xy-p,p-pr.xy-pr.zw),0.))/res.y;
 ph=pow(ph,vec3(1.25))*1.45*exp(-d*.9)*(1.+.30*(ns(p/res.y*2.6+vec2(time*.16,-time*.09))-.5)+.09*sin(time*.37+p.x/res.y*2.));
 return mix(c,ph,lit);}
vec4 pane(vec2 s,vec2 p){ // s sash-space px
 vec2 g=s/cell,id=floor(g),u=fract(g)-.5;vec2 r=h2(id+3.);
 float ed=.5-max(abs(u.x),abs(u.y));float m=smoothstep(.050,.058,ed);
 vec2 c=(r-.5)*2.4;c+=sign(c)*.35;vec2 v=u-c;float R=length(v),an=atan(v.y,v.x);
 float w=fbm(u*2.2+r*40.),rg=R*15.+w*1.5;
 float ring=pow(.5+.5*sin(rg*5.2),3.)*.45+pow(.5+.5*sin(rg*1.7+r.x*6.),14.)*.55;
 float str=ns(vec2(an*46.,R*3.+r.x*9.));float cloud=fbm(u*2.1+r*19.);
 float chip=smoothstep(.62,.80,fbm(u*4.+r*71.));float T=.70+.34*cloud+.07*str-.085*ring+.20*(r.y-.5)-.10*chip;
 vec2 n=normalize(v)*(ring-.3)*.0028+(r-.5)*.014;
 vec3 L=lamp(p+n*res.y);L=.6*L+.2*lamp(p+n*res.y+vec2(6.,4.))+.2*lamp(p+n*res.y-vec2(7.,3.));
 vec3 ir=.5+.5*cos(6.283*(R*1.7+w*.6+vec3(0.,.33,.67)));
 L=mix(L,vec3(dot(L,vec3(.4,.4,.2)))*vec3(1.06,1.,.93),.16);vec3 col=L*T*1.26*mix(vec3(1.),ir*1.5,.10-.055*lit)*(1.-.75*shade*lit);
 vec2 tilt=(r-.5);float sheen=smoothstep(.25,0.,abs(u.x*.7+u.y+tilt.x*.9))*(.3+.7*r.x);
 col+=vec3(.20,.29,.46)*(.10+.17*sheen)*(.6+str*.5);col*=mix(.55,1.,smoothstep(.05,.13,ed));
 // muntin, lit on its inner edges
 float hgt=smoothstep(0.,.05,ed);vec3 wd=vec3(.030,.045,.085)*(1.+.7*ns(s*vec2(.02,.4)));wd+=lamp(p)*.20*pow(hgt,3.);wd+=vec3(.07,.11,.19)*smoothstep(.02,.0,ed)*step(.0,u.x+u.y);
 return vec4(mix(wd,col,m),m);}
float vesica(vec2 p,float R,float d){p=abs(p);float b=sqrt(R*R-d*d);return((p.y-b)*d>p.x*b)?length(p-vec2(0.,b)):length(p-vec2(-d,0.))-R;}
float fret(vec2 u){float a=1e3;for(int i=0;i<4;i++){float t=float(i)*.7854;vec2 q=mat2(cos(t),-sin(t),sin(t),cos(t))*u;q.y=abs(q.y)-.235;a=min(a,vesica(q,.30,.235));}
 vec2 k=vec2(abs(u.x)-.5,u.y);k.y=abs(k.y)-.24;a=min(a,vesica(k,.30,.262));return a;}
void main(){vec2 p=vec2(gl_FragCoord.x,res.y*dpr-gl_FragCoord.y)/dpr;float H=res.y;
 vec2 q=p/res;vec3 col;
 // carved night wall
 float cv=textureLod(carve,p/vec2(res.y*1.7778,res.y),0.).r;float cv2=textureLod(carve,(p-vec2(1.6,-1.6)*H/1080.)/vec2(res.y*1.7778,res.y),0.).r;
 vec3 wall=mix(vec3(.055,.125,.265),vec3(.018,.045,.11),smoothstep(0.,1.,q.y*.8+.2*q.x));
 vec2 dd=max(max(win.xy-p,p-win.zw),0.);float dist=length(dd)/H;
 vec3 sp=lamp(clamp(p,win.xy+4.,win.zw-4.));
 float spill=exp(-dist*9.)*.42+exp(-dist*2.6)*.13;
 float rel=(cv2-cv);
 float near=exp(-dist*5.5);wall*=1.-(.13+.40*near)*cv;wall+=rel*vec3(.05,.08,.14)*(.16+.9*near);wall+=sp*spill*(.55-.42*cv+rel*1.5);wall*=.93+.14*ns(p*vec2(.012,.7));
 col=wall;
 // transom fretwork
 float tH=cell*.92*tr;vec2 tp=vec2(p.x-win.x,p.y-(win.y-tH-H*.018));
 if(tr>.05&&p.x>win.x&&tp.y>0.&&tp.y<tH&&tr>.05){vec2 u=vec2(fract(tp.x/tH)-.5,tp.y/tH-.5);float d=fret(u),d2=fret(u+vec2(-.018,.026));float e=smoothstep(.006,-.006,d);vec3 l=lamp(vec2(p.x,win.y+cell*.6));float thick=smoothstep(.002,-.03,d2);l=mix(l*.20,l*.92,thick);vec3 w=vec3(.032,.052,.105)*(.8+.4*ns(p*vec2(.02,.5)))+l*.16*smoothstep(.035,0.,d);col=mix(w,l,e);}
 vec2 fr=max(win.xy-p,p-win.zw);float fo=max(fr.x,fr.y);
 if(fo<=0.){ // inside the frame
  vec3 inside=lamp(p)*.55*(1.-lit)+lamp(p)*lit*.32;inside+=vec3(1.,.72,.38)*flash*exp(-pow((p.x-cx)/(H*.5),2.));
  col=inside;float oL=cx-open,oR=cx+open,st=cell*.13;
  if(p.x<oL||p.x>oR){bool L=p.x<oL;float e=L?oL-p.x:p.x-oR;vec2 s=vec2(L?-(e-st):(e-st),p.y-win.y);
   if(e<st){float k=e/st;col=vec3(.032,.05,.095)+lamp(vec2(L?oL-st*2.:oR+st*2.,p.y))*.34*smoothstep(.75,1.,k)+vec3(.10,.14,.22)*smoothstep(.12,.0,k)+vec3(1.,.55,.2)*.8*smoothstep(.16,0.,k)*step(1.,open);col*=.85+.3*ns(vec2(p.x*.5,p.y*.02));}
   else col=pane(s+vec2(L?cell*40.:0.,0.),p).rgb;}
  else {float e=min(p.x-oL,oR-p.x);col*=.45+.55*smoothstep(0.,H*.03,e);}
  float ie=min(min(p.x-win.x,win.z-p.x),min(p.y-win.y,win.w-p.y))/H;col*=.42+.58*smoothstep(0.,.022,ie);
 }else if(fo<H*.018){float k=fo/(H*.018);col=vec3(.045,.075,.145)*(1.1-.5*k)+lamp(clamp(p,win.xy+6.,win.zw-6.))*.42*smoothstep(.35,0.,k);}
 else if(p.y>win.w&&p.y<win.w+H*.048&&p.x>win.x-H*.02){float k=(p.y-win.w)/(H*.048);col=mix(vec3(.10,.15,.26),vec3(.03,.05,.1),k)+lamp(vec2(p.x,win.w-cell*.5))*.30*(1.-k);}
 col=col/(1.+.18*dot(col,vec3(.3)));col=pow(max(col,0.),vec3(.86));col+=(h1(p+fract(time))-.5)*.012;o=vec4(col,1.);}`;
function fig(c,x,y,h,o={}){ // silhouettes; h = head radius
 c.save();c.translate(x,y);c.scale(h*(o.flip?-1:1),h);c.rotate(o.lean||0);c.beginPath();c.ellipse(0,0,.82,1.02,.05,0,7);c.fill();
 c.beginPath();c.moveTo(.78,-.1);c.lineTo(1.02,.22);c.lineTo(.74,.34);c.fill(); // nose, in profile
 c.beginPath();c.ellipse(-.12,-.3,.92,.86,0,0,7);c.fill();
 if(o.bun){c.beginPath();c.arc(-.95,-.62,.42,0,7);c.fill()}
 if(o.long){c.beginPath();c.moveTo(-.95,-.5);c.bezierCurveTo(-1.5,1,-1.25,2.4,-1.1,2.7);c.lineTo(.0,2.5);c.lineTo(.1,0);c.fill()}
 if(o.hat){c.beginPath();c.ellipse(0,-.75,1.75,.26,-.05,0,7);c.fill();c.beginPath();c.ellipse(-.05,-1.05,.85,.62,0,0,7);c.fill()}
 c.beginPath();c.moveTo(-.42,.6);c.lineTo(-.45,1.35);c.bezierCurveTo(-1.6,1.55,-2.05,2.1,-2.1,3.6);c.lineTo(-1.95,14);c.lineTo(1.95,14);c.lineTo(1.95,3.4);c.bezierCurveTo(1.85,2,1.2,1.6,.42,1.35);c.lineTo(.4,.6);c.fill();
 c.lineCap='round';c.lineJoin='round';for(const a of o.arms||[]){c.lineWidth=.78;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(a[2],a[3]);c.lineTo(a[4],a[5]);c.stroke();c.beginPath();c.ellipse(a[4],a[5],.44,.5,0,0,7);c.fill();if(a[6]==='phone')c.fillRect(a[4]-.62,a[5]-1.7,1.05,1.75);if(a[6]==='glass'){c.fillRect(a[4]-.36,a[5]-1.15,.72,1.1)}}
 c.restore()}
// Blur by cast shadow, because Safari has no canvas filter.
function soft(c,blur,color,draw){
 const k=document.createElement('canvas'),W=c.canvas.width;k.width=W;k.height=c.canvas.height;
 const q=k.getContext('2d');q.fillStyle=q.strokeStyle=color;draw(q);
 c.save();c.shadowColor=color;c.shadowBlur=blur*2;c.shadowOffsetX=W;c.drawImage(k,-W,0);c.restore();
}
function shadows(){const k=document.createElement('canvas');k.width=1120;k.height=820;const c=k.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,1120,820);c.globalCompositeOperation='lighter';
 const far='#0f0',near='#f00';soft(c,13,far,c=>{
 fig(c,90,390,46,{long:1});fig(c,300,330,50,{arms:[[1.5,2.3,2.7,.6,2.3,-1.6]]});fig(c,560,360,46,{flip:1,bun:1});fig(c,770,320,52,{flip:1});fig(c,985,390,48,{hat:1,flip:1});
 c.lineWidth=5;for(const x of[180,430,690,905]){c.beginPath();c.moveTo(x,0);c.lineTo(x,70);c.stroke();c.beginPath();c.moveTo(x-34,112);c.quadraticCurveTo(x,40,x+34,112);c.fill()}
 });soft(c,4.5,near,c=>{
 fig(c,196,430,60,{long:1,lean:.06,arms:[[1.4,2.4,2.6,2.6,3.2,.6,'glass']]});fig(c,470,520,56,{flip:1,bun:1,lean:-.03});
 fig(c,690,372,63,{flip:1,arms:[[1.6,2.4,2.7,.9,2.2,-1.35,'phone']]});fig(c,915,455,58,{flip:1,long:1,arms:[[1.5,2.4,2.9,1.2,3.1,-1.2]]});
 fig(c,322,640,42,{arms:[[1.5,2.4,2.5,.6,2.2,-1.5],[-1.5,2.4,-2.6,.9,-2.5,-1.2]]});fig(c,1040,640,44,{flip:1});fig(c,30,600,48,{})});
 return k}
function carving(){ // original fretwork: nested fans, rice and net bands around the window's corner
 const k=document.createElement('canvas');k.width=1920;k.height=1080;const c=k.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,1920,1080);c.strokeStyle='#fff';c.fillStyle='#fff';c.translate(830,1180);
 let r=150;const bands=[70,40,120,34,96,150,40,110,34,130,60,150,40,120,60];bands.forEach((b,i)=>{const n=Math.round((r+b/2)*Math.PI*2/(b*(i%3===2?.95:1.25)));c.lineWidth=5;c.beginPath();c.arc(0,0,r,Math.PI,7);c.stroke();c.lineWidth=2.2;
  for(let j=0;j<n;j++){const a=j/n*Math.PI*2;c.save();c.rotate(a);c.translate(0,-r);const w=Math.PI*2*r/n;
   if(b<45){c.beginPath();c.moveTo(-w/2,0);c.lineTo(0,-b);c.lineTo(w/2,0);c.stroke();c.beginPath();c.moveTo(-w/4,0);c.lineTo(0,-b/2);c.lineTo(w/4,0);c.stroke()}
   else if(i%3===0){for(let q=1;q<=6;q++){c.beginPath();c.arc(0,0,w*.5*q/6,Math.PI,0);c.stroke()}for(let q=-3;q<=3;q++){c.beginPath();c.moveTo(q*w/7,-b);c.lineTo(q*w/16,-w*.5);c.stroke()}}
   else if(i%3===1){c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-w*.5,-b*.3,-w*.4,-b*.8,0,-b);c.bezierCurveTo(w*.4,-b*.8,w*.5,-b*.3,0,0);c.stroke();for(let q=1;q<9;q++){const y=-b*q/9,ww=w*.3*Math.sin(q/9*Math.PI);c.beginPath();c.moveTo(-ww,y+6);c.quadraticCurveTo(0,y-8,ww,y+6);c.stroke()}}
   else{for(let q=0;q<5;q++){const z=1-q/5;c.beginPath();c.moveTo(-w*.46*z,-4);c.lineTo(-w*.46*z,-b*.55*z);c.quadraticCurveTo(0,-b*1.25*z,w*.46*z,-b*.55*z);c.lineTo(w*.46*z,-4);c.stroke()}}
   c.restore()}r+=b});return k}
// The same window, fitted to the top of the phone page.
function phoneArt(canvas){
 const glass=painter(canvas,FRAG,false,1);if(!glass)return;
 glass.tex('shad',shadows());for(const k of ['carve','photo','prev'])glass.tex(k,blank());
 return time=>{
   const W=canvas.clientWidth,H=canvas.clientHeight;
   glass.set({time,open:0,lit:0,win:[-2,-H*.04,W+2,H-24],pr:[0,0,1,1],pk:1,cell:W/5,cx:W/2,flash:0,tr:0,shade:0});glass.draw();
 };
}
