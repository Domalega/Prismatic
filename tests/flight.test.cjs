// Run with node --test tests/flight.test.cjs. The editor uses classic scripts.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..", "Prismatic");
const source = ["palette-data", "settings", "catalog", "marathon", "fleet", "studio", "scenery", "scene-export", "model-assets", "model-import"]
  .map(name => fs.readFileSync(path.join(root, "assets", name + ".js"), "utf8"))
  .join("\n");
const api = vm.runInNewContext(source + `
  // Keep imported escort meshes in memory instead of using browser IndexedDB.
  storeModels=async records=>{for(const [id,mesh] of records) meshLibrary.set(id,mesh);};
  ({base, surfaceDefaults, presets, signalPresets, studyPresets, isPackage, isObject, flightModel, flightMesh, flightView, flightGLB, normalizeSettings,
    normalizeParts, animatedPart, sceneId, wallpaperDefaults, wallpaperConfig, wallpaperSettings,
    sceneProject, sceneZip, readSceneFile, meshLibrary, parseOBJ, parseGLB, readModel,
    prepareAsset, packedAssets, unpackAssets, checkModelBudget, hasScenery, sceneryMesh, collections, galleryRoute,nextFrameTime})
`, { Blob, TextEncoder, TextDecoder, btoa, atob, crypto:require("node:crypto").webcrypto });

const quad = "v 2 -1 0\nv 4 -1 0\nv 4 1 0\nv 2 1 0\nf -4 -3 -2 -1";
const asset = "1b81d261-0956-4402-9398-c0b7ad19bdbb";

test("frame pacing preserves fractional intervals and drops missed deadlines",()=>{
  for(const hz of [60,75,120,144,165]){
    for(const fps of [15,30,60]){
      let deadline=0,frames=0;
      for(let i=0;i<hz*10;i++){
        const now=Math.round(10000*i/hz)/10;
        const next=api.nextFrameTime(now,deadline,fps);
        if(next){frames++;deadline=next;}
      }
      assert.equal(frames,fps*10,hz+" Hz at "+fps+" fps");
    }
  }
  const resumed=api.nextFrameTime(1000,250,30);
  assert.ok(resumed>1033 && resumed<1034);
  assert.equal(api.nextFrameTime(1017,resumed,30),0);
});

test("gallery covers each built-in preset exactly once and keeps stable links",()=>{
  const all=api.galleryRoute("#gallery").collection;
  assert.deepEqual([...all.items.map(p=>p.id)].sort(),[...api.presets.map(p=>p.id)].sort());
  assert.equal(new Set(all.items.map(p=>p.id)).size,all.items.length);
  for(const group of api.collections){
    for(const [index,preset] of group.items.entries()){
      const link=api.galleryRoute("#show/"+group.id+"/"+preset.id);
      assert.equal(link.auto,false);
      assert.equal(link.collection.items[link.index],preset);
      assert.equal(link.index,index);
      assert.ok(fs.existsSync(path.join(root,"assets","presets",preset.id+".jpg")));
    }
  }
});

test("tour entry points and fallback routes stay in the same app",()=>{
  assert.equal(api.galleryRoute("").mode,"gallery");
  assert.equal(api.galleryRoute("").collection.id,"all");
  assert.equal(api.galleryRoute("#studio").mode,"studio");
  assert.equal(api.galleryRoute("#unknown").mode,"studio");
  assert.equal(api.galleryRoute("#show/unknown").collection.id,"all");
  assert.equal(api.galleryRoute("#show/signal").collection.items.length,12);
  const series=api.galleryRoute("#show/series");
  assert.equal(series.auto,true);
  assert.equal(series.collection.items.length,20);
  assert.equal(api.galleryRoute("#show/resonance").collection.items.length,4);
  const tau=api.galleryRoute("#show/tau");
  assert.equal(tau.collection.items[tau.index].id,"undertow");
});

