"use strict";

// Evaluate the six pairs of drops just once per frame. The shader keeps
// the smooth surface union and its normal; inertia is integrated here in
// the orbital frame, so the authored motion survives a change in speed.
function createMercury(){
  const points=new Float32Array(24),material=new Float32Array(24);
  const motion=Array.from({length:12},()=>({x:0,y:0,vx:0,vy:0}));
  const result={points,material};
  let epoch,clock=0,lastImpact;
  return function mercury(w,h,t,state,view){
    const input=state.interaction;
    const [x,y,focus,kick]=input?.cursor ?? [0,0,0,0];
    const [vx,vy,charge,power]=input?.flow ?? [0,0,0,0];
    const [low,mid,high,attack]=state.spectrum ?? [0,0,0,0];
    const live=input?.epoch!==undefined;
    const dt=live ? Math.min(.12,Math.max(0,input.clock-(input.epoch===epoch?clock:0))) : 0;
    if(epoch!==input?.epoch){
      for(const d of motion)d.x=d.y=d.vx=d.vy=0;
      epoch=input?.epoch;
      lastImpact=undefined;
    }
    clock=input?.clock??0;
    const steps=Math.max(1,Math.ceil(dt*120)),step=dt/steps;
    const k=Math.max(.001,view.span*view.framing*8.95/12);
    const cx=view.cx+state.modelX*.005*Math.max(1,w/h);
    const cy=view.cy+state.modelY*.005*Math.max(1,h/w);
    const scale=1/Math.max(k,Math.hypot(x-cx,y-cy)*1.88);
    const tx=(x-cx)*scale,ty=(y-cy)*scale;
    const hit=input?.hit;
    const burst=live && input.impact && input.impact!==lastImpact;
    const a=.392699*t;
    function move(i,satellite,angle,reach){
      const ox=Math.cos(angle)*reach,oy=Math.sin(angle)*reach;
      const dx=tx-ox,dy=ty-oy;
      const attraction=Math.exp(-(3.3-2.7*charge)*Math.hypot(dx,dy))*focus;
      const pull=Math.min(1,(satellite?.87:1.55)*attraction);
      const drag=satellite?.21:.07;
      const ax=dx*pull-drag*vx*attraction;
      const ay=dy*pull-drag*vy*attraction;
      const j=4*i+(satellite?2:0);
      if(!live){
        const push=(satellite?.23:.19)*Math.max(power,kick);
        points[j]=ox+ax+push*Math.cos(angle);
        points[j+1]=oy+ay+push*Math.sin(angle);
        return;
      }
      const d=motion[2*i+Number(satellite)];
      const frequency=(satellite?10.3:7.8)+.53*i;
      const damping=frequency*(satellite?.91:1.17);
      if(burst){
        const sx=ox+d.x-(hit[0]-cx)/k,sy=oy+d.y-(hit[1]-cy)/k;
        const length=Math.hypot(sx,sy);
        const impulse=input.impact.power*(satellite?4.8:3.64)/(1+length*length*1.52);
        const direction=length<.09 ? angle : Math.atan2(sy,sx);
        d.vx+=impulse*Math.cos(direction);
        d.vy+=impulse*Math.sin(direction);
      }
      for(let n=0;n<steps;n++){
        d.vx+=((ax-d.x)*frequency*frequency-damping*d.vx)*step;
        d.vy+=((ay-d.y)*frequency*frequency-damping*d.vy)*step;
        d.x+=d.vx*step;
        d.y+=d.vy*step;
      }
      // The soft radial limit prevents repeated impulses from throwing
      // a droplet off a short display while retaining its tangential speed.
      const distance=Math.hypot(ox+d.x,oy+d.y);
      const limit=satellite?.65:.53;
      const compression=distance>limit?(limit+.14*Math.tanh((distance-limit)/.14))/distance:1;
      points[j]=(ox+d.x)*compression;
      points[j+1]=(oy+d.y)*compression;
    }
    for(let i=0;i<6;i++){
      const angle=Math.PI*i/3+.26*t+.23*Math.sin(2*a+i)+.37*(state.seed*.01-.31);
      const reach=.31+.11*Math.sin(a+1.91*i)+.061*(i%2?mid:low)+.038*attack;
      const radius=.087+.044*Math.sin(i*1.95+a);
      move(i,false,angle,reach);
      move(i,true,angle+.12,reach+radius+.042);
      material[4*i]=radius;
      material[4*i+1]=.019+.011*Math.sin(25*i+a)+.012*high;
      material[4*i+2]=.5+.5*Math.sin(angle+a);
      material[4*i+3]=0;
    }
    lastImpact=input?.impact;
    return result;
  };
}
