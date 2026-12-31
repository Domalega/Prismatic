"use strict";

const vertex = `attribute vec2 a; void main(){gl_Position=vec4(a,0.,1.);}`;
const canvasCoordinates = `void main(){vec2 uv=vec2(gl_FragCoord.x/uRes.x,1.-gl_FragCoord.y/uRes.y);vec4 wm=texture2D(uWarp,uv);uv+=(vec2(wm.r*256.+wm.g,wm.b*256.+wm.a)*255.-32768.)/65536.;float aspect=uRes.x/uRes.y;vec2 p=(uv-.5)*vec2(aspect,1.);p-=vec2((uX-.5)*.8,(uY-.5)*.7);p=rot((uAngle-.5)*1.8)*p;p/=mix(.65,1.35,uZoom);float phase=uSeed*5.7;float t=uTime;vec3 col;`;
// Only lighting and a smooth falloff here. Surface dirt belongs to the model.
const exposureGLSL = `
// Scene-space cursor, strength, impulse and last impact, age, extra travel.
uniform vec4 uTouch,uHit;
// Flow stores velocity, held charge and the unclamped release. Two older
// impacts can continue moving independently through water, fog and dust.
uniform vec4 uFlow,uEchoA,uEchoB;
uniform vec4 uSound; // low, mid, high and bass onset
vec4 impactAt(int i){
  if(i==0)return vec4(uHit.xyz,max(uTouch.w,uFlow.w));
  return i==1?uEchoA:uEchoB;
}
float smoke(vec2 p){
 float a=.53,n=0.;
 for(int i=0;i<5;i++){
   n+=field(p)*a;
   p=mat2(1.73,1.21,-1.21,1.73)*p+5.33;
   a*=.49;
 }
 return n;
}
vec3 exposed(vec3 c){
 vec2 uv=gl_FragCoord.xy/uRes-.5;
 float vignette=s(.07,.53,dot(uv,uv));
 vec3 dye=max(vec3(.0),c-.012);
 return dye*(1.12-.37*vignette)+vec3(.011,.012,.02);
}
`;
const commonGLSL = `precision highp float;
uniform sampler2D uSite;
// Inverse of the fixed orthographic camera in createScenery.
vec2 sitePoint(vec3 p){
 return vec2(.8660254*p.x-.5*p.z,.08*p.x-.987117*p.y+.138564*p.z);
}
vec4 site(vec2 p){
 vec2 uv=vec2(.5,.3025766)+vec2(p.x,-p.y)*.05;
 vec4 sampleColor=texture2D(uSite,uv,-.37);
 return sampleColor*step(max(abs(uv.x-.5),abs(uv.y-.5)),.4999);
}
vec3 compositeSite(vec3 color,vec4 item){
 return item.rgb+(1.-item.a)*color;
}
// A continuous projection preserves texture derivatives on tall displays.
// Wrapping this coordinate at the bay joints would blur an entire mip row.
float siteBase(float y){
 float extra=max(0.,y-1.6);
 return min(y,1.6)+extra/(1.+extra*.39);
}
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
 if(uLayout<11.5 || uLayout>12.5) {
  // Keep the low end subtle, with a much stronger effect at the top.
  float intensity=.64*strength+1.55*pow(uGrain,4.);
  return color+filmGrain(gl_FragCoord.xy/scale,density,lum)*intensity;
 }
 return color+coronaGrain(density,scale,lum)*strength;
}
`;
const packFragment=commonGLSL+`uniform vec2 uMotion; uniform sampler2D uPack; uniform float uCrop; uniform vec2 uClock;`+canvasCoordinates+`
 vec2 q=p/min(1.,aspect);
 bool protocol=uLayout==29.;
 bool resonance=uLayout==30.;
 if(protocol)q-=vec2(.18*max(1.,aspect),.005);
 float k=protocol?mix(.52,1.,s(.85,1.62,aspect)):uLayout==28.?mix(.77,1.,s(1.,1.61,aspect)):1.;
 q/=k*(.72+.56*uWidth);
 float scale=uCrop/1.78;
 vec2 uvPack=.5+vec2(q.x,-q.y)*scale;
 float pixel=scale/(min(uRes.x,uRes.y)*mix(.65,1.35,uZoom)*k*(.72+.56*uWidth));
 vec4 model=vec4(0.);
 if(all(lessThan(abs(uvPack-.5),vec2(.5)))){
   for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++)
     model+=texture2D(uPack,uvPack+vec2(float(i),float(j))*pixel*.41);
   model/=9.;
 }
 vec3 bg=uBg*(1.09-.29*length(q+vec2(.31,.37)));
 float ring=length(q*vec2(.84,1.));
 if(protocol){
   float d=length(q);
   bg=uBg*(1.-.068*q.y)+.024*field(q*3.);
   bg=mix(bg,uC5,1.-s(.315,.317,d));
   float angle=atan(q.y,q.x);
   vec2 hour=vec2(sin(uClock.x*6.283185),-cos(uClock.x*6.283185));
   vec2 minute=vec2(sin(uClock.y*6.283185),-cos(uClock.y*6.283185));
   float tick=abs(fract(angle*9.5493+.5)-.5);
   float ticks=(1.-s(.014,.055,tick))*s(.331,.332,d)*(1.-s(.342,.343,d));
   bg=mix(bg,uC1,.67*ticks);
   bg=mix(bg,uC1,.22*(1.-s(.0001,.0013,abs(d-.353))));
   bg=mix(bg,uC5,1.-s(.012,.014,length(q-.354*hour)));
   bg=mix(bg,uC2,1.-s(.005,.007,length(q-minute*clamp(dot(q,minute),.324,.367))));
 }else if(resonance){
   vec2 v=rot(-.39)*q;
   float d=length(v);
   bg=uBg+uC5*(.53*exp(-5.*d*d)+.32*exp(-24.*abs(d-.35)));
   bg=mix(bg,uBg*.7+uC5*.13*d,1.-s(.346,.348,d));
   float halo=abs(d-.349);
   bg+=uC4*(.77*exp(-177.*halo)+.25*exp(-31.*halo));
   for(int i=0;i<4;i++){
     float fi=float(i);
     vec2 e=vec2(v.x,v.y*(2.2+.22*fi));
     float orbit=.48+fi*.053;
     float line=abs(length(e)-orbit);
     float phase=atan(e.y,e.x)+t*.94+fi*1.58;
     float pulse=pow(max(0.,cos(phase)),38.);
     bg+=mix(uC5,uC3,pulse)*(.3+.63*pulse)*(1.-s(.0002,.0023,line));
     bg+=uC4*exp(-115.*length(e-orbit*vec2(cos(t*.94+fi*1.58),-sin(t*.94+fi*1.58))));
   }
 }else if(uLayout==28.){
   float stripe=abs(dot(q,vec2(.26,.97))-.024);
   bg=mix(bg,uC4,1.-s(.104,.106,stripe));
   bg+=uC3*.47*(1.-s(.0001,.0017,abs(ring-.39)));
 }else{
   bg+=uC5*.063*exp(-2.2*ring*ring);
   bg+=uC2*.088*exp(-8.*dot(q,q));
 }
 if(uMotion.x>0. && (uLayout==25. || uLayout==26.)){
   vec2 guide=rot(uLayout==25.?.13:-.11)*q;
   float y=guide.y;
   float r=length(guide*vec2(.88,1.));
   float line=abs(r-.395);
   float trail=pow(max(0.,cos(atan(guide.y,guide.x)-uMotion.y)),12.);
   float rail=abs(abs(guide.x)-.51);
   float mark=(1.-s(.002,.003,abs(fract((y+.5)*18.)-.5)*.056))*step(abs(y),.27);
   float window=.012+.021*pow(max(0.,cos(y*14.-uMotion.y*2.)),8.);
   float scaleMark=mark*(1.-s(window,window+.002,rail));
   bg=mix(bg,uC1,uMotion.x*(.47*scaleMark+.34*(1.-s(.0001,.0017,line))));
   bg=mix(bg,uC2,uMotion.x*trail*(1.-s(.003,.005,line)));
 }
 vec2 foot=(q-vec2(.03,uLayout==25.?.346:.396))/vec2(uLayout==24.?.205:.344,.037);
 if(!resonance)bg*=1.-(protocol?.19:.49)*exp(-dot(foot,foot));
 bg+=.014*field(q*4.+uSeed*9.);
 col=bg*(1.-model.a)+model.rgb;
 gl_FragColor=vec4(clamp(textureLayer(col),0.,1.),1.);
}`;
const objectFragment = commonGLSL + studioObjects + canvasCoordinates + `
 // Rotated-grid supersampling. Trace the geometry independently for each
 // subpixel, including thin silhouettes, instead of blurring the finished view.
 vec2 point=p/min(1.,aspect);
 float dx=1./(min(uRes.x,uRes.y)*mix(.65,1.35,uZoom));
 vec2 a=rot((uAngle-.5)*1.8)*vec2(.375,.125)*dx;
 vec2 b=vec2(-a.y,a.x);
 col=vec3(0.);
 for(int i=0;i<4;i++){
   if(i>=uSamples)break;
   vec2 offset=i==0?a:i==1?-a:i==2?b:-b;
   col+=.25*clamp(studioObject(point+offset,phase,t,aspect),0.,1.);
 }
 gl_FragColor=vec4(clamp(textureLayer(col),0.,1.),1.);
}`;
// Each tap covers a subpixel, so use a finer mip than a full pixel would.
// Filtering premultiplied RGBA together preserves thin backlit antennae.
const shipFilterGLSL = `
uniform sampler2D uShip;
vec4 resolveHull(vec2 q,float span){
 vec2 uv=vec2(q.x,-q.y)/span+.5;
 vec2 a=vec2(.375,.125)/(span*min(uRes.x,uRes.y)*mix(.65,1.35,uZoom));
 vec2 b=vec2(-a.y,a.x);
 return .25*(texture2D(uShip,uv+a,-.82)+texture2D(uShip,uv-a,-.82)
           + texture2D(uShip,uv+b,-.82)+texture2D(uShip,uv-b,-.82));
}
`;
const fragment = commonGLSL + shipFilterGLSL + `
// Poster series. Coordinates are measured in units of the shorter edge.
float terrain(vec2 p) {
 float f=0., amp=.52;
 for(int i=0;i<7;i++){
  f+=amp*field(p);
  p=mat2(1.71,1.12,-1.12,1.71)*p+13.1;
  amp*=.51;
 }
 return f;
}
vec3 relay(vec2 p,float ph,float t) {
 float aa=1./min(uRes.x,uRes.y);
 vec2 q=p-vec2(.09,-.045);
 vec3 c=mix(uBg,uC5,.32*s(-.35,.2,p.y));
 c=mix(c,uC5,1.-s(.278-aa,.278+aa,length(q)));
 // Atmospheric ridges, fading into the valley.
 for(int i=0;i<3;i++){
  float k=float(i);
  vec2 v=vec2(p.x*3.+ph+k*9.,k*3.+.013*t);
  float ridge=.24+.093*k-(.20+.18*uCurve)*terrain(v)-.22*abs(p.x-.1);
  float d=p.y-ridge;
  vec3 rock=i==0?uC3:(i==1?uC2:uC1);
  c=mix(c,mix(rock,uBg,.48*s(.0,.14,d)),s(-aa,aa,d));
 }
 // Tension lines disappear behind the suspended switching unit.
 q.y+=.018*sin(t*.55+ph);
 q.x/=.65+.7*uWidth;
 for(int j=0;j<3;j++){
  float k=float(j);
  float cable=.215+.013*k-.53*q.x*q.x+.026*sin(abs(q.x)*3.+t*.4+k);
  c=mix(c,uC1,1.-s(.00042,.00042+aa,abs(q.y-cable)));
 }
 vec2 local=q/.048-vec2(0.,4.46);
 vec4 unit=site(local);
 unit.rgb*=vec3(1.,.88,.8);
 c=compositeSite(c,unit);
 vec2 light=local-sitePoint(vec3(-.52,4.46,1.123));
 c+=uC4*exp(-length(light)*1.6)*.36;
 c+=uC5*.42*exp(-length(light*vec2(.73,4.3)));
 float nearD=p.y-.47+.24*terrain(p*vec2(4.,2.)+ph)+.23*abs(p.x);
 return mix(c,uC1,s(-aa,aa,nearD));
}
vec3 ceramic(vec2 p,float ph,float t) {
 vec2 q=rot(-.62+.1*sin(t*.35+ph))*p;
 q.y/=.48+.39*uCurve;
 float r=length(q), a=atan(q.y,q.x);
 float d=(r-.31)/(.067+.142*uWidth);
 float band=fract(a*36.92395+ph+.1*t);
 float face=s(.015,.11,band)*(1.-s(.81,1.,band));
 float z=sqrt(max(0.,1.-d*d));
 float l=d*cos(a+1.6)*.78+.55*z;
 float shine=pow(max(0.,1.-abs(l-.66)),12.);
 vec3 c=mix(uBg,uC3,.38*exp(-9.*abs(length(q-vec2(.015,.12))-.31)));
 if(r<.148) c=uC4;
 if(abs(d)<1.){
  c=mix(uC1,uC2,z*.8+.15*cos(a));
  c=mix(c,uC3,.32*s(.38,.9,l)+.6*shine);
  c=mix(c,uC5,.62*pow(shine,4.)+.4*pow(abs(d),14.));
  if(abs(a+.42)<.19 || abs(a-2.61)<.074) c=uC4*(.56+.44*z)+.27*shine;
  c=mix(uC1,c,.32+.68*face);
  if(abs(d+.59)<.022) c=uC1;
  if(abs(d-.63)<.014) c=uC5;
 }
 return c;
}
vec3 infra(vec2 p,float ph,float t) {
 float row=floor(p.y*240.);
 float jump=hash(vec2(floor(row/5.),ph));
 p.x+=.12*step(.89,jump)*sin(jump*65.+t);
 vec2 q=p*vec2(1.,.83);
 float r=length(q);
 float f=terrain(q*3.4+vec2(ph,t*.09));
 float v=.58+(.18+uCurve)*(f-.49)-q.y-.65*q.x;
 v+=.09*sin(36.*r-14.*f+t);
 vec3 c=mix(uC1,uC2,s(.08,.38,v));
 c=mix(c,uC3,s(.36,.55,v));
 c=mix(c,uC4,s(.54,.68,v));
 c=mix(c,uC5,s(.71,1.1,v));
 float mask=1.-s(.0,.002,r-.22-.245*uWidth);
 c=mix(uBg,c,mask*(.83+.17*sin(p.y*1508.)));
 if(abs(r-.422)<.0009 && p.x>0.) c=uC2;
 return c;
}
uniform vec4 uPlacement;

float stars(vec2 p,float ph){
 vec2 v=p*106.+ph;
 float n=hash(floor(v));
 return step(.975,n)*(.35+26.*(n-.975))*(1.-s(.025,.15,length(fract(v)-.5)));
}
vec3 valley(vec2 p,float ph,float t,vec3 sky){
 for(int i=0;i<4;i++){
  float k=float(i);
  float r=terrain(vec2(p.x*3.2+ph+k*13.,k*2.7+.006*t));
  float d=p.y-.24-.078*k+(.12+.15*uCurve)*r+.126*abs(p.x);
  vec3 rock=i==0?uC3:i==1?uC2:i==2?mix(uC2,uC1,.67):uC1;
  rock=mix(rock,uBg,.32*s(.0,.13,d));
  sky=mix(sky,rock,s(0.,.001,d));
 }
 return sky;
}
vec3 flight(vec2 p,float ph,float t,float aspect){
 bool day=uLayout<16.5;
 bool studio=uLayout>19.5;
 float wide=s(1.,1.7,aspect);
 vec3 c;
 if(studio){c=uBg;}else if(day){
  c=mix(uBg,uC5,.67*s(-.4,.28,p.y));
  float cloud=terrain(vec2(p.x*.9+t*.007,p.y*10.)+ph);
  c=mix(c,uC5,.32*s(.47,.79,cloud));
  float sun=length(p-vec2(.19,-.057));
  c=mix(c,uC5,1.-s(.27,.271,sun));
  c=valley(p,ph,t,c);
  // A distant navigation beacon on the near ridge.
  vec2 b=p-vec2(-.29-.17*wide,.032);
  vec2 relay=b/.049+sitePoint(vec3(0.,12.45,0.));
  if(relay.y>1.) relay.y=1.+(relay.y-1.)/(1.+.45*(relay.y-1.));
  vec4 mast=site(relay);
  mast.rgb*=vec3(.69,.46,.39);
  mast.rgb+=mast.a*uC3*.067*s(.09,.46,b.y);
  c=compositeSite(c,mast);
  vec2 beacon=b+vec2(0.,(10.22-12.45)*.987117*.049);
  c+=vec3(1.,.32,.035)*exp(-59.*length(beacon))*(.82+.17*sin(t*2.));
  c+=uC5*.43*exp(-abs(beacon.x)*17.-abs(beacon.y)*319.);
 }else{
  c=uBg+stars(p,ph)*.85;
  vec2 v=rot(-.18)*p;
  float d=length(v-vec2(.05,1.67))-(1.26+.32*uCurve);
  c+=uC2*.6*exp(-16.*abs(d))+uC3*.65*exp(-76.*abs(d));
  if(d<0.){
   vec2 surface=vec2(v.x*2.+t*.008,sqrt(-d)*4.);
   float f=terrain(surface+ph);
   float clouds=terrain(surface*3.+f);
   float light=s(-.72,.53,v.x+.26*f);
   c=mix(uC1,mix(uC2,uC3,s(.36,.72,f)),light);
   c=mix(c,uC5,light*.74*s(.53,.71,clouds));
   c=mix(c,uC1,.8*s(.03,.46,-d));
   c+=uC3*exp(d*25.);
  }
  c+=uC5*exp(-430.*abs(d));
  c+=vec3(.58,.78,1.)*exp(-12.*length(v-vec2(.415,.11)));
 }
 return c;
}
vec3 compositeShip(vec3 c,vec2 p,float t,float aspect){
 bool day=uLayout==16.;
 float span=uPlacement.z;
 vec2 center=vec2(0.,.013*sin(t*.4));
 if(day || uLayout==17.) center+=vec2(.133*s(1.,1.7,aspect),day?-.111:0.);
 if(uLayout==20.) center=vec2(0.,uPlacement.w*.022);
 vec2 q=p-center-uPlacement.xy*vec2(max(1.,aspect),max(1.,1./aspect))*.5;
 vec4 ship=resolveHull(q,span);
 if(day) ship.rgb=ship.rgb*vec3(1.05,.81,.72)+ship.a*vec3(.061,.007,.014);
 return c*(1.-ship.a)+ship.rgb;
}
vec3 citadel(vec2 p,float ph,float t){
 vec3 c=mix(uBg,uC5,.72*s(-.3,.24,p.y));
 float disc=length(p-vec2(.095,-.087));
 c=mix(c,uC4,1.-s(.305,.306,disc));
 for(int i=0;i<3;i++){
  float k=float(i);
  float z=1.+k*.52;
  float a=(p.x+.12*k+t*.002)*z*4.4;
  float id=floor(a);
  float x=fract(a);
  float r=hash(vec2(id+ph,k));
  float h=.25+k*.095-(.3+.36*uCurve)*r;
  float y=p.y-h;
  float edge=.28+.38*uWidth;
  // Reuse the baked roof, structural bays and recessed glazing at
  // different scales. Atmospheric perspective keeps the main tower legible.
  vec2 block=vec2(((x-.5)/edge)*6.12,y*z*(19.+r*14.)-10.1);
  block.x*=mix(-1.,1.,step(.46,r));
  block.y=siteBase(block.y);
  float mask=s(.006,.026,min(x,1.-x));
  float crop=mix(-13.6,-10.65,step(.49,hash(vec2(id,k+19.))));
  vec4 tower=site(block)*mask*s(crop,crop+.16,block.y);
  float mist=clamp(.24-.085*k+.8*s(-.13,.37,p.y+.13-.105*k),0.,1.);
  vec3 glazed=tower.rgb*vec3(.81,.88,.94)+uC3*.16*tower.a;
  glazed+=uC5*.18*tower.a*exp(-abs(block.x-1.6)*8.);
  tower.rgb=mix(glazed,uBg*tower.a,mist);
  c=compositeSite(c,tower);
 }
 vec2 b=p-vec2(.063,0.);
 vec2 model=b/vec2(.034,.045)-vec2(.0,2.88);
 model.y=siteBase(model.y);
 vec4 core=site(model);
 core.rgb=mix(core.rgb*vec3(.72,.76,.87),uC1*core.a,.19+.34*s(.0,.32,b.y));
 core.rgb+=uC4*.17*exp(-abs(model.x+1.08)*3.)*core.a;
 c=compositeSite(c,core);
 float floorD=p.y-.35+.108*abs(p.x);
 if(floorD>0.)c=uC1;
 return c;
}
vec3 tundra(vec2 p,float ph,float t){
 vec3 c=mix(uBg,uC2,s(-.35,.17,p.y))+stars(p,ph)*.82;
 for(int i=0;i<3;i++){
  float k=float(i);
  float x=p.x*(2.+uCurve*3.)+ph+.14*t+k*2.;
  float y=p.y+.17-.098*k+.085*sin(x+1.4*sin(.61*x))+.055*sin(2.1*x);
  float beam=field(vec2(x*19.,k+t*.11))*.34+.65;
  float mask=exp(-abs(y)*mix(4.,13.,uWidth))*s(-.014,.06,-y);
  c+=mix(i==0?uC3:uC4,uC5,.42*exp(-24.*abs(y)))*mask*beam;
 }
 c=mix(c,uC5,1.-s(.047,.048,length(p-vec2(.23,-.183))));
 return valley(p,ph,t,c);
}
${canvasCoordinates}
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
else if(uLayout<12.5) {
 float light=corona(p,phase,t);
 col=coronaColor(light);
}
else {
 p/=min(1.,aspect);
 if(uLayout<13.5) col=relay(p-vec2(.085*(1.-s(1.,1.65,aspect)),0.),phase,t);
 else if(uLayout<14.5) col=ceramic(p,phase,t);
 else if(uLayout<15.5) col=infra(p,phase,t);
 else if(uLayout<17.5) col=flight(p,phase,t,aspect);
 else if(uLayout<18.5) col=citadel(p,phase,t);
 else if(uLayout<19.5) col=tundra(p,phase,t);
 else col=flight(p,phase,t,aspect);
}
if(uPlacement.z>0.) col=compositeShip(col,uLayout<12.5?p/min(1.,aspect):p,t,aspect);
gl_FragColor=vec4(clamp(textureLayer(col),0.,1.),1.);}`;
const blurFragment = `precision highp float;
uniform sampler2D uImage;uniform vec2 uRes,uStep;
void main(){vec2 uv=gl_FragCoord.xy/uRes;vec3 c=vec3(0.);float norm=0.;for(int i=-12;i<=12;i++){float k=float(i);float weight=exp(-k*k/32.);c+=texture2D(uImage,uv+k*uStep).rgb*weight;norm+=weight;}gl_FragColor=vec4(c/norm,1.);}`;
