'use strict';
/* Drawing helpers shared by the display and the phone page. */
const quiet = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x,a=0,b=1) => Math.min(b,Math.max(a,x));
const mix = (a,b,t) => a+(b-a)*t;
const seg = (t,a,b) => {const x=clamp((t-a)/(b-a));return x*x*(3-2*x)};
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
function rgb(value){
 const c=document.createElement('canvas').getContext('2d');c.fillStyle=value;c.fillRect(0,0,1,1);
 return [...c.getImageData(0,0,1,1).data].slice(0,3).map(v=>v/255);
}
const NOISE=`
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.7));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
// WebGL 2 painter that fills its canvas. Returns null when unavailable, and the page keeps its CSS background.
function painter(canvas,source,alpha=false,limit=1.5){
 const g=canvas.getContext('webgl2',{alpha,premultipliedAlpha:true,antialias:false});
 if(!g){canvas.hidden=true;return null}
 const shader=(type,text)=>{const o=g.createShader(type);g.shaderSource(o,text);g.compileShader(o);return o};
 const program=g.createProgram();
 g.attachShader(program,shader(g.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(p,0,1);}'));
 g.attachShader(program,shader(g.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;\n'+NOISE+source));
 g.linkProgram(program);
 if(!g.getProgramParameter(program,g.LINK_STATUS)){console.error(g.getProgramInfoLog(program));canvas.hidden=true;return null}
 g.useProgram(program);
 const spots={},textures={};
 const spot=k=>spots[k]??=g.getUniformLocation(program,k);
 return {
   set(values){for(const [k,v] of Object.entries(values)){if(Array.isArray(v))g['uniform'+v.length+'f'](spot(k),...v);else g.uniform1f(spot(k),v)}},
   tex(k,image){
     const slot=textures[k]??={unit:Object.keys(textures).length,object:g.createTexture()};
     g.activeTexture(g.TEXTURE0+slot.unit);g.bindTexture(g.TEXTURE_2D,slot.object);
     g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,image);g.generateMipmap(g.TEXTURE_2D);
     g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
     g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
     g.uniform1i(spot(k),slot.unit);
   },
   draw(){
     const W=canvas.clientWidth,H=canvas.clientHeight,d=Math.min(devicePixelRatio||1,limit),w=Math.round(W*d),h=Math.round(H*d);
     if(!w||!h)return;
     if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
     g.viewport(0,0,w,h);this.set({res:[W,H],dpr:d});g.drawArrays(g.TRIANGLES,0,3);
   }
 };
}
function blank(){const c=document.createElement('canvas');c.width=c.height=2;return c}
