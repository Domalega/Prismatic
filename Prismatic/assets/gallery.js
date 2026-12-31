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
    lightguide:"Смещайте свет · Щелчок — вспышка внутри стекла",
    ferro:"Притягивайте металл · Щелчок — волна шипов",
    ecliptic:"Ведите светило · Щелчок — затмение",
    clavier:"Проведите по пластинам · Щелчок — бегущая волна",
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
    lightguide:["Удерживайте луч, чтобы сжать свет в стекле. Отпустите для двойной вспышки.","Бас расширяет световод, высокие частоты усиливают преломление."],
    ferro:["Удерживайте, чтобы собрать шипы возле полюса. Отпустите для магнитной волны.","Бас поднимает шипы, высокие частоты меняют блики на металле."],
    ecliptic:["Удерживайте для сближения орбит. Отпустите, чтобы закрыть светило.","Удары баса расширяют корону, высокие частоты зажигают звёзды."],
    clavier:["Удерживайте, чтобы поднять несколько пластин. Отпустите для волны в обе стороны.","Низкие, средние и высокие частоты двигают разные секции."],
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
  const music=createAudioPreview(()=>{
    $("soundMotion").checked=true;
    $("soundMotion").onchange();
    remember();
    play(true);
  },()=>{
    sound.clear();
    spectrum=undefined;
    for(const bar of levelBars)bar.style.removeProperty("--level");
    redraw=true;
    schedulePreview();
  });
  function showSpectrum(dt){
    if(!$("soundMotion").checked)return;
    if(!music.read(bands)){
      previewTime+=dt;
      const phase=previewTime*1.6;
      const bass=Math.exp(-7*(phase%1));
      const mid=.18+.16*Math.cos(phase*3.14+.7);
      const high=.4*Math.exp(-12*((2*phase+.3)%1));
      for(let i=0;i<64;i++){
        const weight=.71+.28*Math.sin(i*.82+phase*2.);
        bands[i]=bands[i+64]=(i<6?bass:i<25?mid:high)*weight;
      }
    }
    sound.receive(bands);
    spectrum=sound.sample(dt);
    if(!$("tune").hidden && !$("rhythmControl").hidden){
      music.display(bands,dt);
      levelBars.forEach((bar,i)=>bar.style.setProperty("--level",Math.round((spectrum?.[i]??0)*100)+"%"));
    }
  }
  let tunePage="responseControl";
  function setTunePage(key){
    const supported=!!gestures[current().id];
    const common=["imageControl","captureControl"];
    tunePage=supported || common.includes(key)?key:"imageControl";
    for(const b of $("tuneModes").children){
      const target=b.getAttribute("aria-controls");
      b.hidden=!supported && !common.includes(target);
      const on=target===tunePage;
      $(target).hidden=!on;
      b.setAttribute("aria-pressed",on);
    }
    $("tune").scrollTop=0;
  }
  for(const b of $("tuneModes").children)b.onclick=()=>setTunePage(b.getAttribute("aria-controls"));
  const interactive=()=>mode==="show" && playing && !pad.active && !!gestures[current().id];
  const input=createSignalInput(player,interactive,(x,y)=>{yaw=x;pitch=y;});
  const mix=createMix(id=>go("show/mix"+(id?"/"+id:"")));
  const cards=createCards(preview.brush,mix,gestures,reduced);
  let clipQuiet=false,clipPlaying;
  const clip=createClipRecorder(active=>{
    if(active){
      clipQuiet=quiet;
      clipPlaying=playing;
      setQuiet(true);
      play(true);
    }else{
      setQuiet(clipQuiet);
      play(clipPlaying);
    }
  });
  $("clipStart").onclick=()=>{
    if(!lastPresented)return;
    clip.start(current().id);
  };
  let mixTimer,activePalette="",mixReturn="all";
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
  const savedPath=()=>proof?proof.guide:mix.profile(current().id)?.guide;
  function savePath(guide){
    if(proof)proof.guide=guide;
    else mix.save(current().id,{...mix.profile(current().id),guide});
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
    remember();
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
  function remember(){
    if(mode!=="show" || proof || !gestures[current().id])return;
    mix.save(current().id,{...exportSettings(),palette:activePalette});
  }
  // Persist user actions only. Restoring a scene also updates the controls,
  // but must not overwrite another scene's defaults.
  $("tune").addEventListener("change",remember);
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
      music.pause();
      music.reset();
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
      if(lastPresented && $("tune").hidden && !player.querySelector("button:hover, :focus-visible"))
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
    if(!on){input.stop();music.pause();}
    deadline=0;
    schedulePreview();
    $("play").textContent=on?"Ⅱ":"▶";
    $("play").setAttribute("aria-label",on?"Пауза":"Продолжить");
  }
  function tour(on) {
    if(mixTimer){
      on=on && group.items.length>1;
      const settings=mix.settings;
      mixTimer.configure({...settings,cycle:on?(settings.cycle==="off"?"ordered":settings.cycle):"off"},index);
    }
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
    const supported=!!gestures[current().id];
    $("lookSettings").hidden=!supported;
    $("restoreScene").hidden=!supported || !!proof;
    if(supported){
      $("showPalette").value=activePalette;
      $("showSpeed").value=s.speed;
      $("speedValue").textContent=s.speed*5+"%";
      $("showSpin").value=s.spin;
      $("spinValue").textContent=s.spin?s.spin+"°/с":"Выкл.";
      $("showGrain").value=s.grain;
      $("grainValue").textContent=s.grain+"%";
      $("showBrightness").value=s.brightness;
      $("brightnessValue").textContent=s.brightness+"%";
      $("showSwatches").replaceChildren(...Object.keys(colors).map(key=>{
        const chip=document.createElement("span");
        chip.style.backgroundColor=s[key];
        return chip;
      }));
    }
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
    if(!proof && !gestures[current().id])edits.set(current().id,values);
    Object.assign(preview.state,values);
    remember();
    sync();
  }
  function select(i,manual=true) {
    if(proof)return;
    if(manual) tour(false);
    index=(i+group.items.length)%group.items.length;
    const preset=current();
    preview.time=preview.orbit=elapsed=0;
    queued=false;
    const profile=mix.profile(preset.id)??edits.get(preset.id);
    activePalette=profile?.palette??"";
    preview.state=mixSettings(preset,profile);
    input.reset();
    restoreControls(signalProperties(preview.state.guide));
    loadPath();
    interaction=lastPresented=undefined;
    sound.clear();
    spectrum=undefined;
    previewTime=0;
    showGesture();
    const shelf=catalogGroups.find(g=>g.items.includes(preset));
    $("series").textContent=String(index+1).padStart(2,"0")+" / "+group.items.length+"   ·   "+(mixTimer?mix.title:shelf.name);
    document.title=preset.name+" · Prismatic";
    $("sceneLabel").textContent=preset.name;
    Array.from(film.children).forEach((el,n)=>el.setAttribute("aria-current",n===index));
    centerFilm();
    history.replaceState(null,"","#show/"+group.id+"/"+preset.id);
    sync();
    if(manual) reveal();
  }
  function centerFilm(){
    if(mode!=="show" || !film.clientWidth || film.scrollWidth<=film.clientWidth)return;
    const active=film.children[index];
    if(!active)return;
    const rect=active.getBoundingClientRect();
    film.scrollLeft+=rect.left+rect.width/2-film.getBoundingClientRect().left-film.clientWidth/2;
  }
  new ResizeObserver(centerFilm).observe(film);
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
      fragment.append(mode==="show"?button:cards.tile(button,img,p));
    }
    (mode==="show"?film:grid).replaceChildren(fragment);
  }
  function route() {
    clip.end(false);
    cards.stop();
    music.unload();
    const route=galleryRoute(location.hash);
    if($("mix").open)$("mix").close();
    if(mixTimer){
      art.style.opacity=$("graphics").style.opacity="";
      mixTimer=null;
    }
    if(location.hash.startsWith("#show/mix") && mix.items().length){
      const items=mix.items();
      const id=location.hash.split("/")[2];
      route.collection={id:"mix",items};
      route.index=Math.max(0,items.findIndex(p=>p.id===id));
      route.auto=!id && mix.settings.cycle!=="off";
      if(mode==="gallery")mixReturn=group.id;
      mixTimer=createSignalPlaylist(items,p=>select(items.indexOf(p),false),
        p=>renderer.prepare(p.settings.layout),
        opacity=>{art.style.opacity=$("graphics").style.opacity=String(opacity);});
    }
    player.classList.toggle("assembling",!!mixTimer);
    $("backGallery").textContent=mixTimer?"← Подборка":"← Галерея";
    $("tour").disabled=!!mixTimer && route.collection.items.length===1;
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
      if(previous!=="show")$("gallerySearch").value="";
      cards.filter();
      $("interactiveSet").hidden=!["all","series","signal","tau","resonance"].includes(group.id);
      for(const b of $("collections").children)
        b.setAttribute("aria-pressed",b.dataset.id===group.id);
      $("collections").querySelector('[aria-pressed="true"]').scrollIntoView({block:"nearest",inline:"nearest"});
      $("gallery").scrollTop=0;
      if(previous==="show"){
        if(grid.children[index]?.hidden){
          $("gallerySearch").value="";
          cards.filter();
        }
        grid.children[index]?.querySelector("[data-scene]")?.focus({preventScroll:true});
        grid.children[index]?.scrollIntoView({block:"nearest"});
      }
    }else{
      play(!reduced.matches);
      select(route.index,false);
      tour(route.auto);
      player.tabIndex=-1;
      player.focus({preventScroll:true});
    }
  }

  for(const c of [collections[0],...collections.filter(g=>g.id==="series"),...catalogGroups]){
    const button=document.createElement("button");
    button.dataset.id=c.id;
    button.textContent=c.id==="series"?"Интерактивные":c.name;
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
  $("backGallery").onclick=()=>{
    if(mixTimer){
      go("gallery/"+mixReturn);
      mix.show();
    }else go("gallery/"+group.id);
  };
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
  for(const [id,name] of Object.entries(paletteNames))$("showPalette").add(new Option(name,id));
  $("showPalette").onchange=e=>{
    activePalette=e.target.value;
    const source=activePalette?colorValues(palettes[activePalette]):proof?state:{...base,...current().settings};
    adjust(Object.fromEntries(Object.keys(colors).map(key=>[key,source[key]])));
  };
  $("showSpeed").oninput=e=>adjust({speed:+e.target.value});
  $("showSpin").oninput=e=>adjust({spin:+e.target.value});
  $("showGrain").oninput=e=>adjust({grain:+e.target.value});
  $("showBrightness").oninput=e=>adjust({brightness:+e.target.value});
  $("restoreScene").onclick=()=>{
    if(savedPath()?.path && !confirm("Сбросить настройки этой сцены, включая нарисованный путь?"))return;
    mix.save(current().id,null);
    select(index);
    notify("Исходные настройки восстановлены");
  };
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
    activePalette="";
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
      const {guide,dirt,markings,markSeed,grain,brightness,speed,spin}=exportSettings();
      const palette=Object.fromEntries(Object.keys(colors).map(key=>[key,preview.state[key]]));
      route();
      updateSettings({guide,dirt,markings,markSeed,grain,brightness,speed,spin,...palette});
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
      if($("mix").open)return;
      if(cards.keys(e))return;
      if(e.key==="Escape") go("studio");
      return;
    }
    reveal();
    if(clip.active){
      if(e.key==="Escape")clip.end(false);
      else if(e.code==="KeyV" && !e.repeat)clip.end(true);
      else if(e.code==="Enter" && !e.repeat && !e.target.matches("button"))input.pulse();
      return;
    }
    if(e.key==="Escape"){
      if(quiet)setQuiet(false);
      else if(!$("tune").hidden) tuning(false);
      else if(!document.fullscreenElement) (proof?$("resumeStudio"):$("backGallery")).click();
      return;
    }
    if(e.target.matches("input,select,audio")) return;
    if(e.code==="KeyH" && !e.repeat)setQuiet(!quiet);
    if(e.code==="KeyP" && !e.repeat){e.preventDefault();capture();}
    if(e.code==="KeyV" && !e.repeat)$("clipStart").click();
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
    if($("mix").open && e.target.closest?.("#mixOrder"))return;
    if(mode!=="studio"){e.preventDefault();e.stopPropagation();}
  },true);
  window.addEventListener("hashchange",route);
  route();

  function tick(now,dt){
    if(mode==="gallery"){cards.tick(now);return;}
    if(mode!=="show") return;
    if(playing && !document.hidden){
      if(auto && mixTimer){
        mixTimer.tick(dt,input.busy);
        film.style.setProperty("--progress",100*mixTimer.progress+"%");
      }else if(auto){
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
    if(clip.active)clip.frame(now);
    // Give controls their full timeout even after a slow first shader compile.
    if(!lastPresented && !player.classList.contains("idle"))reveal();
    lastPresented={w,h,t:preview.time,view};
    redraw=false;
    if(due) deadline=due;
  }
  return {
    get active(){return mode!=="studio";},
    get needsFrame(){return mode==="studio" || (mode==="gallery" && cards.active) || (mode==="show" && (playing||redraw));},
    tick,refresh(){if(mode==="show")sync();},stop(){cards.stop();redraw=false;play(false);}
  };
}
