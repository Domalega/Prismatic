"use strict";

// Store UTF-8 filenames and already encoded assets without a network dependency.
function sceneZip(files) {
  const encoder = new TextEncoder();
  const table = Uint32Array.from({length:256},(_,i)=>{
    for(let n=0;n<8;n++) i=(i>>>1)^((i&1)?0xedb88320:0);
    return i;
  });
  const local=[], central=[];
  let offset=0, size=0;
  function header(bytes,signature) {
    const view=new DataView(new ArrayBuffer(bytes));
    view.setUint32(0,signature,true);
    return view;
  }
  for(const [path,value] of Object.entries(files)) {
    const name=encoder.encode(path);
    const data=typeof value==="string"?encoder.encode(value):value;
    let crc=0xffffffff;
    for(const byte of data) crc=table[(crc^byte)&255]^(crc>>>8);
    const entry=header(30,0x04034b50);
    entry.setUint16(4,20,true);
    entry.setUint16(6,0x800,true);
    entry.setUint16(12,33,true);
    entry.setUint32(14,~crc,true);
    entry.setUint32(18,data.length,true);
    entry.setUint32(22,data.length,true);
    entry.setUint16(26,name.length,true);
    const index=header(46,0x02014b50);
    index.setUint16(4,20,true);
    new Uint8Array(index.buffer,6,26).set(new Uint8Array(entry.buffer,4));
    index.setUint32(42,offset,true);
    local.push(entry.buffer,name,data);
    central.push(index.buffer,name);
    offset+=30+name.length+data.length;
    size+=46+name.length;
  }
  const end=header(22,0x06054b50);
  end.setUint16(8,central.length/2,true);
  end.setUint16(10,central.length/2,true);
  end.setUint32(12,size,true);
  end.setUint32(16,offset,true);
  return new Blob([...local,...central,end.buffer],{type:"application/zip"});
}

// Read only an expected JSON member. Never extract or execute imported scripts.
async function readArchiveData(file,member,maxBytes=144*1024*1024) {
  if(file.size>maxBytes) throw Error("Файл больше "+(maxBytes/1048576)+" МБ.");
  let bytes=new Uint8Array(await file.arrayBuffer());
  const decoder=new TextDecoder();
  if(file.name.toLowerCase().endsWith(".zip")) {
    const view=new DataView(bytes.buffer);
    let data;
    for(let i=0;i+30<=bytes.length && view.getUint32(i,true)===0x04034b50;) {
      const length=view.getUint32(i+18,true);
      const nameEnd=i+30+view.getUint16(i+26,true);
      const start=nameEnd+view.getUint16(i+28,true);
      if(start+length>bytes.length) break;
      const name=decoder.decode(bytes.subarray(i+30,nameEnd));
      if(name.endsWith("/"+member) && view.getUint16(i+8,true)===0) {
        data=bytes.subarray(start,start+length);
        break;
      }
      i=start+length;
    }
    if(!data) throw Error("Нужен архив Prismatic с файлом "+member+".");
    bytes=data;
  }
  return JSON.parse(decoder.decode(bytes));
}

async function readSceneFile(file) {
  const doc=await readArchiveData(file,"scene.json");
  if(doc?.format!=="prismatic-scene-v1" || !Number.isInteger(doc.settings?.layout) ||
     !layouts[doc.settings.layout] || !Array.isArray(doc.layers) || typeof doc.name!=="string")
    throw Error("Нужна сцена Prismatic.");
  const settings={...base,...normalizeSettings(doc.settings),autoRandom:false};
  if(settings.parts.some(p=>p.asset)) {
    const assets=await unpackAssets(settings.parts,doc.assets);
    // Archive identifiers must never overwrite another saved scene's geometry.
    const ids=new Map(Array.from(assets.keys(),id=>[id,crypto.randomUUID()]));
    for(const part of settings.parts) if(part.asset) part.asset=ids.get(part.asset);
    await storeModels(new Map(Array.from(assets,([id,asset])=>[ids.get(id),asset])));
  }
  return {
    name:doc.name.slice(0,60),
    settings,
    layers:JSON.stringify(doc.layers),
    time:Number.isFinite(doc.time)?doc.time:0,
    orbit:Number.isFinite(doc.orbit)?doc.orbit%360:0,
    warp:typeof doc.warp==="string"?doc.warp:"",
  };
}

