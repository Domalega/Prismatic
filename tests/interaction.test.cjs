const test=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const code=["pilot","interaction"].map(name=>fs.readFileSync(path.resolve(__dirname,"../Prismatic/assets/"+name+".js"),"utf8")).join("\n");
const scene={layout:42,x:50,y:50,angle:50,zoom:50};

function player(width=1200,height=600){
  const handlers={},poses=[];
  const surface={addEventListener(key,fn){handlers[key]=fn;}};
  const create=vm.runInNewContext(code+"\ncreateSignalInput",
    {window:surface,innerWidth:width,innerHeight:height});
  const input=create(surface,()=>true,(...offset)=>poses.push(offset));
  const send=(type,x,y,extra)=>handlers[type]({
    clientX:x,clientY:y,isPrimary:true,pointerId:1,button:0,target:surface,...extra,
  });
  return {send,poses,input};
}

test("cursor projection matches landscape, portrait and rotated framing",()=>{
  for(const [w,h] of [[1200,600],[600,1200]]){
    const {input,send}=player(w,h);
    send("pointermove",w/2+150,h/2-75);
    const [x,y]=input.sample(.1,scene).cursor;
    assert.ok(Math.abs(x-.25)<1e-6 && Math.abs(y+.125)<1e-6);
    const [u,v]=input.sample(.1,{...scene,angle:100}).cursor;
    assert.ok(Math.abs(u-x*Math.cos(.9)+y*Math.sin(.9))<1e-6);
    assert.ok(Math.abs(v-x*Math.sin(.9)-y*Math.cos(.9))<1e-6);
  }
});

test("click stays anchored while the pointer moves, then fades at any FPS",()=>{
  for(const fps of [15,30,60,144]){
    const {input,send}=player();
    send("pointerdown",750,300);
    send("pointerup",750,300);
    send("pointermove",300,300);
    let sample;
    for(let i=0;i<fps;i++)sample=input.sample(1/fps,scene);
    assert.equal(sample.hit[0],.25);
    assert.ok(sample.cursor[0]<-.49 && sample.cursor[3]>.2);
    for(let i=0;i<4*fps;i++)sample=input.sample(1/fps,scene);
    assert.equal(sample,undefined);
  }
});

test("drag, disabled reactions, UI controls and reset do not fire a click",()=>{
  const {input,send,poses}=player();
  send("pointerdown",200,100,{target:{closest:()=>true}});
  send("pointerup",200,100);
  assert.equal(input.sample(.1,scene),undefined);
  send("pointerdown",200,100);
  send("pointermove",300,200);
  send("pointerup",300,200);
  assert.deepEqual(poses.at(-1),[30,30]);
  assert.equal(input.sample(.1,scene)?.cursor[3]??0,0);
  input.configure({reactive:{value:false}});
  send("pointerdown",400,300);
  send("pointerup",400,300);
  assert.equal(input.sample(.1,scene),undefined);
  send("dblclick",300,200);
  assert.deepEqual(poses.at(-1),[0,0]);
});

test("three releases keep independent positions and decay independently",()=>{
  const {input,send}=player();
  for(const x of [180,300,600,900]){
    send("pointerdown",x,300);
    send("pointerup",x,300);
    input.sample(.15,scene);
  }
  const event=input.sample(.1,scene);
  assert.deepEqual([event.hit[0],event.echoA[0],event.echoB[0]],[.5,0,-.5]);
  assert.ok(event.hit[2]<event.echoA[2] && event.echoA[2]<event.echoB[2]);
  for(let n=0;n<16;n++)input.sample(.1,scene);
  assert.equal(input.sample(.01,scene).echoB,undefined);
  input.reset();
  assert.equal(input.sample(.01,scene),undefined);
});

test("a held click builds energy, moving a drag cancels the charge",()=>{
  for(const fps of [15,30,60,144]){
    const {input,send}=player();
    send("pointerdown",370,110);
    for(let i=0;i<fps*2;i++)input.sample(1/fps,scene);
    assert.equal(input.sample(.03,scene).flow[2],1);
    send("pointerup",370,110);
    const released=input.sample(.14,scene);
    assert.equal(released.flow[2],0);
    assert.ok(released.flow[3]>1.4 && released.cursor[3]===1);
    input.reset();
    send("pointerdown",370,110);
    input.sample(.8,scene);
    send("pointermove",450,150);
    send("pointerup",450,150);
    assert.equal(input.sample(.03,scene)?.flow[3]??0,0);
  }
});

