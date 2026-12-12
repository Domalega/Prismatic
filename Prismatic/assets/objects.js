"use strict";

// Three studio studies. The signed distances are in model space. Material
// numbers follow each surface, so labels travel with the moulded shells.
const studioObjects = `
uniform vec3 uOrbit;
float model;
float shell(vec3 p,vec3 halfSize,float r){
 vec3 d=abs(p)-halfSize+r;
 return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-r;
}
float disc3(vec3 p,float radius,float height,float r){
 vec2 d=vec2(length(p.xy)-radius,abs(p.z)-height)+r;
 return length(max(d,0.))+min(max(d.x,d.y),0.)-r;
}
vec2 nearest(vec2 a,float d,float m){return d<a.x?vec2(d,m):a;}
vec2 objectSDF(vec3 p){
 vec2 hit;
 vec3 q;
 if(model<21.5){
  // Lens carrier, elastomer seal, control wheel, glass and shutter key.
  hit=vec2(shell(p,vec3(.283,.279,.088),.058),2.);
  hit=nearest(hit,shell(p+vec3(0,0,.063),vec3(.285,.281,.038),.031),1.);
  hit=nearest(hit,shell(p+vec3(0,0,.102),vec3(.281,.277,.046),.04),3.);
  q=p-vec3(-.018,.012,.09);
  hit=nearest(hit,disc3(q,.211,.024,.009),1.);
  hit=nearest(hit,disc3(q-vec3(0,0,.042),.189,.048,.009),3.);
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
  hit=nearest(hit,disc3(q,.169,.028,.019),1.);
  hit=nearest(hit,disc3(q-vec3(0,0,.029),.149,.018,.01),3.);
  hit=nearest(hit,disc3(q-vec3(0,0,.047),.129,.006,.004),1.);
  vec3 rib=q-vec3(0,0,.055);
  rib.y-=clamp(floor(rib.y/.017+.5),-7.,7.)*.017;
  hit=nearest(hit,max(shell(rib,vec3(.13,.0045,.01),.003),length(q.xy)-.126),3.);
  hit=nearest(hit,shell(p-vec3(0,-.172,.108),vec3(.142,.075,.011),.01),1.);
  hit=nearest(hit,shell(p-vec3(-.074,-.173,.12),vec3(.045,.047,.015),.012),4.);
  hit=nearest(hit,shell(p-vec3(.19,-.145,0),vec3(.016,.052,.045),.009),3.);
 }
 return hit;
}
vec3 objectSpace(vec3 p,float t){
 p.xy=rot(-uOrbit.z+(model<21.5?-.29:model<22.5?.24:-.36)+.047*sin(t*.4))*p.xy;
 p.yz=rot(-uOrbit.y+.36+.09*sin(t*.34)+(uCurve-.5)*1.6)*p.yz;
 p.xz=rot(-uOrbit.x+.43+.12*sin(t*.31)+.75*(uWidth-.5))*p.xz;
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
 vec2 q=(vec2(screen.x,-screen.y)-center)/size-vec2(0.,.012*sin(t*.56+model));
 vec2 shadow=(q-vec2(.072,-.364))/vec2(.34,.056);
 background*=1.-.41*exp(-dot(shadow,shadow))-.16*exp(-6.*dot(q,q));
 if(dot(q,q)>.25)return background;
 float beat=t+phase;
 vec3 eye=objectSpace(vec3(q,.61),beat);
 vec3 ray=objectSpace(vec3(0.,0.,-1.),beat);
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
   stepD+=clamp(h,.004,.047);
 }
 float key=max(0.,dot(n,L))*vis;
 float fill=max(0.,dot(n,F));
 vec3 pigment=hit.y<1.5?uC1:hit.y<2.5?uC2:hit.y<3.5?uC3:hit.y<4.5?uC4:uC5;
 vec2 uv=p.xy;
 float rough=hit.y==1.?.55:hit.y==3.?.31:.37;
 if(model<21.5){
   vec2 v=uv-vec2(-.018,.012);
   float r=length(v);
   float a=atan(v.y,v.x);
   if(hit.y==3. && p.z>.119){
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
     float iris=s(.031,.035,r)*(1.-s(.086,.098,r));
     float blades=.5+.5*cos(9.*a+59.*r);
     pigment=vec3(.024,.031,.047)+iris*mix(vec3(.052,.09,.13),vec3(.14,.28,.31),blades);
     pigment+=vec3(.22,.08,.28)*exp(-abs(r-.094)*330.);
     rough=.085;
   }
 }else if(model<22.5){
   if(hit.y==4. && p.z>.075){
     if(abs(uv.x-.229)<.04 && abs(uv.y+.172)<.014)pigment*=.68+.26*cos(p.x*402.);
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
     float a=atan(v.y,v.x)+sign(p.x)*t*.16;
     pigment*=.67+.26*cos(a*16.)+.07*sin(length(v)*1700.);
   }
   if(hit.y==2. && p.z>.103){
     vec2 v=vec2(abs(p.x)-.156,p.y-.026);
     if(cos(6.*atan(v.y,v.x)+sign(p.x)*t)>.66)pigment=uC1;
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
   if(hit.y==3. && p.z>.148)pigment*=.76+.24*sin(p.y*370.);
 }
 // Wide key softbox, narrow strip source on the rim, clearcoat and bounce.
 float gloss=pow(max(0.,dot(n,H)),2./(rough*rough))*vis;
 float strip=pow(max(0.,dot(ref,F)),28.);
 float bright=pow(max(0.,dot(ref,L)),128.);
 // Recessed service plate and fasteners on the reverse face.
 if(p.z<-.082 && n.z<-.88){
   vec2 panel=vec2(model>22.5?.113:.186,.147);
   float outer=rectMask(uv,panel);
   float inner=rectMask(uv,panel-.003);
   pigment*=1.-.7*(outer-inner)-.15*inner;
   pigment=fastener(pigment,abs(uv)-(panel-.017));
   vec2 slot=vec2(uv.x,mod(uv.y+.005,.012)-.006);
   if(abs(uv.y)<.055)pigment*=1.-.8*rectMask(slot,vec2(.073,.0026));
   pigment=mix(pigment,uC5*.8,fieldLabel(vec2(-uv.x-.025,uv.y+.09)));
 }
 if(hit.y==2. && p.z<.055 && p.z>-.08){
   float seam=abs(p.z+.004);
   pigment*=1.-.68*(1.-s(.0007,.0025,seam));
   pigment+=vec3(.12)*(1.-s(.0,.002,abs(seam-.003)));
 }
 vec3 rgb=pigment*(.47+.58*key+.18*fill)*(.37+.63*ao);
 rgb+=uC5*(gloss*(.29-.24*rough)+strip*.31+.17*edge+bright*.15)*ao;
 rgb+=uBg*.053*ao;
 if(hit.y==6.||hit.y==7.){
   vec3 tangent=objectSpace(vec3(.825,.565,0.),beat);
   float panel=dot(ref,tangent);
   float band=1.-s(.06,.099,abs(panel+.1));
   rgb+=vec3(.54,.69,.97)*(.33*band+.8*bright)*s(.48,.75,dot(ref,L));
 }
 if(hit.y==6.){
   vec2 glass=rot(.36)*(uv-vec2(-.018,.012))+.036*vec2(sin(beat*.41),cos(beat*.37));
   float box=rectMask(glass-vec2(-.043,.044),vec2(.033,.008));
   float sliver=exp(-abs(length(glass-vec2(.049,.006))-.096)*630.);
   rgb+=vec3(.74,.87,1.)*(.44*box+.27*sliver+.18*exp(-48.*length(glass+.05)));
   rgb+=vec3(.36,.15,.96)*exp(-160.*length(glass-vec2(.04,-.032)));
 }
 if(hit.y==7.)rgb+=vec3(.27,.29,.45)*(.5+.5*cos(p.x*18.+beat*.6))*s(-.091,.18,p.y);
 if(hit.y==5.)rgb=uC4*1.2;
 return rgb;
}
vec3 studioObject(vec2 screen,float phase,float t,float aspect){
 vec3 bg=uBg*(1.07-.31*length(screen+vec2(.36,.37)));
 if(uLayout<26.5){
   model=uLayout;
   return renderPart(screen,vec2(.064*s(1.,1.7,aspect),.022),1.,phase,t,bg);
 }
 // Independent turntables on a common studio set. Far to near compositing.
 float k=mix(.72,1.,s(1.,1.66,aspect));
 screen/=k;
 vec2 card=rot(.22)*screen;
 float stripe=1.-s(.133,.135,abs(card.y+.04));
 bg=mix(bg,uC4,stripe*.86);
 float orbitLine=abs(length(screen*vec2(.74,1.))-.387);
 bg*=.99-.46*(1.-s(.0001,.0013,orbitLine));
 for(int i=0;i<3;i++){
   model=22.+float(i);
   if(i==2)model=21.;
   vec2 center=i==0?vec2(-.317,-.137):i==1?vec2(.407,-.041):vec2(-.005,.148);
   float size=i==0?.79:i==1?.86:.82;
   bg=renderPart(screen,center,size,phase+float(i),t,bg);
 }
 return bg;
}
`;