function signalProperties(guide){
  const props={
    reactive:{type:"bool",text:"Реакция на курсор и щелчок",value:true,order:29},
    response:{type:"slider",text:"Сила реакции, %",value:100,min:10,max:100,precision:0,order:32,condition:"reactive.value"},
    linger:{type:"slider",text:"Задержка возврата, с",value:1.6,min:.2,max:6,precision:1,order:33,condition:"reactive.value"},
    soundmotion:{type:"bool",text:"Реакция на звук",value:false,order:34},
    soundgain:{type:"slider",text:"Сила реакции на звук, %",value:70,min:5,max:100,precision:0,order:35,condition:"soundmotion.value"},
    dragrotate:{type:"bool",text:"Вращение мышью",value:true,order:30},
    sensitivity:{type:"slider",text:"Чувствительность, %",value:100,min:25,max:200,precision:0,order:31},
    pilot:{type:"combo",text:"Путь при простое",value:"off",order:39,condition:"reactive.value",options:[
      {label:"Только вручную",value:"off"},{label:"Авторский путь",value:"scene"},
    ]},
    period:{type:"slider",text:"Длина цикла, с",value:14,min:5,max:60,precision:0,order:40,
      condition:"reactive.value && pilot.value != 'off'"},
    impulses:{type:"bool",text:"Импульсы на пути",value:true,order:41,
      condition:"reactive.value && pilot.value != 'off'"},
  };
  if(guide?.path)props.pilot.options.push({label:"Мой путь",value:"path"});
  if(guide)for(const [key,control] of Object.entries(props))control.value=guide[key]??control.value;
  return props;
}

function playlistProperties(){
  return {
    cycle:{type:"combo",text:"Смена сцен",value:"off",order:36,options:[
      {label:"Только выбранная",value:"off"},
      {label:"По порядку",value:"ordered"},
      {label:"Вперемешку без повторов",value:"shuffle"},
    ]},
    duration:{type:"slider",text:"Время на сцену, с",value:90,min:20,max:900,precision:0,order:37,
      condition:"cycle.value != 'off'"},
    transition:{type:"bool",text:"Затемнение при смене",value:true,order:38,
      condition:"cycle.value != 'off'"},
  };
}

// Keep elapsed playback time independent of animation speed and system time.
// Automatic selection never overwrites the user's explicit scene property.
function createSignalPlaylist(scenes,select,prepare,fade,random=Math.random){
  let mode="off",duration=90,transition=true,current=0,seconds=0;
  let queue=[],prepared=false,fadeIn=0,opacity=1;
  function shade(value){
    if(value===opacity)return;
    opacity=value;
    fade(value);
  }
  function restart(index){
    current=index;
    seconds=fadeIn=0;
    queue=[];
    prepared=false;
    shade(1);
  }
  function fill(){
    if(mode==="ordered"){
      queue=[(current+1)%scenes.length];
      return;
    }
    // The pinned scene is already visible at the start of the first cycle.
    queue=scenes.map((_,i)=>i);
    for(let i=queue.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [queue[i],queue[j]]=[queue[j],queue[i]];
    }
    if(queue.at(-1)===current)[queue[0],queue[queue.length-1]]=[queue.at(-1),queue[0]];
  }
  return {
    get progress(){return seconds/duration;},
    configure(values,manualIndex){
      const nextMode=values.cycle,d=Math.max(20,Math.min(900,values.duration));
      if(manualIndex>=0 || nextMode!==mode || d!==duration || values.transition!==transition){
        mode=nextMode;duration=d;transition=values.transition;
        restart(manualIndex>=0?manualIndex:current);
        if(mode==="shuffle"){
          fill();
          queue.splice(queue.indexOf(current),1);
        }
      }
    },
    tick(dt,busy){
      if(mode==="off" || scenes.length<2)return;
      if(fadeIn>0){
        fadeIn=Math.max(0,fadeIn-dt);
        shade(1-fadeIn/.58);
      }
      // Finishing a drag or impulse always leaves time to see the result.
      if(busy && seconds>duration-3){
        seconds=duration-3;
        shade(1);
      }
      seconds+=dt;
      // Cold study shaders can take over five seconds to link in Wallpaper
      // Engine. Queue one program early, without changing the fade timing.
      if(seconds<duration-12)return;
      if(!queue.length)fill();
      if(!prepared){prepare(scenes[queue.at(-1)]);prepared=true;}
      if(transition && seconds>=duration-.42)shade(Math.max(0,(duration-seconds)/.42));
      if(seconds<duration || busy)return;
      current=queue.pop();
      prepared=false;
      seconds=0;
      fadeIn=transition?.58:0;
      select(scenes[current]);
    },
  };
}

