// Run with node --test tests/flight.test.cjs. The editor uses classic scripts.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..", "Prismatic");
const source = ["palette-data", "settings", "marathon", "fleet", "studio", "scene-export", "model-assets", "model-import"]
  .map(name => fs.readFileSync(path.join(root, "assets", name + ".js"), "utf8"))
  .join("\n");
const api = vm.runInNewContext(source + `
  ({base, presets, flightModel, flightMesh, flightGLB, normalizeSettings,
    normalizeParts, animatedPart, sceneId, wallpaperDefaults, wallpaperConfig, wallpaperSettings,
    sceneProject, sceneZip, readSceneFile, meshLibrary, parseOBJ, parseGLB, readModel,
    prepareAsset, packedAssets, unpackAssets, checkModelBudget})
`, { Blob, TextEncoder, TextDecoder, btoa, atob });

const quad = "v 2 -1 0\nv 4 -1 0\nv 4 1 0\nv 2 1 0\nf -4 -3 -2 -1";
const asset = "1b81d261-0956-4402-9398-c0b7ad19bdbb";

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

test("packaged wallpaper and exported settings round-trip", () => {
  const project = JSON.parse(fs.readFileSync(path.join(root,"project.json"),"utf8"));
  const read = config => api.normalizeSettings(api.wallpaperSettings(config.general.properties));
  assert.deepEqual({...read(project)}, {...api.wallpaperDefaults});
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
  assert.deepEqual(Object.keys(project.general.properties),["animate","speed","spin","brightness","fps"]);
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