test("instance paths loop independently without moving the stored transforms",()=>{
  const [a,b,c]=api.normalizeParts([
    {asset,kind:6,x:3,motion:{path:2,period:4,dx:10,vy:-30}},
    {asset,kind:6,motion:{path:4,points:[[0,0,0],[4,2,1],[-4,3,1]],period:6,vx:45}},
    {kind:0,motion:{paused:true,path:1,vx:8}}
  ]);
  assert.equal(api.animatedPart(a,4).x,13);
  assert.equal(api.animatedPart(a,2).ry,-60);
  assert.equal(api.animatedPart(b,2).x,4);
  assert.equal(api.animatedPart(b,2).rx,90);
  assert.equal(api.animatedPart(b,6).x,0);
  assert.equal(api.animatedPart(b,2).travelRadius,api.animatedPart(b,3).travelRadius);
  assert.equal(api.animatedPart(c,3),c);
  assert.equal(a.x,3);
});

test("OBJ polygons, relative indices, centering and generated normals", async()=>{
  const mesh=await api.prepareAsset(await api.readModel(new File([quad],"panel.OBJ")));
  assert.equal(mesh.vertices.length,66);
  assert.deepEqual([...mesh.vertices.slice(0,6)],[-.5,-.5,0,0,0,1]);
  assert.equal(mesh.groups[0].count,6);
  assert.throws(()=>api.parseOBJ(quad+"\nf 1 2 7"));
  await assert.rejects(api.readModel(new File([quad],"panel.blend")),/GLB/);
  await assert.rejects(api.readModel(new File([quad],"broken.glb")));
});

test("GLB preserves independent transforms, shares copies and skips hidden nodes", async()=>{
  api.meshLibrary.set(asset,api.parseOBJ(quad));
  const p={asset,kind:6,mat:-1,w:20,name:"Крыло"};
  const parts=api.normalizeParts([{...p,x:-20},{...p,x:20,flip:true},{...p,hidden:true}]);
  const buffer=await api.flightGLB({...api.base,parts,model:6}).arrayBuffer();
  const size=new DataView(buffer).getUint32(12,true);
  assert.equal(size%4,0);
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,size)));
  assert.equal(doc.nodes.length,2);
  assert.equal(doc.nodes[0].name,"Крыло");
  assert.equal(doc.meshes.length,1);
  assert.equal(doc.nodes[1].matrix[10],-2);
  const mesh=await api.prepareAsset(api.parseGLB(buffer));
  assert.equal(mesh.vertices.length,132);
  assert.equal(mesh.vertices[0],-.5);
  assert.ok(mesh.vertices[66]>0);
  assert.equal(mesh.vertices[71],-1);
});

test("scene data stores each mesh once and rejects missing or invalid groups", async()=>{
  const mesh=api.parseOBJ(quad);
  api.meshLibrary.set(asset,mesh);
  const parts=api.normalizeParts([{kind:6,asset,w:25},{kind:6,asset,w:10,mat:-1}]);
  const data=JSON.parse(JSON.stringify(api.packedAssets(parts)));
  assert.equal(Object.keys(data).length,1);
  const copies=await api.unpackAssets(parts,data);
  assert.deepEqual(copies.get(asset).vertices,mesh.vertices);
  await assert.rejects(api.unpackAssets(parts,{}));
  data[asset].groups[0].count=9;
  await assert.rejects(api.unpackAssets(parts,data));
  const oversized={vertices:{length:330000*33,byteLength:1},images:[]};
  assert.throws(()=>api.checkModelBudget(parts,new Map([[asset,oversized]])),/640/);
});

test("indexed multi-material ship can be imported as a standalone GLB", async()=>{
  const scene={...api.base,layout:20,model:4};
  const mesh=await api.prepareAsset(api.parseGLB(await api.flightGLB(scene).arrayBuffer()));
  assert.equal(mesh.vertices.length/11,api.flightMesh(scene).length/7);
});

test("legacy scenes and capsule modes keep their IDs and models", () => {
  for (let layout = 0; layout <= 28; layout++) {
    assert.equal(api.flightModel({layout}), [16,17,20].includes(layout) ? 2 : 0);
    assert.equal(api.flightModel({layout, model:1}), 0);
    assert.equal(api.flightModel({layout, model:4}), layout <= 20 ? 4 : 0);
  }
  for (const layout of [29,30]) {
    const state = api.normalizeSettings({layout});
    assert.equal(state.layout,24);
    assert.equal(api.sceneId(state),layout);
  }
});