function seriesProject(scenes) {
  const project={title:"Prismatic // Сигнал 02 · Интерактив",type:"web",file:"index.html",preview:"preview.jpg",
    contentrating:"Everyone",tags:["Sci-Fi","Abstract"],
    description:`Интерактивных сцен в коллекции — ${scenes.length}. Ведите курсор, удерживайте кнопку для усиления импульса или потяните для вращения. Выберите готовый путь, смену сцен и реакцию на звук.`,
    general:{supportsaudioprocessing:true,properties:{
      ...signalProperties(),
      ...playlistProperties(),
      scene:{type:"combo",text:"Сцена",value:scenes[0].id,order:0,
      options:scenes.map(p=>({label:p.name,value:p.id}))}}}};
  const props=project.general.properties;
  props.palette={type:"combo",text:"Цветовая схема",order:1,value:"original",options:[
    {label:"Исходная палитра сцены",value:"original"},{label:"Свои цвета",value:"custom"},
    ...Object.entries(paletteNames).map(([value,label])=>({value,label}))]};
  let order=2;
  function slider(key,label,auto=false){
    const [name,min,max]=ranges[key];
    const initial=auto?min-1:scenes[0].settings[key];
    props[key.toLowerCase()]={type:"slider",text:label||name,
      min:auto?initial:min,max,value:initial,precision:0,order:order++};
  }
  slider("dirt",null,true);
  slider("grain",null,true);
  slider("brightness");
  props.monochrome={type:"bool",text:"Чёрно-белый режим",value:false,order:order++};
  for(const [key,text] of Object.entries(colors)){
    props["custom"+key]={type:"color",text,value:rgb(colorValues(palettes.Ash)[key]).join(" "),
      condition:"palette.value == 'custom'",order:order++};
  }
  slider("speed");
  slider("spin");
  props.markings={type:"bool",text:"Надписи и маркировка",value:true,order:order++};
  slider("markSeed","Вариант надписей",true);
  slider("markCount","Количество блоков");
  slider("markSize","Размер надписей");
  slider("markOpacity","Непрозрачность надписей");
  return project;
}

function sceneProject(title,settings) {
  const properties={};
  const controls=["animate","speed","brightness","fps"];
  if(canOrbit(settings)) controls.splice(2,0,"spin","dirt");
  if(isAnomaly(settings.layout) || isStudy(settings.layout) || settings.markings)
    controls.push("markings","markSeed","markCount","markSize","markOpacity");
  controls.forEach((key,order)=>{
    if(key==="animate" || key==="markings")
      properties[key]={type:"bool",text:key==="animate"?"Анимация":"Маркировка",value:settings[key],order};
    else {
      const [text,min,max]=ranges[key];
      properties[key]={type:"slider",text,value:settings[key],min,max,precision:0,order};
    }
  });
  if(isAnomaly(settings.layout)||isStudy(settings.layout))Object.assign(properties,signalProperties(settings.guide));
  const general={properties};
  if(properties.soundmotion)general.supportsaudioprocessing=true;
  return {title,description:"Prismatic · "+layouts[settings.layout],type:"web",
    file:"index.html",preview:"preview.jpg",general};
}

