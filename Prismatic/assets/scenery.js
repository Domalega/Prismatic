"use strict";

const hasScenery=layout=>[13,16,18,31,36,39,41].includes(layout);

// Fixed-camera props. Model coordinates are shared with sitePoint in shaders.js.
// x runs along the facade, y is up, z points out of the airlock.
function sceneryMesh(layout) {
  const vertices=[];
  const iron=0, steel=1, paint=2, enamel=3, ice=4, warm=5, led=6, glass=7, ground=8, alloy=9;
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  const unit=a=>a.map(v=>v/Math.hypot(...a));
  function face(m,...points){
    const n=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
    for(let i=2;i<points.length;i++){
      for(const p of [points[0],points[i-1],points[i]])vertices.push(...p,...n,m);
    }
  }
  function shell(m,a,b){
    face(m,...a.slice().reverse());
    face(m,...b);
    a.forEach((v,i)=>{
      const j=(i+1)%a.length;
      face(m,v,a[j],b[j],b[i]);
    });
  }
  function panel(m,x,y,z,w,h,d,r=0){
    const X=w/2,Y=h/2;
    const c=Math.min(X*.95,Y*.95,r);
    const path=c? [[-X+c,-Y],[X-c,-Y],[X,-Y+c],[X,Y-c],[X-c,Y],[-X+c,Y],[-X,Y-c],[-X,-Y+c]]
                : [[-X,-Y],[X,-Y],[X,Y],[-X,Y]];
    const end=t=>path.map(([u,v])=>[x+u,y+v,z+t]);
    shell(m,end(-d/2),end(d/2));
  }
  function rod(m,a,b,r,sides=7,r2=r){
    const u=unit(sub(b,a)), v=unit(cross(u,Math.abs(u[1])<.9?[0,1,0]:[1,0,0])), w=cross(u,v);
    function end(p,radius){
      return Array.from({length:sides},(_,j)=>{
        const t=j*2*Math.PI/sides;
        return p.map((a,i)=>a+radius*(Math.cos(t)*v[i]+Math.sin(t)*w[i]));
      });
    }
    shell(m,end(a,r),end(b,r2));
  }
  function post(m,x,y,z,h,r,r2=r){rod(m,[x,y,z],[x,y+h,z],r,10,r2);}
  function cable(a,b,sag,r=.022){
    let prev=a;
    for(let j=1;j<=12;j++){
      const t=j/12;
      const next=a.map((v,i)=>v+(b[i]-v)*t-(i===1?4*sag*t*(1-t):0));
      rod(iron,prev,next,r,4);
      prev=next;
    }
  }
  function grille(x,y,z,w,h,n){
    panel(iron,x,y,z,w,h,.12,.08);
    for(let j=0;j<n;j++)
      panel(steel,x,y+h*((j+.5)/n-.5),z+.083,w*.94,h*.37/n,.16);
  }
  function aerial(x,y,z,h){
    post(steel,x,y,z,h*.42,.095,.064);
    post(iron,x,y+h*.42,z,h*.58,.052,.025);
    for(const k of [.1,.4,.7])post(alloy,x,y+h*k,z,.075,.09);
    post(led,x,y+h-.08,z,.15,.068);
  }
  function railing(x,y,z,w,n){
    for(let j=0;j<=n;j++)post(steel,x+w*(j/n-.5),y,z,.74,.032);
    for(const dy of [.34,.74])panel(alloy,x,y+dy,z,w+.06,.046,.046);
  }

  if(layout===39){
    // Sectioned polar habitat on skids. Each pressure rib, glazing strip,
    // snow cap, step and handrail participates in the shadow bake.
    panel(ground,0,-.045,0,34,.08,34);
    for(const x of [-3.6,-1.5,1.3,3.55]){
      panel(iron,x,.14,0,.43,.27,4.7,.1);
      panel(steel,x,.42,0,.29,.62,3.54);
    }
    panel(iron,0,1.93,0,8.52,3.24,3.65,.53);
    panel(paint,0,2.01,0,8.68,3.09,3.69,.55);
    panel(steel,0,3.52,0,7.88,.22,3.86,.075);
    panel(ice,-.29,3.655,-.12,7.73,.125,3.8,.05);
    panel(iron,0,.51,1.89,7.76,.31,.18);
    for(const x of [-3.64,-1.67,.31,2.64,3.65]){
      panel(steel,x,2,1.88,.14,2.98,.23);
      panel(alloy,x-.038,2,2.006,.032,2.84,.016);
      for(const y of [.8,2.96])panel(iron,x,y,2.03,.22,.21,.08);
    }
    for(const x of [-2.64,-.68]){
      panel(iron,x,2.31,1.91,1.74,1.03,.18,.17);
      panel(glass,x,2.31,2.01,1.51,.79,.05,.115);
      for(let j=0;j<3;j++)
        panel(j===0&&x< -2?glass:warm,x+(j-1)*.477,2.31,2.045,.398,.553,.035,.04);
      panel(iron,x,2.44,2.081,1.56,.045,.089);
      panel(steel,x,1.91,2.068,1.63,.085,.19,.035);
      panel(ice,x-.14,1.964,2.08,1.21,.028,.169);
      panel(steel,x,2.92,2.2,1.86,.10,.76);
      panel(ice,x,2.99,2.23,1.87,.072,.77);
      grille(x,1.11,1.93,1.49,.53,4);
    }
    panel(steel,1.46,1.76,2,1.92,2.96,.79,.29);
    panel(iron,1.46,1.75,2.45,1.58,2.64,.18,.21);
    panel(paint,1.46,1.73,2.553,1.27,2.36,.055,.18);
    panel(iron,1.46,1.75,2.59,.055,2.34,.04);
    panel(glass,1.46,2.22,2.61,.86,.54,.04,.12);
    panel(warm,1.46,2.25,2.64,.58,.21,.03,.046);
    for(const x of [1.32,1.60])panel(iron,x,1.44,2.61,.062,.36,.078);
    for(const x of [.78,2.14]){
      for(const y of [1.11,2.61])panel(alloy,x,y,2.59,.171,.09,.13);
    }
    panel(iron,3.14,1.68,1.91,.73,1.51,.19,.081);
    panel(steel,3.14,1.67,2.02,.58,1.23,.06,.073);
    panel(enamel,3.14,1.94,2.068,.43,.19,.035);
    for(let i=0;i<3;i++)panel(iron,3.14,1.26+i*.109,2.08,.43,.049,.043);
    cable([2.92,1.23,1.99],[2.43,.83,2.3],.34,.044);
    panel(steel,1.46,3.23,2.41,2.43,.2,1.58);
    panel(ice,1.46,3.36,2.41,2.46,.092,1.62);
    panel(warm,1.46,3.10,3.185,1.17,.102,.069);
    panel(steel,1.46,.48,2.62,2.03,.19,1.06);
    for(let j=0;j<3;j++){
      panel(iron,1.46,.35-.14*j,3.24+.29*j,1.94,.17,.34);
      panel(ice,1.46,.446-.14*j,3.39+.29*j,1.98,.043,.08);
    }
    for(const x of [.46,2.46]){
      post(alloy,x,.49,2.95,.94,.045);
      post(alloy,x,.08,3.91,.94,.045);
      rod(paint,[x,1.43,2.95],[x,1.02,3.91],.057);
    }
    // Condenser bank, exterior conduits, roof vent, mast and guy wires.
    for(let j=0;j<3;j++){
      const z=1.18-j*1.15;
      panel(steel,4.36,1.87,z,.27,2.18,.98);
      for(let k=0;k<8;k++)panel(iron,4.52,1.1+k*.217,z,.14,.12,.84);
    }
    for(const z of [-1.6,1.68]){
      post(alloy,4.5,.17,z,3.26,.105);
      for(const y of [.53,1.98,3.1])post(iron,4.5,y,z,.139,.149);
    }
    panel(steel,2.24,3.91,-.6,1.99,.64,1.69,.15);
    grille(2.24,3.92,.28,1.6,.45,4);
    panel(ice,2.24,4.27,-.6,2.06,.1,1.76);
    for(let j=0;j<2;j++){
      const x=-3.35+j*.59;
      post(steel,x,3.51,-.85,1.35-j*.4,.195);
      post(iron,x,4.75-j*.4,-.85,.19,.29);
      post(alloy,x,3.67,-.85,.22,.29);
      post(iron,x,4.05-j*.17,-.85,.096,.225);
    }
    aerial(-.92,3.57,-1,2.6);
    panel(iron,-5.24,.79,.25,1.82,1.49,2.46,.19);
    panel(paint,-5.24,.86,.25,1.62,1.18,2.51,.13);
    grille(-5.24,.93,1.56,1.24,.81,5);
    panel(ice,-5.24,1.57,.25,1.84,.14,2.49);
    for(const z of [-.54,-.22,.1])
      rod(steel,[-5.65,1.43,z],[-4.18,2.32,z],.081);
    const x=5.52;
    post(steel,x,0,.35,7.75,.109,.046);
    post(iron,x,.03,.35,1.4,.225);
    post(paint,x,1.4,.35,.55,.172);
    post(led,x,7.72,.35,.16,.098);
    cable([2.68,4.14,-.38],[x,5.63,.35],.62);
    cable([x,5.48,.35],[7.56,0,.97],.09,.028);
    for(const x of [-3.4,3.34])panel(warm,x,.67,2.03,.28,.11,.08);
  }
  if(layout===16 || layout===31 || layout===41){
    const landing=layout===41, slim=layout===31;
    const r=landing ? .63 : slim ? .28 : .54;
    post(iron,0,landing ? 0 : -4,0,landing ? 9.4 : 13.4,1.31*r,r*.46);
    for(let i=0;i<8;i++){
      const y=.18+1.12*i;
      post(steel,0,y,0,.146,r*(1.31-i*.088));
      for(const x of [-1,1]){
        const a=x*r*(1.13-i*.068), b=a-x*r*.07;
        rod(steel,[a,y,.34*r],[b,y+1.12,.34*r],r*.094);
        rod(alloy,[a,y,.34*r],[0,y+1.12,r*.52],r*.059);
      }
    }
    if(landing){
      panel(iron,0,.69,0,3.8,1.38,2.4,.28);
      panel(paint,0,1.19,0,3.61,.26,2.48);
      for(const x of [-1,1]){
        rod(steel,[1.95*x,.21,0],[.4*x,4.56,0],.131);
        rod(iron,[1.95*x,.21,0],[.4*x,1.38,0],.118);
      }
      panel(steel,0,9.21,0,4.34,.27,1.78);
      for(let j=0;j<3;j++){
        const x=1.38*(j-1);
        panel(iron,x,10.06,0,1.32,1.29,1.23,.17);
        panel(alloy,x,10.06,.68,1.23,1.09,.22,.11);
        panel(warm,x,10.06,.81,.94,.72,.084,.085);
        panel(iron,x,10.74,.49,1.42,.156,1.57);
      }
      aerial(-1.9,9.26,-.5,2.21);
    }else{
      const k=slim ? .69 : 1;
      for(let j=0;j<3;j++){
        const y=7.15+j*1.7;
        post(steel,0,y,0,.145,1.24*k);
        if(!slim)railing(0,y,-.55,1.95,4);
      }
      post(iron,0,8.85,0,1.68,.741*k);
      post(paint,0,9.79,0,.17,.81*k);
      post(warm,0,10.09,0,.26,.88*k);
      aerial(-.19,10.47,0,2.08);
      for(const sign of [-1,1]){
        panel(steel,sign*.76*k,9.29,0,.28,1.49,.44);
        rod(iron,[0,8.16,0],[1.11*sign*k,8.91,0],.07);
      }
      cable([-.28,3.18,0],[-k,8.9,0],.93,.038);
      cable([.25,4.46,0],[k,8.9,0],.47,.038);
    }
  }
  if(layout===13){
    // Suspended switching unit.
    panel(iron,0,4.91,0,2.69,10.75,1.69,.33);
    panel(paint,.04,5.49,0,2.49,9.33,1.85,.22);
    for(const x of [-1.33,1.33]){
      post(steel,x,-.18,.69,10.42,.098);
      post(iron,x,-.32,-.54,10.79,.156);
      panel(alloy,x,6.17,.77,.1,4.55,.18);
    }
    for(const y of [.46,1.11,7.88,8.83,10.03])panel(steel,0,y,0,2.83,.24,2.03);
    for(const y of [2.26,6.7])grille(.07,y,1,1.9,1.15,7);
    panel(iron,0,8.31,1,2.42,.76,.17,.075);
    for(let j=0;j<4;j++)panel(j===0?warm:glass,-.79+j*.53,8.31,1.14,.36,.25,.16);
    panel(iron,-.52,4.15,1,.65,1.41,.18);
    panel(warm,-.52,4.46,1.123,.43,.32,.11);
    for(const x of [-.65,.65])post(steel,x,-1.47,.31,1.62,.224);
    post(iron,0,-2.62,0,2.24,.59);
    aerial(.57,10.22,-.23,2.74);
    aerial(-.85,10.22,.21,1.66);
    cable([-1.01,8.13,0],[-1.42,3.26,0],1.2,.065);
  }
  if(layout===18 || layout===36){
    const city=layout===36;
    panel(iron,0,2.25,0,4.68,15.46,3.29);
    for(let j=0;j<4;j++){
      const y=7.91-j*3.97;
      panel(steel,0,y,0,4.76,3.86,3.54);
      for(const side of [-1,1]){
        const x=side*1.38;
        panel(city?enamel:steel,x,y,1.83,1.75,3.79,.33,.10);
        panel(iron,side*2.39,y,0,.17,3.82,2.93);
        for(let l=0;l<6;l++){
          const level=y-1.6+l*.635;
          panel(steel,side*2.48,level,-.18,.19,.48,2.53);
          panel(l===1&&j===0?warm:glass,side*2.59,level,.35,.08,.23,.91);
        }
        panel(iron,x,y+.31,2,.08,2.8,.05);
        if(j===0)grille(x,y+.69,2.09,1.29,1,6);
        for(let l=0;l<4;l++)
          panel(alloy,x-.53+l*.32,y-1.58,2.05,.14,.08,.07);
        panel(iron,side*2.3,y,1.97,.145,3.89,.36);
      }
      panel(iron,0,y,1.89,1.01,3.88,.21);
        panel(paint,0,y,2.11,city ? .91 : .39,3.95,.32);
      if(!city)panel(iron,0,y,2.31,.25,3.93,.11);
      panel(steel,0,y+1.96,0,5.12,.15,4.41);
    }
    panel(iron,0,10.18,0,4.71,.66,3.44);
    panel(paint,0,10.31,1.8,4.63,.43,.22);
    panel(steel,-.65,10.78,0,2.57,.79,2.61,.15);
    grille(-.68,10.83,1.38,1.99,.53,5);
    for(const x of [-1.95,1.45])aerial(x,10.45,-1.19,x<0?2.45:1.75);
    railing(0,10.45,1.49,4.61,8);
    for(const j of [0,1,2])post(iron,.98+j*.37,10.44,.15,.76,.129);
  }
  return new Float32Array(vertices);
}

