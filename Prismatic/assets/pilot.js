"use strict";

// Resample hand-drawn polylines by distance, keeping both endpoints.
// The stored path is independent of pointer event rate and display size.
function sampleSignalPath(points,aspect) {
  if(points.length<2)return [];
  const distances=[0];
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i], [u,v]=points[i-1];
    distances[i]=distances[i-1]+Math.hypot((x-u)*aspect,y-v);
  }
  const length=distances.at(-1);
  if(length<.045*Math.min(1,aspect))return [];
  const count=64, result=[];
  let k=1;
  for(let j=0;j<count;j++){
    const at=j*length/(count-1);
    while(k<points.length-1 && distances[k]<at)k++;
    const f=(at-distances[k-1])/Math.max(1e-9,distances[k]-distances[k-1]);
    result.push(points[k].map((v,i)=>points[k-1][i]+(v-points[k-1][i])*f));
  }
  return result.map(([x,y],i)=>{
    const a=result[i-1]??result[i],b=result[i+1]??result[i];
    const soft=(n,v)=>Math.round((i===0||i===count-1?v:(a[n]+v*2+b[n])*.25)*10000)/10000;
    return [soft(0,x),soft(1,y)];
  });
}

// A virtual cursor drives the same mechanisms as a real one. It has no DOM
// events and cannot click controls or move the system pointer.
function createSignalPilot(){
  let mode="off",seconds=14,triggers=true,phase=0,cooldown=0;
  function reset(){
    phase=cooldown=0;
  }
  function configure(values){
    const next=values.pilot?.value;
    if(["off","scene","path"].includes(next) && next!==mode){
      mode=next;
      reset();
    }
    if(Number.isFinite(+values.period?.value))
      seconds=Math.max(5,Math.min(60,+values.period.value));
    if(values.impulses)triggers=[1,true,"true"].includes(values.impulses.value);
  }
  // Coordinates use viewport fractions and are later projected by the
  // same zoom, rotation and aspect transform as manual gestures.
  function route(layout,a,path){
    const {sin,cos}=Math;
    if(mode==="path" && path?.length>=2){
      const pos=(.5-.5*cos(a))*(path.length-1);
      const i=Math.min(path.length-2,Math.floor(pos)),f=pos-i;
      return [0,1].map(k=>path[i][k]+(path[i+1][k]-path[i][k])*f-.5);
    }
    switch(layout){
      case 31:return [.27*sin(2*a),-.09+.17*cos(a)];
      case 32:return [.22*cos(a),-.09+.12*sin(2*a)];
      case 33:return [.185*sin(a),.22*sin(2*a+.42)];
      case 34:return [.205*cos(a),.28*sin(a)];
      case 35:return [.06*sin(a),.26*sin(2*a)];
      case 36:return [.31*sin(a),.26*cos(a)];
      case 37:return [.084+.037*sin(2*a),.31*cos(a)];
      case 38:return [.18*cos(a),.295*sin(a)];
      case 39:return [.41*sin(a),.095+.18*sin(3*a)];
      case 40:return [-.33*cos(a),.12*sin(2*a)];
      case 41:return [.26*cos(a),-.19-.16*sin(2*a)];
      case 42:return [.14*sin(2*a),.304*cos(a)];
      case 43:return [.24*sin(a),.24*sin(2*a-.4)];
      case 44:return [.27*sin(2*a),.245*cos(a)];
      case 45:return [.266*sin(a),.21*sin(3*a+.3)];
      case 47:return [.29*cos(a),.27*sin(a+.38)];
      case 48:return [.26*cos(a),.23*sin(2*a)];
      case 49:return [.29*sin(a),-.19*cos(a+.44)];
      case 50:return [.43*cos(a),-.18*cos(a)+.045*sin(3*a)];
      default:return [.28*cos(a),.202*sin(2*a)-.05];
    }
  }
  function releases(s){
    const marks=mode==="path"?s.guide?.pathCues:s.guide?.sceneCues;
    return marks?.length?marks:[s.layout===37?.44:s.layout===40?.54:.64];
  }
  function advance(dt,s,manual){
    if(mode==="off")return;
    if(manual){cooldown=1.15;return;}
    cooldown=Math.max(0,cooldown-dt);
    if(cooldown>0)return;
    const prior=phase;
    phase=(phase+dt/seconds)%1;
    if(1-phase<1e-12)phase=0;
    const [x,y]=route(s.layout,phase*Math.PI*2,s.guide?.path);
    let fire=false,charge=0;
    if(triggers)for(const release of releases(s)){
      if(phase<prior ? release>prior || release<=phase : release>prior && release<=phase)fire=true;
      const until=release>phase?release-phase:1+release-phase;
      charge=Math.max(charge,1-until*seconds/1.26);
    }
    if(fire)charge=0;
    return {x,y,fire,charge:charge*charge*.8};
  }
  function trace(s){
    if(mode==="off")return [];
    return Array.from({length:129},(_,i)=>route(s.layout,Math.PI*2*i/128,s.guide?.path));
  }
  return {advance,configure,reset,trace,releases,get phase(){return phase;}};
}

