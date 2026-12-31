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
  let quiet=false,peek;
  let proof=null,lastPresented;
  const gestures={
    pole:"Ведите корабль · Щелчок — форсаж",
    overcity:"Сдвигайте кварталы · Щелчок — волна света",
    moult:"Ведите вверх, чтобы раскрыть корпус · Щелчок — выброс искр",
    quicksilver:"Притягивайте ртуть · Щелчок — разлёт капель",
    updraft:"Закручивайте снег · Щелчок — порыв ветра",
    exploded:"Ведите вправо для разборки · Щелчок — сборка",
    blind:"Направляйте прожекторы · Щелчок — посадочные огни",
    tomogram:"Выберите высоту среза · Щелчок — засветка",
    blindspot:"Ведите взгляд · Щелчок — затвор",
    feedback:"Натягивайте ленту · Щелчок — перемотка",
    nodes:"Меняйте частоту · Щелчок — удар по пластине",
    suspend:"Меняйте уровень воды · Щелчок — волна",
    dropout:"Сдвигайте полосу помех · Щелчок — сигнал ретрансляторов",
    undertow:"Ведите луну · Щелчок — волны в отражении",
    decoy:"Ведите двойника · Щелчок — отпечаток корабля",
    bloom:"Закручивайте споры · Щелчок — новый цветок",
  };
  const details={
    pole:["Удерживайте, чтобы прогреть сопла. Отпустите для форсажа.","Бас поднимает корабль над трассой, высокие частоты подсвечивают струи двигателей."],
    overcity:["Удерживайте над башнями, чтобы зажечь окна. Щёлкайте в разных местах для встречных волн.","Панельные дома работают как эквалайзер. На разных частотах загораются разные этажи."],
    moult:["Удерживайте, чтобы сомкнуть оболочку и нагреть ядро. Отпустите для выброса искр.","Бас раздвигает оболочку, средние частоты разогревают ядро."],
    quicksilver:["Удерживайте, чтобы собрать капли. Резко проведите мышью, чтобы отделить мелкие капли.","Крупные капли пульсируют на низких частотах, мелкие — на высоких."],
    updraft:["Разгоняйте снежинки быстрым движением. Удерживайте для усиления вихря.","Бас усиливает ветер, высокие частоты делают ближний снег ярче."],
    exploded:["Удерживайте до заполнения кольца. Отпустите для сборки механизма.","Под бас лопасти расходятся, на высоких частотах загораются метки."],
    blind:["Удерживайте, чтобы сфокусировать свет. При быстром движении корабль кренится.","Низкие частоты усиливают тягу, средние подсвечивают туман."],
    tomogram:["Удерживайте, чтобы рассмотреть решётку в круге под курсором. Отпустите для засветки.","Частоты смещают границу среза и меняют свечение растра."],
    blindspot:["Удерживайте, чтобы свести рамку фокуса. Отпустите для срабатывания затвора.","Зрачок сужается в такт басу, край радужки ловит высокие частоты."],
    feedback:["Удерживайте, чтобы натянуть ленту. Двигайте быстро, чтобы пустить волну.","Бас меняет натяжение ленты, высокие частоты зажигают блики."],
    nodes:["Удерживайте, чтобы стянуть пыль. Щёлкните в нескольких точках для интерференции.","Громкость отдельных частот перестраивает фигуры Хладни."],
    suspend:["Удерживайте, чтобы продавить поверхность. Щёлкайте в разных точках для встречных волн.","Бас раскачивает воду, высокие частоты подсвечивают гребни."],
    dropout:["Удерживайте, чтобы расширить помехи. Резко проведите по горизонтали для сдвига строк.","Низкие частоты разрывают сигнал, высокие зажигают маяки."],
    undertow:["Удерживайте, чтобы закрыть портал. Отпустите, чтобы пустить круги по воде.","Портал раскрывается в такт басу. Громкость меняет свечение обода."],
    decoy:["Удерживайте, чтобы совместить силуэты. Отпустите для разделения.","Двойник отделяется в такт басу. Высокие частоты смещают строки."],
    bloom:["Удерживайте, чтобы закрутить споры. Отпустите, чтобы распустить лепестки.","Бас расширяет венчик, высокие частоты проявляют мелкие споры."],
  };
  let yaw=0,pitch=0,interaction,spectrum,previewTime=0;
  const sound=createSignalSpectrum();
  const bands=new Float32Array(128);
  const levelBars=Array.from($("levelPreview").children);
  function showSpectrum(dt){
    if(!$("soundMotion").checked)return;
    previewTime+=dt;
    const phase=previewTime*1.6;
    // Silent demonstration of the three envelopes. No microphone or file.
    const bass=Math.exp(-7*(phase%1));
    const mid=.18+.16*Math.cos(phase*3.14+.7);
    const high=.4*Math.exp(-12*((2*phase+.3)%1));
    for(const offset of [0,64]){
      bands.fill(bass,offset,offset+6);
      bands.fill(mid,offset+6,offset+25);
      bands.fill(high,offset+25,offset+64);
    }
    sound.receive(bands);
    spectrum=sound.sample(dt);
    if(!$("tune").hidden && !$("rhythmControl").hidden)
      levelBars.forEach((bar,i)=>bar.style.setProperty("--level",Math.round((spectrum?.[i]??0)*100)+"%"));
  }
  let tunePage="responseControl";
  function setTunePage(key){
    const supported=!!gestures[current().id];
    if(supported)tunePage=key;
    $("tuneModes").hidden=!supported;
    for(const b of $("tuneModes").children){
      const target=b.getAttribute("aria-controls");
      const on=target===(supported?tunePage:"imageControl");
      $(target).hidden=!on;
      b.setAttribute("aria-pressed",on);
    }
    $("tune").scrollTop=0;
  }
  for(const b of $("tuneModes").children)b.onclick=()=>setTunePage(b.getAttribute("aria-controls"));
  const interactive=()=>mode==="show" && playing && !pad.active && !!gestures[current().id];
  const input=createSignalInput(player,interactive,(x,y)=>{yaw=x;pitch=y;});
  const paths=new Map();
  const pad=createGuidePad(path=>{
    if(mode!=="show")return;
    for(const panel of player.querySelectorAll(".player-top,.player-controls"))panel.inert=false;
    if(path){
      savePath({...savedPath(),pathCues:undefined,pilot:"path",period:+$("pilotTime").value,impulses:$("pilotPulse").checked,path});
      loadPath();
      startPilot();
      player.focus({preventScroll:true});
    }else{
      tuning(true);
      $("drawGuide").focus({preventScroll:true});
    }
  });
  const savedPath=()=>proof?proof.guide:paths.get(current().id);
  function savePath(guide){
    if(proof)proof.guide=guide;
    else paths.set(current().id,guide);
  }
  function loadPath(){
    const route=savedPath();
    $("customGuide").disabled=!route?.path;
    $("removeGuide").hidden=!route?.path;
    $("drawGuide").textContent=route?.path?"Перерисовать путь":"Нарисовать путь";
    $("pilotMode").value=route?.pilot??"off";
    $("pilotTime").value=route?.period??14;
    $("pilotPulse").checked=route?.impulses??true;
    $("pilotDuration").textContent=$("pilotTime").value+" с";
    $("pilotOptions").hidden=$("pilotMode").value==="off";
    preview.state.guide=route;
    input.configure(playerSettings());
    const points=input.trace(preview.state);
    $("guideCurve").setAttribute("d",points.map(([x,y],i)=>
      (i?"L":"M")+(120+x*226).toFixed(2)+" "+(43+y*76).toFixed(2)).join(""));
    renderCues(points);
    $("guideDot").style.opacity="0";
    $("pathStatus").hidden=$("showResponse").checked || !points.length;
  }
  $("removeGuide").onclick=()=>{
    const {path,pathCues,...rest}=savedPath();
    savePath({...rest,pilot:rest.pilot==="path"?"off":rest.pilot});
    loadPath();
  };
  const cueKey=()=>$("pilotMode").value==="path"?"pathCues":"sceneCues";
  function renderCues(points){
    const visible=!!points.length && $("pilotPulse").checked;
    $("guideDiagram").classList.toggle("editable",visible);
    $("cueTools").hidden=!visible;
    const marks=$("guideMarks");
    marks.replaceChildren();
    if(!visible)return;
    const custom=savedPath()?.[cueKey()];
    marks.classList.toggle("auto",!custom);
    for(const phase of input.releases(preview.state)){
      const [x,y]=points[Math.round(phase*(points.length-1))];
      const dot=document.createElementNS("http://www.w3.org/2000/svg","circle");
      dot.setAttribute("cx",120+x*226);
      dot.setAttribute("cy",43+y*76);
      dot.setAttribute("r",4.4);
      marks.append(dot);
    }
    $("clearCues").disabled=!custom;
    $("markCue").disabled=custom?.length===3;
    $("cueHint").textContent=custom
      ? "Точек импульса "+custom.length+" из 3. Нажмите на метку, чтобы снять её."
      : "Нажмите на линию, чтобы задать до трёх точек импульса.";
  }
  function setCues(cues){
    savePath({...savedPath(),[cueKey()]:cues.length?cues:undefined});
    loadPath();
  }
  $("clearCues").onclick=()=>setCues([]);
  $("markCue").onclick=()=>{
    const cues=savedPath()?.[cueKey()]??[];
    if(cues.length<3 && !cues.includes(input.phase))setCues([...cues,input.phase]);
  };
  $("guideDiagram").onclick=e=>{
    if($("cueTools").hidden)return;
    const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform($("guideDiagram").getScreenCTM().inverse());
    const points=input.trace(preview.state);
    const distance=([x,y])=>Math.hypot(pt.x-120-x*226,pt.y-43-y*76);
    const cues=savedPath()?.[cueKey()]??[];
    const hit=cues.findIndex(t=>distance(points[Math.round(t*(points.length-1))])<8);
    if(hit>=0)return setCues(cues.filter((_,i)=>i!==hit));
    if(cues.length>=3)return;
    // On a retraced line prefer the outbound pass.
    let best=16,index=-1;
    for(let i=0;i<points.length-1;i++){
      const d=distance(points[i]);
      if(d<best-.001){best=d;index=i;}
    }
    if(index>=0)setCues([...cues,index/(points.length-1)]);
  };
  function updateDiagram(){
    if($("tune").hidden || $("pathControl").hidden || $("pilotOptions").hidden)return;
    const point=input.position,dot=$("guideDot");
    dot.style.opacity=point?"1":"0";
    if(point){
      dot.setAttribute("cx",7+point[0]*226);
      dot.setAttribute("cy",5+point[1]*76);
    }
  }
  function startPilot(){
    if($("pilotMode").value!=="off"){
      $("showResponse").checked=true;
      $("showResponse").onchange();
      play(true);
    }
    input.stop();
  }
  $("drawGuide").onclick=()=>{
    tour(false);
    tuning(false);
    input.stop();
    for(const panel of player.querySelectorAll(".player-top,.player-controls"))panel.inert=true;
    pad.start();
  };
  $("pilotMode").onchange=$("pilotPulse").onchange=$("pilotTime").oninput=e=>{
    const route={...savedPath(),pilot:$("pilotMode").value,period:+$("pilotTime").value,
      impulses:$("pilotPulse").checked};
    savePath(route);
    loadPath();
    if(e.target===$("pilotMode"))startPilot();
  };
  function showGesture(){
    const hint=gestures[current().id];
    setTunePage(tunePage);
    $("gesture").hidden=!hint;
    if(!hint)return;
    const [holdHint,soundHint]=details[current().id];
    $("holdHint").textContent=holdHint;
    $("soundHint").textContent=soundHint;
    $("gesture").textContent=$("showResponse").checked ? hint : $("showDrag").checked ? "Потяните для вращения · Двойной щелчок — сброс" : "";
  }
  function playerSettings(){
    return {
      reactive:{value:$("showResponse").checked},dragrotate:{value:$("showDrag").checked},
      response:{value:+$("responsePower").value},linger:{value:+$("responseTime").value},
      soundmotion:{value:$("soundMotion").checked},soundgain:{value:+$("soundPower").value},
      pilot:{value:$("pilotMode").value},period:{value:+$("pilotTime").value},impulses:{value:$("pilotPulse").checked},
    };
  }
  function exportSettings(){
    if(!gestures[current().id])return preview.state;
    const settings=Object.fromEntries(Object.entries(playerSettings()).map(([k,p])=>[k,p.value]));
    return {...preview.state,guide:normalizeGuide({...preview.state.guide,...settings})};
  }
  function restoreControls(values){
    $("showResponse").checked=values.reactive.value;
    $("showDrag").checked=values.dragrotate.value;
    $("responsePower").value=values.response.value;
    $("responseTime").value=values.linger.value;
    $("soundMotion").checked=values.soundmotion.value;
    $("soundPower").value=values.soundgain.value;
    $("responseTuning").hidden=!values.reactive.value;
    $("responsePower").oninput();
    $("soundPower").oninput();
    input.configure(values);
  }
  $("showResponse").onchange=$("showDrag").onchange=()=>{
    input.configure(playerSettings());
    $("responseTuning").hidden=!$("showResponse").checked;
    $("pathStatus").hidden=$("showResponse").checked || $("pilotMode").value==="off";
    if(!$("showResponse").checked)interaction=undefined;
    redraw=true;
    schedulePreview();
    showGesture();
  };
  $("soundMotion").onchange=$("soundPower").oninput=()=>{
    sound.configure(playerSettings());
    $("soundValue").textContent=$("soundPower").value+"%";
    if(!$("soundMotion").checked){
      spectrum=undefined;
      levelBars.forEach(bar=>bar.style.removeProperty("--level"));
    }
    redraw=true;
    schedulePreview();
  };
  $("responsePower").oninput=$("responseTime").oninput=()=>{
    const power=+$("responsePower").value, delay=+$("responseTime").value;
    $("responseValue").textContent=power+"%";
    $("lingerValue").textContent=delay.toLocaleString("ru-RU")+" с";
    input.configure({response:{value:power},linger:{value:delay}});
  };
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
    if(quiet)return;
    clearTimeout(idle);
    player.classList.remove("idle");
    if(mode==="show") idle=setTimeout(()=>{
      if($("tune").hidden && !player.querySelector("button:hover, :focus-visible"))
        player.classList.add("idle");
    },2400);
  }
  function setQuiet(on){
    quiet=on;
    clearTimeout(idle);
    clearTimeout(peek);
    player.classList.remove("idle","peek");
    player.classList.toggle("quiet",on);
    for(const panel of player.querySelectorAll(".player-top,.player-controls"))panel.inert=on;
    $("restoreControls").hidden=!on;
    if(on){
      tuning(false);
      player.focus({preventScroll:true});
      player.classList.add("peek");
      peek=setTimeout(()=>player.classList.remove("peek"),1900);
    }else reveal();
  }
  function play(on) {
    playing=on;
    if(!on)input.stop();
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
    if(!proof)edits.set(current().id,values);
    Object.assign(preview.state,values);
    sync();
  }
  function select(i,manual=true) {
    if(proof)return;
    if(manual) tour(false);
    index=(i+group.items.length)%group.items.length;
    const preset=current();
    preview.time=preview.orbit=elapsed=0;
    queued=false;
    preview.state={...base,...preset.settings,...edits.get(preset.id),animate:true,autoRandom:false};
    input.reset();
    loadPath();
    interaction=lastPresented=undefined;
    sound.clear();
    spectrum=undefined;
    previewTime=0;
    showGesture();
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
    pad.cancel();
    if(proof){
      player.classList.remove("proof");
      $("resumeStudio").textContent=proof.resume;
      $("editShown").textContent=proof.edit;
      preview.graphics.load("[]");
      preview.brush=proof.brush;
      restoreControls(proof.controls);
      tunePage=proof.tunePage;
      proof=lastPresented=null;
    }
    mode=route.mode;
    if(quiet)setQuiet(false);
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
      $("interactiveSet").hidden=!["all","series","signal","tau"].includes(group.id);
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
  $("backStudio").onclick=$("resumeStudio").onclick=()=>proof?route():go("studio");
  $("backGallery").onclick=()=>go("gallery/"+group.id);
  $("prev").onclick=()=>select(index-1);
  $("next").onclick=()=>select(index+1);
  $("play").onclick=()=>play(!playing);
  $("showFull").onclick=()=>$("full").click();
  $("hideControls").onclick=()=>setQuiet(true);
  $("captureFrame").onclick=capture;
  $("restoreControls").onclick=()=>setQuiet(false);
  $("tour").onclick=()=>{
    tuning(false);
    if(!auto) play(true);
    tour(!auto);
  };
  $("options").onclick=()=>tuning($("tune").hidden);
  $("showDirt").oninput=e=>adjust({dirt:Number(e.target.value)});
  $("showMarks").onchange=e=>adjust({markings:e.target.checked});
  $("rollMarks").onclick=()=>adjust({markings:true,markSeed:1+(preview.state.markSeed+randomBetween(0,9997))%9999});
  // Preview an edited composition with the same renderer, warp, custom meshes
  // and visible layers. Do not copy pointer state back into the studio.
  $("testScene").onclick=()=>{
    const preset=presets.find(p=>p.settings.layout===state.layout);
    if(!preset || !gestures[preset.id])return;
    proof={brush:preview.brush,guide:state.guide,controls:playerSettings(),tunePage,
      resume:$("resumeStudio").textContent,edit:$("editShown").textContent};
    returnFocus=$("testScene");
    for(const id of ["panel","openPanel","stage"])$(id).inert=true;
    $("brushCursor").style.display="none";
    document.body.classList.add("browsing");
    group={id:"proof",items:[{...preset,name:$("wallName").value.trim()||preset.name}]};
    mode="show";
    index=0;
    player.hidden=false;
    player.classList.add("proof");
    player.tabIndex=-1;
    $("resumeStudio").textContent="Отмена";
    $("editShown").textContent="Применить";
    $("series").textContent="Проверка обоев";
    $("sceneLabel").textContent=current().name;
    preview.time=time;
    preview.orbit=orbit;
    preview.state={...state};
    preview.brush=brush;
    preview.graphics.load(JSON.stringify(graphics.sceneLayers()));
    interaction=lastPresented=spectrum=undefined;
    previewTime=0;
    input.reset();
    sound.clear();
    restoreControls(signalProperties(state.guide));
    loadPath();
    tunePage=state.guide?.path?"pathControl":"responseControl";
    showGesture();
    tour(false);
    play(state.animate && !reduced.matches);
    tuning(false);
    sync();
    player.focus({preventScroll:true});
  };
  function capture(){
    if(!lastPresented)return;
    const {w,h,t,view}=lastPresented;
    const name="Prismatic-"+current().id+"-"+w+"x"+h+".png";
    try{
      // Re-render the last presented pose before the browser discards its
      // back buffer. Include authored labels and omit the viewer controls.
      renderer.draw(w,h,t,view,preview.brush);
      preview.graphics.composite(art).toBlob(blob=>{
        if(!blob){notify("Не удалось создать кадр");return;}
        const url=URL.createObjectURL(blob);
        download(url,name);
        setTimeout(()=>URL.revokeObjectURL(url),30000);
        notify("Кадр сохранён · "+w+" × "+h);
      },"image/png");
    }catch(error){notify(error.message);}
  }
  $("stillFrame").onclick=capture;
  $("zip").onclick=()=>{
    try {
      const {blob}=wallpaperArchive(current().name,{...preview,state:exportSettings()});
      const url=URL.createObjectURL(blob);
      download(url,current().id+".zip");
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    } catch(e) {notify(e.message);}
  };
  $("editShown").onclick=()=>{
    if(proof){
      const {guide,dirt,markings,markSeed}=exportSettings();
      route();
      updateSettings({guide,dirt,markings,markSeed});
      notify("Настройки обоев применены");
      return;
    }
    if(!openScene({settings:exportSettings(),time:preview.time,orbit:preview.orbit})){
      redraw=true;
      return;
    }
    go("studio");
    if($("panel").hidden) $("openPanel").click();
    $("orbitLink").click();
  };
  player.addEventListener("pointermove",e=>{
    if(quiet){
      if(e.clientY<20 && !e.buttons){
        player.classList.add("peek");
        clearTimeout(peek);
        peek=setTimeout(()=>player.classList.remove("peek"),1800);
      }
    }else reveal();
  });
  player.addEventListener("focusin",reveal);
  player.addEventListener("pointerdown",e=>{
    if(pad.active)return;
    reveal();
    if(interactive() && e.button===0 && !e.target.closest("button,#tune,#film"))tour(false);
    if(!e.target.closest("button,#tune")) tuning(false);
  });
  // Capture before the editor's undo, selection and brush shortcuts.
  window.addEventListener("keydown",e=>{
    if(mode==="studio") return;
    e.stopPropagation();
    if(e.altKey||e.metaKey||e.ctrlKey) return;
    if(pad.active){
      if(e.key==="Escape")pad.cancel();
      return;
    }
    if(mode==="gallery"){
      if(e.key==="Escape") go("studio");
      return;
    }
    reveal();
    if(e.key==="Escape"){
      if(quiet)setQuiet(false);
      else if(!$("tune").hidden) tuning(false);
      else if(!document.fullscreenElement) (proof?$("resumeStudio"):$("backGallery")).click();
      return;
    }
    if(e.target.matches("input,select")) return;
    if(e.code==="KeyH" && !e.repeat)setQuiet(!quiet);
    if(e.code==="KeyP" && !e.repeat){e.preventDefault();capture();}
    if(interactive() && !e.repeat && !e.target.matches("button")){
      if(e.code==="KeyR")input.reset();
      if(e.code==="Enter"){tour(false);input.pulse();}
    }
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
    if(interactive()){
      interaction=input.sample(dt,preview.state);
      updateDiagram();
      showSpectrum(dt);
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
    let view=viewSettings(preview.state,preview.time,preview.orbit);
    if(interaction || yaw || pitch || spectrum)view={...view,yaw:view.yaw+yaw,pitch:view.pitch+pitch,interaction,spectrum};
    renderer.draw(w,h,preview.time,view,preview.brush);
    lastPresented={w,h,t:preview.time,view};
    redraw=false;
    if(due) deadline=due;
  }
  return {
    get active(){return mode!=="studio";},
    get needsFrame(){return mode==="studio" || (mode==="show" && (playing||redraw));},
    tick,refresh(){if(mode==="show")sync();},stop(){redraw=false;play(false);}
  };
}
