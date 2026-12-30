"use strict";

function createGallery(openScene) {
  const grid=$("galleryGrid"), player=$("player"), film=$("film");
  const title=document.title, edits=new Map();
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  // Share the two visible canvases. No editor listeners or storage access
  // on the presentation's brush and layer stack.
  const preview={
    state:base, time:0, orbit:0, brush:createBrush(art,false,()=>{}),
    graphics:createGraphics($("graphics"),true,undefined,()=>preview.state),
  };
  let mode="studio", group, index=0, playing=true, auto=false;
  let elapsed=0, deadline=0, redraw=false, idle, returnFocus, presentationFull=false, queued=false;
  try { if(localStorage.getItem("prismatic-show-fps")==="30") $("showFPS").value="30"; } catch {}
  $("showFPS").onchange=()=>{
    deadline=0;
    try { localStorage.setItem("prismatic-show-fps",$("showFPS").value); } catch {}
  };
  const current=()=>group.items[index];
  const duration=()=>group.id==="tau"?18:16;
  const selectedGroup=()=>collections.find(c=>c.name===$("styles").value)??collections[0];

  function go(path) {
    history.pushState(null,"","#"+path);
    route();
  }
  function reveal() {
    clearTimeout(idle);
    player.classList.remove("idle");
    if(mode==="show") idle=setTimeout(()=>{
      if($("tune").hidden && !player.querySelector("button:hover, :focus-visible"))
        player.classList.add("idle");
    },2400);
  }
  function play(on) {
    playing=on;
    deadline=0;
    schedulePreview();
    $("play").textContent=on?"Ⅱ":"▶";
    $("play").setAttribute("aria-label",on?"Пауза":"Продолжить");
  }
  function tour(on) {
    auto=on;
    queued=false;
    elapsed=0;
    $("tour").setAttribute("aria-pressed",on);
    film.style.setProperty("--progress",on?"0%":"100%");
  }
  function tuning(on) {
    $("tune").hidden=!on;
    $("options").setAttribute("aria-expanded",on);
    if(on) tour(false);
    reveal();
  }
  function sync() {
    const s=preview.state;
    $("showDirt").hidden=$("wearValue").parentElement.hidden=!canOrbit(s);
    $("showDirt").value=s.dirt;
    $("wearValue").textContent=s.dirt+"%";
    $("showMarks").checked=s.markings;
    $("markNumber").textContent=s.markSeed;
    preview.graphics.refresh();
    redraw=true;
    schedulePreview();
  }
  function adjust(patch) {
    const {dirt,markings,markSeed}=preview.state;
    const values={dirt,markings,markSeed,...patch};
    edits.set(current().id,values);
    Object.assign(preview.state,values);
    sync();
  }
  function select(i,manual=true) {
    if(manual) tour(false);
    index=(i+group.items.length)%group.items.length;
    const preset=current();
    preview.time=preview.orbit=elapsed=0;
    queued=false;
    preview.state={...base,...preset.settings,...edits.get(preset.id),animate:true,autoRandom:false};
    const shelf=catalogGroups.find(g=>g.items.includes(preset));
    $("series").textContent=String(index+1).padStart(2,"0")+" / "+group.items.length+"   ·   "+shelf.name;
    document.title=preset.name+" · Prismatic";
    $("sceneLabel").textContent=preset.name;
    Array.from(film.children).forEach((el,n)=>el.setAttribute("aria-current",n===index));
    history.replaceState(null,"","#show/"+group.id+"/"+preset.id);
    sync();
    if(manual) reveal();
  }
  function buildList() {
    const fragment=document.createDocumentFragment();
    for(const [i,p] of group.items.entries()){
      const button=document.createElement("button"),img=new Image();
      img.src="Prismatic/assets/presets/"+p.id+".jpg";
      img.alt="";
      button.append(img);
      if(mode==="show"){
        button.title=(i+1)+" · "+p.name;
        button.setAttribute("aria-label",button.title);
        button.onclick=()=>select(i);
      }else{
        const label=document.createElement("strong"), tag=document.createElement("small");
        label.textContent=p.name;
        tag.textContent=p.tag;
        button.append(label,tag);
        button.dataset.scene=p.id;
        button.onclick=()=>go("show/"+group.id+"/"+p.id);
      }
      fragment.append(button);
    }
    (mode==="show"?film:grid).replaceChildren(fragment);
  }
  function route() {
    const route=galleryRoute(location.hash);
    const previous=mode;
    mode=route.mode;
    group=route.collection;
    const active=mode!=="studio";
    if(mode!=="show" && presentationFull && document.fullscreenElement) $("full").click();
    if(previous==="studio" && active) returnFocus=document.activeElement;
    for(const id of ["panel","openPanel","stage"]) $(id).inert=active;
    document.body.classList.toggle("browsing",active);
    $("brushCursor").style.display="none";
    $("gallery").hidden=mode!=="gallery";
    player.hidden=mode!=="show";
    tuning(false);
    if(!active){
      document.title=title;
      dirty=true;
      graphics.refresh();
      schedulePreview();
      returnFocus?.focus({preventScroll:true});
      return;
    }
    buildList();
    if(mode==="gallery"){
      schedulePreview();
      document.title="Галерея · Prismatic";
      $("galleryCount").textContent=group.items.length;
      for(const b of $("collections").children)
        b.setAttribute("aria-pressed",b.dataset.id===group.id);
      $("collections").querySelector('[aria-pressed="true"]').scrollIntoView({block:"nearest",inline:"nearest"});
      $("gallery").scrollTop=0;
      if(previous==="show"){
        grid.children[index]?.focus({preventScroll:true});
        grid.children[index]?.scrollIntoView({block:"nearest"});
      }else if(previous==="studio") $("backStudio").focus({preventScroll:true});
    }else{
      play(!reduced.matches);
      tour(route.auto);
      select(route.index,false);
      player.tabIndex=-1;
      player.focus({preventScroll:true});
    }
  }

  for(const c of collections){
    const button=document.createElement("button");
    button.dataset.id=c.id;
    button.textContent=c.name;
    button.onclick=()=>go("gallery/"+c.id);
    $("collections").append(button);
  }
  $("browse").onclick=()=>go("gallery/"+selectedGroup().id);
  function present(id) {
    go("show/"+id);
    if(!document.fullscreenElement && document.fullscreenEnabled) {
      presentationFull=true;
      $("full").click();
    }
  }
  document.addEventListener("fullscreenchange",()=>{
    if(!document.fullscreenElement) presentationFull=false;
    $("showFull").setAttribute("aria-label",$("full").getAttribute("aria-label"));
  });
  $("present").onclick=()=>present(selectedGroup().id);
  $("runShow").onclick=()=>present(group.id);
  $("backStudio").onclick=$("resumeStudio").onclick=()=>go("studio");
  $("backGallery").onclick=()=>go("gallery/"+group.id);
  $("prev").onclick=()=>select(index-1);
  $("next").onclick=()=>select(index+1);
  $("play").onclick=()=>play(!playing);
  $("showFull").onclick=()=>$("full").click();
  $("tour").onclick=()=>{
    tuning(false);
    if(!auto) play(true);
    tour(!auto);
  };
  $("options").onclick=()=>tuning($("tune").hidden);
  $("showDirt").oninput=e=>adjust({dirt:Number(e.target.value)});
  $("showMarks").onchange=e=>adjust({markings:e.target.checked});
  $("rollMarks").onclick=()=>adjust({markings:true,markSeed:1+(preview.state.markSeed+randomBetween(0,9997))%9999});
  $("zip").onclick=()=>{
    try {
      const {blob}=wallpaperArchive(current().name,preview);
      const url=URL.createObjectURL(blob);
      download(url,current().id+".zip");
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    } catch(e) {notify(e.message);}
  };
  $("editShown").onclick=()=>{
    if(!openScene({settings:preview.state,time:preview.time,orbit:preview.orbit})){
      redraw=true;
      return;
    }
    go("studio");
    if($("panel").hidden) $("openPanel").click();
    $("orbitLink").click();
  };
  player.addEventListener("pointermove",reveal);
  player.addEventListener("focusin",reveal);
  player.addEventListener("pointerdown",e=>{
    reveal();
    if(!e.target.closest("button,#tune")) tuning(false);
  });
  // Capture before the editor's undo, selection and brush shortcuts.
  window.addEventListener("keydown",e=>{
    if(mode==="studio") return;
    e.stopPropagation();
    if(e.altKey||e.metaKey||e.ctrlKey) return;
    if(mode==="gallery"){
      if(e.key==="Escape") go("studio");
      return;
    }
    reveal();
    if(e.key==="Escape"){
      if(!$("tune").hidden) tuning(false);
      else if(!document.fullscreenElement) $("backGallery").click();
      return;
    }
    if(e.target.matches("input,select")) return;
    if(e.code==="ArrowRight") select(index+1);
    if(e.code==="ArrowLeft") select(index-1);
    if(e.code==="KeyF") $("showFull").click();
    const shortcut="1234567890-=".indexOf(e.key);
    if(shortcut>=0 && shortcut<group.items.length) select(shortcut);
    if(e.code==="Space" && !e.target.matches("button:focus-visible")){
      e.preventDefault();
      play(!playing);
    }
  },true);
  window.addEventListener("drop",e=>{
    if(mode!=="studio"){e.preventDefault();e.stopPropagation();}
  },true);
  window.addEventListener("hashchange",route);
  route();

  function tick(now,dt){
    if(mode!=="show") return;
    if(playing && !document.hidden){
      if(auto){
        elapsed+=dt;
        if(!queued && elapsed>.5){
          queued=true;
          renderer.prepare(group.items[(index+1)%group.items.length].settings.layout);
        }
        if(elapsed>=duration()) select(index+1,false);
        if(!player.classList.contains("idle")) film.style.setProperty("--progress",100*elapsed/duration()+"%");
      }
      preview.time+=dt*preview.state.speed/20;
      preview.orbit=(preview.orbit+dt*preview.state.spin)%360;
    }
    const w=Math.max(1,Math.round(art.clientWidth*devicePixelRatio));
    const h=Math.max(1,Math.round(art.clientHeight*devicePixelRatio));
    if(w!==art.width || h!==art.height){
      preview.graphics.refresh();
      redraw=true;
    }
    preview.graphics.tick();
    const due=nextFrameTime(now,deadline,Number($("showFPS").value));
    if(!redraw && (!playing || !due))return;
    const view=viewSettings(preview.state,preview.time,preview.orbit);
    renderer.draw(w,h,preview.time,view,preview.brush);
    redraw=false;
    if(due) deadline=due;
  }
  return {
    get active(){return mode!=="studio";},
    get needsFrame(){return mode==="studio" || (mode==="show" && (playing||redraw));},
    tick,refresh(){if(mode==="show")sync();},stop(){redraw=false;play(false);}
  };
}