// Apply drag offsets to the authored pose. The scene clock and animated
// parts continue independently, including while the mouse is held down.
function signalControls(scenes,home) {
  let pose=scenes[0].settings;
  // Wallpaper Engine sends partial updates. Keep the selected overrides
  // separate from both the original presets and the live camera pose.
  const properties=project.general.properties;
  const selected=Object.fromEntries(Object.entries(properties).map(([k,p])=>[k,p.value]));
  const adjustments={dirt:"dirt",grain:"grain",brightness:"brightness",speed:"speed",
    spin:"spin",markseed:"markSeed",marksize:"markSize",markcount:"markCount",markopacity:"markOpacity"};
  function customize(values){
    for(const [key,p] of Object.entries(properties)){
      if(!Object.hasOwn(values,key))continue;
      const v=values[key].value;
      if(p.type==="slider" && Number.isFinite(+v))
        selected[key]=Math.max(p.min,Math.min(p.max,Number((+v).toFixed(p.precision))));
      if(p.type==="bool")selected[key]=[true,1,"true"].includes(v);
      if(p.type==="combo" && p.options.some(o=>o.value===v))selected[key]=v;
      if(p.type==="color" && typeof v==="string"){
        const channels=v.trim().split(/\s+/).map(Number);
        if(channels.length===3 && channels.every(c=>c>=0 && c<=1))
          selected[key]="#"+channels.map(c=>Math.round(c*255).toString(16).padStart(2,"0")).join("");
      }
    }
    if(properties.profiles){
      // The project carries per-scene settings. A separate switch lets the
      // user override them without losing the originals or any drawn paths.
      const inputs=selected.profiles?signalProperties(pose.guide):Object.fromEntries(
        Object.entries(selected).map(([key,value])=>[key,{value}]));
      signalInput.configure(inputs);
      signalSpectrum?.configure(inputs);
      if(selected.profiles){
        for(const field of [...Object.values(adjustments),"monochrome","markings",...Object.keys(colors)])
          state[field]=pose[field];
        return;
      }
    }
    for(const [key,field] of Object.entries(adjustments)){
      const value=selected[key];
      const auto=key==="dirt" || key==="grain" || key==="markseed";
      state[field]=auto && properties[key].min===value ? pose[field] : value;
    }
    state.monochrome=selected.monochrome;
    state.markings=selected.markings;
    for(const key of Object.keys(colors)){
      const custom=selected["custom"+key];
      state[key]=selected.palette==="custom"
        ? (custom.startsWith("#")?custom:signalPalettes.Ash[key])
        : signalPalettes[selected.palette]?.[key]??pose[key];
    }
  }
  function choose(preset){
    if(preset.settings!==pose){
      pose=preset.settings;
      Object.assign(state,pose);
      state.guide=pose.guide;
      Object.assign(home,{yaw:pose.yaw,pitch:pose.pitch});
      signalInput.reset();
      signalSpectrum?.clear();
      time=orbit=lastTick=nextDraw=0;
      customize({});
      graphics.refresh();
      dirty=true;
    }
  }
  const playlist=createSignalPlaylist(scenes,choose,
    preset=>renderer?.prepare(preset.settings.layout),
    opacity=>{art.style.opacity=$("graphics").style.opacity=String(opacity);});
  return {update(values){
    customize(values);
    const pinned=scenes.findIndex(p=>p.id===selected.scene);
    const manual=values.scene || values.cycle && selected.cycle==="off";
    if(manual && pinned>=0)choose(scenes[pinned]);
    playlist.configure(selected,manual?pinned:-1);
  },tick:dt=>playlist.tick(dt,signalInput.busy)};
}

