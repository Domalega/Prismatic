"use strict";
// End-to-end test of the personal collection from the gallery through a
// standalone wallpaper and back. Run with Chrome, Playwright and JSZip.
const assert=require("node:assert/strict");
const path=require("node:path"),fs=require("node:fs");
const {pathToFileURL}=require("node:url");
const {chromium}=require("playwright"),Zip=require("jszip");

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{
    const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"no-preference"});
    page.setDefaultTimeout(10000);
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const home=pathToFileURL(path.resolve(__dirname,"../index.html")).href;
    await page.goto(home);
    await page.click("#makeMix");
    assert.ok(await page.isDisabled("#saveMix"));
    for(const id of ["suspend","quicksilver","bloom","feedback"])
      await page.click('#mixCards [data-id="'+id+'"]');
    await page.fill("#mixName","Мой / набор");
    await page.click('#mixOrder li[data-id=bloom] [data-action=up]');
    const order=["suspend","bloom","quicksilver","feedback"];
    const list=()=>page.locator("#mixOrder li").evaluateAll(rows=>rows.map(r=>r.dataset.id));
    assert.deepEqual(await list(),order);
    const openScene=async id=>{
      await page.click('#mixOrder li[data-id='+id+'] [data-action=edit]');
      await page.waitForFunction(id=>location.hash==="#show/mix/"+id && !$("player").hidden,id);
      await page.mouse.move(700,300);
      await page.click("#options");
      await page.click("[aria-controls=imageControl]");
    };
    await openScene("suspend");
    await page.selectOption("#showPalette","Rose");
    const change=async(id,value)=>page.evaluate(([id,value])=>{
      const el=$(id);
      el.value=value;
      for(const type of ["input","change"])el.dispatchEvent(new Event(type,{bubbles:true}));
    },[id,value]);
    await change("showGrain",17);
    await change("showSpeed",32);
    await change("showSpin",-8);
    await page.click("[aria-controls=pathControl]");
    await page.selectOption("#pilotMode","scene");
    await page.click("#backGallery");
    await openScene("bloom");
    assert.equal(await page.inputValue("#showPalette"),"");
    await page.selectOption("#showPalette","Ice");
    await page.click("#backGallery");
    await change("mixSeconds",25);
    await page.click("#playMix");
    await page.waitForFunction(()=>$("tour").getAttribute("aria-pressed")==="true");
    assert.equal(await page.inputValue("#showPalette"),"Rose");
    await page.click("#next");
    assert.equal(await page.inputValue("#showPalette"),"Ice");
    await page.reload();
    await page.waitForSelector("#player.assembling");
    assert.equal(await page.inputValue("#showPalette"),"Ice");
    await page.click("#backGallery");
    assert.deepEqual(await list(),order);
    const [download]=await Promise.all([page.waitForEvent("download"),page.click("#saveMix")]);
    const file=fs.readFileSync(await download.path());
    const zip=await Zip.loadAsync(file,{checkCRC32:true});
    const read=n=>zip.file(new RegExp("/"+n+"$"))[0].async("string");
    const project=JSON.parse(await read("project.json"));
    assert.equal(project.workshopid,undefined);
    assert.deepEqual(project.general.properties.scene.options.map(p=>p.value),order);
    assert.equal(project.general.properties.duration.value,25);
    assert.equal(project.general.properties.profiles.value,true);
    const playback=await browser.newPage({viewport:{width:760,height:440}});
    playback.on("pageerror",e=>errors.push(e.message));
    await playback.setContent((await read("index.html")).replace('<script src="scene.js"></script>',""));
    await playback.addScriptTag({content:await read("scene.js")});
    const result=await playback.evaluate(async()=>{
      const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      await frame();
      const prop=(key,value)=>wallpaperPropertyListener.applyUserProperties({[key]:{value}});
      const report=()=>[state.layout,state.grain,state.bg,renderer.gl.getError(),$("error").textContent];
      const first=report();
      if(state.speed!==32 || state.spin!==-8 || state.bg!==signalPalettes.Rose.bg || state.guide.pilot!=="scene")throw Error("first profile");
      signalPlaylist.tick(25.1);
      await frame();
      if(state.bg!==signalPalettes.Ice.bg)throw Error("second profile");
      const second=report();
      prop("profiles",false);prop("grain",44);
      if(state.grain!==44)throw Error("global override");
      prop("scene","suspend");prop("profiles",true);
      if(state.grain!==17)throw Error("restore profile");
      const frames=[];
      for(const item of signalScenes){
        prop("scene",item.id);
        await frame();
        frames.push(report());
      }
      return {first,second,frames};
    });
    assert.equal(result.first[1],17);
    assert.equal(result.second[0],34);
    assert.deepEqual(result.frames.map(row=>row[0]),[46,34,38,44]);
    for(const row of result.frames)assert.deepEqual(row.slice(-2),[0,""]);
    await playback.close();
    await page.click("#mixClear");
    await page.setInputFiles("#mixFile",{name:"bad.json",mimeType:"application/json",
      buffer:Buffer.from(JSON.stringify({format:"prismatic-mix-v1",order:["../fake"]}))});
    await page.waitForSelector("#mixStatus.warn");
    assert.deepEqual(await list(),[]);
    page.once("dialog",d=>d.accept());
    await page.setInputFiles("#mixFile",{name:"test.zip",mimeType:"application/zip",buffer:file});
    await page.waitForFunction(()=>$("mixOrder").children.length===4);
    assert.deepEqual(await list(),order);
    await page.click("#mixKeep");
    assert.equal(await page.locator("#mixCopies article").count(),1);
    await page.click("#mixIdeas article:first-child button");
    assert.deepEqual(await list(),["ecliptic","undertow","lightguide","updraft"]);
    await page.click("#mixUndo");
    assert.deepEqual(await list(),order);
    await page.click("#mixClear");
    await page.reload();
    await page.click("#makeMix");
    await page.click("#mixShelf");
    await page.click("#mixCopies article button:first-of-type");
    assert.deepEqual(await list(),order);
    const profile=await page.evaluate(()=>JSON.parse(localStorage.getItem("prismatic-mix-v1")).profiles.suspend);
    assert.equal(profile.spin,-8);
    assert.equal(profile.palette,"Rose");
    await page.click("#mixShelf");
    page.once("dialog",d=>d.accept());
    await page.click("#mixCopies [data-remove]");
    assert.equal(await page.locator("#mixCopies article").count(),0);
    await page.click("#mixBrowse");
    for(const width of [320,390,768,1024,1366]){
      await page.setViewportSize({width,height:width===768?420:768});
      assert.ok(await page.evaluate(()=>["mix","mixCards","mixOrder"].every(k=>$(k).scrollWidth<=$(k).clientWidth+1)),width+" overflow");
    }
    await page.keyboard.press("Escape");
    assert.ok(await page.isVisible("#gallery"));
    assert.deepEqual(errors,[]);
    console.log("Mix playback, controls, order, independent looks, persistence, ZIP round trip and sizing OK");
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
