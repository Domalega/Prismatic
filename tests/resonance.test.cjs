"use strict";
const assert=require("node:assert/strict"),test=require("node:test");
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
function load(files,names){
  const source=files.map(name=>fs.readFileSync(path.resolve(__dirname,"../Prismatic/assets/"+name+".js"),"utf8")).join("\n");
  return vm.runInNewContext(source+"\n("+names+")",{studyFragments:{},commonGLSL:"",exposureGLSL:"",canvasCoordinates:""});
}
const createClavier=load(["resonance"],"createClavier");
const makeBandSampler=load(["audio-preview"],"makeBandSampler");
test("FFT ranges separate lows, mids and highs and reject non-finite values",()=>{
  for(const sampleRate of [32000,44100,48000,96000]){
    const sample=makeBandSampler(sampleRate,4096);
    const db=new Float32Array(2048),out=new Float32Array(128);
    for(const [index,freq] of [92,720,5600].entries()){
      db.fill(-Infinity);
      db[3]=NaN;
      db[Math.round(freq*4096/sampleRate)]=-18;
      sample(db,out);
      assert.deepEqual(out.slice(0,64),out.slice(64));
      const bands=[out.slice(0,6),out.slice(6,25),out.slice(25,64)];
      bands.forEach((v,i)=>assert.equal(v.some(value=>value>0),index===i));
      assert.ok(out.every(Number.isFinite));
    }
  }
});
test("Clavier impulse propagates, decays, redraws deterministically and clears on reset",()=>{
  const state={relief:50,yaw:-18,roll:0},idle=createClavier()(0,state);
  for(const hz of [15,30,60,144]){
    const solve=createClavier();
    const interaction={cursor:[0,0,0,.8],hit:[0,0,0,0],epoch:{},impact:{power:1.4}};
    const step=i=>{
      interaction.clock=i/hz;
      return solve(0,{...state,interaction}).slice();
    };
    const first=step(1);
    assert.deepEqual(step(1),first);
    assert.ok(first[17*4+2]>idle[17*4+2]);
    let biggest=0;
    for(let i=2;i<=3*hz;i++){
      const frame=step(i);
      biggest=Math.max(biggest,Math.abs(frame[23*4+2]-idle[23*4+2]));
      assert.ok(frame.every(v=>Number.isFinite(v)&&Math.abs(v)<2));
    }
    assert.ok(biggest>.006);
    assert.ok(step(3*hz).every((v,i)=>Math.abs(v-idle[i])<.001));
    assert.deepEqual(solve(0,state),idle);
  }
});
const {readMixDocument,mixSettings}=load(["palette-data","settings","mix"],"{readMixDocument,mixSettings}");
test("mix imports are bounded, keep only allowed fields and never select executable content",()=>{
  const src={format:"prismatic-mix-v1",order:["ferro"],duration:10000,cycle:"script",
    profiles:{ferro:{layout:42,grain:-30,brightness:NaN,markings:true,palette:"constructor",
      guide:{pilot:"path",path:[[0,0],[1,1]],pathCues:[.5]},code:"bad"},pole:{dirt:25}}};
  const doc=readMixDocument(src,["ferro","pole"]);
  assert.equal(doc.duration,900);
  assert.equal(doc.cycle,"ordered");
  assert.deepEqual(Object.keys(doc.profiles.ferro).sort(),["grain","guide","markings"]);
  assert.equal(doc.profiles.pole,undefined);
  assert.equal(doc.profiles.ferro.grain,0);
  assert.equal(mixSettings({settings:{layout:48}},doc.profiles.ferro).layout,48);
  for(const order of [["ferro","ferro"],[],["../script"],["__proto__"]])
    assert.throws(()=>readMixDocument({...src,order},["ferro","pole"]));
});
