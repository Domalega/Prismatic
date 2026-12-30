"use strict";

// Signal 02, close-ups. The constant model lets the compiler eliminate the
// two unused distance fields. Keep the studio's original object-space shading.
const studyFragments = (() => {
  const sources = {};
  const frame = `
    p/=min(1.,aspect);
    float aa=.83/(min(uRes.x,uRes.y)*mix(.65,1.35,uZoom));
  `;
  const finish = `
    gl_FragColor=vec4(clamp(textureLayer(exposed(col)),0.,1.),1.);
  }`;
  function study(id,environment,effect="") {
    sources[id]=commonGLSL+exposureGLSL+"\n#define STUDY\nconst float model="+(id-22)+".;\n"+
      effect+objectGeometry+environment+canvasCoordinates+frame+`
      vec2 offset=rot((uAngle-.5)*1.8)*vec2(.31,.17)*aa;
      col=vec3(0.);
      for(int i=0;i<2;i++){
        if(i>=uSamples)break;
        col+=.5*exhibit(p+(i==0?offset:-offset),aspect,phase,t,aa);
      }
    `+finish;
  }

  // The tracking iris is shaded on the actual curved lens. The top-level
  // scan plane never changes its shape or position when the camera rotates.
  study(43,`
vec3 exhibit(vec2 p,float aspect,float ph,float t,float aa){
  float track=sin(.74*t+.5);
  float sweep=.33*track;
  float f=smoke(p*vec2(4.,8.)+vec2(.07*t,ph));
  vec3 c=mix(uBg,uC4,f*f*.85*exp(-2.7*length(p-vec2(.05,sweep))));
  float haze=field(p*vec2(4.,85.)+vec2(.14*t,ph));
  float d=abs(p.y-sweep);
  c+=uC4*(.36+.3*haze)*exp(-17.*d);
  float band=1.-s(.002-aa,.002+aa,d);
  c+=uC4*band;
  c=renderPart(p,vec2(0.),1.24,ph,t,c);
  float flare=exp(-d*170.-abs(p.x)*4.);
  c+=uC4*(flare*1.1+.14*band+.16*exp(-18.*d)*f);
  return c;
}`,`
#define STUDY_EYE
vec3 aperture(vec3 glass,vec2 uv,float t){
  float a=t*.74+.5;
  float lock=s(.3,.94,cos(a));
  vec2 q=uv-vec2(.028*sin(2.*a),-.021*sin(a));
  float r=length(q);
  float phi=atan(q.y,q.x+.00001);
  float blink=1.-s(.926,.999,cos(t*1.14+2.));
  float shutter=s(.0,.004,.094*blink-abs(q.y)-.25*abs(q.x));
  float pupil=.043-.021*lock;
  float detail=field(vec2(phi*31.,r*53.));
  float threads=.4+.53*detail+.24*cos(phi*111.-r*27.);
  float iris=s(pupil,pupil+.002,r)*(1.-s(.076,.091,r));
  vec3 detector=vec3(.017,.006,.014)+uC4*iris*(.22+threads*.54);
  detector+=uC5*exp(-830.*abs(r-pupil))*.68;
  detector+=uC4*exp(-600.*abs(r-.087));
  detector+=uC4*.67*lock*exp(-r*72.);
  return mix(glass,detector,(1.-s(.093,.11,length(uv)))*shutter);
}`);

  // A continuous ribbon with two depth branches. Its apparent width is
  // foreshortened as the oxide layer turns away from the softbox.
  study(44,`
vec3 tape(vec3 base,vec2 p,float span,float face,float t,float aa){
  float x=clamp(p.x/span,-.99999,.99999);
  float theta=asin(x);
  if(face<0.) theta=3.14159265-theta;
  float h=.26+.064*sin(t*.71);
  // Closest point on each turn. Project onto its tangent, even where
  // the ribbon doubles back vertically and x is no longer a good parameter.
  vec2 delta,tangent;
  for(int j=0;j<4;j++){
    float a=theta+t*.57;
    vec2 center=vec2(span*sin(theta),h*sin(2.*theta)+.057*cos(a)+.06*cos(theta));
    delta=p-center;
    tangent=vec2(span*cos(theta),2.*h*cos(2.*theta)-.057*sin(a)-.06*sin(theta));
    if(j<3) theta+=clamp(dot(delta,tangent)/max(.001,dot(tangent,tangent)),-.24,.24);
  }
  float across=dot(delta,normalize(vec2(-tangent.y,tangent.x)));
  float tilt=2.3*sin(theta*2.+t*.65)+theta;
  float w=.007+.036*abs(cos(tilt));
  float d=max(length(delta)-w,-face*cos(theta)*.33-.001);
  float gloss=pow(.5+.5*cos(tilt*2.+.13*across/w),9.);
  vec3 film=mix(uC1,uC3,.17+.18*cos(tilt*2.));
  film+=uC5*.54*gloss;
  film*=.91+uDirt*(.66*field(vec2(sin(theta)*36.+t,across*960.))-.49);
  film+=uC5*.45*exp(-880.*abs(across-w+.0016));
  film=mix(film,uC4,.93*(1.-s(.063,.074,abs(sin(theta+t*.54)))));
  return mix(base,film,1.-s(-aa,aa,d));
}
vec3 exhibit(vec2 p,float aspect,float ph,float t,float aa){
  float width=mix(.43,.69,s(.96,1.71,aspect));
  vec2 v=rot(-.115)*p;
  float f=smoke(p*vec2(4.,9.)+vec2(t*.06,ph));
  vec3 c=uBg+uC3*exp(-3.2*length(p))*f;
  c+=uC4*exp(-11.*abs(v.y+.11)-2.*abs(v.x))*f*f;
  c=tape(c,v,width,-1.,t,aa);
  c*=1.-.26*exp(-14.*dot(p-.05,p-.05));
  c=renderPart(p,vec2(0.),.91,ph,t,c);
  c=tape(c,v,width,1.,t,aa);
  return c;
}`);

  // Fine grains gather along the nodes of a vibrating square plate.
  // Change vibrational mode while the transducer is moving.
  study(45,`
float mode(vec2 p,float a,float b){
  return cos(a*p.x)*cos(b*p.y)-cos(b*p.x)*cos(a*p.y);
}
vec3 exhibit(vec2 p,float aspect,float ph,float t,float aa){
  float wave=.5+.5*sin(uMotion.y*.54);
  vec2 v=rot(-.31)*p*3.1415926;
  float n=mix(mode(v,3.,5.),mode(v,8.,2.),s(.16,.84,wave));
  vec2 grain=floor(p*min(930.,.51/aa));
  float rnd=hash(grain+ph);
  float pulse=.5+.5*cos(length(p)*71.-uMotion.y*4.);
  float plate=exp(-abs(n)*(11.+4.*pulse));
  float sand=s(.81,1.01,rnd+.61*plate);
  float fade=1.-s(.46,.93,length(p));
  vec3 c=uBg+(uC2*.89+uC5*.11)*fade*(sand*(.14+.66*plate)+.1*plate);
  c*=.14+.86*s(.09,.36,length(p));
  c+=uC2*exp(-4.*length(p))*.56*smoke(v*1.8+ph+t*.034);
  c=renderPart(p,vec2(0.),1.01,ph,t,c);
  return c;
}`);

  // Read the existing 141 mesh through a moving meniscus. Only the wet
  // part is refracted, including the detached cap and the printed label.
  sources[46]=commonGLSL+exposureGLSL+`
uniform sampler2D uPack;
uniform float uCrop;
float bubble(vec2 p,float t,float k,float aa){
  vec2 st=p*k;
  st.x+=.23*sin(p.y*6.+t*.71);
  st.y+=t*.64;
  vec2 cell=floor(st);
  float r=hash(cell);
  vec2 q=fract(st)-.5+.47*vec2(r-.5,hash(cell+5.)-.5);
  float radius=.018+.144*pow(r,6.);
  float rim=abs(length(q)-radius);
  float edge=(1.-s(0.,max(.011,aa*k),rim))*(.21+.53*s(-.03,.04,q.y));
  float glint=1.-s(.0,radius*.46+aa*k,length(q+radius*vec2(.39,.55)));
  return (edge+.84*glint)*step(.36,r);
}
`+canvasCoordinates+frame+`
  float water=-.07+.184*sin(t*.71+.8);
  float ridge=water+.017*sin(p.x*11.+t*1.2)+.005*sin(35.*p.x-t);
  float depth=p.y-ridge;
  float wet=s(-aa,aa,depth);
  float shimmer=field(vec2(p.x*8.,p.y*43.+t));
  vec2 q=p/(.72+.56*uWidth);
  q+=wet*vec2(.027+.01*shimmer,.014*sin(t+p.x*9.));
  q.y+=.043*exp(-abs(depth)*82.);
  vec2 sampleUV=.5+vec2(q.x,-q.y)*uCrop/1.78;
  vec4 bottle=texture2D(uPack,sampleUV);
  float sun=field(vec2((p.x+.38*p.y)*14.-t*.32,t*.26));
  float sludge=smoke(p*vec2(4.,5.)+vec2(.08*t,phase)+sun*.32);
  vec3 toxic=vec3(.06,1.,.84);
  vec3 waterColor=uBg*.16+toxic*(.42+.69*sun)*exp(-max(depth,0.)*6.)*sludge;
  vec3 air=uBg*.18+toxic*(.13+.44*sludge)*exp(-abs(depth)*12.)*shimmer;
  col=mix(air,waterColor,wet);
  col+=wet*uC5*bubble(p,t,17.,aa)*.73;
  col=col*(1.-bottle.a)+bottle.rgb*(.56+.56*sun);
  col=mix(col,col*vec3(.64,.89,1.)+waterColor*.19,wet);
  col+=toxic*exp(-abs(depth)*41.)*.43;
  col+=uC5*.51*exp(-abs(depth)*274.);
  col+=wet*uC5*bubble(p,t,7.,aa);
`+finish;
  return sources;
})();
