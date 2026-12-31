"use strict";

// Four kinetic objects. Coordinates are in short-edge units throughout.
// Keep the independent shader variants so a single-scene ZIP only ships one.
(() => {
  const shared=commonGLSL+exposureGLSL+`
uniform vec3 uOrbit;
uniform vec2 uPlastic;
uniform float uDirt,uMetal;
const float TAU=6.28318530718;
const float PI=3.14159265359;
float sat(float v){return clamp(v,0.,1.);}
float sq(float v){return v*v;}
float stripe(float d,float w,float aa){return 1.-s(w-aa,w+aa,abs(d));}
float repeatAt(float a,float count){return abs(fract(a*count+.5)-.5)/count;}
vec3 turn(vec3 p,vec3 angles){
  p.xz=rot(angles.x)*p.xz;
  p.yz=rot(angles.y)*p.yz;
  p.xy=rot(angles.z)*p.xy;
  return p;
}
mat3 basis(vec3 a){
  return mat3(turn(vec3(1,0,0),a),turn(vec3(0,1,0),a),turn(vec3(0,0,1),a));
}
float dust(vec2 uv,float size,float seed){
  vec2 id=floor(uv);
  float h=hash(id+seed);
  vec2 q=fract(uv)-.14-.72*vec2(h,hash(id+17.));
  return (1.-s(.1*size,size,length(q)))*s(.71,1.,h);
}
vec3 finishLight(vec3 rgb){
  // Filmic shoulder, preserving dark colors and fine specular detail.
  vec3 shoulder=max(rgb-.68,0.);
  return min(rgb,vec3(.68))+.32*(1.-exp(-shoulder*3.125));
}
`;
  function scene(id,glsl){
    studyFragments[id]=shared+glsl+canvasCoordinates+`
      p/=min(1.,aspect);
      float aa=.84/(min(uRes.x,uRes.y)*mix(.65,1.35,uZoom));
      col=environment(p,t,phase,aa);
      gl_FragColor=vec4(clamp(textureLayer(finishLight(exposed(col))),0.,1.),1.);
    }`;
  }

  // A twisted optical fibre. Trace the entrance and exit of a rounded,
  // continuously rotating cross section, with a different IOR per channel.
  scene(47,`
float tube(vec3 p,float phase,float radius){
  float r=length(p.xy);
  vec2 q=vec2(r-.285,p.z);
  float d=length(q);
  if(d>.15)return d-.12;
  float a=atan(p.y,p.x+.000001);
  q=rot(a*1.5+phase)*q;
  vec2 b=abs(q)-radius*vec2(.72,.49);
  return min(max(b.x,b.y),0.)+length(max(b,0.))-.033;
}
vec3 normalOf(vec3 p,float ph,float r){
  vec2 k=vec2(.00045,-.00045);
  return normalize(k.xyy*tube(p+k.xyy,ph,r)+k.yyx*tube(p+k.yyx,ph,r)+
    k.yxy*tube(p+k.yxy,ph,r)+k.xxx*tube(p+k.xxx,ph,r));
}
vec3 studio(vec3 v,vec3 loc,float t,float drift){
  vec2 q=v.xy+loc.xy*.67;
  q=rot(.29+drift)*q;
  float a=q.x-.32*q.y+.18*sin(t*.4);
  float b=q.y-.07*drift;
  vec3 c=uBg+uC1*pow(sat(.48-v.y*.55),2.);
  c+=mix(uC2,uC3,s(-.7,.6,q.x))*exp(-abs(b+.42)*6.);
  c+=uC3*2.7*exp(-abs(b+.42)*110.);
  c+=uC5*(1.9*stripe(a-.64,.079,.014)+.84*stripe(b-.42,.058,.02))*sat(.28+v.z);
  c+=uC4*(1.4*stripe(a+.72,.13,.035)+1.2*exp(-60.*abs(a+.53)));
  c+=uC5*stripe(b+.05,.0085,.004)*1.3;
  c+=uC2*1.3*exp(-abs(a-.26)*13.)*(.14+.86*stripe(repeatAt(b,14.),.007,.002));
  return c;
}
float signalArc(float angle,vec2 origin,float age,float power){
  float d=acos(clamp(dot(vec2(cos(angle),sin(angle)),normalize(origin+.00001)),-.99999,.99999));
  return power*(.15+1.6*exp(-6.*abs(d-3.4*age)));
}
vec3 environment(vec2 p,float t,float ph,float aa){
  vec2 touch=uTouch.xy*uTouch.z;
  float turnPhase=.39*t+.46*ph+touch.x*.91;
  float size=.083+.016*uFlow.z+.012*uSound.x;
  vec3 pose=uOrbit+vec3(.14*sin(.48*t)-touch.x*.5,.13*cos(.5*t)+touch.y*.57,.08*sin(.45*t));
  mat3 m=basis(pose);
  float angle=atan(p.y,p.x+.00001);
  float arcEnergy=0.;
  for(int i=0;i<3;i++){
    vec4 hit=impactAt(i);
    if(hit.w>0.)arcEnergy+=signalArc(angle,hit.xy,hit.z,hit.w);
  }
  float dist=length(p);
  vec2 projector=rot(-.35)*p;
  vec3 light=mix(uC2,uC4,s(-.3,.3,projector.y));
  vec3 c=uBg+uC1*(.06+.35*exp(-2.8*dist));
  c+=light*.19*exp(-abs(projector.y+.15)*10.-abs(projector.x)*2.1);
  c+=uC3*.034*exp(-sq(3.*dist));
  vec2 spot=mix(vec2(.26*cos(.68*t),.21*sin(.68*t)),uTouch.xy,uTouch.z);
  float r=length(p-spot);
  float cone=.18+.5*uFlow.z;
  c+=uC3*cone*exp(-r*9.);
  c+=uC4*.1*exp(-abs(projector.y-.27+.05*sin(11.*projector.x+t))*50.);
  // Caustic glints converge at the projection of the two lower edges.
  vec2 floorUV=vec2(p.x,(p.y-.374)*7.);
  float root=length(floorUV);
  float fold=abs(floorUV.y-.24*sin(9.*floorUV.x+2.*turnPhase))*12.;
  c+=mix(uC2,uC3,.61)*(.38*exp(-fold)+.1)*exp(-4.*root);
  c+=uC5*dust(p*22.+vec2(.014*t,-.21*t),.033,ph)*.36;
  if(dist>.46)return c;
  vec3 o=vec3(p,.49)*m, d=vec3(0.,0.,-1.)*m;
  float depth=.49-sqrt(max(.0,.2025-dist*dist)),nearest=.4;
  vec3 pos;
  float v=.1;
  for(int i=0;i<42;i++){
    pos=o+depth*d;
    v=tube(pos,turnPhase,size);
    nearest=min(nearest,v);
    if(v<.00031 || depth>.94)break;
    depth+=v*.77;
  }
  float halo=exp(-max(0.,nearest)*35.)*(1.-s(.364,.45,dist));
  c+=halo*(light*.23+uC3*(.09+.72*arcEnergy+uSound.w*.4));
  if(v>.0006)return c;
  vec3 n=normalOf(pos,turnPhase,size);
  vec3 wn=m*n;
  vec3 wi=m*pos;
  float rough=field(pos.xy*425.+ph)-.5;
  float nick=s(.78,.97,field(pos.xy*174.+pos.z*108.))*uDirt;
  n=normalize(n+vec3(rough,-rough,0.)*(.001+.006*uDirt));
  vec3 dir=refract(d,n,.694);
  vec3 inner=pos+dir*.002;
  float thickness=.002;
  for(int i=0;i<20;i++){
    float width=-tube(inner,turnPhase,size);
    if(width<.00028)break;
    width*=.82;
    thickness+=width;
    inner+=width*dir;
  }
  vec3 n2=-normalOf(inner,turnPhase,size);
  vec3 outDir=refract(dir,n2,1.441);
  float internal=1.-step(.01,length(outDir));
  outDir+=internal*reflect(dir,n2);
  vec3 world=m*outDir;
  vec3 spec=studio(m*reflect(d,n),wi,t,touch.x*.72);
  float dispersion=.024+.046*uPlastic.y+.08*uSound.z+.073*uFlow.z;
  vec3 split=(wn-world)*dispersion;
  vec3 trans=vec3(studio(world+split,m*inner,t,touch.x).r,
                  studio(world,m*inner,t,touch.x).g,studio(world-split,m*inner,t,touch.x).b);
  float fresnel=.073+.88*pow(1.-sat(dot(-d,n)),4.);
  vec3 glass=trans*exp(-thickness*vec3(3.2,2.4,.85))*(.55+.45*uMetal);
  glass+=uC2*(.04+internal*.16)+light*.08;
  glass=mix(glass,spec*.94,fresnel)+spec*(.08+.31*uPlastic.x);
  float rim=1.-sat(wn.z);
  vec2 radial=vec2(length(pos.xy)-.285,pos.z);
  float edge=cos(1.5*atan(pos.y,pos.x+.00001)+turnPhase);
  float filament=exp(-abs(dot(radial,vec2(edge,.4))+.008*sin(angle*14.+t))*470.);
  glass+=uC3*(.16+1.6*arcEnergy+uFlow.z+uSound.x)*(.22+filament);
  glass+=uC5*(1.+uFlow.z)*pow(rim,5.);
  glass+=mix(uC4,uC5,.52)*pow(sat(dot(normalize(vec3(spot-wi.xy,.19)),wn)),24.)*2.;
  glass+=uC5*nick*.32;
  return mix(c,glass,s(.01,aa*32.+.02,wn.z));
}`);

  // A magnetized drop in an ivory light box. Intersect a displaced
  // sphere; the magnetic field is fixed in world space while the peaks
  // turn with the material. The smaller satellites use analytic hits.
  scene(48,`
vec3 pole;
float wave,twist,amp;
mat3 axis;
float peaks(vec3 u){
  vec3 q=axis*u;
  // Three interference lattices keep a regular spacing over both poles.
  vec3 w=q*26.;
  vec3 a=cos(w);
  vec3 b=cos(.7071*(w.yzx-w.zxy)+twist);
  float k=dot(a,a.yzx)*.27+dot(b,b.zxy)*.14;
  float dir=dot(u,pole);
  float strength=.59+.5*cos(dir*3.35+twist);
  float ridge=s(.42,1.,dir);
  float lobe=.03*strength+.044*ridge+wave*(.52+.48*sin(16.*dir+twist));
  float spire=pow(sat(.39+.61*k),2.6);
  return .229+lobe+amp*spire*(.6+.53*ridge+.28*strength);
}
float shape(vec3 p){
  float r=max(length(p),.00001);
  return r-peaks(p/r);
}
vec3 coating(vec3 n,vec3 p,float h,float align){
  float edge=sat(1.-n.z);
  vec3 v=reflect(vec3(0.,0.,-1.),n);
  v.xy=rot(-.39)*v.xy;
  float y=v.y+.15*p.x;
  vec3 base=mix(uC1,uC2,.15+.17*edge);
  float micro=field(p.xy*410.+p.z*180.)-.47;
  float rough=.026+.06*(1.-uPlastic.x);
  float w=y+uDirt*.12*micro;
  float occ=s(.24,.36,h);
  vec3 c=base*(.55+.45*occ);
  c+=mix(uC3,uC5,.15)*(.32+.68*occ)*(
    .45*pow(sat(-w),3.)+.26*pow(edge,4.)+stripe(w+.53,.025,rough)*.63);
  c+=uC5*(.56+.44*uPlastic.x)*
    (stripe(w+.69,.067,rough)*s(-.45,-.04,p.y-v.x)*.83+
     stripe(v.x-.61,.063,rough)*s(-.02,.12,-w)*.63+
     1.7*pow(sat(dot(v,normalize(vec3(-.4,-.79,.46)))),48.));
  float red=pow(sat(dot(v,normalize(vec3(.77,.43,-.35)))),6.);
  c+=uC4*(red*(1.15+.4*align)+.12*occ*align+.15*pow(edge,4.));
  c+=uC3*pow(sat(dot(v,normalize(vec3(-.81,.46,-.14)))),22.)*.64;
  c+=uC5*(.1+.5*uSound.z)*uDirt*s(.82,.99,field(p.xy*252.+p.z*177.));
  c*=mix(.54,1.,uMetal)*(.57+.43*occ);
  return c;
}
vec3 environment(vec2 p,float t,float ph,float aa){
  vec2 aim=mix(vec2(.26*cos(.6*t+ph),.24*sin(.83*t)),uTouch.xy,uTouch.z);
  vec2 center=aim*.093+vec2(.01*sin(.39*t),.012*cos(.66*t));
  vec2 q=p-center;
  float d=length(q);
  pole=normalize(vec3(aim,.2));
  wave=.045*uTouch.w+.026*uSound.w;
  float impulse=0.;
  for(int i=0;i<3;i++){
    vec4 hit=impactAt(i);
    if(hit.w>0.)impulse+=hit.w*exp(-sq((length(p-hit.xy)-hit.z*.85)*14.));
  }
  twist=t*.68+.27*sin(t)+uHit.z*uTouch.w*9.;
  amp=.093+.042*uPlastic.y+.034*uFlow.z+.025*uSound.x;
  axis=basis(uOrbit+vec3(.11*t,.065*sin(.44*t),-.08*t));
  vec3 bg=uBg*(.91+.06*p.y+.035*field(p*4.+ph));
  vec2 skew=rot(-.28)*(p+.12*aim);
  float disk=length(skew-vec2(.165,-.077));
  vec3 c=mix(bg,uC4,1.-s(.278-aa,.278+aa,disk));
  float redRing=length(skew-vec2(.165,-.077));
  c=mix(c,uC1,.31*stripe(redRing-.288,.00037,aa));
  float lines=length(skew*vec2(.74,1.))+.024*impulse;
  float ticks=stripe(repeatAt(lines,41.),.00032,aa);
  c=mix(c,uC1,.16*ticks*s(.18,.34,d)*(1.-s(.32,.54,lines)));
  float grit=field(p*1700.);
  c*=.976+.04*grit;
  c*=1.-.41*exp(-sq(p.x*3.66)-sq((p.y-.361)*34.))-.16*exp(-sq(length(q-vec2(.0,.13))*3.8));
  float z=-1.;
  float hitRadius=.51+.025*impulse;
  if(d<hitRadius){
    // March no farther than the near hemisphere of the spherical bound.
    vec3 pos=vec3(q,sqrt(max(.0,hitRadius*hitRadius-d*d)));
    float dist=1.;
    for(int i=0;i<88;i++){
      dist=shape(pos)-.026*impulse;
      if(dist<.00033 || pos.z<-.16)break;
      pos.z-=max(.00043,dist*.202);
    }
    if(dist<.00075){
      vec2 e=vec2(.00067,-.00067);
      vec3 n=normalize(e.xyy*shape(pos+e.xyy)+e.yyx*shape(pos+e.yyx)+e.yxy*shape(pos+e.yxy)+e.xxx*shape(pos+e.xxx));
      float a=sat(dot(normalize(pos),pole));
      c=coating(n,pos,length(pos),a);
      c+=uC4*impulse*(.24+.32*(1.-sat(n.z)));
      z=pos.z;
    }
  }
  // Orbital beads follow the field, fanning out briefly after a release.
  if(d<.71){
    for(int i=0;i<27;i++){
      float k=float(i);
      float seed=hash(vec2(k,17.4));
      float a=k*2.39996+t*(.1+.29*seed);
      vec3 orbit=normalize(vec3(cos(a),sin(a),.83*sin(k*2.+t*.37)));
      float pull=pow(sat(dot(orbit,pole)),4.)*uTouch.z;
      vec3 b=orbit*(.36+.127*seed+.18*uTouch.w)+pull*vec3(aim,.1)*.24;
      float radius=.004+.027*pow(seed,4.)+.003*uSound.y;
      vec2 delta=q-b.xy;
      float len=dot(delta,delta);
      if(len>sq(radius+aa))continue;
      float bz=sqrt(max(0.,sq(radius)-len));
      if(b.z+bz<z)continue;
      vec3 n=normalize(vec3(delta,bz));
      vec3 bead=coating(n,b,.38,pull);
      c=mix(c,bead,1.-s(radius-aa,radius+aa,sqrt(len)));
      z=b.z+bz;
    }
  }
  return c;
}`);
  // Armillary sphere. Every hoop has its own tilted orbital plane. Use
  // analytic hits for its annulus, outer wall, and the moon on its track.
  scene(49,`
vec3 ink, sun;
float depth, edgeAA;
vec3 patina(vec3 pos,vec3 n,float r){
  vec3 lit=normalize(vec3(-.2,-.55,.47));
  vec3 glint=reflect(vec3(0.,0.,-1.),n);
  vec3 l=normalize(sun-pos);
  float glare=pow(sat(dot(glint,l)),17.);
  float wear=field(pos.xy*590.+pos.z*470.);
  float brush=sin(r*7900.+wear*7.);
  float light=dot(lit,n)*.34+.42+.29*dot(n,l);
  vec3 bronze=mix(uC1,uC3,sat(light*.81+.055*brush-.57*uDirt*wear));
  bronze+=uC4*(.17+.63*uPlastic.x)*(
     pow(sat(dot(glint,lit)),11.)+.53*stripe(glint.x-.65,.05,.024));
  bronze+=uC5*(.027+glare*3.)+.17*uC4*sat(dot(n,l));
  return bronze*(.34+.66*uMetal);
}
void moon(vec2 p,vec3 center,float r,float gold){
  vec2 q=p-center.xy;
  float d=length(q);
  if(d>r+edgeAA)return;
  float z=sqrt(max(.0,r*r-d*d));
  if(center.z+z<depth)return;
  vec3 n=normalize(vec3(q,z));
  vec3 pos=center+r*n;
  vec3 l=normalize(sun-pos);
  vec3 body=patina(pos,n,r);
  float cloud=field(pos.xy*145.+n.z*4.);
  vec3 dark=uBg+.34*uC1*(.1+.44*n.z+.3*cloud);
  dark+=uC2*pow(1.-n.z,2.)*.26;
  dark+=uC3*pow(sat(dot(n,l)+.18),3.)*(.25+.75*cloud);
  dark+=uC4*pow(sat(dot(n,l)),20.);
  body=mix(dark,body,gold);
  body+=uC4*.62*stripe(d-r,.00045,edgeAA)*sat(dot(n,l)+.45);
  ink=mix(ink,body,1.-s(r-edgeAA,r+edgeAA,d));
  depth=center.z+z;
}
void arm(vec2 p,mat3 m,float r,float w,float a,float k,float pulse){
  vec3 o=vec3(p,0.)*m;
  vec3 d=vec3(0.,0.,1.)*m;
  float h=.0035+.002*uPlastic.y;
  float zz=abs(d.z);
  float depthCap=(h-sign(d.z)*o.z)/max(.00001,zz);
  // A finite side wall stays visible as the ring passes edge-on.
  float A=dot(d.xy,d.xy)+.000001;
  float B=dot(d.xy,o.xy);
  float D=B*B-A*(dot(o.xy,o.xy)-sq(r+w));
  float wallDepth=(sqrt(max(0.,D))-B)/A;
  float z=min(depthCap,wallDepth);
  vec3 hit=o+d*z;
  float span=length(hit.xy);
  vec2 unit=hit.xy/max(.00001,span);
  float rim=span-r;
  float aa=edgeAA*(1.+abs(dot(d.xy,unit))/max(zz,.02));
  bool side=wallDepth<depthCap;
  if(z>depth && D>=0. && abs(hit.z)<=h+edgeAA && (side || abs(rim)<w+aa)){
    vec3 n=side?vec3(unit,0.):normalize(vec3(unit*.5*rim/w,sign(d.z)));
    vec3 tint=patina(vec3(p,z),m*n,span);
    float phi=(atan(unit.y,unit.x)+a)/TAU;
    float grooves=stripe(repeatAt(phi,120.),.00024,aa*.34);
    float hour=stripe(repeatAt(phi,24.),.00061,aa*.39);
    float mark=max(grooves*step(.18*w,rim),hour*step(-.47*w,rim));
    float border=stripe(abs(rim)-w*.76,.0006,aa);
    vec3 col=mix(tint,tint*.24+uC1*.3,mark);
    col+=uC4*(.28*border+.29*hour+.08);
    col+=uC5*(.52+1.5*pulse+uSound.z)*stripe(rim+.52*w,.00048,aa);
    float beam=exp(-abs(fract(phi-.1*k+.5)-.5)*75.);
    col+=uC4*beam*(.95+2.*uSound.w);
    if(side)col=tint*.62;
    ink=mix(ink,col,side?1.:stripe(rim,w,aa));
    depth=z;
  }
  vec3 orbit=m*vec3(r*cos(a),r*sin(a),0.);
  moon(p,orbit,.014+.005*k,.92);
  moon(p,-orbit,.007+.003*k,.3);
  float d0=length(p-orbit.xy);
  if(orbit.z+.025>=depth)ink+=uC4*(.2+.65*uSound.z)*exp(-d0*74.);
}
vec3 environment(vec2 p,float t,float ph,float aa){
  float r=length(p);
  float theta=atan(p.y,p.x+.00001);
  float hit=0.;
  for(int j=0;j<3;j++){
    vec4 ev=impactAt(j);
    if(ev.w>0.)hit+=ev.w*exp(-abs(length(p-ev.xy)-ev.z*.71)*17.);
  }
  float charge=uFlow.z;
  float pulse=uTouch.w;
  vec2 target=mix(vec2(.051*sin(.35*t+.63),.041*cos(.41*t)),uTouch.xy*.32,uTouch.z);
  sun=vec3(target*(1.-.86*charge)*(1.-sat(1.7*pulse)),-.045);
  float atmosphere=smoke(rot(-.62)*p*vec2(2.,7.)+.013*t+ph);
  ink=uBg+uC1*atmosphere*atmosphere*1.35;
  ink+=uC2*(.044+.065*atmosphere)*exp(-abs(p.x-p.y-.47)*4.);
  // Two layers of background stars and engraved graduations.
  vec2 sky=p+sun.xy*.05;
  ink+=uC4*dust(sky*29.,.046,ph)*(.63+uSound.z*1.3);
  ink+=uC5*dust(sky*63.,.063,ph+7.)*(.5+.34*cos(t+p.x*8.)+.7*uSound.y);
  float bearing=theta/TAU-.009*t;
  float rule=max(stripe(repeatAt(bearing,180.),.00019,aa*.21),
                 stripe(repeatAt(bearing,36.),.00054,aa*.24));
  float chart=stripe(r-.438,.00029,aa)+rule*stripe(r-.453,.009,aa)+
    stripe(r-.47,.00041,aa)+stripe(r-.403,.00032,aa);
  ink+=uC3*chart*(.35+.37*hit);
  ink+=uC3*.29*(stripe(p.y,.00027,aa)+stripe(p.x,.0003,aa))*(1.-s(.44,.8,r));
  vec2 delta=p-sun.xy;
  float radius=.119+.012*uSound.x+.004*cos(.62*t);
  float dist=length(delta)-radius;
  vec2 radial=normalize(delta+.000001);
  float rays=field(radial*42.+t*.14)*.72+.28*field(radial*123.+t*.39);
  float inner=field(radial*12.+dist*6.-t*.45);
  float plasma=exp(-max(.0,dist)*(15.-5.*rays-3.*hit));
  float flare=pow(sat(rays),4.)*(.45+.53*inner)*plasma;
  vec3 haze=uC3*plasma*(.27+.38*pulse)+uC4*flare*1.65;
  haze+=uC4*(.57+uSound.w+hit)*exp(-max(.0,dist)*67.)*(.9+.43*inner);
  ink+=haze;
  depth=-.9;
  edgeAA=aa;
  if(dist<aa){
    vec3 star=uC4*1.3+uC5*(.44+smoke(delta*31.+t*.06));
    ink=mix(ink,star,1.-s(-aa,aa,dist));
    depth=-.035;
  }
  vec3 swing=uOrbit+vec3(.17*sin(t*.4),.15*cos(t*.24),.03*t);
  mat3 base=basis(swing);
  vec3 proj=base*vec3(.016,.01,.054);
  moon(p,proj,.117+.023*charge+.012*pulse,.0);
  if(r<.446){
    float hinge=(1.-.79*charge);
    arm(p,base,.377,.014,.18*t+ph,1.1,hit);
    arm(p,base*basis(vec3(.78*hinge,-.55,.16*t)),.317,.008,-.36*t+.7,.65,hit);
    arm(p,base*basis(vec3(1.16,.52*hinge+.12*sin(t),1.27)),.268,.012,.22*t+.9,.9,hit);
    arm(p,base*basis(vec3(.33,-1.34*hinge,-.25*t)),.208,.005,-.59*t+ph*2.,.4,hit);
  }
  float d=length(proj.xy-p);
  float edge=exp(-abs(d-.119-.023*charge-.012*pulse)*170.);
  ink+=uC4*edge*plasma*(.16+pulse+.36*uSound.w);
  ink+=uC4*hit*.13;
  return ink;
}`);
  // A fan of rectangular bars. Compute the ray intervals analytically
  // before shading, so a change of viewing angle preserves occlusion.
  scene(50,`
uniform vec4 uKeys[35];
vec3 environment(vec2 p,float t,float ph,float aa){
  p/=min(1.,.73*max(1.,uRes.x/uRes.y));
  vec3 c=uBg+uC1*exp(-3.*length(p))*1.12;
  mat3 m=basis(uOrbit);
  vec3 o=vec3(p,0.)*m,dir=vec3(0,0,1)*m;
  vec2 ground=rot(-uOrbit.z)*p;
  float floorLight=exp(-abs(ground.y-.22)*11.-sq(ground.x*1.7));
  float slats=stripe(repeatAt(ground.x,29.),.00055,aa);
  c+=mix(uC2,uC4,s(-.47,.5,ground.x))*floorLight*(.23+.14*slats);
  c+=uC3*.16*dust(p*32.+.02*t,.069,ph);
  if(length(p)>.779)return c;
  float depth=-1.,glow=0.,light=0.,index=0.,occ=0.;
  vec3 coord=vec3(0.),size=vec3(0.),norm=vec3(0.);
  mat2 pitch=mat2(1.);
  for(int i=0;i<35;i++){
    float k=float(i);
    vec4 shape=uKeys[i];
    float span=.248-.075*sq((k-17.)/17.);
    vec3 loc=o-vec3((k-17.)*.033,0.,shape.z);
    if(abs(loc.x)>.017+abs(dir.x)*.71)continue;
    mat2 plane=mat2(shape.x,-shape.y,shape.y,shape.x);
    vec3 rel=vec3(loc.x,plane*loc.yz);
    vec3 ray=vec3(dir.x,plane*dir.yz);
    vec3 box=vec3(.0127,span,.037);
    vec3 inv=1./(ray+mix(vec3(-.00001),vec3(.00001),step(vec3(0.),ray)));
    vec3 t0=(-box-rel)*inv,t1=(box-rel)*inv;
    vec3 hi=max(t0,t1),lo=min(t0,t1);
    float nearSide=min(min(hi.x,hi.y),hi.z);
    float farSide=max(max(lo.x,lo.y),lo.z);
    vec3 at=rel+ray*nearSide;
    vec3 overflow=abs(at)-box;
    float margin=max(max(overflow.x,overflow.y),overflow.z);
    glow+=exp(-max(.0,margin)*69.)*(shape.w+.035)*.085;
    if(nearSide<=depth || nearSide<farSide)continue;
    vec3 n=step(hi,vec3(nearSide))*sign(ray);
    norm=normalize(n);
    pitch=plane;
    coord=at;
    size=box;
    depth=nearSide;
    index=k;
    light=shape.w;
    occ=.88+.12*sin(k*.36+t);
  }
  c+=glow*uC3;
  if(depth<=-.99)return c;
  vec3 side=size-abs(coord);
  vec3 bevel=sign(coord)*max(vec3(0.),.0021-side);
  vec3 local=normalize(norm+bevel*400.);
  vec3 n=m*vec3(local.x,local.yz*pitch);
  vec3 v=reflect(vec3(0.,0.,-1.),n);
  float shade=.45+.46*dot(n,normalize(vec3(-.5,-.4,.8)));
  float band=s(-1.,1.,sin(index*.179-t*.34));
  vec3 dye=mix(uC2,uC3,band);
  float stripeY=abs(coord.y);
  float ends=s(size.y-.043-aa,size.y-.043+aa,stripeY);
  float colorKey=step(.51,fract((index+1.)/8.));
  dye=mix(dye,uC4,.93*colorKey*ends+.12*light);
  float bristle=field(coord.xy*vec2(1653.,44.)+index*1.81);
  float flake=s(.83,.97,field(coord.xy*363.+31.*coord.z));
  vec3 shell=mix(uC1,dye,(.17+.75*shade)*(.088+.79*abs(norm.z)));
  float top=abs(norm.z);
  float reflection=.48+.32*cos(9.*coord.y+index*.17+t*.4)+.19*sin(46.*coord.y-index*.32);
  shell*=mix(.32+.38*reflection,.44+.69*reflection,top);
  shell*=.87+.2*bristle-.72*uDirt*flake;
  shell*=1.-.49*stripe(stripeY-size.y+.043,.00084,aa);
  float spec=.33*pow(sat(v.y*.7+.45),4.)+stripe(v.x+.43,.09,.08);
  spec+=.78*stripe(v.y-.29,.047,.03);
  shell+=mix(dye,uC5,.2+.42*uMetal)*spec*(.12+.55*uPlastic.x)*(.13+.77*top);
  float edge=s(.02,.15,1.-dot(norm,local));
  shell+=uC5*edge*(.19+.42*uPlastic.x)*(.62+.38*cos(index*.34+coord.y*8.));
  // A luminous insert on each tip and four small index notches.
  float indicator=stripe(stripeY-size.y+.018,.0032,aa);
  indicator*=1.-s(.006,.008,abs(coord.x));
  float cuts=stripe(repeatAt(stripeY,137.),.00073,aa)*
    stripe(stripeY-size.y+.067,.015,aa)*step(.003,coord.x);
  shell+=uC5*abs(norm.z)*(indicator*(.55+1.4*light)+cuts*.46);
  float filament=stripe(abs(coord.x)-.009,.00044,aa)*top;
  float seam=stripe(coord.z-.019,.0008,aa)*abs(norm.x);
  shell+=mix(uC2,uC4,ends)*(.24+.54*light)*(seam+filament);
  shell+=uC3*pow(sat(1.-abs(n.z)),4.)*.18;
  shell+=light*(.29*dye+.052*uC5)+.18*abs(norm.y)*uC4;
  shell*=.73+.27*s(-.28,.21,coord.y);
  return shell*occ+uC3*glow*.52;
}`);
})();
// A row of flexible keys. Integrate the coupling at <= 1/120 s so
// excitation travels between neighbouring bars at the same speed at 30/60 Hz.
// x, y = cosine and sine of the tilt, z = lift, w = light level.
function createClavier(){
  const n=35,middle=(n-1)/2;
  const bars=new Float32Array(4*n),force=new Float64Array(n);
  const x=new Float64Array(n),v=new Float64Array(n);
  let epoch,lastTime=0,lastImpact;
  return function updateKeys(t,state,aspect=1.778){
    const input=state.interaction;
    const live=input?.epoch!==undefined;
    if(epoch!==input?.epoch){
      epoch=input?.epoch;
      x.fill(0);v.fill(0);lastImpact=undefined;lastTime=0;
    }
    const dt=live?Math.max(0,Math.min(.1,input.clock-lastTime)):0;
    lastTime=input?.clock??0;
    const [px,py,focus,kick]=input?.cursor??[0,0,0,0];
    const [vx,vy,hold,power]=input?.flow??[0,0,0,0];
    const [low,mid,high,attack]=state.spectrum??[0,0,0,0];
    const roll=state.roll*Math.PI/180;
    const yaw=state.yaw*Math.PI/180;
    const project=(u,w)=>(u*Math.cos(roll)+w*Math.sin(roll))/Math.min(1,.73*Math.max(1,aspect));
    const tx=project(px,py),hx=input?.hit?project(input.hit[0],input.hit[1]):tx;
    const pulse=live && input.impact && input.impact!==lastImpact;
    const stride=.033*Math.cos(yaw);
    const sweep=Math.abs(project(vx,vy));
    const steps=Math.max(1,Math.ceil(dt*120)),step=dt/steps;
    for(let i=0;i<n;i++){
      const along=(i-middle)*stride;
      const delta=(along-tx)*18/(1+.95*hold);
      force[i]=focus*Math.exp(-delta*delta)*(1.12+.66*hold+.42*sweep);
      if(pulse)v[i]+=input.impact.power*39*Math.exp(-((along-hx)**2)*390);
    }
    if(live)for(let k=0;k<steps;k++){
      for(let i=0;i<n;i++){
        const neighbours=(x[i-1]??0)+(x[i+1]??0)-2*x[i];
        v[i]+=step*(222*(force[i]-x[i])+1160*neighbours-6.7*v[i]);
      }
      for(let i=0;i<n;i++)x[i]+=v[i]*step;
    }
    for(let i=0;i<n;i++){
      const u=i/(n-1);
      const amp=live?Math.tanh(x[i]):force[i]+Math.max(kick,power)*Math.cos(i*.47);
      const band=(u<.33?low:u<.68?mid:high);
      const wave=Math.sin(i*.307+t*1.12);
      const tilt=(.54+.63*state.relief/100)*wave+.24*Math.cos(i*.47-.67*t)+.85*amp+.47*band;
      const height=.098*Math.sin(i*.249-.96*t)+.038*wave+.15*amp+.064*band;
      bars[4*i]=Math.cos(tilt);
      bars[4*i+1]=Math.sin(tilt);
      bars[4*i+2]=height;
      bars[4*i+3]=Math.min(1.7,Math.abs(amp)*.87+.02*Math.abs(v[i])+.8*band+.52*attack);
    }
    lastImpact=input?.impact;
    return bars;
  };
}