// Only this explicit drawing surface collects a path. Cancel, resize and
// interrupted gestures discard the draft without touching the previous one.
function createGuidePad(done){
  const pad=$("guidePad"),canvas=$("guideCanvas"),ctx=canvas.getContext("2d");
  let points=[],pointer=null;
  function finish(path){
    if(pad.hidden)return;
    pad.hidden=true;
    pointer=null;
    points=[];
    canvas.width=canvas.height=1;
    done(path);
  }
  function start(){
    pad.hidden=false;
    $("guidePrompt").textContent="Нарисуйте путь одним движением";
    canvas.width=innerWidth*devicePixelRatio;
    canvas.height=innerHeight*devicePixelRatio;
    ctx.scale(devicePixelRatio,devicePixelRatio);
    ctx.lineJoin=ctx.lineCap="round";
    $("cancelGuide").focus({preventScroll:true});
  }
  function append(e){
    const x=Math.max(0,Math.min(innerWidth,e.clientX));
    const y=Math.max(0,Math.min(innerHeight,e.clientY));
    const prior=points.at(-1);
    if(prior && Math.hypot(prior[0]*innerWidth-x,prior[1]*innerHeight-y)<2)return;
    if(points.length>=4096)return;
    points.push([x/innerWidth,y/innerHeight]);
    ctx.beginPath();
    if(prior){
      ctx.moveTo(prior[0]*innerWidth,prior[1]*innerHeight);
      ctx.lineTo(x,y);
    }else ctx.arc(x,y,6,0,Math.PI*2);
    ctx.strokeStyle="#11101edb";ctx.lineWidth=6;ctx.stroke();
    ctx.strokeStyle="#dfedff";ctx.lineWidth=2;ctx.stroke();
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0 || pointer!==null)return;
    pointer=e.pointerId;
    canvas.setPointerCapture(pointer);
    points=[];
    ctx.clearRect(0,0,innerWidth,innerHeight);
    append(e);
  };
  canvas.onpointermove=e=>{if(pointer===e.pointerId)append(e);};
  canvas.onpointerup=e=>{
    if(e.pointerId!==pointer)return;
    append(e);
    pointer=null;
    const path=sampleSignalPath(points,innerWidth/innerHeight);
    if(path.length)finish(path);
    else $("guidePrompt").textContent="Слишком коротко. Проведите линию ещё раз.";
  };
  canvas.onpointercancel=()=>finish();
  $("cancelGuide").onclick=()=>finish();
  window.addEventListener("resize",()=>finish());
  window.addEventListener("blur",()=>finish());
  return {start,cancel:()=>finish(),get active(){return !pad.hidden;}};
}
