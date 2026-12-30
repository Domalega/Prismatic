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

// Read only the editable JSON in our own uncompressed archive. Never run or
// extract scripts supplied in a file opened by the user.
async function readSceneFile(file) {
  if(file.size>144*1024*1024) throw Error("Файл больше 144 МБ.");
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
      if(name.endsWith("/scene.json") && view.getUint16(i+8,true)===0) {
        data=bytes.subarray(start,start+length);
        break;
      }
      i=start+length;
    }
    if(!data) throw Error("Выберите архив Prismatic или распакованный scene.json.");
    bytes=data;
  }
  const doc=JSON.parse(decoder.decode(bytes));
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
  return {title,description:"Prismatic · "+layouts[settings.layout],type:"web",
    file:"index.html",preview:"preview.jpg",general:{properties}};
}

// Standalone playback has no catalog, randomizer or editable project state.
async function playScene() {
  document.title=project.title;
  brush.load(warp);
  graphics.refresh();
  window.wallpaperPropertyListener={
    applyUserProperties(values) {
      for(const [key,control] of Object.entries(project.general.properties)) {
        if(!Object.hasOwn(values,key)) continue;
        const value=values[key].value;
        if(control.type==="bool") state[key]=value===true || value===1 || value==="true";
        else if(Number.isFinite(+value)) state[key]=Math.max(control.min,Math.min(control.max,+value));
      }
      graphics.refresh();
      dirty=true;
    },
    applyGeneralProperties(values) {
      hostFPS=Number(values.fps?.value)||60;
    },
    setPaused(value) {
      paused=value;
      lastTick=0;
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
  art.addEventListener("webglcontextlost",event=>{event.preventDefault();paused=true;});
  art.addEventListener("webglcontextrestored",()=>{start();paused=false;});
  start();
  if(renderer) requestAnimationFrame(frame);
}

// Classic scripts also work on file://, where fetch of sibling files is blocked.
// Serialize trusted renderer functions and data separately. User text is always
// JSON in an external script, never interpolated into markup or function bodies.
function sceneScript(project,scene) {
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
  const data=Object.entries(values).map(([name,value])=>"const "+name+"="+JSON.stringify(value)+";");
  const code=Object.entries(functions).map(([name,fn])=>"const "+name+"="+fn.toString()+";");
  return ['"use strict";',...data,...code,
    'const dateFormat=new Intl.DateTimeFormat("ru-RU",{weekday:"short",day:"2-digit",month:"long"});',
    'const isWallpaper=true;',
    'let renderer,displayedMinute,paused=false,dirty=true,hostFPS=60,nextDraw=0,lastTick=0;',
    'let time='+JSON.stringify(time)+',orbit='+JSON.stringify(orbit)+';',
    'const art=$("art"),brush=createBrush(art,false,()=>{dirty=true;});',
    'const graphics=createGraphics($("graphics"),true,layers);',
    'const meshLibrary=new Map();',
    'playScene().catch(error=>showRenderError(error.message));'].join("\n");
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
    const html='<!doctype html><html lang="ru"><meta charset="utf-8">'+
      '<style>body{margin:0;overflow:hidden;background:#08080b;color:white}canvas{position:absolute;inset:0;width:100%;height:100%}#error{position:relative}</style>'+
      '<canvas id="art"></canvas><canvas id="graphics"></canvas><div id="error" hidden></div><script src="scene.js"></script></html>';
    return {folder,blob:sceneZip({
      [folder+"/project.json"]:JSON.stringify(project,null,2),
      [folder+"/index.html"]:html,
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
