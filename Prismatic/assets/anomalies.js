"use strict";

// Tau Ceti. Ship textures contain premultiplied coverage from the MSAA pass.
// Work in short-edge units throughout, including on vertical displays.
const anomalyFragment = commonGLSL + shipFilterGLSL + exposureGLSL + `
uniform vec4 uPlacement;
uniform vec3 uAperture;

vec4 hull(vec2 q){
  return resolveHull(q,max(.001,uPlacement.z))*step(.001,uPlacement.z);
}
float rock(vec2 p){
  float f=0.,amp=.54;
  for(int i=0;i<6;i++){
    f+=amp*field(p);
    p=mat2(1.71,1.12,-1.12,1.71)*p+13.1;
    amp*=.49;
  }
  return f;
}
float line(float d,float width,float aa){
  return 1.-s(width-aa,width+aa,abs(d));
}

// A band of packet loss passes through the hull and the relay field below.
vec3 dropout(vec2 p,vec2 q,float t,float ph,float aa){
  float haze=rock(vec2(p.x*1.8+t*.012,p.y*5.)+ph);
  float storm=rock(p*vec2(3.,7.)+haze*2.+t*.037);
  vec3 c=uBg+uC5*(.13+.77*storm)*exp(-abs(p.y-.05+.15*(haze-.45))*6.);
  float travel=fract(.0625*t+.43);
  float scan=mix(travel*1.45-.67,uTouch.y-p.y+q.y,uTouch.z);
  float d=q.y-scan;
  float row=hash(vec2(floor(q.y*196.),ph));
  float signal=s(.07,.32,travel)*(1.-s(.65,.94,travel));
  float loss=(1.-s(.003,.084+.04*uCurve+.083*uFlow.z,abs(d)))*mix(signal,1.,uTouch.z);
  // The relay sends each click out along a different set of scan lines.
  float recovery=0.;
  for(int i=0;i<3;i++){
    vec4 hit=impactAt(i);
    if(hit.w<=0.)break;
    float delay=abs(p.y-hit.y)+.22*abs(p.x-hit.x)-hit.z*.92;
    recovery+=hit.w*exp(-abs(delay)*24.)*step(.23,row);
  }
  loss=min(1.,loss+recovery);
  loss=max(loss,(.52*uSound.w+.41*uSound.x)*step(.74,row));
  float shift=loss*loss*((row-.48)*.34+.23*uFlow.x+.11*uTouch.z*clamp(uTouch.x*2.,-1.,1.));
  vec4 ship=hull(q+vec2(shift,0.));
  float ghost=hull(q-vec2(shift*.65,0.)).a;
  c=mix(c,uC4,ghost*loss);
  vec3 ink=ship.rgb*.76+ship.a*uC1*.18;
  ink=mix(ink,ship.a*uC4,loss*step(.74,row));
  c=c*(1.-ship.a)+ink;
  c=mix(c,uC5,.65*loss*line(d,.0007,aa)*ship.a);
  c+=uC4*min(.68,recovery)*(.18+.64*ship.a)*row;

  // Fog accumulates in front of the moon and between the basalt shelves.
  c=mix(c,uC5,.52*s(.02,.245,p.y+.092*(haze-.45)));
  float foreground=0.;
  for(int i=0;i<4;i++){
    float k=float(i);
    float x=p.x+.002*t*(k+1.);
    float r=rock(vec2(x*(2.3+k*.86)+ph,k*15.3));
    float ledge=.247+.062*k-.115*r-(.096+.045*k)*abs(p.x+.15*sin(k*2.));
    float depth=p.y-ledge;
    vec3 stone=mix(uC3,uC1,s(-.7,2.95,k));
    stone=mix(stone,uC5,(.38-.12*k)*s(-.014,.089,depth));
    foreground=s(-aa,aa,depth);
    c=mix(c,stone,foreground);
  }
  // An isolated comb of survey poles, each acknowledging the same sweep.
  for(int i=0;i<3;i++){
    float k=float(i);
    vec2 b=p-vec2(-.387+.041*k,.047+.061*abs(k-1.)+.023*k);
    float scale=.0205-.0031*abs(k-1.);
    vec2 relay=b/scale+sitePoint(vec3(0.,12.45,0.));
    vec4 mast=site(relay);
    c=compositeSite(c,mast*(1.-foreground));
    vec2 glow=scale*(relay-sitePoint(vec3(0.,10.22,0.)));
    float pulse=.57+.43*sin(t*2.-k);
    pulse+=uTouch.w*3.*exp(-abs(uHit.z-.18*k-.1)*10.);
    pulse+=uSound.z*2.;
    c+=uC4*pulse*(1.-foreground)*(.93*exp(-97.*length(glow))+.48*exp(-abs(glow.x)*44.-abs(glow.y)*484.));
  }
  return c;
}

// The portal lingers in the water after it closes above the surface.
vec3 undertow(vec2 p,vec2 q,float t,float ph,float aa){
  float water=p.y-.219;
  float wet=s(-aa,aa,water);
  float z=max(0.,water);
  vec2 waves=vec2(p.x*9.,32.*log(1.+z*7.));
  float wave=field(waves+vec2(.16*t,t))-.5;
  float fine=field(waves*vec2(2.5,4.)-t*.96)-.5;
  vec2 mirror=vec2(wave*(.018+.21*z),-2.*z+(.012+.085*z)*(wave+fine));
  // The reflected portal sits on a receding plane. Compress the travelling
  // rings towards the horizon and use their slopes to bend the reflection.
  float glint=0.;
  if(water>0.){
    float depth=.19+z;
    for(int i=0;i<3;i++){
      vec4 hit=impactAt(i);
      if(hit.w<=0.)break;
      float origin=.19+clamp(hit.y-.219,.025,.24);
      vec2 delta=vec2(p.x-hit.x*depth/origin,(depth-origin)*3.2);
      float distanceToFront=length(delta)/depth-2.9*hit.z;
      float ripple=hit.w*exp(-abs(distanceToFront)*2.1)*s(.0,.026,z);
      float slope=sin(15.*distanceToFront)*ripple;
      mirror+=slope*vec2(.055*sign(delta.x),.048);
      glint+=ripple*pow(.5+.5*cos(distanceToFront*15.),6.);
    }
  }
  p+=mirror*wet;
  q+=mirror*wet;
  float mist=field(vec2(p.x*2.+t*.029,p.y*9.)+ph);
  float cloud=rock(p*vec2(3.,6.)+vec2(.033*t,ph)+mist*.63);
  vec3 c=mix(uBg,uC3,s(-.42,.19,p.y+.31*(cloud-.5)));
  c+=uC4*cloud*.43*exp(-abs(p.y-.147)*8.);
  float ridge=rock(vec2(p.x*3.+ph,1.4));
  c=mix(c,uC2,.69*s(.213,.215,p.y+.12*ridge+.091*abs(p.x)));
  c=mix(c,uC3,.75*s(.109,.22,p.y));

  float r=max(.001,uPlacement.w*uAperture.z);
  float nz=sqrt(max(.0001,1.-dot(uAperture.xy,uAperture.xy)));
  float plane=dot(q,uAperture.xy)/nz;
  float dist=length(vec3(q,plane));
  float portalTime=t-3.8*wet;
  float open=s(-.85,.35,cos(portalTime*.39+.4));
  float gaze=clamp(1.16-length((uTouch.xy-p+q)*vec2(1.35,1.)),.08,1.);
  open=mix(open,gaze,uTouch.z*(1.-.49*wet));
  open=mix(open,.065,uFlow.z);
  open+=(1.-open)*uTouch.w;
  open+=(1.-open)*(.42*uSound.x+.24*uSound.w);
  float radius=r*open;
  float portal=(1.-s(radius-aa,radius+aa,dist))*s(0.,aa,radius);
  vec2 v=q/r;
  vec3 sky=mix(uC4,uC5,.75*s(-.6,.89,v.y));
  vec2 orbit=vec2(.16*sin(portalTime*.39),-.21+.35*sin(portalTime*.39));
  vec2 target=clamp((uTouch.xy-p+q)*1.48,vec2(-.52),vec2(.52));
  float moon=length(v-mix(orbit,target,uTouch.z*(1.-.45*wet)));
  sky=mix(sky,uC1,1.-s(.324,.324+aa/r,moon));
  float dunes=rock(vec2(1.7*v.x+portalTime*.035,ph));
  sky=mix(sky,mix(uC1,uC4,.32),s(.68,.69,v.y+.51*dunes));
  sky=mix(sky,uC1,s(.9,.91,v.y+.37*dunes-.24*v.x));
  c=mix(c,sky,portal);
  vec4 ship=hull(q);
  c=c*(1.-ship.a)+ship.rgb;
  float glow=exp(-19.*abs(dist-radius))*open*step(.01,uPlacement.w);
  c+=uC4*glow*(.21+.21*ship.a);
  c+=uC4*glow*(.17*uSound.y+.31*uSound.w);
  c=mix(c,c*vec3(.69,.76,.87)+uC2*(.15+.22*wave+.15*fine),wet);
  c+=wet*uC5*.23*s(.51,.81,wave+fine);
  c+=mix(uC4,uC5,.57)*min(1.25,glint)*.82;
  return c;
}

// A detached blue registration takes a different flight path, then rejoins.
vec3 decoy(vec2 p,vec2 q,float t,float ph,float aa){
  float cycle=t*.365+2.38;
  float split=.5-.5*cos(cycle);
  vec2 delta=vec2(.12+.094*uCurve,.15)*split;
  vec2 target=q-p+uTouch.xy;
  target*=min(1.,.44/max(.001,length(target)));
  delta=mix(delta,target-.084*uFlow.xy,uTouch.z);
  delta*=1.-uFlow.z;
  delta+=vec2(.064*uSound.x,-.054*uSound.y);
  delta+=uTouch.w*.21*vec2(cos(4.5*uHit.z),sin(4.5*uHit.z));
  float band=floor((q.y+q.x*.42)*169.);
  float tear=hash(vec2(band,ph))-.5;
  float pulse=exp(-10.*abs(sin(cycle-1.6)));
  pulse=max(pulse,uTouch.w);
  pulse=max(pulse,.6*uSound.z);
  vec2 echo=rot(-.62*split)*(q-delta+vec2(tear*pulse*.14,0.))*(1.+.12*split);
  vec4 copy=hull(echo);
  vec4 ship=hull(q);
  vec3 c=uBg+uC2*rock(p*vec2(3.,7.)+ph+t*.03)*exp(-3.8*length(p));
  vec2 rail=rot(.42)*q;
  float block=line(rail.y+.095,.103,aa);
  float abrasion=rock(rail*vec2(4.,45.)-vec2(.17*t,0.));
  c=mix(c,uC4*s(.19,.62,abrasion)*exp(-1.68*abs(rail.x)),block);
  c+=uC4*.29*exp(-abs(rail.y+.095)*9.)*abrasion;
  float stripes=line(rail.y+.213,.002,aa)+line(rail.y+.222,.0008,aa);
  c=mix(c,uC1,clamp(stripes,0.,1.));
  float screen=field(vec2(floor(echo.y*440.),ph));
  vec3 imprint=mix(uC2,uC3,.38*screen+.39*copy.r);
  imprint=mix(imprint,uC2*.32,block*.71);
  c=mix(c,imprint,copy.a);
  // Keep the earlier projection anchored at the point where it was cast.
  if(uTouch.w>0.){
    vec2 printUV=p-uHit.xy+vec2(.12*tear*uTouch.w,0.);
    float mask=hull(printUV).a*line(fract(p.y*94.)-.5,.16,aa*94.);
    c=mix(c,mix(uC3,uC5,.21),mask*uTouch.w*.82);
  }
  c=c*(1.-ship.a)+max(vec3(0.),ship.rgb*1.16-ship.a*.043);
  return c;
}

// The sail releases a wave of luminous spores. A regular polar grid
// keeps the particles round and the number of lookups independent of size.
vec3 bloom(vec2 p,vec2 q,float t,float ph,float aa){
  float r=length(q);
  float angle=atan(q.y,q.x+.00001);
  float front=fract(t/16.+.31);
  float radius=.08+.84*front;
  float wake=1.-s(.01,.16,abs(r-radius));
  float life=s(0.,.14,front)*(1.-s(.55,1.,front));
  float spiral=angle-t*.19+(1.6+2.*uCurve)*r;
  vec2 cursor=uTouch.xy-p+q;
  float sun=atan(cursor.y,cursor.x+.00001);
  float bend=uTouch.z*exp(-4.6*length(q-cursor));
  spiral+=.39*bend*sin(sun-angle)+.14*uFlow.x+.42*uFlow.z*r;
  spiral+=.14*uSound.y-.11*uSound.w;
  float lobe=.5+.5*cos(7.*spiral+ph);
  vec2 ray=vec2(cos(spiral),sin(spiral));
  float vein=field(ray*58.+ph);
  float envelope=exp(-9.*abs(r-.19-.072*uSound.x))*(.13+.87*lobe*lobe);
  float spores=rock(q*8.+ph+vein*.23+t*.04);
  vec3 c=mix(uBg,uC1,spores*(1.-s(.04,.53,r)));
  c+=uC2*envelope*(.29+.48*vein);
  c+=uC3*envelope*s(.7,.93,vein)*.32;
  c+=uC2*wake*life*.18;
  float petals=radius+.028*life*lobe;
  float rim=line(r-petals,.0015,aa);
  float printMask=s(.38,.62,fract(angle*42.016905+t*.72));
  c=mix(c,uC4,life*rim*(.12+.88*printMask));
  c+=mix(uC2,uC4,uFlow.z)*bend*(.22+.43*vein)*lobe;
  float pollen=0.;
  for(int i=0;i<3;i++){
    vec4 hit=impactAt(i);
    if(hit.w<=0.)break;
    vec2 d=p-hit.xy;
    float theta=atan(d.y,d.x+.00001);
    float flower=.69+.21*cos(7.*theta+ph+hit.z*1.74);
    float edge=length(d)-hit.z*flower;
    pollen+=hit.w*exp(-abs(edge)*26.);
    c+=mix(uC3,uC4,vein)*hit.w*line(edge,.0011,aa)*(.36+.51*vein);
  }
  c+=uC3*.29*pollen*spores;
  for(int i=0;i<2;i++){
    float k=float(i);
    float count=93.+k*66.;
    vec2 st=vec2((angle/6.2831853+.5)*count+t*(1.+k)+ph, r*(42.+k*16.)-t*(1.1+k));
    vec2 cell=floor(st);
    cell.x=mod(cell.x,count);
    float h=hash(cell+ph);
    vec2 uv=fract(st)-.5+vec2(h-.5,hash(cell+35.)-.5)*.55;
    float d=length(uv*vec2(6.2831853*r/count,1./(42.+k*16.)));
    float size=(.0011+.0021*pow(h,8.)+.0011*uSound.z)*(1.-.55*k);
    float fade=s(.17,.3,r)*(1.-s(.42,.79,r));
    float seed=1.-s(size-aa,size+aa,d);
    float light=step(.78,h)*fade*(.24+.76*lobe)*seed;
    c+=mix(uC3,uC4,life*wake)*light*(.36+1.45*wake*life);
    c+=mix(uC4,uC5,.42)*seed*step(.44,h)*(.66*bend+1.7*pollen);
  }
  vec4 ship=hull(q);
  c=c*(1.-ship.a)+ship.rgb+ship.a*uC2*.074;
  c+=uC5*life*exp(-48.*r);
  return c;
}

${canvasCoordinates}
  p/=min(1.,aspect);
  float aa=.84/(min(uRes.x,uRes.y)*mix(.65,1.35,uZoom));
  vec2 q=p-vec2(.0,.013*sin(t*.4))-uPlacement.xy*vec2(max(1.,aspect),max(1.,1./aspect))*.5;
  if(uLayout==31.) col=dropout(p,q,t,phase,aa);
  else if(uLayout==32.) col=undertow(p,q,t,phase,aa);
  else if(uLayout==33.) col=decoy(p,q,t,phase,aa);
  else col=bloom(p,q,t,phase,aa);
  gl_FragColor=vec4(clamp(textureLayer(exposed(col)),0.,1.),1.);
}`;