test("scenery meshes have valid normals, triangle materials and a snow catcher only at the station",()=>{
  const layouts=Array.from({length:47},(_,i)=>i).filter(api.hasScenery);
  assert.deepEqual(layouts,[13,16,18,31,36,39,41]);
  for(const id of layouts){
    const data=api.sceneryMesh(id);
    assert.ok(data.length>100*21 && data.length%21===0 && data.every(Number.isFinite));
    let ground=false;
    for(let i=0;i<data.length;i+=7){
      assert.ok(Math.abs(Math.hypot(data[i+3],data[i+4],data[i+5])-1)<1e-5);
      assert.equal(data[i+6],data[i-i%21+6]);
      if(data[i+6]===8) ground=true;
    }
    assert.equal(ground,id===39);
  }
});

test("offline wallpapers include the scenery renderer and preserve the scene layout",async()=>{
  const layouts={relay:13,transit:16,ash:16,meridian:16,escort:16,citadel:18,dropout:31,overcity:36,updraft:39,blind:41};
  for(const [id,layout] of Object.entries(layouts)){
    const zip=fs.readFileSync(path.join(root,"..","wallpapers",id+".zip"));
    const scene=await api.readSceneFile(new File([zip],id+".zip"));
    assert.equal(scene.settings.layout,layout,id);
    if(id==="escort"){
      assert.equal(scene.settings.parts.length,3);
      assert.ok(scene.settings.parts.every(p=>api.meshLibrary.has(p.asset)));
    }
    assert.ok(zip.includes("const createScenery="),id);
    assert.ok(zip.includes("const sceneryMesh="),id);
  }
});

test("Tau Ceti presets use distinct flight backgrounds and preserve capsule IDs", async () => {
  const options = api.wallpaperConfig(api.base).general.properties.layout.options;
  assert.ok(options.every(o => o.label && !["29","30"].includes(o.value)));
  const ids = ["dropout","undertow","decoy","bloom"];
  for (const [i,id] of ids.entries()) {
    const preset = api.presets.find(p => p.id === id);
    const state = {...api.base,...preset.settings};
    assert.equal(state.layout,31+i);
    assert.equal(options.find(o => +o.value === state.layout).label,preset.name);
    assert.equal(api.sceneId(state),state.layout);
    assert.equal(api.flightModel(state),2+i);
    assert.equal(api.flightModel({...state, model:1}),0);
    assert.equal(api.flightModel({...state, model:4}),4);
    assert.equal(state.animate,true);
    assert.equal(state.autoRandom,false);
    const zip = fs.readFileSync(path.join(root,"..","wallpapers",id+".zip"));
    const scene = await api.readSceneFile(new File([zip],id+".zip"));
    assert.deepEqual({...scene.settings},state);
    assert.equal(scene.layers,"[]");
  }
});

test("Signal 02 scene archives and automatic model assignments match the editor", async () => {
  const models=[4,3,2,5,2,5,4,3];
  assert.equal(api.signalPresets.length,models.length);
  for(const [index,preset] of api.signalPresets.entries()) {
    const state={...api.base,...preset.settings};
    assert.equal(state.layout,35+index);
    assert.equal(api.flightModel(state),models[index]);
    assert.equal(api.flightModel({...state,model:1}),0);
    const zip=fs.readFileSync(path.join(root,"..","wallpapers",preset.id+".zip"));
    const scene=await api.readSceneFile(new File([zip],preset.id+".zip"));
    assert.equal(scene.name,preset.name);
    assert.equal(scene.layers,"[]");
    assert.deepEqual({...scene.settings},state);
    for (const [w,h] of [[390,844],[1920,1080],[3440,1440]]) {
      for (let t=0;t<=16;t+=.5) {
        const view=api.flightView(w,h,t,state);
        assert.ok(Object.values(view).every(Number.isFinite));
        assert.ok(view.action>=0 && view.action<=1);
        assert.ok(view.margin>=1);
      }
    }
  }
});

