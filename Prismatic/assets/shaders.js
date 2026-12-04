"use strict";

const vertex = `attribute vec2 a; void main(){gl_Position=vec4(a,0.,1.);}`;
const fragment = `precision highp float;
uniform vec2 uRes;uniform float uTime,uLayout,uX,uY,uAngle,uCurve,uWidth,uZoom,uGrain,uBright,uSeed,uDensity,uMono;uniform sampler2D uWarp;uniform vec3 uBg,uC1,uC2,uC3,uC4,uC5;
float s(float a,float b,float v){return smoothstep(a,b,v);}float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
mat2 rot(float a){float c=cos(a),b=sin(a);return mat2(c,b,-b,c);}
float smmax(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
vec3 palette(float t){vec3 c=mix(uBg,uC1,s(-.085,.025,t));c=mix(c,uC2,s(.018,.105,t));c=mix(c,uC3,s(.075,.19,t));c=mix(c,uC4,s(.16,.29,t));c=mix(c,uC5,s(.26,.46,t));return c;}
vec3 arc(vec2 p,vec2 center,float ro,float ri,float offset){vec2 q=p-center;float outer=sqrt(max(ro*ro-q.x*q.x,0.));float inner=sqrt(max(ri*ri-q.x*q.x,0.))-offset;float thickness=outer-inner;float y=q.y;float aa=1.2/uRes.y;float mask=s(-aa,aa,outer-y)*s(-aa,max(aa,thickness*.18),y-inner)*s(0.,aa,thickness)*s(0.,aa,y);float t=clamp((outer-y)/max(thickness,.00001),0.,1.);vec3 c=palette(.02+t*.43);float edge=exp(-pow((outer-y)/max(.0015,thickness*.028),2.));c=mix(c,uC5,edge*.65);float halo=exp(-max(0.,inner-y)/.016)*exp(-max(0.,y-outer)/.009)*s(0.,.035,thickness)*s(0.,.03,y);return mix(uBg,uC1,halo*.13)*(1.-mask)+c*mask;}
vec3 ribbon(float d,float w){return palette(.38-abs(d)/max(w,.005)*.43);}
float ellipseD(vec2 p,vec2 size){return (length(p/size)-1.)*min(size.x,size.y);}
float field(vec2 p) {
 vec2 cell=floor(p), f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(cell),hash(cell+vec2(1.,0.)),f.x),
            mix(hash(cell+vec2(0.,1.)),hash(cell+1.),f.x),f.y);
}
// The corona's flowing strands are separate from its surface texture.
float corona(vec2 p, float phase, float t) {
 float r=length(p);
 float a=atan(p.y,p.x+.00001);
 float radius=.181;
 float angle=a+.09*sin(r*6.+a*2.+phase)*uCurve;
 vec2 ray=vec2(cos(angle),sin(angle));
 float spread=.073+.079*uWidth;
 float lobes=.13+.90*pow(.5-.5*cos(2.*angle+.15),5.);
 lobes+=.48*pow(.5+.5*cos(angle-2.85),17.);
 lobes+=.70*pow(.5+.5*cos(angle+.28),14.);
 float turbulence=field(p*14.+phase)*.7+field(p*43.-phase)*.3;
 float strand=field(ray*vec2(51.,56.)+r*8.+phase+t*.09);
 float fine=field(ray*vec2(117.,111.)+r*20.-phase);
 float outside=max(r-radius,0.);
 float shell=exp(-pow(outside/(spread*(.33+1.05*lobes+.32*strand)),1.5));
 float rays=exp(-outside/(.029+spread*lobes*(.63+strand*.95)));
 float strands=rays*pow(fine,1.3)*(.08+strand*.92)*(.28+lobes*.83);
 float light=shell*(.88+.34*turbulence)+strands*.80;
 float edge=s(radius-.002,radius+.013,r+(turbulence-.5)*.021);
 float companion=exp(-pow(length((p-vec2(.96,-.095))*vec2(1.45,.84))/.245,2.1));
 companion*=.78+.80*turbulence;
 return clamp(edge*light+companion,0.,1.);
}
vec3 coronaColor(float light) {
 vec3 c=mix(uBg,uC1,clamp(light*5.,0.,1.));
 c=mix(c,uC2,clamp(light*5.-1.,0.,1.));
 c=mix(c,uC3,clamp(light*5.-2.,0.,1.));
 c=mix(c,uC4,clamp(light*5.-3.,0.,1.));
 return mix(c,uC5,clamp(light*5.-4.,0.,1.));
}
float filmGrain(vec2 pixel, float density, float lum) {
 // Blend two grids at different angles and scales to soften the grain.
 float size=mix(4.6,1.05,pow(density,.8));
 float body=field(rot(.49)*pixel/size)-.5;
 float fine=field(rot(-.33)*pixel*1.45+19.7)-.5;
 float textureValue=mix(body,fine,mix(.13,.62,density));
 float response=mix(.56,.88,s(0.,.56,lum))*(1.-.56*s(.68,1.,lum));
 return textureValue*.25*response*mix(.72,1.18,density);
}
float coronaGrain(float density, float scale, float lum) {
 float size=mix(6.7,1.,pow(density,.68))*scale;
 vec2 point=gl_FragCoord.xy/size;
 vec2 cell=floor(point);
 float coverage=mix(.055,.99,pow(density,.68));
 float dotMask=step(hash(cell+vec2(71.37,19.19)),coverage);
 float roundDot=1.-s(.23,.49,length(fract(point)-.5));
 dotMask*=mix(roundDot,1.,s(.42,.85,density));
 float speckle=(hash(cell+vec2(4.8,24.7))-.48)*dotMask;
 float fine=hash(floor(gl_FragCoord.xy/max(1.,scale*.92))+29.)-.5;
 float response=.07+.93*pow(clamp(4.*lum*(1.-lum),0.,1.),.85);
 // Give the penumbra more contrast while leaving fine grain in deep shadows.
 return speckle*1.02*response+fine*(.045+.25*response);
}
vec3 textureLayer(vec3 color) {
 const vec3 luma=vec3(.2126,.7152,.0722);
 float lum=dot(color,luma);
 color=mix(color,vec3(lum),uMono)*uBright;
 if(uGrain<=0.) return color;

 float density=clamp((uDensity+1.)*.5,0.,1.);
 float scale=max(1.,uRes.y/900.);
 float strength=pow(uGrain,1.38);
 if(uLayout<11.5) {
  // Keep the low end subtle, with a much stronger effect at the top.
  float intensity=.64*strength+1.55*pow(uGrain,4.);
  return color+filmGrain(gl_FragCoord.xy/scale,density,lum)*intensity;
 }
 return color+coronaGrain(density,scale,lum)*strength;
}
void main(){vec2 uv=vec2(gl_FragCoord.x/uRes.x,1.-gl_FragCoord.y/uRes.y);vec4 wm=texture2D(uWarp,uv);uv+=(vec2(wm.r*256.+wm.g,wm.b*256.+wm.a)*255.-32768.)/65536.;float aspect=uRes.x/uRes.y;vec2 p=(uv-.5)*vec2(aspect,1.);p-=vec2((uX-.5)*.8,(uY-.5)*.7);p=rot((uAngle-.5)*1.8)*p;p/=mix(.65,1.35,uZoom);float phase=uSeed*5.7;float t=uTime;vec3 col;
if(uLayout<.5){vec2 q=p/vec2(aspect,1.)+.5;float x=q.x;float bend=mix(.035,.25,uCurve);float wave=.76-.80*x + bend*(.62*sin(x*6.283+phase+.13*sin(t*.4))-.95*exp(-pow((x-.22-.035*sin(t*.35))/.10,2.))+.38*exp(-pow((x-.39)/.14,2.)));float d=wave-q.y;vec2 ep=rot(.52+uCurve*.22)*(p-vec2(aspect*.43,.13+.055*sin(phase)));float e=(1.-length(ep/vec2(.31+uCurve*.15,.105+uCurve*.035)))*.34;d=smmax(d,e,.025);float w=mix(.44,1.65,uWidth);col=palette(d/w);float corner=(q.y-.12+x*.65);col=mix(uBg,col,s(-.06,.08,corner));}
else if(uLayout<1.5){float w=mix(.45,1.55,uWidth);float c=mix(.85,1.15,uCurve);p=rot(.025*sin(t*.35))*p;vec3 a=arc(p,vec2(0.,-.64+.10*(c-1.)),1.08*c,1.27*c,(.19+.105*w)*c);vec3 b=arc(p,vec2(.0,-.015),.108*c,.131*c,(.023+.027*w)*c);col=max(a,b);}
else if(uLayout<2.5){
 // Aurora: flowing, asymmetric curtains with a large dark upper field.
 float x=p.x;float w=mix(.075,.27,uWidth);float c=mix(.045,.23,uCurve);
 float f=.18+c*(sin(x*3.1+phase*.7+t*.18)+.42*sin(x*6.2-phase+t*.12));
 float g=f+.26+.05*sin(x*4.2-phase*.8+t*.15);
 col=max(ribbon(p.y-f,w),ribbon(p.y-g,w*.58));
}
else if(uLayout<3.5){
 // Orbit: two clean, tilted elliptical rings.
 float w=mix(.033,.15,uWidth);float c=mix(.55,1.15,uCurve);
 vec2 a=rot(.36+.09*sin(phase)+.05*sin(t*.2))*p;
 float d=ellipseD(a-vec2(-.04,.05),vec2(.78,.32*c));
 float e=ellipseD(a-vec2(.10,.015),vec2(.38,.145*c));
 col=abs(d)/w<abs(e)/(w*.61)?ribbon(d,w):ribbon(e,w*.61);
}
else if(uLayout<4.5){
 // Rift: two sides of a dark, smoothly twisting diagonal fault.
 float c=mix(.035,.22,uCurve);float w=mix(.08,.30,uWidth);
 float axis=p.x*.48+c*sin(p.x*3.3+phase+t*.2)+c*.3*sin(p.x*7.1-phase*.6);
 float d=p.y-axis;float gap=.065+.03*sin(p.x*3.4-phase);
 col=max(palette((d-gap)/w-.06)*s(-.10,.02,d-gap),uBg);
 vec3 other=palette((-d-gap)/(w*.78)-.06);col=max(col,mix(uBg,other,s(-.08,.015,-d-gap))*.78);
}
else if(uLayout<5.5){
 // Tide: broad, low, layered topographic waves with negative space.
 float c=mix(.035,.22,uCurve);float w=mix(.065,.24,uWidth);
 float f=.27+c*sin(p.x*2.7+phase*.8+t*.15)+.045*sin(p.x*5.4-phase+t*.1);
 float d=p.y-f;
 col=palette(d/w*.32-.02);
 float g=f+.22+.045*cos(p.x*3.9+phase);
 float band=1.-s(.015,.10,abs(p.y-g));
 col=mix(col,uBg,band*.86);
}
// The six additional compositions use a shared contour palette.
// IDs 0–5 are unchanged for saved settings and Wallpaper Engine.
else if(uLayout<6.5){
 // Cascade: a receding stack of soft, tapered arches.
 float w=mix(.65,1.35,uWidth), c=mix(.65,1.4,uCurve);
 float d=-1.;
 for(int i=0;i<5;i++){
  float j=float(i), k=pow(.67,j);
  float cy=-.49+.89*(1.-pow(.73,j));
  float x=(p.x-.045*sin(phase+j*.7+t*.18)*j)/(.94*k);
  float arch=cy+.235*k*c*pow(abs(x),1.85);
  float thick=.115*k*w*pow(max(0.,1.-x*x),.65);
  float v=(thick-abs(p.y-arch))/(.115*k*w);
  v=min(v,(1.-abs(x))*2.2);
  d=max(d,v);
 }
 col=palette(d*.44-.018);
}
else if(uLayout<7.5){
 // Flux: broad organic islands with flowing spectral contours.
 vec2 q=p*mix(2.1,3.8,uCurve);
 float ph=phase*.55+t*.16;
 q+=.34*vec2(sin(q.y*1.1+ph),sin(q.x*.9-ph));
 float f=sin(q.x+q.y*.77+ph)+.85*cos(q.y*1.53-q.x*.35-ph*.67)+.47*sin(q.x*1.6-q.y*.7+ph*.4);
 float d=(f+.17)/mix(2.4,1.05,uWidth);
 col=palette(d*.31);
}
else if(uLayout<8.5){
 // Halo: a luminous warped annulus with a dark core.
 vec2 q=p-vec2(.07*sin(phase),-.025);
 float a=atan(q.y,q.x+.00001), r=length(q);
 float radius=.36+.105*uCurve*sin(a*3.+phase+t*.22)+.04*sin(a*5.-phase*.5);
 float w=mix(.075,.24,uWidth);
 float d=1.-abs(r-radius)/w;
 col=palette(d*.44-.025);
}
else if(uLayout<9.5){
 // Mirage: broad folded bands, with dark pockets between folds.
 vec2 q=rot(-.36)*p;
 float c=mix(.07,.31,uCurve), w=mix(.09,.25,uWidth);
 float f=q.y+c*sin(q.x*3.1+phase*.6+t*.2)+c*.28*cos(q.x*6.5-phase);
 float fold=cos(f*12.0+1.25*sin(q.x*2.9-phase));
 float envelope=1.-.55*s(.27,.75,abs(q.x+.12));
 float d=(fold-mix(.65,-.13,uWidth))*envelope;
 col=palette(d*.40*w/.17);
}
else if(uLayout<10.5){
 // Vortex: chromatic spiral arms flowing into a soft dark eye.
 vec2 q=p-vec2(.08*sin(phase),.025*cos(phase));
 float r=length(q), a=atan(q.y,q.x+.00001);
 float twist=mix(3.2,9.0,uCurve);
 float f=cos(2.*a-twist*r+phase+t*.22+.26*sin(a*3.));
 float d=(f-mix(.60,-.12,uWidth))*.45;
 float envelope=s(.045,.15,r)*(1.-s(.58,1.12,r));
 col=mix(uBg,palette(d),envelope);
}
else if(uLayout<11.5){
 // Osmosis: irregular fused cells with chromatic boundary gradients.
 vec2 q=p*mix(1.7,2.7,uCurve);
 float ph=phase*.6+t*.16;
 q+=.23*vec2(sin(q.y*2.+ph),cos(q.x*1.6-ph));
 float f=sin(q.x*2.3+ph)*cos(q.y*2.55-ph*.4)+.43*sin(q.x*1.4-q.y*2.0+ph);
 float d=(.68-abs(f))/mix(1.55,.65,uWidth);
 col=palette(d*.48-.045);
}
else {
 float light=corona(p,phase,t);
 col=coronaColor(light);
}
gl_FragColor=vec4(clamp(textureLayer(col),0.,1.),1.);}`;
const blurFragment = `precision highp float;
uniform sampler2D uImage;uniform vec2 uRes,uStep;
void main(){vec2 uv=gl_FragCoord.xy/uRes;vec3 c=vec3(0.);float norm=0.;for(int i=-12;i<=12;i++){float k=float(i);float weight=exp(-k*k/32.);c+=texture2D(uImage,uv+k*uStep).rgb*weight;norm+=weight;}gl_FragColor=vec4(c/norm,1.);}`;