test("cursor strength, velocity and linger can be changed without affecting pose",()=>{
  const {input,send,poses}=player();
  input.configure({response:{value:40},linger:{value:4.2},dragrotate:{value:false}});
  send("pointermove",500,300);
  for(let i=0;i<35;i++)input.sample(.1,scene);
  assert.ok(Math.abs(input.sample(.01,scene).cursor[2]-.4)<.001);
  send("pointermove",850,190);
  const {flow}=input.sample(.01,scene);
  assert.ok(flow[0]>0 && flow[1]<0 && Math.hypot(flow[0],flow[1])<=.4);
  send("pointerdown",420,220);
  send("pointermove",610,210);
  send("pointerup",610,210);
  assert.deepEqual(poses,[[0,0]]);
  assert.equal(input.sample(.1,scene).cursor[3],0);
});

const createSpectrum=vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,"../Prismatic/assets/spectrum.js"),"utf8")+"\ncreateSignalSpectrum");
test("silent by default, stereo bands stay separate, invalid values never reach WebGL",()=>{
  const sound=createSpectrum();
  const bins=new Float32Array(128).fill(1);
  sound.receive(bins);
  assert.equal(sound.sample(.1),undefined);
  sound.configure({soundmotion:{value:true},soundgain:{value:65}});
  for(const channel of [0,64]){
    for(const [band,bin] of [1,17,45].entries()){
      sound.clear();
      bins.fill(NaN);
      bins[0]=Infinity;
      bins[25]=-1;
      bins[channel+bin]=4;
      sound.receive(bins);
      bins.fill(0);
      const levels=sound.sample(.08);
      assert.ok(levels.every(v=>Number.isFinite(v) && v>=0 && v<=.65));
      for(let i=0;i<3;i++)assert.equal(levels[i]>0,band===i);
      assert.equal(levels[3]>0,band===0);
    }
  }
  sound.configure({soundmotion:{value:false}});
  assert.equal(sound.sample(.03),undefined);
});

test("one attack per sustained bass, then decay when audio stops arriving",()=>{
  const bins=new Float32Array(128).fill(.75,0,6);
  for(const fps of [15,30,60,144]){
    const sound=createSpectrum();
    sound.configure({soundmotion:{value:true}});
    let previous=0;
    for(let i=0;i<2*fps;i++){
      sound.receive(bins);
      const next=sound.sample(1/fps)[3];
      assert.ok(i===0?next>0:next<=previous);
      previous=next;
    }
    for(let i=0;i<2*fps;i++)sound.sample(1/fps);
    assert.equal(sound.sample(.02),undefined);
  }
});

const createPlaylist=vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,"../Prismatic/assets/scene-export.js"),"utf8")+"\ncreateSignalPlaylist");
test("playlist prepares the next layout, waits for input and restores opacity when disabled",()=>{
  const selected=[],prepared=[],opacity=[];
  const player=createPlaylist(["a","b","c"],s=>selected.push(s),s=>prepared.push(s),x=>opacity.push(x));
  const props={cycle:"ordered",duration:20,transition:true};
  player.configure(props,0);
  for(let i=0;i<16;i++)player.tick(.5,false);
  assert.deepEqual(prepared,["b"]);
  assert.equal(opacity.length,0);
  for(let i=0;i<16;i++)player.tick(.5,false);
  assert.deepEqual(prepared,["b"]);
  for(let i=0;i<50;i++)player.tick(.1,true);
  assert.equal(selected.length,0);
  for(let i=0;i<33;i++)player.tick(.1,false);
  assert.deepEqual(selected,["b"]);
  assert.equal(opacity.includes(0),true);
  assert.ok(opacity.at(-1)<1);
  player.configure({...props,cycle:"off"},0);
  assert.equal(opacity.at(-1),1);
  player.tick(900,false);
  assert.deepEqual(selected,["b"]);
});

test("shuffled playlists cover the set once before repeating and never repeat across a boundary",()=>{
  const scenes=Array.from({length:16},(_,i)=>i);
  for(const seed of [0,.45,.999]){
    const seen=[3];
    const player=createPlaylist(scenes,s=>seen.push(s),()=>{},()=>{},()=>seed);
    player.configure({cycle:"shuffle",duration:20,transition:false},3);
    for(let i=0;i<47;i++)player.tick(20,false);
    for(let i=0;i<48;i+=16)assert.equal(new Set(seen.slice(i,i+16)).size,16);
    for(let i=1;i<48;i++)assert.notEqual(seen[i],seen[i-1]);
  }
});