test("Signal 02 close-ups reuse the correct product pass in standalone exports", async () => {
  assert.equal(api.studyPresets.length,4);
  for (const [i,preset] of api.studyPresets.entries()) {
    const state={...api.base,...preset.settings};
    assert.equal(state.layout,43+i);
    assert.equal(api.flightModel(state),0);
    assert.equal(api.isObject(state.layout),i<3);
    assert.equal(api.isPackage(state.layout),i===3);
    const zip=fs.readFileSync(path.join(root,"..","wallpapers",preset.id+".zip"));
    const scene=await api.readSceneFile(new File([zip],preset.id+".zip"));
    assert.equal(scene.name,preset.name);
    assert.equal(scene.layers,"[]");
    assert.deepEqual({...scene.settings},state);
  }
});

test("split shells and vanes use rigid GPU groups and keep plain rest materials", () => {
  for(const id of ["moult","exploded"]) {
    const state={...api.base,...api.signalPresets.find(p=>p.id===id).settings};
    const rest=api.flightMesh(state), posed=api.flightMesh(state,true);
    assert.equal(rest.length,posed.length);
    const tags=new Set();
    for(let i=6;i<posed.length;i+=21) {
      assert.equal(posed[i],posed[i+7]);
      assert.equal(posed[i],posed[i+14]);
      assert.equal(posed[i]%8,rest[i]);
      if(posed[i]>=512) tags.add(posed[i]-(posed[i]%8));
    }
    assert.deepEqual([...tags].sort(),id==="moult"?[640,648]:[512,520,528,536,544,552]);
    const at=t=>api.flightView(1920,1080,t,state);
    assert.ok(at(0).action>.9 && at(8).action<.1);
    assert.ok(Math.abs(at(0).action-at(16).action)<1e-12);
  }
});

test("dirt and marking settings clamp and survive a Wallpaper Engine round trip", () => {
  const patch=api.normalizeSettings({dirt:-9,markStyle:7,markCount:8,markSize:3,markOpacity:177,
    markSeed:23000,markings:true});
  assert.deepEqual({...patch},{dirt:0,markStyle:4,markCount:4,markSize:65,markOpacity:100,
    markSeed:9999,markings:true});
  const source={...api.base,...api.studyPresets[1].settings,...patch};
  const config=api.wallpaperConfig(source);
  const restored=api.normalizeSettings(api.wallpaperSettings(config.general.properties));
  assert.deepEqual({...restored},source);
  assert.equal(api.base.dirt,0);
  assert.equal(api.base.markings,false);
});

test("generated marks are stable across frames and do not touch the user's layers", () => {
  const code=fs.readFileSync(path.join(root,"assets","graphics.js"),"utf8");
  const draw=vm.runInNewContext(code+"\ndrawMarkings");
  const state=Object.freeze({...api.base,...api.studyPresets[1].settings,markCount:4});
  function record(s){
    const calls=[];
    const pen=new Proxy({}, {get:(_,key)=>(...args)=>calls.push([key,...args])});
    draw(pen,1920,1080,s);
    return calls;
  }
  const first=record(state);
  assert.deepEqual(first,record(state));
  assert.ok(first.some(([name,text])=>name==="fillText" && text.includes("MX")));
  assert.notDeepEqual(first,record({...state,markSeed:42}));
  assert.deepEqual(record({...state,markings:false}),[]);
  assert.deepEqual(record({...state,markOpacity:0}),[]);
});

test("packaged wallpaper and exported settings round-trip", () => {
  const project = JSON.parse(fs.readFileSync(path.join(root,"project.json"),"utf8"));
  const read = config => api.normalizeSettings(api.wallpaperSettings(config.general.properties));
  // The installed Workshop manifest predates the optional surface controls.
  assert.deepEqual({...api.surfaceDefaults,...read(project)}, {...api.wallpaperDefaults});
  for (const preset of api.presets) {
    const state = {...api.base,...preset.settings, equipment:2, modelX:-37, modelScale:125};
    assert.deepEqual({...read(api.wallpaperConfig(state))}, state, preset.id);
    assert.ok(fs.existsSync(path.join(root,"assets","presets",preset.id+".jpg")));
  }
});

