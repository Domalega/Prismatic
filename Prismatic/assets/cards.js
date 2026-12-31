"use strict";

// Only one thumbnail plays at a time. Use the same WebGL renderer as the
// viewer and copy its frame immediately, before the back buffer is discarded.
function createCards(brush,mix,gestures,reduced){
  const grid=$("galleryGrid"),search=$("gallerySearch"),toggle=$("liveCards");
  const canvas=document.createElement("canvas");
  const ctx=canvas.getContext("2d",{alpha:false});
  const input=createSignalInput(canvas,()=>true,()=>{});
  canvas.className="card-preview";
  canvas.setAttribute("aria-hidden",true);
  let live,pending,timer,enabled=!reduced.matches;
  try{
    if(!reduced.matches)enabled=localStorage.getItem("prismatic-live-cards")!=="off";
  }catch{}
  function stop(){
    clearTimeout(timer);
    live=pending=null;
    canvas.remove();
    schedulePreview();
  }
  function enable(value){
    enabled=value;
    toggle.setAttribute("aria-pressed",enabled);
    if(!enabled)stop();
  }
  enable(enabled);
  toggle.onclick=()=>{
    enable(!enabled);
    try{localStorage.setItem("prismatic-live-cards",enabled?"on":"off");}catch{}
  };
  reduced.addEventListener("change",()=>{if(reduced.matches)enable(false);});
  function begin(button,preset){
    if(!enabled || button===pending || live?.button===button)return;
    stop();
    pending=button;
    timer=setTimeout(()=>{
      if(!button.isConnected || button.closest("[hidden]") || $("mix").open)return;
      const state=mixSettings(preset,mix.profile(preset.id));
      input.reset();
      input.configure(signalProperties(state.guide));
      const interactive=!!gestures[preset.id];
      live={button,state,interactive,time:.8,angle:0,deadline:0,stamp:0};
      if(interactive && !state.guide?.pilot)input.configure({pilot:{value:"scene"}});
      pending=null;
      schedulePreview();
    },180);
  }
  function end(button){
    if(button===pending || live?.button===button)stop();
  }
  function tick(now){
    if(!live || document.hidden)return;
    if($("mix").open || !live.button.isConnected){stop();return;}
    const {button,state,interactive}=live;
    const due=nextFrameTime(now,live.deadline,24);
    if(!due)return;
    const rect=button.firstElementChild.getBoundingClientRect();
    if(rect.top>=innerHeight || rect.bottom<=0 || rect.width<1){stop();return;}
    const dt=live.stamp?Math.min(.1,(now-live.stamp)/1000):1/24;
    live.stamp=now;
    live.deadline=due;
    live.time+=dt*state.speed/20;
    live.angle=(live.angle+dt*state.spin)%360;
    const w=512,h=288;
    if(canvas.width!==w){canvas.width=w;canvas.height=h;}
    const view=viewSettings(state,live.time,live.angle);
    const interaction=interactive?input.sample(dt,state,w/h):undefined;
    renderer.draw(w,h,live.time,{...view,interaction},brush);
    ctx.drawImage(art,0,0,w,h);
    if(canvas.parentElement!==button.firstElementChild)button.firstElementChild.append(canvas);
  }
  function attach(button,preset){
    button.onpointerenter=e=>{if(e.pointerType==="mouse")begin(button,preset);};
    button.onpointermove=e=>{
      if(!live?.interactive || live.button!==button || e.pointerType==="touch")return;
      const r=button.firstElementChild.getBoundingClientRect();
      if(e.clientY<=r.bottom)input.point((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
    };
    button.onpointerleave=()=>end(button);
    button.onfocus=()=>{if(button.matches(":focus-visible"))begin(button,preset);};
    button.onblur=()=>end(button);
  }
  const normalized=value=>value.trim().toLowerCase().replaceAll("ё","е");
  function tile(button,img,preset){
    const card=document.createElement("article");
    const picture=document.createElement("span");
    picture.className="card-frame";
    picture.append(img);
    button.prepend(picture);
    card.append(button);
    const hint=gestures[preset.id]??"";
    if(hint)card.append(mix.addButton(preset.id));
    card.dataset.search=normalized([preset.name,preset.id,preset.tag,hint].join(" "));
    attach(button,preset);
    return card;
  }
  function filter(){
    stop();
    const words=normalized(search.value).split(/\s+/);
    let count=0;
    for(const card of grid.children){
      card.hidden=!words.every(word=>card.dataset.search.includes(word));
      if(!card.hidden)count++;
    }
    $("galleryCount").textContent=count;
    $("galleryEmpty").hidden=count>0;
    $("gallery").scrollTop=0;
  }
  search.oninput=filter;
  $("clearSearch").onclick=()=>{search.value="";filter();search.focus();};
  function keys(e){
    if(e.code==="Slash" && e.target!==search){
      e.preventDefault();search.focus();search.select();return true;
    }
    if(e.target!==search)return false;
    if(e.key==="Escape"){
      e.preventDefault();
      if(search.value){search.value="";filter();}
      else search.blur();
    }
    if(e.key==="Enter")grid.querySelector("article:not([hidden]) [data-scene]")?.click();
    return true;
  }
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
  window.addEventListener("blur",stop);
  $("gallery").addEventListener("scroll",stop,{passive:true});
  return {tile,stop,tick,keys,filter,get active(){return !!live;}};
}
