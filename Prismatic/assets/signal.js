"use strict";

// Signal 02. Compile just the selected environment. The ZIP contains its
// assembled shader string and has no dependency on this source file.
const signalFragments = (() => {
  const sources = {};
  const shared = commonGLSL + shipFilterGLSL + exposureGLSL + `
uniform vec4 uPlacement,uPose,uBasis;
uniform vec3 uEngines;
const float TAU=6.28318530718;
float sat(float v){return clamp(v,0.,1.);}
float fill(float d,float aa){return 1.-s(-aa,aa,d);}
float stroke(float d,float w,float aa){return fill(abs(d)-w,aa);}
float box(vec2 p,vec2 size){vec2 d=abs(p)-size;return max(d.x,d.y);}
float period(float x,float w){return mod(x+.5*w,w)-.5*w;}
float fbm(vec2 p){
  float n=0.,a=.53;
  for(int i=0;i<5;i++){
    n+=field(p)*a;
    p=mat2(1.73,1.21,-1.21,1.73)*p+5.33;
    a*=.49;
  }
  return n;
}
vec4 body(vec2 q){
  return resolveHull(q,max(.001,uPlacement.z))*step(.001,uPlacement.z);
}
vec3 over(vec3 c,vec4 ship){return c*(1.-ship.a)+ship.rgb;}
vec2 engine(float side){
  return uPose.w*(uBasis.xy*uEngines.x+side*uBasis.zw*uEngines.y);
}
float lamp(vec2 p){
  return exp(-175.*length(p))+exp(-40.*length(p))*.3;
}
`;
  function scene(layout,source) {
    sources[layout]=shared+source+canvasCoordinates+`
      p/=min(1.,aspect);
      float aa=.84/(min(uRes.x,uRes.y)*mix(.65,1.35,uZoom));
      vec2 q=p-uPose.xy-uPlacement.xy*vec2(max(1.,aspect),max(1.,1./aspect))*.5;
      col=environment(p,q,t,phase,aa);
      gl_FragColor=vec4(clamp(textureLayer(exposed(col)),0.,1.),1.);
    }`;
  }

  // Painted grid boxes, kerbs, a timing line and the shadow of a gantry.
  scene(35,`
float number07(vec2 p){
  p.x+=.18*p.y;
  vec2 v=p+vec2(.296,0.);
  float zero=abs(length(max(abs(v)-vec2(.118,.317),0.))-.112)-.067;
  float seven=min(box(p-vec2(.32,-.41),vec2(.252,.084)),
    box(vec2(p.x-.3+p.y*.41,p.y-.04),vec2(.091,.453)));
  return min(zero,seven);
}
vec3 environment(vec2 p,vec2 q,float t,float ph,float aa){
  float thrust=uPose.z;
  float run=.56*t-.96*sin(t*.392699-.74)-.75+1.85*uHit.w;
  vec2 road=rot(.477)*p;
  road.x-=run;
  float v=road.y;
  float edge=abs(v)-.295;
  float aggregate=field(road*vec2(210.,410.));
  float rubber=field(road*vec2(2.,187.)+ph);
  vec3 c=mix(uC1,uC2,.72+.15*rubber+.18*aggregate);
  c*=1.-.26*stroke(abs(v)-.175,.038+.015*rubber,.018);
  c*=.93+.09*field(road*14.);
  vec2 bay=vec2(period(road.x+.13,1.97),v);
  float frame=stroke(box(bay,vec2(.37,.21)),.003,aa);
  c=mix(c,uC5,.89*frame*s(-.26,-.25,-bay.x));
  float id=number07((bay-vec2(-.51,-.066))/.146);
  c=mix(c,uC5,fill(id,aa/.146)*.92);
  float grid=fill(abs(bay.x-.72)-.053,aa);
  c=mix(c,uC5,grid*(.2+.65*mod(floor(v*38.)+floor(road.x*38.),2.)));
  c=mix(c,uC5,stroke(edge+.018,.004,aa));
  c=mix(c,uBg,s(-aa,aa,edge));
  float kerb=step(.49,fract(road.x*5.-edge*5.));
  c=mix(c,mix(uC1,uC5,kerb),stroke(edge-.028,.027,aa));
  c*=1.-.38*stroke(period(edge,.196),.001,aa);
  float arrow=stroke(period(road.x-abs(edge-.153)*.75,.068),.012,aa);
  c=mix(c,uC1,arrow*stroke(edge-.153,.038,aa)*step(.64,fract((road.x-abs(edge-.153)*.75+.034)/1.7)));
  float spill=smoke(road*vec2(4.,17.));
  float chips=s(.50,.75,.49*spill+.24*aggregate+.27*rubber);
  float flood=exp(-4.3*abs(period(road.x+.34*v-.1,1.63)));
  c=mix(c,uC1,chips*.93);
  c*=.14+.88*flood+.19*aggregate;
  c+=uBg*exp(-abs(edge+.041)*63.)*(.35+.65*spill);
  c+=uC4*exp(-abs(v-.13)*28.)*spill*.24;
  float gantry=period(road.x-.73+v*.23,2.77);
  c*=1.-.34*stroke(gantry,.103,.015)-.2*stroke(gantry-.16,.015,.008);

  // The hover gap and exhaust increase together on launch.
  vec2 shadePos=q-vec2(.024,.043+thrust*.035);
  float shadow=0.;
  for(int i=0;i<6;i++){
    float a=6.2831853*float(i)/6.;
    shadow+=texture2D(uShip,(shadePos+.007*vec2(cos(a),sin(a)))*vec2(1.,-1.)/max(.001,uPlacement.z)+.5).a;
  }
  c*=1.-.105*shadow*step(.001,uPlacement.z);
  for(int i=0;i<2;i++){
    vec2 d=q-engine(i==0?1.:-1.);
    vec2 dir=normalize(uBasis.xy+vec2(.0001,0.));
    vec2 jet=vec2(dot(d,dir),dot(d,vec2(-dir.y,dir.x)));
    float heat=exp(-abs(jet.y)*74.-abs(jet.x)*(13.-8.*thrust))*s(-.01,.01,jet.x);
    c+=mix(uC4,uC5,.38)*heat*thrust*uEngines.z;
    float core=exp(-abs(jet.y)*180.-abs(jet.x)*4.5)*s(.0,.025,jet.x);
    c+=uTouch.w*uEngines.z*(uC5*core*2.7+uC4*heat*1.6);
    float afterburn=max(uFlow.w-uTouch.w,0.);
    c+=uEngines.z*(uC4*lamp(d)*(uFlow.z*1.6)+uC5*core*afterburn*4.);
    c+=uEngines.z*(uC4*heat*uSound.x+uC5*core*(uSound.w*1.5+uSound.z*.6));
  }
  vec4 ship=body(q);
  ship.rgb*=1.22-.61*stroke(gantry+.048,.103,.009);
  ship.rgb+=ship.a*uBg*exp(-abs(v+.144)*57.)*.53;
  return over(c,ship);
}`);

  // A camera moves between two cities. Building coordinates are sheared
  // towards the vanishing point; the nearest faces pass in front of the ring.
  scene(36,`
vec3 district(vec3 c,vec2 p,float t,float ph,float aa,float layer,float inverted){
  float k=layer;
  float size=.072+k*.059;
  float view=1.+.45*abs(p.y);
  float x=p.x/view+(.011+.012*k)*t+ph+inverted*2.;
  x+=uTouch.z*clamp(uTouch.x,-.75,.75)*(.045+.085*k);
  float cell=floor(x/size);
  float h=hash(vec2(cell,layer+inverted*4.));
  float l=fract(x/size);
  float w=.56+h*.37;
  float height=.129+.055*k+.16*h-.13*abs(p.x);
  float y=p.y-height;
  float face=l/w;
  // A different depth and height for each block. Cool reflected sky
  // silhouettes the far district and windows are recessed on the dark side.
  float span=size*w;
  float mid=y/span;
  vec2 projected=vec2((face-.5)*5.92,mid*(4.45+h*2.35)-10.1);
  projected.y=siteBase(projected.y);
  projected.x*=mix(-1.,1.,step(.48,h));
  float mask=s(.01,.038,min(l,1.-l));
  vec4 facade=site(projected)*mask;
  float grey=dot(facade.rgb,vec3(.39,.46,.15));
  float fog=.32-.125*k+.17*exp(-abs(p.y)*7.);
  vec3 wall=mix(uC1,uC3,fog+.41*grey)*facade.a;
  wall+=vec3(.18,.29,.43)*grey*(.86+.25*k);
  float floorY=(y+.09*abs(face-.7)*span)*72.;
  vec2 cellUV=vec2(face*9.,floorY);
  vec2 pane=abs(fract(cellUV)-.5);
  float lit=step(.89,hash(floor(cellUV)+vec2(cell*11.,inverted+layer*7.)));
  float win=fill(max(pane.x-.34,pane.y-.19),min(.32,aa*74.));
  wall+=uC5*win*lit*step(.037,y)*(.21+.138*k)*facade.a;
  float meter=mix(uSound.x,uSound.z,fract(cell*.313+layer*.23));
  float floors=s(.0,.012,y)*s(.0,.018,.25*meter-y);
  wall+=mix(uC3,uC5,lit)*win*floors*facade.a*(.46+.33*uSound.y);
  float wake=0.;
  for(int i=0;i<3;i++){
    vec4 hit=impactAt(i);
    if(hit.w<=0.)break;
    float front=abs(p.x*(1.-2.*inverted)-(rot(-.065)*hit.xy).x)-hit.z*.84;
    wake+=hit.w*exp(-abs(front)*8.);
  }
  wake=min(1.,wake+uFlow.z*exp(-abs(p.x-(1.-2.*inverted)*uTouch.x)*11.));
  wall+=wake*facade.a*(uC3*.57+uC5*win*step(.037,y)*2.8);
  wall+=uC4*facade.r*.32*step(.72,h);
  return c*(1.-facade.a)+wall;
}
vec3 tower(vec3 c,vec2 p,float x,float height,float dir,float aa){
  vec2 b=vec2((p.x-x)*dir-.155*p.y,p.y-height);
  // Keep the roofline in focus even on tall displays.
  vec2 model=vec2(b.x-.166,b.y)/.059;
  model.y-=10.1;
  model.y=siteBase(model.y);
  vec4 towerBody=site(model);
  float reflection=field(b*vec2(105.,7.));
  float fall=exp(-max(0.,b.y)*4.7);
  float skyline=exp(-max(0.,b.y)*25.);
  towerBody.rgb*=vec3(.62,.79,1.)*(.46+.47*fall+.29*reflection);
  towerBody.rgb+=uC3*towerBody.a*(skyline*.23+.036);
  float strip=abs(model.x+1.055);
  towerBody.rgb+=uC4*towerBody.a*exp(-strip*1.35)*(.29+.27*reflection);
  c=compositeSite(c,towerBody);
  vec2 roofLight=vec2(model.x,b.y/.059-10.1)-sitePoint(vec3(-1.95,12.9,-1.19));
  c+=uC4*exp(-length(roofLight)*3.2);
  return c;
}
vec3 environment(vec2 p,vec2 q,float t,float ph,float aa){
  float a=t*.392699;
  float arrival=s(-.85,.57,cos(a));
  arrival=mix(arrival,s(-.35,.2,uTouch.y),uTouch.z);
  vec2 v=rot(-.065)*p;
  vec3 c=mix(uBg,uC3,s(-.35,.27,v.y+.12*field(v*vec2(2.,9.)+ph)));
  float cloud=smoke(v*vec2(3.,7.)+vec2(.042*t,ph));
  c=uBg+uC3*exp(-abs(v.y+.023+.14*(cloud-.5))*6.)*(.42+.86*cloud);
  c+=uC5*exp(-abs(v.y+.03)*14.)*.42*cloud;
  vec2 up=vec2(-v.x,-v.y-.53*(1.-arrival)-.092);
  for(int i=0;i<3;i++){
    c=district(c,v,t,ph,aa,float(i),0.);
    c=district(c,up,t,ph,aa,float(i),1.);
  }
  vec4 ship=body(q);
  ship.rgb*=vec3(1.,1.06,1.15);
  c+=uC4*.53*exp(-abs(length(q)-.238)*27.)*arrival;
  c=over(c,ship);
  float drift=.115*sin(a);
  drift-=uTouch.z*clamp(uTouch.x,-.75,.75)*.26;
  c=tower(c,v,-.485+drift,-.065,-1.,aa);
  c=tower(c,up,-.57-drift,.038,-1.,aa);
  c=tower(c,v,.41+.06*cos(a),.118,1.,aa);
  return c;
}`);

  // A drydock lifts both crust sections off the untouched orbital spine.
  scene(37,`
vec3 environment(vec2 p,vec2 q,float t,float ph,float aa){
  float open=uPose.z;
  float k=uPose.w;
  vec2 centre=2.3*k*uBasis.xy;
  vec2 b=q-centre;
  float falloff=length(b*vec2(.72,1.));
  vec2 v=b*vec2(3.,5.)+vec2(ph,t*.067);
  float f=smoke(v+1.4*smoke(v*.75));
  vec3 c=mix(uBg,uC3,(.24+.92*open)*exp(-4.6*falloff)*(.3+1.35*f));
  c+=uC4*exp(-19.*abs(b.y)-3.4*abs(b.x))*open*f;
  c+=mix(uC3,uC5,.2)*exp(-9.*falloff)*uFlow.z;
  c+=mix(uC3,uC4,uSound.z)*exp(-10.*abs(b.y)-3.4*abs(b.x))*(.36*uSound.y+.48*uSound.w);
  c*=.59+.55*s(.26,.65,f);
  float strut=abs(period(b.x+.28,.62));
  c*=1.-.75*stroke(strut,.035,.01)*s(.23,.41,abs(b.x));
  float halo=length(b)-(.19+.13*open);
  c=mix(c,uC5,.29*stroke(halo,.0007,aa));
  float width=(.08+.02*uCurve);
  for(int i=0;i<2;i++){
    float side=i==0?-1.:1.;
    float x=b.x-side*width;
    float cable=min(abs(x),abs(x-.012*side));
    c=mix(c,uC1,.76*stroke(cable,.001,aa));
    float stop=abs(b.y)-k*(1.71+open);
    float lug=fill(box(vec2(x,stop),vec2(.009,.026)),aa);
    c=mix(c,uC1,lug);
    c=mix(c,uC4,stroke(stop,.003,aa)*lug);
    float chain=stroke(period(b.y+t*.029*side,.028),.004,aa);
    c=mix(c,uC1,chain*stroke(x,.0024,aa));
  }
  vec2 dust=vec2(b.x*104.,b.y*43.-t*.71);
  float rnd=hash(floor(dust)+ph);
  vec2 mote=fract(dust)-.5+.72*(vec2(hash(floor(dust)+5.),hash(floor(dust)+17.))-.5);
  float spark=fill(length(mote)-.095,.046)*step(.87,rnd);
  c+=uC5*spark*open*exp(-2.*falloff)*1.8;
  // Ballistic sparks. Each angular sector carries one fragment with
  // its own speed and launch radius. The fan originates at the shell.
  if(uTouch.w>0.){
    float age=uHit.z;
    vec2 plume=b-vec2(0.,.26*age*age);
    float r=length(plume);
    float sector=atan(plume.y,plume.x+.00001)*168./TAU;
    float id=floor(sector);
    float speed=.22+.94*hash(vec2(id,ph));
    float tip=.11+.059*hash(vec2(id,4.))+age*speed;
    float side=(fract(sector)-.5)*r*TAU/168.;
    float tail=length(vec2(side,(r-tip)*.075));
    float trail=fill(tail-.0011,aa)*step(.34,hash(vec2(id,7.)));
    c+=mix(uC3,uC5,speed*.73)*trail*max(uFlow.w,uTouch.w)*1.72;
  }
  vec4 ship=body(q);
  c=over(c,ship);
  float lineDist=abs(dot(b,normalize(vec2(-uBasis.y,uBasis.x)+vec2(.0,.001))));
  c+=uC3*open*exp(-lineDist*55.-9.*abs(b.x))*.54;
  return c;
}`);

  // Smooth union of squared sphere heights. Its analytic derivative stays
  // continuous even at the thin bridge where two beads start separating.
  scene(38,`
uniform vec4 uDrops[6],uDropShape[6];
vec3 mercury(vec2 q,float t,float aa,vec3 c,vec4 ship){
  float a=.392699*t;
  float k=max(.001,uPose.w*8.95);
  vec2 pt=q/k;
  float pulse=.5+.5*cos(a);
  float r=.196+.033*pulse+.035*uSound.x;
  float height=r*r-dot(pt,pt);
  vec2 slope=pt;
  float front=0.;
  for(int i=0;i<6;i++){
    vec2 x=pt-uDrops[i].xy;
    float radius=uDropShape[i].x;
    float sphere=radius*radius-dot(x,x);
    float h=sat(.5+.5*(sphere-height)/.021);
    slope=mix(slope,x,h);
    front=mix(front,uDropShape[i].z,h);
    height=mix(height,sphere,h)+.021*h*(1.-h);
    vec2 satellite=pt-uDrops[i].zw;
    float small=uDropShape[i].y;
    float drop=small*small-dot(satellite,satellite);
    if(drop>height){height=drop;slope=satellite;front=1.;}
  }
  float d=-height/max(.002,2.*length(slope));
  vec3 n=normalize(vec3(slope,sqrt(max(.000001,height))));
  vec3 refl=reflect(vec3(0.,0.,-1.),n);
  float strip=refl.y+.32*refl.x+.064*sin(4.*refl.x+a)+.21*pt.x;
  float spec=stroke(strip+.45,.092,.032)*s(-.88,-.73,refl.z);
  vec3 oil=mix(uC1,uC2,.19+.57*s(-.15,.85,refl.y));
  oil=mix(oil,uC3,.7*s(.68,.92,strip));
  oil+=uC3*.54*stroke(strip+.69,.018,.02);
  oil=mix(oil,uC5,spec);
  oil+=uC4*stroke(strip-.38,.049,.036)*s(-.5,.51,refl.x);
  oil+=uC3*.4*stroke(refl.x+.85,.026,.043);
  oil+=uC5*pow(1.-n.z,3.)*.46;
  float mask=fill(k*d,aa);
  float cover=s(.32,.44,front);
  c=mix(c,oil,mask);
  c=over(c,ship);
  return mix(c,oil,mask*cover);
}
vec3 environment(vec2 p,vec2 q,float t,float ph,float aa){
  vec2 v=rot(-.26)*p;
  float mist=smoke(v*vec2(4.,3.)+vec2(.07*t,ph));
  float plume=smoke(v*vec2(3.,11.)+vec2(.03*t,ph)+mist*2.);
  float light=exp(-5.*abs(v.y+.06-.11*(mist-.5))-1.61*abs(v.x));
  vec3 c=uBg+mix(uC2,uC4,s(.11,.83,plume))*light;
  c+=uC3*light*light*mist*.8;
  vec4 ship=body(q);
  return mercury(q,t,aa,c,ship);
}`);
  // Wind across the ice shelf. The snow reverses while the flags keep
  // streaming downwind. Thin foreground poles establish a human scale.
  scene(39,`
float flakes(vec2 p,float t,float depth,float aa){
  float fall=.59*sin(.392699*t+.5);
  vec2 st=(p+vec2(.079*t,fall)*depth)*vec2(69.,49.)/depth;
  vec2 cell=floor(st);
  float seed=hash(cell);
  vec2 uv=fract(st)-.5+vec2(seed-.5,hash(cell+7.)-.5)*.49;
  uv.x-=uv.y*.43*cos(.392699*t);
  float d=length(uv*vec2(1.,.84-.38*abs(cos(.392699*t+.5))));
  return fill(d-.013-.064*seed*seed,aa*52./depth)*step(.87,seed)*(.45+.55*hash(cell+8.));
}
vec3 environment(vec2 p,vec2 q,float t,float ph,float aa){
  float a=t*.392699;
  float gust=.5+.5*cos(a+.5);
  gust+=(1.-gust)*uSound.x*.67;
  float cloud=fbm(vec2(p.x*1.6+t*.023,p.y*5.7)+ph);
  vec3 c=mix(uBg,uC3,s(-.35,.27,p.y+.32*cloud));
  float gale=smoke(vec2(p.x*3.+t*.046,p.y*11.)+cloud*2.);
  c+=uC5*(.1+.86*gale)*exp(-abs(p.y+.063+.16*(cloud-.5))*6.);
  vec4 ship=body(q);
  ship.rgb=mix(ship.rgb*vec3(.64,.86,.93),uC2*ship.a,.24);
  c=over(c,ship);
  c=mix(c,uC5,.61*s(-.19,.24,p.y+.22*(cloud-.34)));
  for(int i=0;i<3;i++){
    float k=float(i);
    vec2 u=vec2(2.4*p.x+ph+k*8.+.046*sin(a)*(k+1.),13.5*k);
    float ridge=fbm(u)+.097*(fbm(18.*u)-.5);
    float y=p.y+.36*ridge+.19*abs(p.x-.11)-.256-.091*k;
    vec2 facet=vec2(u.x*4.+p.y*(k-1.)*7.,13.*p.y+u.y);
    float cut=fbm(facet+.41*field(facet*2.9));
    float sun=s(.28,.64,cut);
    vec3 stone=mix(uC2,uC1,.36*k);
    stone=mix(stone,uC3,sun*.32+.12*ridge);
    stone=mix(stone,uC5,.47*s(.44,.53,cut-2.85*y+.065*ridge));
    float fog=.32-.16*k+.24*s(-.01,.16,y+.052*cloud);
    c=mix(c,mix(stone,uC5,sat(fog)),s(-aa,aa,y));
  }
  float snow=p.y-.298-.05*sin(3.9*p.x+.6)+.012*field(p*14.);
  vec3 drift=mix(uC3,uC2,s(.01,.17,snow+.038*cloud));
  float wind=field(vec2(p.x*5.+t*.08,(p.y-.07*p.x)*157.));
  drift+=uC5*.24*wind*wind*exp(-10.*abs(snow));
  c=mix(c,drift,s(-aa,aa,snow));
  vec2 b=p-vec2(-.261+.023*sin(a),.324);
  // Snow carries the contact shadows from the baked 3D footprint.
  // Local lights scatter on the surface, then in the passing snow.
  vec2 station=b/.014;
  vec4 base=site(station);
  vec2 vapor=station-sitePoint(vec3(-3.35,4.94,-.85));
  float downwind=-vapor.x;
  float vaporHeight=-vapor.y-.51*sqrt(max(0.,downwind));
  float plume=field(vapor*vec2(.91,2.)+vec2(t*1.52,ph));
  float trail=exp(-abs(vaporHeight+.34*(plume-.5))/(.14+.24*abs(downwind)));
  c=mix(c,uC5,.48*plume*trail*s(-.26,.05,downwind)*(1.-s(.3,4.8,downwind)));
  vec2 steps=station-sitePoint(vec3(1.46,0.,3.92));
  float pool=exp(-length(steps*vec2(.65,2.7)));
  float spread=max(0.,steps.y);
  float spill=exp(-spread*1.63)*s(-.12,.15,steps.y)
      *(1.-s(.61+.96*spread,1.12+spread,abs(steps.x+2.67*spread)));
  float rescue=exp(-length((station-vec2(-3.12,.62))*vec2(.54,4.)));
  vec3 heat=mix(uC4,uC5,.15);
  float light=(.81*pool+.57*rescue+.56*spill)*(.65+.44*wind);
  c+=mix(uC4,vec3(1.,.51,.12),.47)*light;
  c=compositeSite(c,base);
  float crust=field(station*vec2(1.7,5.1)+ph);
  float lip=station.y-.27+.15*crust+.11*field(station*5.);
  float bank=s(-.06,.08,lip)*exp(-.10*abs(station.x))*exp(-1.6*abs(lip));
  c=mix(c,drift+heat*light+uC5*.084*crust,bank*.79);
  vec2 door=station-sitePoint(vec3(1.46,3.10,3.185));
  float shaft=s(-.09,.12,door.y)*(1.-s(2.86,3.68,door.y))
      *exp(-abs(door.x+.28*door.y)/(1.+.4*max(0.,door.y)));
  c+=vec3(1.,.46,.079)*(shaft*.16+exp(-length(door*vec2(1.,2.2)))*.62);
  for(int j=0;j<2;j++){
    vec2 win=station-sitePoint(vec3(-2.64+float(j)*1.96,2.31,2.045));
    c+=vec3(1.,.29,.033)*.54*exp(-length(win*vec2(1.18,1.63)));
  }
  vec2 top=station-sitePoint(vec3(5.52,7.77,.35));
  vec2 f=top-vec2(0.,.42);
  float wave=f.x*2.7+t*4.4+uFlow.x*1.7;
  float flap=f.y+.155*sin(wave)*f.x-.11*f.x;
  float edge=max(max(f.x,-f.x-2.37+.11*sin(9.*flap)),abs(flap-.33)-.36-.04*f.x);
  float cloth=fill(edge,aa/.014);
  vec3 dye=mix(uC4,uC1,.31+.22*sin(wave+1.)+.087*cos(2.*wave+flap)+.11*flap);
  dye*=.73+.33*field(f*vec2(57.,24.));
  dye=mix(dye,uC5,.48*stroke(f.x+.33,.059,aa/.014));
  c=mix(c,dye,cloth);
  c+=uC4*(exp(-length(top)*2.1)+.61*exp(-length(top*vec2(.57,5.))))*(.83+.28*sin(t*3.));
  float veil=fbm(vec2(p.x*2.+t*.15,p.y*16.)+ph);
  float cover=gust*.44*s(.35,.8,veil)*s(.045,.4,p.y);
  c=mix(c,uC5,cover*(1.-.45*base.a));
  vec2 windDir=p-uTouch.xy;
  float eddy=uTouch.z*exp(-11.*dot(windDir,windDir));
  vec2 swirl=vec2(-windDir.y,windDir.x)*eddy;
  float blast=0.;
  for(int i=0;i<3;i++){
    vec4 hit=impactAt(i);
    if(hit.w<=0.)break;
    blast+=hit.w*exp(-abs(p.x-hit.x)*3.1);
  }
  blast=min(blast,1.35);
  vec2 gustUV=swirl*(1.+uFlow.z)-.13*eddy*uFlow.xy+vec2(.1,.32)*blast;
  c+=uC5*veil*(.18*eddy+.28*blast);
  c+=uC5*veil*(uSound.y*.083+uSound.w*.095);
  c=mix(c,uC5,(.26+.54*gust)*flakes(p+.63*gustUV,t,1.,aa));
  c=mix(c,uC5,(.79+.2*uSound.z)*flakes(p+gustUV,t,2.4,aa));
  return c;
}`);

  // Exploded view in a cobalt drawing office. Ejector lines are projected
  // from the same vanes as the rig, and retract when the tool closes.
  scene(40,`
uniform vec4 uVanes;
float segment(vec2 v,vec2 a,vec2 b){
  vec2 l=b-a;
  return length(v-a-l*sat(dot(v-a,l)/max(dot(l,l),.000001)));
}
vec3 environment(vec2 p,vec2 q,float t,float ph,float aa){
  float open=uPose.z;
  float arcLight=smoke(p*vec2(5.,3.)+vec2(ph,.09*t));
  vec3 c=mix(uBg,uC1,s(.21,.6,length(p)))+uC2*exp(-4.6*length(q))*arcLight;
  c+=uC2*.26*exp(-abs(length(q)-.38)*31.)*arcLight;
  float paper=field(p*202.);
  c+=vec3(.014*paper);
  vec2 marks=abs(mod(p+.05,.1)-.05);
  float graph=stroke(min(marks.x,marks.y),.0005,aa);
  c=mix(c,uC3,.16*graph*arcLight);
  float ring=abs(length(q)-(.53-.54*uHit.z));
  c+=uC4*uTouch.w*(.87*stroke(ring,.0014,aa)+.31*exp(-ring*62.));
  float dial=abs(length(q)-.36);
  float arcFill=step(atan(q.x,-q.y+.00001)+3.141593,uFlow.z*TAU);
  c+=uC4*arcFill*stroke(dial,.003,aa)*step(.001,uFlow.z);
  float trace=length(q)-.382-.021*uSound.y;
  c+=uC3*exp(-abs(trace)*103.)*(.44*uSound.y+.5*uSound.w);
  float r=length(q);
  float radius=uPose.w*5.85;
  float angle=atan(q.y,q.x+.00001);
  float arc=stroke(r-radius,.0009,aa)*step(.43,fract(angle*18.46197));
  float axisLength=length(uBasis.xy);
  vec2 dir=uBasis.xy/max(axisLength,.0001);
  float axis=stroke(dot(q,vec2(-dir.y,dir.x)),.0006,aa)*s(.05,.2,axisLength);
  c=mix(c,uC5,.6*max(arc,axis*step(.38,fract(dot(q,dir)*56.)))*step(.001,uPlacement.z));
  // Projected Y, blade count and radial extension from the active model.
  vec2 axisY=uVanes.xy;
  for(int i=0;i<12;i++){
    if(float(i)>=uVanes.z)break;
    float f=float(i);
    float a=TAU*f/uVanes.z+.18+t*.19;
    vec2 ray=cos(a)*axisY+sin(a)*uBasis.zw;
    float release=smoothstep(.15*mod(f,3.),.67+.15*mod(f,3.),open);
    vec2 end=uPose.w*(ray*(uVanes.w+1.66+release*1.62)+uBasis.xy*(mod(f,2.)-.5)*1.95*release);
    float guide=segment(q,uPose.w*ray,end);
    float tick=min(box(q-end,vec2(.009,.001)),box(q-end,vec2(.001,.009)));
    c=mix(c,uC3,.85*release*stroke(guide,.0008,aa));
    c+=uC4*lamp(q-end)*(release+uSound.z);
    c=mix(c,uC5,release*fill(tick,aa));
  }
  vec4 ship=body(q);
  vec4 shadow=body(q-vec2(.007,.012));
  c=mix(c,uC1,shadow.a*.62);
  float y=dot(ship.rgb,vec3(.2126,.7152,.0722));
  float ink=s(.14,.37,y);
  vec3 blue=mix(uC1,uC3,.28+ink*.72);
  blue=mix(blue,uC5,s(.36,.6,y));
  blue=mix(blue,uC4,s(.12,.22,ship.r-ship.b));
  ship.rgb=mix(ship.rgb,blue*ship.a,.78*open);
  return over(c,ship);
}`);

  // Low visibility approach. Reflections stretch towards the camera along
  // the wet runway. Both jets are locked to their moving nacelles.
  scene(41,`
float rain(vec2 p,float t,float k,float aa){
  vec2 grid=vec2((p.x+.27*p.y)*106.,p.y*6.-t*(3.+k))/k;
  float id=hash(floor(grid));
  vec2 f=fract(grid)-vec2(.14+.72*id,.5);
  return step(.77,id)*fill(abs(f.x)-.025,aa*64./k)*exp(-17.*abs(f.y));
}
vec3 environment(vec2 p,vec2 q,float t,float ph,float aa){
  float h=.119;
  float y=p.y-h;
  float fog=fbm(vec2(p.x*3.+t*.05,p.y*4.)+ph);
  vec3 c=mix(uBg,uC2,s(-.49,.18,p.y+.28*(fog-.5)));
  c+=uC3*exp(-abs(y)*8.)*(.25+.51*fog);
  c*=.53+.65*smoke(p*vec2(3.,5.)+fog*2.+t*.027);
  float wet=s(-aa,aa,y);
  float wave=field(vec2(p.x*31.,p.y*527.+t*3.))-.5;
  float ripple=field(vec2(p.x*9.,p.y*156.-t*1.37))-.5;
  vec2 floorUV=vec2(p.x+.042*wet*(wave+ripple),y);
  float depth=.079+max(0.,y);
  float lane=abs(floorUV.x)/depth;
  vec3 tar=mix(uC1,uC2,(.21+.24*wave+.31*ripple)*exp(-y*3.));
  tar+=uC3*.29*exp(-abs(y)*52.);
  float tracks=stroke(lane-1.42,.022,.021)*(1.-s(.23,.41,y));
  tar=mix(tar,uC3,tracks*.51);
  float fade=exp(-abs(y)*2.5);
  float beam=exp(-abs(lane-1.76)*6.);
  tar+=uC4*beam*fade*(.31+.3*wave+.36*ripple);
  c=mix(c,tar,wet);
  for(int i=0;i<2;i++){
    float side=i==0?-1.:1.;
    float verge=mix(.412,.485,s(1.,1.45,uRes.x/uRes.y));
    vec2 b=p-vec2(side*verge,h);
    vec2 local=vec2(b.x*side,b.y)/.0157;
    vec4 gantry=site(local);
    vec2 light=(local-sitePoint(vec3(0.,10.06,.81)))*.0157;
    float ray=light.x+(.56+.21*sin(.45*t))*(-light.y);
    vec2 aim=(uTouch.xy-p)*vec2(side,1.)+light;
    float target=clamp(-aim.x/max(.18,-aim.y),-.8,3.);
    ray=mix(ray,light.x-target*light.y,uTouch.z);
    float beamWidth=(.017+.154*abs(light.y))*(1.-.7*uFlow.z);
    float mistBeam=exp(-abs(ray)/beamWidth)*s(-.02,.08,-light.y)*fog;
    c+=uC3*.79*mistBeam;
    c+=uC5*(uTouch.z*.23+.48*uTouch.w+.44*uFlow.z)*mistBeam;
    c+=uC3*mistBeam*uSound.y*.52;
    vec4 mirror=site(vec2(local.x+1.93*wave+.8*ripple,-local.y));
    c=mix(c,mirror.rgb*.47,wet*mirror.a*fade*.75);
    c+=uC5*wet*exp(-abs(b.x+.019*ripple)*77.-abs(y)*8.)*(.20+.13*wave);
    c*=1.-.65*exp(-length(local*vec2(.32,1.9)));
    c=compositeSite(c,gantry);
    c+=uC5*(lamp(light)*1.13+.34*exp(-abs(light.y)*382.-abs(light.x)*31.));
    c+=uC3*.41*exp(-length(light)*24.);
    for(int j=0;j<7;j++){
      float z=1./(1.-.117*float(j));
      vec2 d=p-vec2(side*.141*z,h+.08*(z-1.));
      c+=uC4*lamp(d/z)*.88;
      float chase=uTouch.w*exp(-abs(float(j)-uHit.z*6.)*1.7);
      c+=uC5*chase*(lamp(d/z)*2.6+wet*exp(-abs(d.x)*95.-abs(d.y)*12.));
    }
  }
  vec2 reflection=q+vec2(.041*wave+.066*ripple,-2.*max(y,0.)+.028*wave);
  vec4 ghost=body(reflection);
  c=mix(c,ghost.rgb*.44,ghost.a*wet*.52*fade);
  vec4 ship=body(q);
  c=over(c,ship);
  for(int i=0;i<2;i++){
    vec2 d=q-engine(i==0?1.:-1.);
    float power=(.76+.05*sin(12.*t)+.19*(1.-uPose.z))*uEngines.z;
    power*=1.+.39*uSound.x+.33*uSound.w;
    float bloom=exp(-length(d)*21.);
    float streak=exp(-abs(d.y)*365.-abs(d.x)*8.);
    c+=(uC4*bloom*1.63+uC5*(streak*.67+lamp(d)*1.55))*power;
    float reflected=exp(-abs(d.x+.051*ripple+.03*wave)/(.021+.1*max(y,0.)));
    c+=wet*power*uC4*reflected*(.75+.42*wave+.62*ripple)*fade;
  }
  c+=uC3*(.27*rain(p,t,1.,aa)+.22*rain(p,t,2.,aa));
  return c;
}`);

  // A diagnostic phosphor plate. The film is exposed through a dot screen.
  scene(42,`
vec3 environment(vec2 p,vec2 q,float t,float ph,float aa){
  float exposure=uPose.z;
  float level=(exposure-.5)*.62+p.y-q.y;
  vec3 c=mix(uBg,uC2,.49*exp(-3.7*length(p)));
  vec2 film=p*vec2(7.,23.);
  float residue=smoke(film+field(p*12.));
  c+=uC4*residue*residue*exp(-abs(p.y-level)*7.)*.43;
  vec2 raster=gl_FragCoord.xy/max(1.,floor(min(uRes.x,uRes.y)/690.));
  float dotScreen=fill(length(fract(raster/3.)-.5)-.27,.13);
  float grain=hash(floor(raster));
  vec2 gauge=p;
  gauge.x=abs(gauge.x)-.449;
  float index=floor((gauge.y+.005)*100.);
  float wide=step(.49,fract(index*.1+.5))*step(.49,fract(-index*.1+.5));
  float bar=stroke(period(gauge.y,.01),.00065,aa);
  float ruler=bar*stroke(gauge.x,.005+.009*wide,aa)*step(abs(gauge.y),.345);
  c=mix(c,uC3,ruler);
  float cursor=fill(box(gauge-vec2(.0,level),vec2(.023,.004)),aa);
  c=mix(c,uC4,cursor);
  vec4 ship=body(q);
  float lum=dot(ship.rgb,vec3(.21,.72,.07));
  float threshold=s(.22,.74,lum+.31*(grain-.5));
  float phosphor=.35*lum+.33*threshold+.54*dotScreen*lum;
  vec3 plate=mix(uC4*phosphor,uC5,s(.71,.95,lum));
  ship.rgb=mix(ship.rgb,plate*ship.a,.71);
  c=over(c,ship);
  float slit=abs(p.y-level);
  c+=uC4*(.46*stroke(slit,.00073,aa)+.087*exp(-56.*slit))*step(abs(p.x),.43);
  c+=uC4*.028*dotScreen*exp(-abs(p.y-level)*4.);
  float flash=max(uFlow.w,uTouch.w)*exp(-slit*14.);
  flash+=(.26*uSound.x+.22*uSound.w+.16*uSound.z)*exp(-slit*22.);
  c+=flash*(uC4*(.13+.56*dotScreen)+uC5*.6*ship.a);
  float marker=abs(p.x-uTouch.x);
  c+=uC5*uFlow.z*(stroke(marker,.00064,aa)*exp(-slit*4.)+.4*exp(-24.*length(vec2(marker,slit))));
  if(uFlow.z>0.){
    vec2 delta=p-uTouch.xy;
    float r=length(delta);
    float angle=atan(delta.y,delta.x+.00001);
    float ticks=step(.68,fract(angle*15.2788745))*stroke(r-.098,.0035,aa);
    c+=uC4*uFlow.z*(.81*stroke(r-.089,.00091,aa)+.57*ticks);
  }
  return c;
}`);
  return sources;
})();