const {createSignalPilot,sampleSignalPath}=vm.runInNewContext(code+"\n({createSignalPilot,sampleSignalPath})");
test("short drafts are rejected and repeated points do not change path endpoints",()=>{
  assert.equal(sampleSignalPath([[0,0],[.001,.001]],1).length,0);
  for(const aspect of [.4,1,2.38]){
    const path=sampleSignalPath([[.2,.3],[.2,.3],[.99,.74],[.99,.74]],aspect);
    assert.equal(path.length,64);
    assert.equal(path[0].join(),"0.2,0.3");
    assert.equal(path.at(-1).join(),"0.99,0.74");
    assert.ok(path.flat().every(Number.isFinite));
  }
});

test("each authored route has one release per cycle, independent of frame rate",()=>{
  for(let layout=31;layout<=50;layout++){
    for(const fps of [15,60,144]){
      const pilot=createSignalPilot();
      assert.equal(pilot.advance(.01,{layout},false),undefined);
      pilot.configure({pilot:{value:"scene"},period:{value:5}});
      let releases=0;
      for(let i=0;i<5*fps;i++){
        const {x,y,fire,charge}=pilot.advance(1/fps,{layout},false);
        assert.ok(Math.max(Math.abs(x),Math.abs(y))<.5 && charge>=0 && charge<=1);
        if(fire)releases++;
      }
      assert.equal(releases,1);
    }
  }
});

test("three marked releases survive wraparound and stay on their selected route",()=>{
  const s={...scene,guide:{path:[[0,0],[1,1]],pathCues:[0,.25,.75],sceneCues:[.5]}};
  for(const fps of [15,30,60,144]){
    const pilot=createSignalPilot();
    for(const mode of ["path","scene"]){
      pilot.configure({pilot:{value:mode},period:{value:5}});
      const hits=[];
      for(let i=0;i<10*fps;i++){
        if(pilot.advance(1/fps,s,false).fire)hits.push(pilot.phase);
      }
      const expected=mode==="path"?[.25,.75,0,.25,.75,0]:[.5,.5];
      assert.equal(hits.length,expected.length);
      hits.forEach((v,i)=>assert.ok(Math.abs(v-expected[i])<=1/(5*fps)+1e-10));
    }
  }
});

test("manual input takes over a drawn route, playback resumes without a fake click",()=>{
  const {input,send}=player();
  const s={...scene,guide:{path:[[.12,.2],[.86,.24]]}};
  input.configure({pilot:{value:"path"},period:{value:5},impulses:{value:false}});
  const before=input.sample(.1,s);
  assert.ok(before.cursor[0]<-.7);
  send("pointermove",1100,550);
  for(let i=0;i<10;i++)input.sample(.1,s);
  assert.ok(input.sample(.1,s).cursor[1]>.35);
  for(let i=0;i<60;i++){
    const state=input.sample(.1,s);
    if(i>22)assert.ok(state.cursor[1]<-.24);
    assert.equal(state?.cursor[3]??0,0);
  }
  assert.equal(input.busy,false);
});

const createMercury=vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,"../Prismatic/assets/mercury.js"),"utf8")+"\ncreateMercury");
test("mercury has finite inertia, bounded travel and no residual force after reset",()=>{
  const view={cx:0,cy:0,span:1,framing:1};
  const settings={...scene,layout:38,modelX:0,modelY:0,seed:31};
  const pose=(solver,interaction)=>Array.from(solver(1200,600,0,{...settings,interaction},view).points);
  const original=pose(createMercury());
  for(const fps of [15,60,144]){
    const solve=createMercury(),{input,send}=player();
    send("pointerdown",600,300);
    for(let i=0;i<2*fps;i++)pose(solve,input.sample(1/fps,settings));
    send("pointerup",600,300);
    for(let i=0;i<fps;i++){
      if(i%4===0)input.pulse();
      const event=input.sample(1/fps,settings);
      const positions=pose(solve,event);
      assert.ok(positions.every(v=>Number.isFinite(v) && Math.abs(v)<.8));
      assert.notDeepEqual(positions,original);
      assert.deepEqual(pose(solve,event),positions);
    }
    input.reset();
    assert.deepEqual(pose(solve,input.sample(1/fps,settings)),original);
  }
});
