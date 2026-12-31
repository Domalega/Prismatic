"use strict";

// Shared by the mesh and distance-field passes. Coordinates for texture
// follow the part, while the two studio panels stay fixed in view space.
const wearGLSL = `
uniform float uDirt;
float resinHash(vec3 v){
 v=fract(v*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float resinNoise(vec3 p){
 vec3 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 vec2 a=mix(vec2(resinHash(i),resinHash(i+vec3(0,0,1))),
            vec2(resinHash(i+vec3(1,0,0)),resinHash(i+vec3(1,0,1))),f.x);
 vec2 b=mix(vec2(resinHash(i+vec3(0,1,0)),resinHash(i+vec3(0,1,1))),
            vec2(resinHash(i+vec3(1,1,0)),resinHash(i+1.)),f.x);
 vec2 v=mix(a,b,f.y);
 return mix(v.x,v.y,f.z)-.5;
}
// All frequencies use rest-space coordinates. The threshold grows the
// deposits out from cavities instead of blending in a uniform brown tint.
vec3 filteredWear(vec3 rgb,vec3 p,float cavity,float light,float metal,float pixel){
 if(uDirt<=0.)return rgb;
 float a=uDirt;
 float cloud=resinNoise(p*9.);
 vec3 v=p+vec3(.014,.008,-.012)*cloud;
 float fine=1.-smoothstep(.42,1.45,pixel*528.);
 float flecks=resinNoise(v*173.)*(1.-smoothstep(.52,1.52,pixel*173.));
 float pits=resinNoise(p*528.)*fine;
 float flow=resinNoise(v*vec3(127.,7.,111.))*(1.-smoothstep(.5,1.5,pixel*127.));
 float soilPatch=cloud*.34+resinNoise(v*28.)*.32+resinNoise(v*64.)*.21;
 float soil=soilPatch+.14*flow+.21*flecks+.16*pits+.19*cavity;
 float threshold=.36-.44*a;
 float film=smoothstep(threshold-.23,threshold+.09,soil);
 float crust=smoothstep(threshold+.032,threshold+.087,soil);
 float oxide=smoothstep(threshold-.003,threshold+.078,soil+.13*flow)-crust*.8;
 vec3 scratch=vec3(dot(p.xy,vec2(.86,.51)),dot(p.xy,vec2(-.51,.86)),p.z);
 float cut=smoothstep(.285,.42,resinNoise(scratch*vec3(21.,635.,94.))+.16*flecks)*fine;
 float chip=smoothstep(.26,.39,pits+.32*flecks+.37*soilPatch);
 float energy=smoothstep(0.,.31,a);
 vec3 base=rgb*(1.-(.31+.14*a)*film);
 vec3 deposit=mix(vec3(.185,.089,.045),vec3(.053,.046,.039),crust);
 deposit*=(.45+.84*light)*(.86+.55*flecks+.31*pits);
 base=mix(base,deposit,clamp(.65*oxide+.85*crust,0.,.94));
 float abrasion=clamp((chip*.74+cut)*(.2+film)*a,0.,1.);
 vec3 under=mix(vec3(.25,.23,.19),vec3(.66,.69,.71),metal);
 return mix(rgb,mix(base,under*(.44+light),abrasion),energy);
}
vec3 weathered(vec3 rgb,vec3 p,float cavity,float light,float metal){
 return filteredWear(rgb,p,cavity,light,metal,0.);
}
`;
const plasticGLSL = wearGLSL + `
uniform vec2 uPlastic;
uniform float uMetal;
// Brushed aluminium. The tangent follows the part in view coordinates.
// The broad band runs across the grain and the narrow glints follow it.
vec3 brushedAlloy(vec3 n,vec3 p,vec3 tangent,float grainCoord,float lightOffset){
 vec3 d=normalize(reflect(vec3(0.,0.,-1.),n)+.65*p);
 float brushing=resinNoise(vec3(grainCoord*445.,0.,1.));
 float horizon=d.y+.21*d.x+.035*brushing;
 float sky=smoothstep(-.19,.18,horizon);
 float env=.18+.49*sky+.21*smoothstep(-.44,.44,-horizon);
 env-=.23*exp(-abs(horizon+.11)*12.);
 float strip=abs(d.x+.56-.32*lightOffset);
 env+=.68*(1.-smoothstep(.064,.13,strip))*smoothstep(-.45,.29,d.z);
 env+=.46*exp(-20.*abs(d.x-.75));
 float a=dot(tangent,normalize(vec3(-.68+lightOffset,.82,1.56)));
 float streak=exp(-19.*a*a);
 float rim=pow(1.-clamp(n.z,0.,1.),4.);
 vec3 metal=vec3(.86,.91,.98)*env+vec3(1.,.96,.89)*(.48*streak+.14*rim);
 return clamp(metal*(1.+brushing*.19),.04,1.);
}
vec3 plasticLight(vec3 body, vec3 point, vec3 normalView, vec3 positionView,
                  float polish, float occlusion, float lightOffset){
 float gloss=clamp(polish+(uPlastic.x-.6)*.92,.025,1.);
 float matte=1.-gloss;
 float grain=resinNoise(point*405.)+.38*resinNoise(point*115.);
 float tooth=grain*uPlastic.y;
 vec3 n=normalize(normalView+vec3(tooth,-tooth*.76,0.)*(.018+.043*matte));
 vec3 r=reflect(vec3(0.,0.,-1.),n);
 // Finite light cards introduce falloff even across the flat faces.
 vec3 d=normalize(r+positionView*.63);
 float grazing=pow(1.-clamp(n.z,0.,1.),4.);
 float blur=.014+.23*matte*matte;
 vec2 card=abs(vec2(d.x+.61-.42*lightOffset,d.y-.25))-vec2(.085,.56);
 float panel=(1.-smoothstep(-blur,blur,max(card.x,card.y)))*smoothstep(-.24,.24,d.z);
 float canopy=exp(-6.*dot(d-vec3(-.25,.78,.54),d-vec3(-.25,.78,.54)));
 float strip=1.-smoothstep(.012,.025+blur,abs(d.x-.81+.07*d.y));
 strip*=smoothstep(-.63,.02,d.y)*smoothstep(-.86,-.25,d.z);
 float band=exp(-abs(d.y-.62)*5.)*smoothstep(-.44,.36,d.z);
 float env=.024+.046*max(0.,d.y)+.11*band;
 vec3 spec=vec3(.9,.95,1.)*(env+.45*strip+.36*canopy)+vec3(1.,.98,.94)*.56*panel;
 spec*=mix(.16,1.,gloss)*(.82+.5*grazing);
 spec+=vec3(.62,.72,.92)*grazing*(.26+.26*gloss);
 body*=1.+tooth*(.055+.064*matte);
 // Compress highlights gently so white plastic keeps its bevels.
 vec3 sum=body+spec*occlusion;
 vec3 over=max(sum-.83,0.);
 return min(sum,vec3(.83))+.17*(1.-exp(-over/.17));
}
`;