// Bake visibility once for the current model, rather than tracing a set
// of light paths for every frame of the snowfall. The 4x4 atlas holds
// four soft key samples and twelve hemisphere samples for skylight.
function createScenery(gl,compile,target,limit){
  const axes=`
    vec3 projectLight(vec3 p,vec3 dir){
      vec3 right=normalize(cross(vec3(0.,1.,0.),dir));
      return vec3(dot(p,right),dot(p,cross(dir,right)),-dot(p,dir))/15.;
    }
  `;
  const vertex=compile(gl.VERTEX_SHADER,`
    precision highp float;
    attribute vec3 position,normal;
    attribute float material;
    varying vec3 world,n;
    varying float m;
    uniform vec3 light;
    uniform bool depthOnly;
    ${axes}
    void main(){
      world=position;
      n=normal;
      m=material;
      vec3 p=position-vec3(0.,4.,0.);
      vec3 view=vec3(.5*.987117,.16,.8660254*.987117);
      vec3 clip=projectLight(p,view)*vec3(1.5,1.5,.51);
      gl_Position=vec4(depthOnly?projectLight(p,light):clip,1.);
    }`);
  const pixel=compile(gl.FRAGMENT_SHADER,`
    precision highp float;
    varying vec3 world,n;
    varying float m;
    uniform sampler2D shadowAtlas;
    uniform vec3 directions[16],accent;
    uniform bool depthOnly,polar;
    uniform float texel;
    ${axes}
    float visible(vec3 P, vec3 N, vec3 L, float index){
      vec3 p=projectLight(P-vec3(0.,4.,0.)+N*texel*28.,L)*.5+.5;
      if(any(greaterThan(abs(p.xy-.5),vec2(.497))))return 1.;
      vec2 uv=(vec2(mod(index,4.),floor(index/4.))+p.xy)*.25;
      vec2 d=texture2D(shadowAtlas,uv).rg;
      return smoothstep(-.00042,.00042,d.r+d.g/255.-p.z+.00037);
    }
    float grain(vec3 v){
      v=fract(v*vec3(.1031,.103,.0973));
      v+=dot(v,v.yzx+33.33);
      return fract((v.x+v.y)*v.z);
    }
    void main(){
      if(depthOnly){
        float z=gl_FragCoord.z;
        gl_FragColor=vec4(floor(z*255.)/255.,fract(z*255.),0.,1.);
        return;
      }
      vec3 N=normalize(n);
      vec3 V=vec3(.49356,.16,.85487);
      float sky=0.,sun=0.,spec=0.,shade=0.,occlusion=0.;
      for(int i=0;i<16;i++){
        vec3 L=directions[i];
        float f=max(dot(N,L),0.);
        float v=visible(world,N,L,float(i));
        if(i<4){
          shade+=(1.-v)*.25;
          sun+=f*v*.25;
          spec+=pow(max(0.,dot(N,normalize(L+V))),26.)*v*.25;
        }else{
          sky+=v*f*.16667;
          occlusion+=(1.-v)*.08333;
        }
      }
      float dist=length(world-vec3(1.46,3.04,3.28));
      float flood=polar?smoothstep(2.42,3.36,world.z)*exp(-.51*dist)*max(0.,3.2-world.y):0.;
      float g=grain(floor(world*103.))-.5;
      float streak=grain(floor(world*vec3(39.,.81,31.)))-.5;
      if(m==8.){
        // Premultiplied shadow catcher. Fade to transparent before its
        // physical edge so procedural snow shows through between the skids.
        float edge=1.-smoothstep(6.6,9.45,max(abs(world.x),abs(world.z)));
        float alpha=edge*min(.81,shade*.34+occlusion*.62);
        gl_FragColor=vec4(vec3(.012,.036,.065)*alpha,alpha);
        return;
      }
      vec3 base=m==0.?vec3(.075,.094,.129):
        m==1.?vec3(.25,.312,.37):m==2.?accent:
        m==3.?vec3(.71,.81,.85):m==4.?vec3(.65,.86,.96):
        m==7.?vec3(.033,.077,.102):vec3(.43,.48,.52);
      float edge=pow(max(0.,1.-abs(dot(N,V))),3.);
      vec3 ambient=vec3(.12,.14,.18)+vec3(.24,.38,.54)*sky;
      vec3 col=base*(ambient+vec3(.88,.9,.95)*sun);
      col+=vec3(.49,.74,.92)*(.33*spec+.19*edge)*(.56+sky);
      col*=1.+.139*g+.16*streak;
      col*=1.-.49*occlusion;
      if(polar){
        if(m==2.)col+=accent*vec3(.39,.25,.17)*(1.-.6*occlusion);
        col+=vec3(1.,.28,.04)*(flood*.91+.26*exp(-dist*1.35));
        col+=vec3(1.,.15,.016)*exp(-abs(world.y-2.27)*3.)*
          smoothstep(1.79,1.99,world.z)*(1.-smoothstep(-.64,.42,world.x))*.36;
      }
      if(m==5.){
        col=vec3(1.,.87,.55);
        if(polar && world.z<2.1 && world.y>1.){
          float pane=smoothstep(2.04,2.62,world.y);
          col=vec3(1.,.79,.44)*(.73+.34*pane+.081*streak+.09*g);
        }
      }
      if(m==6.)col=vec3(1.,.121,.013);
      gl_FragColor=vec4(col,1.);
    }`);
  const program=gl.createProgram();
  gl.attachShader(program,vertex);
  gl.attachShader(program,pixel);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.deleteShader(vertex);
  gl.deleteShader(pixel);
  const loc=name=>gl.getUniformLocation(program,name);
  const vbo=gl.createBuffer();
  const depth=gl.createRenderbuffer();
  const size=2**Math.floor(Math.log2(Math.min(2048,limit)));
  const tile=size/4;
  let key="",baked;
  const lights=[];
  for(let i=0;i<16;i++){
    const a=2.399963*i;
    const y=(i-3.5)/12;
    const radius=Math.sqrt(1-y*y);
    const dir=i<4?[-.82+.083*Math.cos(a),.69,.39+.09*Math.sin(a)]:
      [Math.cos(a)*radius,y,Math.sin(a)*radius];
    lights.push(...dir.map(n=>n/Math.hypot(...dir)));
  }
  return function bake(state){
    const id=state.layout;
    const color=id===16?"#e05228":state.c4;
    const token=id+color;
    // Imported GLB materials occupy texture unit 4.
    gl.activeTexture(gl.TEXTURE5);
    if(token===key){gl.bindTexture(gl.TEXTURE_2D,baked.t);return;}
    const verts=sceneryMesh(id);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
    gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STATIC_DRAW);
    const attrs=["position","normal","material"].map((name,i)=>{
      const slot=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot,i===2?1:3,gl.FLOAT,false,28,i*12);
      return slot;
    });
    const atlas=target(size,size);
    baked??=target(size,size);
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size);
    function begin(buffer,clear){
      gl.bindFramebuffer(gl.FRAMEBUFFER,buffer.f);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
      gl.clearColor(clear,clear,clear,clear);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    }
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.depthFunc(gl.LESS);
    begin(atlas,1);
    gl.uniform1i(loc("depthOnly"),1);
    // Keep an unrelated sampler bound during the atlas pass.
    gl.uniform1i(loc("shadowAtlas"),5);
    gl.bindTexture(gl.TEXTURE_2D,baked.t);
    const light=loc("light");
    for(let i=0;i<16;i++){
      gl.viewport(i%4*tile,Math.floor(i/4)*tile,tile,tile);
      gl.uniform3fv(light,lights.slice(i*3,i*3+3));
      gl.drawArrays(gl.TRIANGLES,0,verts.length/7);
    }
    begin(baked,0);
    gl.bindTexture(gl.TEXTURE_2D,atlas.t);
    gl.uniform1i(loc("depthOnly"),0);
    gl.uniform1i(loc("polar"),id===39);
    gl.uniform1f(loc("texel"),1/tile);
    gl.uniform3fv(loc("directions[0]"),lights);
    gl.uniform3fv(loc("accent"),rgb(color));
    gl.viewport(0,0,size,size);
    gl.drawArrays(gl.TRIANGLES,0,verts.length/7);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.disable(gl.DEPTH_TEST);
    for(const slot of attrs)gl.disableVertexAttribArray(slot);
    gl.deleteTexture(atlas.t);
    gl.deleteFramebuffer(atlas.f);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,1,1);
    gl.bindRenderbuffer(gl.RENDERBUFFER,null);
    gl.bindTexture(gl.TEXTURE_2D,baked.t);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    key=token;
  };
}
