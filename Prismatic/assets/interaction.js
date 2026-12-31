"use strict";

// Transient controls for the viewer and exported scenes. Keep the pointer,
// the last three impacts and camera offsets out of saved compositions.
function createSignalInput(surface, active, rotate) {
  let enabled=true, spin=true, sensitivity=100, drag, yaw=0, pitch=0;
  let x=0,y=0,tx=0,ty=0,weight=0,hold=0,travel=0,charge=0;
  let strength=1, linger=1.6;
  const impacts=[];
  const pilot=createSignalPilot();
  let epoch={},clock=0;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const usable=e=>active() && !e.target.closest?.("button,input,select,#tune,#film,#clipBar");
  function stop(){
    drag=null;
    hold=charge=0;
  }
  function clear(){
    weight=hold=travel=charge=0;
    impacts.length=0;
    epoch={};clock=0;
    pilot.reset();
  }
  function reset(){
    stop();
    clear();
    yaw=pitch=0;
    rotate(0,0);
  }
  function point(u,v){
    if(!enabled)return;
    tx=clamp(u,0,1)-.5;
    ty=clamp(v,0,1)-.5;
    if(!weight){x=tx;y=ty;}
    hold=linger;
  }
  function track(e){
    point(e.clientX/innerWidth,e.clientY/innerHeight);
  }
  function impact(power=0,automatic=false){
    if(!enabled)return;
    impacts.unshift({x:tx,y:ty,age:0,power:1+.8*power,automatic,impulse:{power:strength*(1+.8*power)}});
    if(impacts.length>3)impacts.pop();
  }
  surface.addEventListener("pointerdown",e=>{
    if(!e.isPrimary || e.button!==0 || drag || !usable(e) || !(enabled||spin))return;
    track(e);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false,elapsed:0};
    surface.setPointerCapture?.(e.pointerId);
  });
  surface.addEventListener("pointermove",e=>{
    if(!e.isPrimary || !active())return;
    if(!drag){
      if(usable(e))track(e);
      else hold=0;
      return;
    }
    if(drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved && dx*dx+dy*dy<25)return;
    drag.moved=true;
    charge=0;
    if(!spin){track(e);return;}
    hold=0;
    const scale=1.8*sensitivity/Math.max(1,Math.min(innerWidth,innerHeight));
    yaw=(drag.yaw+dx*scale)%360;
    pitch=clamp(drag.pitch+dy*scale,-90,90);
    rotate(yaw,pitch);
  });
  surface.addEventListener("pointerup",e=>{
    if(drag?.id!==e.pointerId)return;
    if(!drag.moved && enabled && active() && e.button===0){
      track(e);
      impact(charge);
    }
    charge=0;
    drag=null;
  });
  surface.addEventListener("dblclick",e=>{
    if(e.button===0 && usable(e) && (enabled||spin))reset();
  });
  surface.addEventListener("pointercancel",stop);
  surface.addEventListener("lostpointercapture",e=>{if(drag?.id===e.pointerId)stop();});
  surface.addEventListener("pointerleave",stop);
  window.addEventListener("blur",stop);
  return {
    reset,stop,point,
    trace:pilot.trace,releases:pilot.releases,
    get phase(){return pilot.phase;},
    get position(){return weight>.01?[x+.5,y+.5]:null;},
    get busy(){return !!drag || impacts.some(hit=>!hit.automatic);},
    pulse(){
      if(!enabled || !active() || drag)return;
      if(!weight)point(.5,.5);
      impact();
    },
    configure(values){
      pilot.configure(values);
      const on=v=>[true,1,"true"].includes(v);
      if(values.reactive){
        enabled=on(values.reactive.value);
        if(!enabled)clear();
      }
      if(values.dragrotate){
        spin=on(values.dragrotate.value);
        if(!spin){stop();yaw=pitch=0;rotate(0,0);}
      }
      if(Number.isFinite(+values.sensitivity?.value))
        sensitivity=clamp(+values.sensitivity.value,25,200);
      if(Number.isFinite(+values.response?.value))
        strength=clamp(+values.response.value/100,.1,1);
      if(Number.isFinite(+values.linger?.value))
        linger=clamp(+values.linger.value,.2,6);
    },
    // Time constants are in seconds, independent of the scene's playback
    // speed. An impulse stays at the click even if the pointer moves away.
    sample(dt,s,aspect=innerWidth/innerHeight){
      if(!enabled)return;
      const auto=pilot.advance(dt,s,hold || drag);
      if(!auto && !(hold || weight || travel || impacts.length || drag))return;
      clock+=dt;
      if(auto){
        tx=auto.x;ty=auto.y;
        if(!weight){x=tx;y=ty;}
        if(auto.fire)impact(.8,true);
        charge=auto.charge;
      }else if(!drag)charge=0;
      if(drag && !drag.moved){
        drag.elapsed+=dt;
        charge=clamp((drag.elapsed-.18)/.85,0,1);
        charge*=charge*(3-2*charge);
        hold=linger;
      }
      const follow=1-Math.exp(-dt*13);
      x+=(tx-x)*follow;
      y+=(ty-y)*follow;
      hold=Math.max(0,hold-dt);
      const following=auto||hold;
      weight+=((following?1:0)-weight)*(1-Math.exp(-dt*(following?11:3.6)));
      if(!hold && weight<.001)weight=0;
      const envelope=({age,power})=>(1-Math.exp(-age*24))*Math.max(0,1-age/2.1)**2*power*strength;
      for(const hit of impacts)hit.age+=dt;
      while(impacts.length && impacts.at(-1).age>=2.1)impacts.pop();
      const latest=impacts[0];
      const energy=latest?envelope(latest):0;
      const kick=Math.min(1,energy);
      // Integrate speed so the road and tape do not run backwards on release.
      if(s.layout===35 || s.layout===44)travel+=dt*kick;
      if(!weight && !latest && !travel){clock=0;return;}
      const angle=(s.angle/100-.5)*1.8;
      const zoom=(.65+.007*s.zoom)*Math.min(1,aspect);
      const c=Math.cos(angle)/zoom,b=Math.sin(angle)/zoom;
      function project(u,v){
        const dx=u*aspect-(s.x/100-.5)*.8,dy=v-(s.y/100-.5)*.7;
        return [c*dx-b*dy,b*dx+c*dy];
      }
      // The derivative of the damped cursor is independent of pointer event
      // frequency. Velocity is in scene units per second and saturates smoothly.
      const dx=13*(tx-x)*aspect,dy=13*(ty-y);
      const vx=c*dx-b*dy,vy=b*dx+c*dy;
      const scale=weight*strength/Math.sqrt(4+vx*vx+vy*vy);
      const echo=hit=>hit?[...project(hit.x,hit.y),hit.age,envelope(hit)]:undefined;
      return {
        epoch,clock,impact:latest?.impulse,
        cursor:[...project(x,y),weight*strength,kick],
        hit:latest?[...project(latest.x,latest.y),latest.age,travel]:[0,0,3,travel],
        flow:[vx*scale,vy*scale,charge*strength,energy],
        echoA:echo(impacts[1]),echoB:echo(impacts[2]),
      };
    }
  };
}