// Standalone playback has no editable project state.
async function playScene(scenes) {
  document.title=project.title;
  brush.load(warp);
  graphics.refresh();
  const home={yaw:state.yaw,pitch:state.pitch};
  if(project.general.properties.soundmotion){
    signalSpectrum=createSignalSpectrum();
    signalSpectrum.configure(project.general.properties);
    graphics.setSpectrumMotion(signalSpectrum);
  }
  if(project.general.properties.reactive){
    signalInput=createSignalInput(document.documentElement,()=>!paused,(yaw,pitch)=>{
      state.yaw=home.yaw+yaw;
      state.pitch=home.pitch+pitch;
      dirty=true;
    });
    signalInput.configure(project.general.properties);
  }
  signalPlaylist=scenes && signalControls(scenes,home);
  signalPlaylist?.update(project.general.properties);
  let hostPaused=false,contextLost=false;
  window.wallpaperPropertyListener={
    applyUserProperties(values) {
      signalInput?.configure(values);
      signalSpectrum?.configure(values);
      if(signalPlaylist) signalPlaylist.update(values);
      else for(const [key,control] of Object.entries(project.general.properties)) {
        if(!Object.hasOwn(values,key) || !Object.hasOwn(state,key)) continue;
        const value=values[key].value;
        if(control.type==="bool") state[key]=value===true || value===1 || value==="true";
        else if(Number.isFinite(+value)) state[key]=Math.max(control.min,Math.min(control.max,+value));
      }
      graphics.refresh();
      dirty=true;
    },
    applyGeneralProperties(values) {
      hostFPS=Number(values.fps?.value ?? values.fps)||60;
    },
    setPaused(value) {
      signalInput?.stop();
      signalSpectrum?.clear();
      hostPaused=value;
      paused=hostPaused || contextLost;
      lastTick=nextDraw=0;
      dirty=true;
    },
  };
  if(state.parts.some(p=>p.asset)) {
    const assets=await unpackAssets(state.parts,modelFiles);
    assets.forEach((asset,id)=>meshLibrary.set(id,asset));
  }
  function start() {
    try {
      renderer=createRenderer(art,brush);
      $("error").hidden=true;
      dirty=true;
    } catch(error) { showRenderError(error.message); }
  }
  art.addEventListener("webglcontextlost",event=>{
    event.preventDefault();
    contextLost=paused=true;
    signalInput?.stop();
    signalSpectrum?.clear();
  });
  art.addEventListener("webglcontextrestored",()=>{
    start();
    contextLost=false;
    paused=hostPaused;
    lastTick=nextDraw=0;
  });
  start();
  if(renderer) requestAnimationFrame(frame);
}

// Classic scripts also work on file://, where fetch of sibling files is blocked.
// Serialize trusted renderer functions and data separately. User text is always
// JSON in an external script, never interpolated into markup or function bodies.
function sceneScript(project,scene,signalScenes) {
  const {settings:state,time,orbit}=scene;
  const values={project,state:scene.settings,warp:scene.warp,layers:scene.layers,
    colors,fonts,widgetNames,layerNames,labLayouts,anomalyModels,vertex,blurFragment};
  const layout=scene.settings.layout;
  if(isStudy(layout)) values.studyFragments={[layout]:studyFragments[layout]};
  else if(isSignal(layout)) values.signalFragments={[layout]:signalFragments[layout]};
  else if(isAnomaly(layout)) values.anomalyFragment=anomalyFragment;
  else values.fragment=fragment;
  const functions={$,rgb,sceneId,isAnomaly,isSignal,isStudy,supportsFleet,isShipLayout,isObject,isPackage,flightModel,canOrbit,
    createRenderer,hasScenery,createGraphics,createBrush,makeLayer,widgetProperties,drawWidget,
    liveCaption,drawSymbol,drawMarkings,animatedPart,viewSettings,nextFrameTime,frame,showRenderError,playScene};
  if(hasScenery(layout)) Object.assign(functions,{createScenery,sceneryMesh});
  if(scene.assets) {
    values.modelFiles=scene.assets;
    Object.assign(functions,{createModelDrawer,modelTransform,modelBytes,checkModelBudget,prepareAsset,unpackAssets});
  }
  if(isSignal(layout)) functions.flightView=flightView;
  if(layout===38 || signalScenes)functions.createMercury=createMercury;
  if(layout===50 || signalScenes?.some(p=>p.settings.layout===50))functions.createClavier=createClavier;
  if(flightModel(state)) {
    values.wearGLSL=wearGLSL;
    Object.assign(functions,{flightMesh,flightView,flightLights,createShipPass});
    if(flightModel(state)===2) functions.marathonMesh=marathonMesh;
  }
  if(isPackage(state.layout)) {
    Object.assign(functions,{packLabel,packSurface,createPackPass});
    values.plasticGLSL=plasticGLSL;
    if(!isStudy(layout)) values.packFragment=packFragment;
  }
  if(isObject(layout) && !isStudy(layout)) values.objectFragment=objectFragment;
  if(isAnomaly(layout)||isStudy(layout)) Object.assign(functions,{createSignalPilot,createSignalInput,createSignalSpectrum});
  if(signalScenes){
    functions.signalControls=signalControls;
    functions.createSignalPlaylist=createSignalPlaylist;
    values.signalPalettes=Object.fromEntries(Object.keys(paletteNames).map(key=>[key,colorValues(palettes[key])]));
    Object.assign(values,{signalScenes,signalFragments,studyFragments,wearGLSL,plasticGLSL});
    if(signalScenes.some(p=>isAnomaly(p.settings.layout) && !isSignal(p.settings.layout)))
      values.anomalyFragment=anomalyFragment;
    Object.assign(functions,{signalProperties,flightMesh,flightView,flightLights,createShipPass,marathonMesh,
      packLabel,packSurface,createPackPass,createScenery,sceneryMesh});
  }
  const data=Object.entries(values).map(([name,value])=>"const "+name+"="+JSON.stringify(value)+";");
  const code=Object.entries(functions).map(([name,fn])=>"const "+name+"="+fn.toString()+";");
  return ['"use strict";',...data,...code,
    'const dateFormat=new Intl.DateTimeFormat("ru-RU",{weekday:"short",day:"2-digit",month:"long"});',
    'const isWallpaper=true;',
    'let renderer,signalInput,signalSpectrum,signalPlaylist,displayedMinute,paused=false,dirty=true,hostFPS=60,nextDraw=0,lastTick=0;',
    'let time='+JSON.stringify(time)+',orbit='+JSON.stringify(orbit)+';',
    'const art=$("art"),brush=createBrush(art,false,()=>{dirty=true;});',
    'const graphics=createGraphics($("graphics"),true,layers);',
    'const meshLibrary=new Map();',
    'playScene('+(signalScenes?'signalScenes':'')+').catch(error=>showRenderError(error.message));'].join("\n");
}

