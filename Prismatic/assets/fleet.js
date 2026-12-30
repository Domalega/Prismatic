"use strict";

// Shared by the depth pass, color pass and GLB writer. X is the docking axis.
function flightMesh(state, rigged = false) {
  const model = flightModel(state);
  const split = rigged && state.layout === 37;
  if (model === 2 && !state.equipment && !state.parts?.length) return marathonMesh(split);
  const mesh = [];
  const {sin, cos, PI} = Math;
  const tau = 2 * PI, count = state.modules, reach = state.spread / 100;
  const carbon = 0, steel = 1, ivory = 2, paint = 3, silver = 4, light = 5;
  // Tags 8, 16–399, 512+ and 640+ identify assemblies, editable parts,
  // individual vanes and moon sections on the GPU. GLB keeps plain IDs.
  let transform, rigTag=0;
  const polar = (x,r,a,z=0) => [x, r*cos(a)-z*sin(a), r*sin(a)+z*cos(a)];
  function face(a,b,c,d,material) {
    if (transform) [a,b,c,d] = [a,b,c,d].map(transform);
    const u = b.map((x,i) => x-a[i]), v = d.map((x,i) => x-a[i]);
    const n = [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const len = Math.hypot(...n);
    if (len < 1e-8) return;
    const normal = n.map(x => x/len);
    const id = material + (rigged ? rigTag : 0);
    for (const p of [a,b,c,a,c,d]) mesh.push(...p,...normal,id);
  }
  // Chamfer the long edges and both end caps. Use the same ribs for the
  // light views, the visible pass, the animated assemblies and GLB export.
  function foil(a, x1,r1,h1,w1, x2,r2,h2,w2, mat, z=0) {
    const cut=Math.min(.036,.16*(x2-x1),.31*Math.min(h1,h2,w1,w2));
    const rib=(t,inset)=>{
      const x=x1+(x2-x1)*t,r=r1+(r2-r1)*t;
      const h=h1+(h2-h1)*t-inset,w=w1+(w2-w1)*t-inset,b=cut-.52*inset;
      return [[-h+b,-w],[h-b,-w],[h,-w+b],[h,w-b],
              [h-b,w],[-h+b,w],[-h,w-b],[-h,-w+b]]
        .map(([y,d])=>polar(x,r+y,a,z+d));
    };
    const f=cut/(x2-x1);
    const ribs=[rib(0,cut),rib(f,0),rib(1-f,0),rib(1,cut)];
    for (const cap of [ribs[0].slice().reverse(),ribs[3]]) {
      for(let j=1;j<7;j+=2)face(cap[0],cap[j],cap[j+1],cap[j+2],mat);
    }
    for(let i=1;i<4;i++) {
      const l=ribs[i-1],r=ribs[i];
      for(let j=0;j<8;j++) {
        const k=(j+1)%8;
        face(l[j],l[k],r[k],r[j],mat);
      }
    }
  }
  function beam(a,x,r,l,h,w,mat,z=0) {
    foil(a,x-l/2,r,h/2,w/2,x+l/2,r,h/2,w/2,mat,z);
  }
  function band(x,r,width,thickness,mat,start=0,arc=tau) {
    const steps=Math.ceil(144*arc/tau);
    const section = a => [
      polar(x-width/2,r-thickness/2,a), polar(x+width/2,r-thickness/2,a),
      polar(x+width/2,r+thickness/2,a), polar(x-width/2,r+thickness/2,a),
    ];
    let prev=section(start);
    if (arc<tau) face(...prev.slice().reverse(),mat);
    for (let j=1;j<=steps;j++) {
      const next=section(start+arc*j/steps);
      for (let k=0;k<4;k++) {
        const i=(k+1)%4;
        face(prev[k],prev[i],next[i],next[k],mat);
      }
      prev=next;
    }
    if (arc<tau) face(...prev,mat);
  }
  function core(length,r) {
    band(0,r*.51,length,r,carbon);
    band(0,r,length*.73,.15,steel);
    for (const side of [-1,1]) {
      band(side*length*.36,r+.08,.22,.11,ivory);
      band(side*length*.41,r,.09,.08,paint);
      band(side*length*.48,r,.12,.065,silver);
      band(side*length*.504,r*.67,.05,r*.21,light);
    }
    for(let i=0;i<16;i++){
      const a=i*tau/16;
      beam(a,0,r+.11,length*.61,.095,.086,i%4===0?paint:carbon);
      beam(a,0,r+.16,length*.39,.018,.024,light);
    }
  }
  if (model===3) {
    // Meridian. A split habitat drum around an open transit aperture.
    const r=2.34+reach*1.35, sector=tau/count;
    band(0,r,.76,.26,carbon);
    for(const side of [-1,1]){
      band(side*.44,r,.09,.24,steel);
      band(side*.493,r-.08,.018,.04,light);
      band(side*.68,r-.34,.075,.088,ivory);
      band(side*.68,r-.41,.045,.045,paint);
    }
    rigTag=8;
    band(0,r-1.03,.095,.095,steel);
    band(0,r-1.11,.065,.044,light);
    for(let i=0;i<3;i++){
      const a=i*tau/3+.21;
      band(0,r-1.13,.31,.17,paint,a,.34);
      band(.16,r-1.13,.033,.08,light,a+.04,.26);
      for(let j=0;j<5;j++) beam(a+.036+j*.065,0,r-1.25,.25,.13,.048,steel);
    }
    rigTag=0;
    for(let i=0;i<count;i++){
      const a=i*sector;
      band(0,r+.26,1.08,.29,i%3===0?paint:ivory,a+.04,sector-.08);
      band(.56,r+.28,.048,.15,steel,a+.055,sector-.11);
      band(0,r+.424,.66,.05,steel,a+.07,sector-.14);
      for(let j=1;j<9;j++){
        const t=a+sector*j/9;
        beam(t,0,r+.465,.81,.065,.048,j%3?carbon:silver);
        beam(t,-.31,r-.15,.09,.046,.09,light);
      }
      beam(a,0,r-.10,1.48,.61,.27,carbon);
      beam(a,0,r+.28,1.29,.21,.23,paint);
      beam(a,0,r-.57,.13,1.07,.095,silver);
      for(const s of [-1,1]){
        beam(a,s*.68,r-.22,.16,.66,.19,steel);
        beam(a,s*.82,r-.07,.25,.19,.15,ivory);
        beam(a,s*.97,r-.07,.055,.12,.10,light);
      }
      if(i%3===0){
        beam(a,0,r+.71,.42,.71,.24,steel);
        beam(a,0,r+1.02,.16,.82,.075,paint);
        beam(a,0,r+1.45,.08,.08,.08,light);
      }
    }
  } else if (model===4) {
    // Kestrel. Twin engine nacelles, staggered armor and a long sensor fork.
    core(4.7,.48);
    for(const s of [-1,1]){
      const a=s*PI/2, r=1.02+reach*1.38;
      foil(a,-3.75,.34,.11,.08,1.52,.46,.24,.21,ivory);
      beam(a,-3.79,.27,2.95,.095,.072,steel);
      beam(a,-5.18,.27,.12,.11,.085,light);
      foil(a,-.88,.37,.31,.066,2.41,r,.42,.13,steel);
      for (let j=0;j<5;j++) {
        const f=(j+1)/6;
        beam(a,-.88+3.29*f,.37+(r-.37)*f,.36,.19,.28,j===1?paint:carbon);
      }
      foil(a,-1.7,r,.12,.12,3.54,r,.38,.26,carbon);
      foil(a,-1.95,r,.08,.08,1.26,r,.28,.19,ivory);
      beam(a,2.48,r,2.46,.79,.52,steel);
      rigTag=8;
      beam(a,3.78,r,.67,.59,.35,carbon);
      beam(a,4.07,r,.15,.68,.39,paint);
      beam(a,4.16,r,.045,.54,.24,light);
      rigTag=0;
      for(let j=0;j<count;j++){
        const x=1.27+(j+.5)*2.36/count;
        beam(a,x,r,2.18/count,.84,.59,j===0||j===count-1?paint:ivory);
        beam(a,x,r+.434,1.48/count,.042,.32,carbon);
        beam(a,x,r+.46,.72/count,.015,.055,light);
        beam(0,x-.39,.58,1.84/count,.25,.38,steel);
      }
      for(const z of [-1,1]){
        beam(a,1.28,r,4.52,.072,.062,paint,z*.31);
        beam(a,.67,r,1.24,.037,.018,light,z*.35);
        for(let j=0;j<5;j++)
          beam(a,-.92+j*.49,r,.094,.11,.21,steel,z*.235);
        beam(a,-.37,r,.89,.16,.22,carbon,z*.18);
        beam(a,-.33,r,.32,.11,.18,ivory,z*.25);
        for(let j=0;j<3;j++)
          beam(a,-.42+j*.08,r,.03,.067,.012,paint,z*.345);
      }
      foil(a,1.83,r+.34,.04,.16,3.42,r+.93,.07,.08,paint);
      beam(a,3.42,r+.93,1.36,.097,.083,steel);
    }
    beam(0,.01,.58,1.24,.27,.48,ivory);
    beam(0,-.27,.735,.56,.05,.36,paint);
  } else if (model===5) {
    // Helix. A solar sail array with separated vanes and an exposed reactor.
    core(3.1,.58);
    const r=2.38+reach*1.77;
    for(let i=0;i<count;i++){
      const a=i*tau/count+.18;
      rigTag=state.layout===40 ? 512+i*8 : 8;
      beam(a,.1,1.16,.22,1.18,.15,steel);
      foil(a,-1.35,.86,.07,.11,.56,r,.18,.18,ivory);
      foil(a,-.88,.96,.08,.09,.92,r,.21,.13,paint);
      foil(a,.5,r,.17,.18,2.98,r-.86,.055,.055,carbon);
      foil(a,.48,r+.17,.041,.19,2.52,r-.51,.04,.09,ivory);
      beam(a,.67,r,.43,.48,.42,steel);
      beam(a,.68,r+.26,.33,.06,.36,light);
      for(let j=1;j<=8;j++){
        const f=j/10;
        beam(a,-1.16+1.9*f,.92+(r-.92)*f,.28,.095,.36,j%3?steel:light);
      }
      beam(a,2.99,r-.86,1.38,.064,.064,silver);
      beam(a,3.71,r-.86,.10,.079,.079,light);
    }
    rigTag=0;
    band(-.06,1.26,.19,.15,paint);
    band(-.18,1.26,.033,.072,light);
    beam(0,-2.62,0,2.22,.19,.19,steel);
    band(-2.51,.39,.86,.34,ivory);
    band(-2.96,.32,.11,.32,paint);
    band(-3.03,.24,.066,.24,light);
  }
  // Mount on the forward spine, or on the outer rim of the open station.
  if (state.equipment && model && model !== 6) {
    const rim=model===3 ? 2.71+reach*1.35 : 0;
    const x=model===3 ? 0 : model===4 ? -1.65 : -2.5;
    if (state.equipment===3) {
      const r=rim || 1.48;
      for (const s of [-1,1]) {
        band(x+s*.29,r,.19,.16,ivory);
        band(x+s*.4,r,.041,.086,light);
        band(x+s*.48,r-.21,.064,.095,paint);
      }
      for(let j=0;j<8;j++){
        const a=tau*j/8;
        if(!rim) beam(a,x,r*.5,.12,r,.07,steel);
        beam(a,x,r-.08,1.08,.36,.19,carbon);
        beam(a,x,r+.12,.61,.09,.16,paint);
      }
    } else for(const a of [0,PI]){
      const wing=state.equipment===1;
      const length=wing ? (rim ? 1.72 : 3.2) : (rim ? 1.32 : 2.31);
      beam(a,x,rim+length*.5,.12,length+.12,.13,steel);
      beam(a,x,rim+.32,.53,.42,.46,paint);
      beam(a,x,rim+length,.19,.11,.21,light);
      if(wing){
        const step=(length-.58)/6;
        for(let j=0;j<6;j++){
          const r=rim+.54+(j+.5)*step;
          beam(a,x,r,1.6,step*.95,.075,carbon);
          for(let k=-2;k<=2;k++)
            beam(a,x+k*.31,r,.287,step*.86,.084,k===0?paint:steel);
        }
        for(const s of [-1,1])
          beam(a,x+s*.81,rim+.5*length+.25,.047,length-.44,.084,silver);
      } else {
        for(let j=0;j<5;j++)
          beam(a,x,rim+length*(.46+j*.107),1.46-.2*j,.055,.095,j%2?paint:ivory);
        beam(a,x,rim+length-.06,.13,.06,1.26,silver);
      }
    }
  }
  // User primitives share the hull's local axes, lighting and depth buffer.
  // Apply non-uniform scale before computing the face normals.
  for (const [index,part] of (state.parts ?? []).entries()) {
    if (part.hidden || part.asset) continue;
    rigTag=16+index*8;
    const {x,y,z,w,h,d,mat} = part;
    const [a,b,c] = [part.rx,part.ry,part.rz].map(v => v*PI/180);
    transform = ([u,v,t]) => {
      u*=w/10; v*=h/10; t*=d/10;
      [v,t] = [v*cos(a)-t*sin(a),v*sin(a)+t*cos(a)];
      [u,t] = [u*cos(b)-t*sin(b),u*sin(b)+t*cos(b)];
      return [u*cos(c)-v*sin(c)+x/10, u*sin(c)+v*cos(c)+y/10, t+z/10];
    };
    switch (part.kind) {
      case 0: beam(0,0,0,1,1,1,mat); break;
      case 1: foil(0,-.5,-.2,.3,.5, .5,.43,.07,.13,mat); break;
      case 2: band(0,.44,1,.12,mat); break;
      case 3: band(0,.25001,1,.49998,mat); break;
      case 4:
        beam(0,0,0,1,1,.62,steel);
        for(let i=0;i<6;i++) for(let j=0;j<3;j++)
          beam(0,(i-2.5)/6,(j-1)/3,.151,.30,1,mat);
        break;
      case 5:
        band(-.14,.28,.72,.22,mat);
        band(.25,.39,.5,.22,steel);
        band(.37,.40,.09,.2,mat);
        band(.19,.225,.40,.12,light);
        band(-.43,.34,.14,.12,ivory);
        break;
    }
  }
  if (model===2) {
    const hull=marathonMesh(split);
    const result=new Float32Array(hull.length+mesh.length);
    result.set(hull);
    result.set(mesh,hull.length);
    return result;
  }
  return new Float32Array(mesh);
}
