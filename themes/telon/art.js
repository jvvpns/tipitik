'use strict';
// Telon artwork: heavy checked cloth, dyed with the accent color.
const FRAG=`
uniform vec2 res;uniform vec3 dye;uniform float dpr,time,mode,pull,rows,dim;out vec4 o;
float ridge(float x){float c=.5+.5*cos(6.2832*x);return c*c*(1.6-.6*c);}
float H(vec2 p){float t=time*.10;vec2 q=p;q+=.24*vec2(ns(p*1.25+t),ns(p*1.15+9.-t));
 float a=q.x*.92+q.y*.52+.16*sin(q.y*2.4+t*2.);float b=q.x*.55-q.y*.75;
 float h=.62*ridge(a*.92+.1)*smoothstep(.1,.8,ns(p*.9+3.))+.42*ridge(b*1.1+.33*ns(q*1.6))*smoothstep(.25,.85,ns(p*.8+13.))+.30*ns(q*2.1+t);
 float bunch=exp(-max(0.,p.x+p.y*.28-(pull*3.4-1.1))*1.5)*smoothstep(0.,.15,pull);
 h+=bunch*.55*ridge(q.x*2.3+q.y*.75+.5*ns(q*2.5));return h;}
void main(){vec2 px=vec2(gl_FragCoord.x,res.y*dpr-gl_FragCoord.y)/dpr;float L=max(res.y,res.x*.5625);vec2 p=px/L;
 float edge=pull*3.4-1.1,wob=.10*sin(p.y*7.+pull*9.)+.05*sin(p.y*17.-pull*13.)+.08*ns(vec2(p.y*4.,pull*6.));
 float x=p.x+p.y*.28+wob-edge;float a=1.,sh=0.;
 if(mode>.5){if(pull<=0.){o=vec4(0.);return;} // front sheet only exists while it is moving
  // sheet spans a band that travels left to right
  float back=pull*3.9-1.75;float xb=p.x+p.y*.28+wob-back,xf=p.x+p.y*.34+.8*wob-(back+2.05);
  a=smoothstep(0.,.0016,xb)*smoothstep(0.,-.0016,xf);sh=max(exp(-max(-xb,0.)*16.)*step(xb,0.),exp(-max(xf,0.)*16.)*step(0.,xf))*.5;
 }
 float e=.0035;float h=H(p),hx=(H(p+vec2(e,0))-h)/e,hy=(H(p+vec2(0,e))-h)/e;vec2 g=vec2(hx,hy);
 vec2 uv=p+g*.026+vec2(-pull*3.*step(.5,mode),0.);uv+=.03*vec2(sin(uv.y*3.1),sin(uv.x*2.6));
 uv=mat2(.985,.174,-.174,.985)*uv*rows;vec2 c=fract(uv*.5)-.5;vec2 w=fwidth(uv)*.75+.0005;
 vec2 sq=clamp((abs(fract(uv*.5+vec2(0.,0.))-.5)*2.-.5)/w,-1.,1.);float ck=.5-.5*sq.x*sq.y;
 vec3 n=normalize(vec3(-g*.50,1.));vec3 l=normalize(vec3(-.55,-.62,.62));float d=clamp(dot(n,l)/.62,0.,1.6);
 vec3 r=reflect(-l,n);float sp=pow(max(r.z,0.),18.),s2=pow(max(dot(n,normalize(l+vec3(.12,-.05,1.))),0.),46.);
 float occ=.42+.58*smoothstep(.0,.62,h);
 vec3 red=dye,cr=vec3(.955,.875,.70);vec3 base=mix(red,cr,ck);
 float weave=.975+.05*(ns(px*vec2(.9,.12))-.5)+.05*(ns(px*vec2(.12,.9))-.5);
 vec3 col=base*mix(vec3(.40,.20,.22),vec3(1.06,1.03,1.),smoothstep(.12,1.05,d))*mix(vec3(.74,.55,.56),vec3(1.),occ)*weave;
 col+=(vec3(1.,.80,.72)*s2*.20+vec3(1.,.72,.62)*sp*.07)*(1.-.45*ck);
 vec2 vg=px/res-.5;col*=1.-.55*dot(vg,vg);
 vec3 dk=(dye*.27+.003)*(.35+.85*d)*mix(1.55,1.,1.-ck*.8);col=mix(col,dk,dim);
 col=pow(col,vec3(.94));float al=mix(sh,1.,a);o=vec4(col*a,al);}`;
// The same cloth, lying under the ticket on the phone page.
function phoneArt(canvas){
 const cloth=painter(canvas,FRAG,false,1);if(!cloth)return;
 let dye,color;
 return time=>{
   if(color!==css('--gold')){color=css('--gold');dye=rgb(color)}
   cloth.set({time:time*1.6,mode:0,pull:0,rows:9,dim:0,dye});cloth.draw();
 };
}