function wallpaperHTML(){
  return '<!doctype html><html lang="ru"><meta charset="utf-8">'+
    '<style>body{margin:0;overflow:hidden;background:#08080b;color:white}canvas{position:absolute;inset:0;width:100%;height:100%}#error{position:relative}</style>'+
    '<canvas id="art"></canvas><canvas id="graphics"></canvas><div id="error" hidden></div><script src="scene.js"></script></html>';
}

function wallpaperArchive(title,source={state,time,orbit,brush,graphics}) {
  const {state,time,orbit,brush,graphics}=source;
  const project=sceneProject(title,state);
  const scene={format:"prismatic-scene-v1",name:title,time,orbit,warp:brush.serialize(),
    layers:graphics.sceneLayers(),settings:{...state,autoRandom:false,
      parts:flightModel(state)?state.parts.filter(p=>!p.hidden):[]}};
  if(scene.settings.parts.some(p=>p.asset)) scene.assets=packedAssets(scene.settings.parts);
  const preview=document.createElement("canvas");
  const ratio=art.clientWidth/art.clientHeight;
  preview.width=Math.max(1,Math.round(960*Math.min(1,ratio)));
  preview.height=Math.max(1,Math.round(960/Math.max(1,ratio)));
  const exporter=createRenderer(preview,brush);
  try {
    exporter.draw(preview.width,preview.height,time,viewSettings(state,time,orbit));
    const jpg=graphics.composite(preview).toDataURL("image/jpeg",.92);
    const folder="Prismatic - "+title.replace(/[\\/:*?"<>|\x00-\x1f]/g,"-").replace(/[. ]+$/,"");
    return {folder,blob:sceneZip({
      [folder+"/project.json"]:JSON.stringify(project,null,2),
      [folder+"/index.html"]:wallpaperHTML(),
      [folder+"/scene.json"]:JSON.stringify(scene),
      [folder+"/scene.js"]:sceneScript(project,scene),
      [folder+"/preview.jpg"]:Uint8Array.from(atob(jpg.split(",")[1]),c=>c.charCodeAt(0)),
    })};
  } finally { exporter.dispose(); }
}

function saveWallpaperScene() {
  try {
    const title=$("wallName").value.trim()||$("compositionName").textContent;
    const {folder,blob}=wallpaperArchive(title);
    const url=URL.createObjectURL(blob);
    download(url,folder+".zip");
    setTimeout(()=>URL.revokeObjectURL(url),10000);
    notify("Архив сцены готов");
  } catch(error) { notify("Не удалось собрать сцену. "+error.message); }
}