test("user parts work alone, on a ship and in the GLB rest mesh", () => {
  const parts=api.normalizeParts(Array.from({length:6},(_,kind)=>({
    kind,mat:kind,x:2,y:-3,z:8,w:20,h:10,d:15,rx:-45,ry:30,rz:10,
  })));
  const s={...api.base,layout:20,model:6,parts};
  assert.equal(api.flightModel(s),6);
  const visible=api.flightMesh(s);
  const rigged=api.flightMesh(s,true);
  assert.equal(visible.length,rigged.length);
  assert.ok(visible.length>0);
  for(let i=0;i<visible.length;i+=7) {
    assert.ok(visible[i+6]<6);
    assert.equal(rigged[i+6]%8,visible[i+6]);
    assert.ok(Math.abs(Math.hypot(visible[i+3],visible[i+4],visible[i+5])-1)<1e-5);
  }
  const hidden=parts.map(p=>({...p,hidden:true}));
  assert.equal(api.flightModel({...s,parts:hidden}),0);
  const ship={...s,model:4};
  assert.equal(api.flightMesh(ship).length,api.flightMesh({...ship,parts:[]}).length+visible.length);
  assert.equal(api.flightMesh({...ship,parts:hidden}).length,api.flightMesh({...ship,parts:[]}).length);
});

test("scene archives round-trip data without a layout selector or randomizer",async()=>{
  const parts=api.normalizeParts([{kind:2,w:5,h:50,d:50}]);
  const settings={...api.base,layout:16,parts,autoRandom:true};
  const project=api.sceneProject("Сцена",settings);
  assert.deepEqual(Object.keys(project.general.properties),["animate","speed","spin","dirt","brightness","fps"]);
  const data={name:project.title,format:"prismatic-scene-v1",settings,layers:[],time:7};
  const zip=api.sceneZip({"Сцена/scene.js":"throw Error()","Сцена/scene.json":JSON.stringify(data)});
  const opened=await api.readSceneFile(new File([zip],"Сцена.zip"));
  assert.equal(opened.name,data.name);
  assert.equal(opened.settings.layout,16);
  assert.deepEqual([...opened.settings.parts],[...parts]);
  assert.equal(opened.settings.autoRandom,false);
  assert.equal(opened.time,7);
  await assert.rejects(api.readSceneFile(new File(["broken"],"broken.zip")));
});

test("moving parts and optional hardware stay in bounds at both slider limits", () => {
  for (const model of [3,4,5]) {
    for (const [modules,spread] of [[3,0],[12,100]]) {
      let plain;
      for (const equipment of [0,1,2,3]) {
        const state = {...api.base, model, modules, spread, equipment};
        const data = api.flightMesh(state, true);
        assert.equal(data.length % 21,0);
        if (!equipment) plain = data.length;
        else assert.ok(data.length > plain);
        let moving = false;
        for (let i=0; i<data.length; i+=7) {
          assert.ok(Math.hypot(data[i],data[i+1],data[i+2]) < 6);
          assert.ok(Math.abs(Math.hypot(data[i+3],data[i+4],data[i+5])-1) < 1e-5);
          moving ||= data[i+6] >= 8;
        }
        assert.ok(moving);
      }
    }
  }
});

test("GLB exports every triangle and no empty primitives", async () => {
  for (const model of [2,3,4,5]) {
    const state = {...api.base, model, equipment:1};
    const file = Buffer.from(await api.flightGLB(state).arrayBuffer());
    assert.equal(file.toString("ascii",0,4),"glTF");
    assert.equal(file.readUInt32LE(8),file.length);
    const end = 20 + file.readUInt32LE(12);
    const doc = JSON.parse(file.toString("utf8",20,end));
    assert.equal(doc.buffers[0].byteLength,file.length-end-8);
    let indices = 0;
    for (const primitive of doc.meshes[0].primitives) {
      const count = doc.accessors[primitive.indices].count;
      assert.ok(count > 0);
      indices += count;
    }
    assert.equal(indices,api.flightMesh(state).length/7);
  }
});