// Three studio studies. The signed distances are in model space. Material
// numbers follow each surface, so labels travel with the moulded shells.
const objectGeometry = plasticGLSL + `
uniform vec3 uOrbit;
uniform vec2 uMotion;
uniform int uSamples,uObjects;
float spread, wave;
float annulus(vec3 p,float radius,float halfDepth){
 vec2 v=vec2(length(p.xy)-radius,p.z);
 return length(vec2(v.x,max(0.,abs(v.y)-halfDepth)))-.004;
}
float shell(vec3 p,vec3 halfSize,float r){
 vec3 d=abs(p)-halfSize+r;
 return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-r;
}
float disc3(vec3 p,float radius,float height,float r){
 vec2 d=vec2(length(p.xy)-radius,abs(p.z)-height)+r;
 return length(max(d,0.))+min(max(d.x,d.y),0.)-r;
}
vec2 nearest(vec2 a,float d,float m){return d<a.x?vec2(d,m):a;}
vec2 hatchSize(){return vec2(model>22.5?.113:.186,.147);}
float rearPlane(){return model<21.5?-.148:model<22.5?-.104:-.170;}
vec3 hatchPoint(vec3 p){
 p.z-=rearPlane()-.004-.122*spread;
 p.y+=.028*spread;
 return p;
}
vec2 objectSDF(vec3 p){
 vec2 hit;
 vec3 q;
 if(model<21.5){
  // Lens carrier, elastomer seal, control wheel, glass and shutter key.
  hit=vec2(shell(p,vec3(.283,.279,.088),.058),2.);
  hit=nearest(hit,shell(p+vec3(0,0,.063),vec3(.285,.281,.038),.031),1.);
  hit=nearest(hit,shell(p+vec3(0,0,.102),vec3(.281,.277,.046),.04),3.);
  q=p-vec3(-.018,.012,.09);
  if(spread>0.){
    hit=nearest(hit,disc3(q,.196,.012,.004),3.);
    hit=nearest(hit,annulus(q-vec3(0,0,.026+.064*spread),.172,.006),4.);
    hit=nearest(hit,annulus(q-vec3(0,0,.036+.12*spread),.155,.008),1.);
    q.z-=.18*spread;
  }
  hit=nearest(hit,disc3(q,.211,.024,.009),1.);
  hit=nearest(hit,disc3(q-vec3(0,0,.042),.189,.048,.009),3.);
  if(spread>0.){
    hit=nearest(hit,annulus(q-vec3(0,0,.091+.04*spread),.176,.003),4.);
    q.z-=.085*spread;
  }
  hit=nearest(hit,disc3(q-vec3(0,0,.091),.158,.006,.003),1.);
  hit=nearest(hit,disc3(q-vec3(0,0,.097),.138,.008,.004),3.);
  hit=nearest(hit,max(length(q-vec3(0,0,-.074))-.21,-q.z),6.);
  hit=nearest(hit,disc3(p-vec3(.194,.198,.087),.019,.008,.004),5.);
  hit=nearest(hit,shell(p-vec3(.134,.279,.0),vec3(.071,.018,.036),.012),1.);
 }else if(model<22.5){
  // Two bobbins in a translucent violet inspection window.
  hit=vec2(shell(p,vec3(.359,.232,.068),.035),2.);
  hit=nearest(hit,shell(p+vec3(0,0,.053),vec3(.36,.233,.021),.018),1.);
  hit=nearest(hit,shell(p+vec3(0,0,.077),vec3(.356,.228,.027),.023),3.);
  q=p-vec3(0,.026,.067);
  hit=nearest(hit,shell(q,vec3(.317,.144,.012),.011),1.);
  hit=nearest(hit,shell(q-vec3(0,0,.014),vec3(.311,.138,.011),.009),7.);
  q.x=abs(q.x)-.156;
  if(spread>0.){
    hit=nearest(hit,disc3(q-vec3(0,0,.031),.09,.009,.005),1.);
    hit=nearest(hit,annulus(q-vec3(0,0,.04+.055*spread),.076,.004),4.);
    hit=nearest(hit,disc3(q-vec3(0,0,.03+.065*spread),.018,.067*spread,.002),3.);
    q.z-=spread*.243;
    hit=nearest(hit,disc3(q,.108,.024,.006),1.);
    hit=nearest(hit,disc3(q+vec3(0,0,.023),.117,.005,.003),3.);
    hit=nearest(hit,annulus(q-vec3(0,0,.022),.106,.004),4.);
  }
  hit=nearest(hit,disc3(q-vec3(0,0,.025),.092,.007,.004),3.);
  hit=nearest(hit,disc3(q-vec3(0,0,.032),.054,.009,.005),1.);
  hit=nearest(hit,disc3(q-vec3(0,0,.042),.041,.008,.004),2.);
  hit=nearest(hit,disc3(q-vec3(0,0,.05),.023,.004,.002),1.);
  hit=nearest(hit,shell(p-vec3(.227,-.172,.067),vec3(.079,.029,.012),.008),4.);
  hit=nearest(hit,shell(p-vec3(-.224,.232,-.014),vec3(.079,.015,.04),.01),1.);
 }else{
  // Acoustic probe, overmoulded collar and suspended ribbed diaphragm.
  hit=vec2(shell(p,vec3(.194,.334,.109),.083),2.);
  hit=nearest(hit,shell(p+vec3(0,0,.049),vec3(.197,.334,.06),.058),1.);
  hit=nearest(hit,shell(p+vec3(0,0,.105),vec3(.19,.328,.065),.061),3.);
  q=p-vec3(0,.107,.101);
  if(spread>0.){
    hit=nearest(hit,disc3(q,.161,.018,.006),1.);
    hit=nearest(hit,annulus(q-vec3(0,0,.022+.047*spread),.15,.007),2.);
    hit=nearest(hit,annulus(q-vec3(0,0,.024+.102*spread),.135,.006),4.);
    q.z-=spread*(.17+.022*sin(wave*3.));
  }
  hit=nearest(hit,disc3(q,.169,.028,.019),1.);
  hit=nearest(hit,disc3(q-vec3(0,0,.029),.149,.018,.01),3.);
  hit=nearest(hit,disc3(q-vec3(0,0,.047),.129,.006,.004),1.);
  vec3 rib=q-vec3(0,0,.055);
  float row=clamp(floor(rib.y/.017+.5),-7.,7.);
  rib.y-=row*.017;
  rib.z-=spread*(.077+.039*sin(q.y*32.+wave*2.));
  hit=nearest(hit,max(shell(rib,vec3(.13,.0045,.01),.003),length(q.xy)-.126)/(1.+spread),3.);
  hit=nearest(hit,shell(p-vec3(0,-.172,.108),vec3(.142,.075,.011),.01),1.);
  hit=nearest(hit,shell(p-vec3(-.074,-.173,.12),vec3(.045,.047,.015),.012),4.);
  hit=nearest(hit,shell(p-vec3(.19,-.145,0),vec3(.016,.052,.045),.009),3.);
 }
 // Bound this entire assembly before evaluating the vent and screw details.
 vec2 panel=hatchSize();
 vec3 rear=p-vec3(0.,0.,rearPlane());
 float bound=shell(rear+vec3(0.,.014*spread,.062*spread),vec3(panel+.01,.038+.065*spread),.008);
 if(bound < hit.x){
   float pocket=shell(rear,vec3(panel+.005,.022),.013);
   if(-pocket>hit.x)hit=vec2(-pocket,1.);
   hit=nearest(hit,shell(rear-vec3(0,0,.022),vec3(panel-.009,.005),.004),1.);
   vec3 lid=hatchPoint(p);
   float cover=shell(lid,vec3(panel,.011),.009);
   vec3 slot=lid;
   slot.y-=clamp(floor(lid.y/.014+.5),-3.,3.)*.014;
   cover=max(cover,-shell(slot,vec3(.069,.0036,.018),.0027));
   cover=max(cover,-disc3(lid+vec3(0.,panel.y,.0),.021,.028,.004));
   vec3 screw=vec3(abs(lid.xy)-(panel-.019),lid.z+.011);
   cover=max(cover,-disc3(screw,.012,.004,.002));
   hit=nearest(hit,cover,8.);
   hit=nearest(hit,disc3(screw,.009,.005,.0015),9.);
   hit=nearest(hit,shell(rear-vec3(0,.086,.016),vec3(.047,.006,.003),.002),4.);
 }
 return hit;
}
vec3 objectSpace(vec3 p,float t){
 p.xy=rot(-uOrbit.z+(model<21.5?-.29:model<22.5?.24:-.36)+.047*sin(t*.4))*p.xy;
 p.yz=rot(-uOrbit.y+.36+.09*sin(t*.34)+(uCurve-.5)*1.6)*p.yz;
 p.xz=rot(-uOrbit.x+.43+.52*spread+.12*sin(t*.31)+.75*(uWidth-.5))*p.xz;
 return p;
}
vec3 objNormal(vec3 p){
 vec2 a=vec2(.0006,-.0006);
 return normalize(a.xyy*objectSDF(p+a.xyy).x+a.yyx*objectSDF(p+a.yyx).x+
   a.yxy*objectSDF(p+a.yxy).x+a.xxx*objectSDF(p+a.xxx).x);
}
float rectMask(vec2 p,vec2 size){
 vec2 d=abs(p)-size;
 return 1.-s(-.00065,.00065,max(d.x,d.y));
}
float fieldLabel(vec2 p){
 float bars=rectMask(p,vec2(.048,.011))*step(.42,hash(vec2(floor(p.x*590.),3.)));
 float rules=rectMask(p-vec2(.082,.007),vec2(.028,.003))+rectMask(p-vec2(.073,-.005),vec2(.019,.002));
 return min(1.,bars+rules);
}
// Moulded seams, countersunk fasteners and surface printing.
vec3 fastener(vec3 color,vec2 v){
 float r=length(v);
 float rim=s(.008,.010,r)-s(.010,.012,r);
 vec3 steel=vec3(.29,.30,.34)+.17*dot(v,vec2(-62.,46.));
 steel*=1.-.84*rectMask(rot(.73)*v,vec2(.006,.0016));
 return mix(color,steel,1.-s(.007,.009,r))*(1.-.75*rim);
}
vec3 renderPart(vec2 screen,vec2 center,float size,float phase,float t,vec3 background){
 wave=uMotion.y;
 spread=uMotion.x;
 if(uLayout==27.)spread*=.64+.36*cos(wave*2.+(model-21.)*2.0944);
 size*=1.-.134*spread;
 vec2 q=(vec2(screen.x,-screen.y)-center)/size-vec2(0.,.012*sin(t*.56+model));
 #ifndef STUDY
 vec2 shadow=(q-vec2(.072,-.364))/vec2(.34,.056);
 background*=1.-.41*exp(-dot(shadow,shadow))-.16*exp(-6.*dot(q,q));
 if(spread>0. && uLayout!=27.){
   float radius=length(q);
   float angle=atan(q.y,q.x);
   float pulse=fract(radius*9.-wave*3./6.283185);
   float line=abs(radius-.458);
   float ticks=abs(fract(angle*15.2789)-.5);
   float scale=(1.-s(.002,.016,line))*(1.-s(.04,.13,ticks));
   float scan=pow(max(0.,cos(angle-wave)),16.);
   vec3 tint=model<21.5?uC2:uC4;
   if(model>22.5)tint=uC2;
   background=mix(background,tint,spread*(.7*scale+.8*(1.-s(0.,.002,abs(radius-.432)))))+
     tint*spread*(scan*.28*exp(-40.*line)+.16*exp(-48.*abs(pulse-.5))*exp(-5.*radius));
 }
 #endif
 if(dot(q,q)>.31)return background;
 float beat=t+phase;
 vec3 eye=objectSpace(vec3(q,.61),beat);
 vec3 ray=objectSpace(vec3(0.,0.,-1.),beat);
 // Reject rays outside the whole assembly, including deployed front
 // hardware and the rear hatch. Keep the original march origin and
 // every subpixel sample for rays that can intersect the object.
 vec2 halfXY=model<21.5?vec2(.29,.302):model<22.5?vec2(.365,.252):vec2(.211,.339);
 float front=model<21.5?.233+.265*spread:model<22.5?.126+.243*spread:.172+.31*spread;
 float back=rearPlane()-.026-.122*spread;
 vec3 invDir=mix(vec3(-1.),vec3(1.),step(vec3(0.),ray))/max(abs(ray),vec3(.000001));
 vec3 lo=(vec3(-halfXY,back)-eye)*invDir,hi=(vec3(halfXY,front)-eye)*invDir;
 vec3 entry=min(lo,hi),exitPoint=max(lo,hi);
 if(max(max(entry.x,entry.y),entry.z)>min(min(exitPoint.x,exitPoint.y),exitPoint.z))return background;
 vec3 p=eye;
 vec2 hit=vec2(.0);
 float travel=0.;
 for(int i=0;i<78;i++){
   hit=objectSDF(p);
   if(hit.x<.00021 || travel>1.16)break;
   travel+=hit.x;
   p=eye+ray*travel;
 }
 if(hit.x>.0009||travel>1.16)return background;
 vec3 n=objNormal(p);
 vec3 L=objectSpace(normalize(vec3(-.58,.85,.82)),beat);
 vec3 F=objectSpace(normalize(vec3(.86,.34,-.16)),beat);
 vec3 H=normalize(L-ray);
 vec3 ref=reflect(ray,n);
 float edge=pow(1.-clamp(dot(n,-ray),0.,1.),4.);
 float ao=clamp(.53*objectSDF(p+n*.018).x/.018+.47*objectSDF(p+n*.062).x/.062,.16,1.);
 float vis=1.,stepD=.004;
 for(int i=0;i<10;i++){
   float h=objectSDF(p+.001*n+stepD*L).x;
   vis=min(vis,clamp(7.*h/stepD,0.,1.));
   if(vis==0.)break;
   stepD+=clamp(h,.004,.047);
 }
 float key=max(0.,dot(n,L))*vis;
 float fill=max(0.,dot(n,F));
 vec3 pigment=hit.y<1.5?uC1:hit.y<2.5?uC2:hit.y<3.5?uC3:hit.y<4.5?uC4:uC5;
 vec2 uv=p.xy;
 float alloy=0.;
 vec3 tangentLocal=vec3(1.,0.,0.);
 float lathe=p.y;
 float rough=hit.y==1.?.55:hit.y==3.?.31:.37;
 if(model<21.5){
   vec2 v=uv-vec2(-.018,.012);
   float r=length(v);
   float a=atan(v.y,v.x)+spread*2.4;
   if(hit.y==3. && p.z>.119){
     if(r>.147){
       tangentLocal=vec3(-sin(a),cos(a),0.);
       lathe=r+p.z;
       alloy=.8;
     }
     if(r>.18){
       float groove=sin(164.*a);
       pigment*=.81+.17*groove;
       rough+=.1*groove;
     }
     if(p.z>.177 && r>.164 && r<.18){
       float mark=abs(fract(a*13.369)-.5);
       pigment=mix(pigment,uC5*.77,1.-s(.034,.12,mark));
     }
     if(r<.147)pigment*=.68+.21*cos(r*1200.);
   }
   if(hit.y==2. && p.z>.08){
     pigment=fastener(pigment,vec2(abs(uv.x)-.227,uv.y-.222));
     vec2 grip=vec2(uv.x+.234,uv.y+.042);
     if(abs(grip.x)<.009 && abs(grip.y)<.109)
       pigment*=.71+.27*sin(grip.y*498.);
     pigment*=1.-.34*(1.-s(.001,.002,abs(uv.y+.212)))*s(.133,.198,uv.x);
     pigment=mix(pigment,uC1,fieldLabel(uv-vec2(-.142,-.232)));
     vec2 crossP=uv-vec2(.195,-.201);
     if(min(rectMask(crossP,vec2(.021,.004))+rectMask(crossP,vec2(.004,.021)),1.)>.5)pigment=uC5;
   }
   if(hit.y==6.){
     float iris=s(.031+.024*spread,.035+.024*spread,r)*(1.-s(.086,.098,r));
     float blades=.5+.5*cos(9.*a+59.*r);
     pigment=vec3(.024,.031,.047)+iris*mix(vec3(.052,.09,.13),vec3(.14,.28,.31),blades);
     pigment+=vec3(.22,.08,.28)*exp(-abs(r-.094)*330.);
     rough=.085;
   }
 }else if(model<22.5){
   if(hit.y==4. && p.z>.075){
     if(abs(uv.x-.229)<.04 && abs(uv.y+.172)<.014)pigment*=.68+.26*cos(p.x*402.);
   }
   vec2 hub=vec2(abs(p.x)-.156,p.y-.026);
   float hubRadius=length(hub);
   float feed=t*.16+spread*8.;
   #ifdef STUDY
   feed+=uHit.w*7.;
   #endif
   if(p.z>.09 && hubRadius<.055 && hit.y!=7.){
     tangentLocal=vec3(normalize(vec2(-hub.y,hub.x*sign(p.x))+vec2(.00001)),0.);
     lathe=hubRadius+p.z;
     alloy=hit.y==1.?.55:.98;
   }
   if(hit.y==7.){
     vec2 v=vec2(abs(p.x)-.156,p.y-.026);
     float wire=sin(230.*v.y+sin(v.x*61.))*.3;
     pigment=mix(uC3,uC1,.47+.14*wire+.19*s(.09,.13,length(v)));
     pigment+=.28*uC3*step(.91,sin(119.*p.x))*step(.064,abs(v.y));
     rough=.13;
   }
   if(hit.y==3. && p.z>.089){
     vec2 v=vec2(abs(p.x)-.156,p.y-.026);
     float a=atan(v.y,v.x)+sign(p.x)*feed;
     pigment*=.67+.26*cos(a*16.)+.07*sin(length(v)*1700.);
   }
   if(hit.y==2. && p.z>.103){
     vec2 v=vec2(abs(p.x)-.156,p.y-.026);
     if(cos(6.*atan(v.y,v.x)+sign(p.x)*(6.*feed+.04*t))>.66)pigment=uC1;
   }
   if(hit.y==2. && p.z>.061 && p.z<.076){
     pigment=fastener(pigment,abs(uv)-vec2(.319,.19));
     float hatch=rectMask(uv-vec2(-.037,-.174),vec2(.038,.018));
     pigment*=1.-hatch*(.19+.13*cos(uv.x*547.));
     pigment=mix(pigment,uC1,fieldLabel(uv-vec2(-.232,-.171)));
     if(rectMask(uv-vec2(.207,.197),vec2(.082,.012))>.5 && fract((uv.x+uv.y)*60.)<.48)pigment=uC1;
   }
 }else{
   if(hit.y==1. && p.z>.115 && p.y<-.12){
     vec2 v=uv-vec2(.045,-.17);
     if(abs(v.x)<.064 && abs(v.y)<.012+.022*sin(floor(v.x*96.)*31.+t*2.) && fract(v.x*96.)<.62)pigment=uC2*1.35;
   }
   if(hit.y==2. && p.z>.09){
     pigment=mix(pigment,uC1,fieldLabel(uv-vec2(-.029,-.27)));
     pigment=fastener(pigment,vec2(abs(uv.x)-.117,uv.y+.074));
     if(abs(uv.x)<.062 && abs(uv.y+.075)<.005)pigment*=.18;
   }
   if(hit.y==4. && p.z>.13){
     vec2 v=uv-vec2(-.074,-.173);
     if(abs(length(v)-.018)<.002)pigment=uC1;
   }
   if(hit.y==3. && p.z>.148){
     alloy=.79;
     pigment*=.76+.24*sin(p.y*370.);
     pigment+=uC2*spread*(.35+.32*sin(p.y*32.+wave*2.))*s(.24,.31,p.z);
   }
 }
 // Wide key softbox, narrow strip source on the rim, clearcoat and bounce.
 float gloss=pow(max(0.,dot(n,H)),2./(rough*rough))*vis;
 float strip=pow(max(0.,dot(ref,F)),28.);
 float bright=pow(max(0.,dot(ref,L)),128.);
 if(hit.y==8.){
   vec3 lid=hatchPoint(p);
   pigment=mix(uC3,vec3(.45,.48,.53),.14);
   if(lid.z<-.009) pigment=mix(pigment,uC5*.86,fieldLabel(vec2(-lid.x-.031,lid.y+.093)));
 }
 if(hit.y==9.){
   vec2 screw=abs(hatchPoint(p).xy)-(hatchSize()-.019);
   pigment=vec3(.62,.67,.73)*(1.-.88*rectMask(rot(.68)*screw,vec2(.006,.0016)));
 }
 if(hit.y==2. && p.z<.055 && p.z>-.08){
   float seam=abs(p.z+.004);
   pigment*=1.-.68*(1.-s(.0007,.0025,seam));
   pigment+=vec3(.12)*(1.-s(.0,.002,abs(seam-.003)));
 }
 vec3 rgb=pigment*(.47+.58*key+.18*fill)*(.37+.63*ao);
 rgb+=uC5*(gloss*(.29-.24*rough)+strip*.31+.17*edge+bright*.15)*ao;
 rgb+=uBg*.053*ao;
 if(hit.y<5. || hit.y==8.){
   vec3 right=objectSpace(vec3(1,0,0),beat);
   vec3 up=objectSpace(vec3(0,1,0),beat);
   vec3 viewNormal=vec3(dot(n,right),dot(n,up),dot(n,-ray));
   vec3 viewPoint=vec3(q,dot(p,-ray));
   float finish=hit.y==1.?.10:hit.y==2.?.58:hit.y==3.?.32:.76;
   rgb=plasticLight(rgb,p,viewNormal,viewPoint,finish,ao*(.64+.36*vis),0.);
   if(alloy>0.){
     vec3 tangentView=vec3(dot(tangentLocal,right),dot(tangentLocal,up),dot(tangentLocal,-ray));
     vec3 metal=brushedAlloy(viewNormal,viewPoint,tangentView,lathe,0.);
     float shade=.29+.35*ao+.32*key+.09*fill;
     if(model<21.5){
       shade*=.71+.25*dot(pigment,vec3(.5,1.,.5));
       if(lathe-p.z>.18)shade*=.84+.16*cos(164.*(atan(uv.y-.012,uv.x+.018)+spread*2.4));
     }else if(model<22.5){
       shade*=.45+.53*pigment.g;
     }else shade*=.78+.22*n.z;
     rgb=mix(rgb,metal*shade,alloy*uMetal);
   }
 }
 if(hit.y==6.||hit.y==7.){
   vec3 tangent=objectSpace(vec3(.825,.565,0.),beat);
   float panel=dot(ref,tangent);
   float band=1.-s(.06,.099,abs(panel+.1));
   rgb+=vec3(.54,.69,.97)*(.33*band+.8*bright)*s(.48,.75,dot(ref,L));
 }
 if(hit.y==6.){
   vec2 glass=rot(.36)*(uv-vec2(-.018,.012))+.036*vec2(sin(beat*.41),cos(beat*.37));
   #ifdef STUDY_EYE
   // Project the curved lens centre and the screen-space cursor into the
   // same local basis. Rotation must not reverse the apparent gaze.
   vec3 lens=vec3(-.018,.012,.226+.265*spread);
   vec3 right=objectSpace(vec3(1.,0.,0.),beat),up=objectSpace(vec3(0.,1.,0.),beat);
   vec2 goal=(uTouch.xy*vec2(1.,-1.)-center)/size-vec2(0.,.012*sin(t*.56+model));
   vec2 gaze=goal-vec2(dot(lens,right),dot(lens,up));
   rgb=aperture(rgb,uv-lens.xy,t,(right*gaze.x+up*gaze.y).xy);
   #endif
   float box=rectMask(glass-vec2(-.043,.044),vec2(.033,.008));
   float sliver=exp(-abs(length(glass-vec2(.049,.006))-.096)*630.);
   rgb+=vec3(.74,.87,1.)*(.44*box+.27*sliver+.18*exp(-48.*length(glass+.05)));
   rgb+=vec3(.36,.15,.96)*exp(-160.*length(glass-vec2(.04,-.032)));
 }
 if(hit.y==7.)rgb+=vec3(.27,.29,.45)*(.5+.5*cos(p.x*18.+beat*.6))*s(-.091,.18,p.y);
 if(spread>0. && hit.y==4. && p.z>.09 && (model<22.5||p.y>-.08))rgb+=uC4*spread*.65;
 #ifdef STUDY
 vec2 lightUV=(uTouch.xy-screen)*vec2(1.,-1.);
 vec3 spot=objectSpace(normalize(vec3(lightUV,.17)),beat);
 float cone=1./(1.+43.*dot(lightUV,lightUV));
 float specular=pow(max(0.,dot(n,normalize(spot-ray))),31.);
 rgb+=uTouch.z*cone*ao*mix(uC5,vec3(1.),.43)*(.113*max(0.,dot(n,spot))+.32*specular);
 if(hit.y!=6.){
   float rim=pow(max(0.,1.-abs(dot(n,ray))),2.);
   float keyCut=s(-.21,.19,-q.x-.55*q.y+.057*sin(t*.71));
   vec3 tint=model<21.5?uC4:model<22.5?uC3:uC2;
   rgb*=vec3(.77,.87,1.)*(.22+.82*keyCut);
   rgb+=tint*(rim*.77+.19*max(0.,1.-keyCut)*ao)*.96;
 }
 #endif
 if(hit.y!=6. && hit.y!=7.)
   rgb=weathered(rgb,p,1.-ao*.7-vis*.3,key,alloy);
 if(hit.y==5.)rgb=uC4*1.2;
 return rgb;
}
`;
const studioObjects = "float model;\n" + objectGeometry + `
vec3 studioObject(vec2 screen,float phase,float t,float aspect){
 vec3 bg=uBg*(1.07-.31*length(screen+vec2(.36,.37)));
 bool group=uLayout>26.5;
 if(group){
   float k=mix(.72,1.,s(1.,1.66,aspect));
   screen/=k;
   vec2 card=rot(.22)*screen;
   float stripe=1.-s(.133,.135,abs(card.y+.04));
   bg=mix(bg,uC4,stripe*.86);
   float orbitLine=abs(length(screen*vec2(.74,1.))-.387);
   bg*=.99-.46*(1.-s(.0001,.0013,orbitLine));
 }
 // Single call site for the ray marcher. Keep the loop uniform across
 // pixels, including all four subpixel samples on each turntable.
 for(int i=0;i<3;i++){
   if(i>=uObjects)break;
   model=uLayout;
   vec2 center=vec2(.064*s(1.,1.7,aspect),.022);
   float size=1.;
   if(group){
     model=i==2?21.:22.+float(i);
     center=i==0?vec2(-.317,-.137):i==1?vec2(.407,-.041):vec2(-.005,.148);
     size=i==0?.79:i==1?.86:.82;
   }
   bg=renderPart(screen,center,size,phase+float(i),t,bg);
 }
 return bg;
}
`;
