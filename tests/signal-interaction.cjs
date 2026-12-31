"use strict";
// Run after build-signal.cjs. Compare the four states at an identical scene
// time, so moving objects and film grain cannot mask a broken input path.
const {chromium}=require("playwright");
const {pathToFileURL}=require("node:url");
const path=require("node:path"),fs=require("node:fs"),assert=require("node:assert/strict");
const url=file=>pathToFileURL(path.resolve(__dirname,"..",file)).href;

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{
    const page=await browser.newPage({viewport:{width:960,height:540},reducedMotion:"no-preference"});
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.addInitScript(()=>{
      window.listeners=0;
      window.wallpaperRegisterAudioListener=handler=>{window.receiver=handler;window.listeners++;};
    });
    await page.goto(url(process.argv[3] || "wallpapers/Prismatic - Signal 02/index.html"));
    await page.evaluate(()=>{
      if(window.listeners!==1)throw Error("Expected one shared audio listener");
      wallpaperPropertyListener.applyGeneralProperties({fps:45});
      if(hostFPS!==45)throw Error("Numeric FPS");
      wallpaperPropertyListener.applyGeneralProperties({fps:{value:60}});
      if(hostFPS!==60)throw Error("Wrapped FPS");
      window.receiver(new Float32Array(128).fill(.7));
      if(signalSpectrum.sample(.1))throw Error("Audio must be opt-in");
    });
    const ids=await page.evaluate(()=>signalScenes.map(s=>s.id));
    for(const id of ids){
      await page.evaluate(id=>{
        wallpaperPropertyListener.applyUserProperties({scene:{value:id},reactive:{value:true}});
        if(signalInput.sample(.01,state))throw Error("Stale input "+id);
      },id);
      await page.mouse.move(640,170);
      await page.mouse.click(640,170);
      const {pixels,image}=await page.evaluate(id=>{
        const event=signalInput.sample(.11,state);
        if(!event || event.cursor[3]<=0)throw Error("Missing click "+id);
        const sheet=document.createElement("canvas");
        sheet.width=1536;sheet.height=216;
        const ctx=sheet.getContext("2d",{willReadFrequently:true});
        function snap(i,interaction,spectrum){
          renderer.draw(960,540,5,{...state,interaction,spectrum});
          ctx.drawImage(art,i*384,0,384,216);
          if(renderer.gl.getError() || !$("error").hidden)throw Error(id+" "+$("error").textContent);
          return ctx.getImageData(i*384,0,384,216).data;
        }
        const [x,y]=event.cursor;
        const a=snap(0),b=snap(1,{cursor:[x,y,1,0],hit:[x,y,3,0]});
        const c=snap(2,{cursor:[x,y,1,.76],hit:[x,y,id==="blindspot"?.11:.32,.22]});
        function diff(a,b){
          let n=0;
          for(let i=0;i<a.length;i+=4)
            if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>18)n++;
          return n;
        }
        wallpaperPropertyListener.applyUserProperties({reactive:{value:false},soundmotion:{value:true}});
        if(signalInput.sample(.01,state))throw Error("Cannot disable "+id);
        window.receiver(new Float32Array(128).fill(.2));
        const d=snap(3,undefined,signalSpectrum.sample(.08));
        wallpaperPropertyListener.setPaused(true);
        window.receiver(new Float32Array(128).fill(.7));
        if(signalSpectrum.sample(.1))throw Error("Audio leaked during pause");
        wallpaperPropertyListener.setPaused(false);
        wallpaperPropertyListener.applyUserProperties({soundmotion:{value:false}});
        if(window.listeners!==1)throw Error("Repeated audio listener registration");
        return {pixels:[diff(a,b),diff(b,c),diff(a,d)],image:sheet.toDataURL("image/jpeg",.92)};
      },id);
      console.log(id,pixels);
      if(process.argv[2])fs.writeFileSync(path.join(process.argv[2],id+".jpg"),Buffer.from(image.split(",")[1],"base64"));
      assert.ok(pixels.every(n=>n>20),id);
    }
    await page.evaluate(()=>{
      const set=entries=>wallpaperPropertyListener.applyUserProperties(
        Object.fromEntries(Object.entries(entries).map(([k,value])=>[k,{value}])));
      set({scene:"pole",duration:20,cycle:"ordered",palette:"Ice"});
      signalPlaylist.tick(19.8);
      if(!(art.style.opacity<1))throw Error("No fade");
      signalPlaylist.tick(.3);
      if(state.layout!==36 || state.bg!==signalPalettes.Ice.bg)throw Error("Automatic switch");
      set({grain:31});
      if(state.layout!==36 || state.grain!==31)throw Error("Scene reset on unrelated update");
      set({cycle:"off"});
      if(state.layout!==35 || art.style.opacity!=="1")throw Error("Restore pinned scene");
    });
    await page.goto(url("index.html")+"#show/signal/suspend");
    await page.waitForFunction(()=>!!renderer && !$("gesture").hidden);
    await page.evaluate(()=>{
      const draw=renderer.draw;
      renderer.draw=(w,h,t,view,brush)=>{
        window.lastView=view;
        draw(w,h,t,view,brush);
      };
    });
    await page.mouse.click(600,180);
    await page.waitForFunction(()=>window.lastView?.interaction?.cursor[3]>.1);
    await page.click("#options");
    await page.uncheck("#showResponse");
    await page.waitForFunction(()=>!window.lastView.interaction);
    await page.click("#options");
    const yaw=await page.evaluate(()=>window.lastView.yaw);
    await page.mouse.move(350,200);
    await page.mouse.down();
    await page.mouse.move(485,250);
    await page.mouse.up();
    await page.waitForFunction(y=>window.lastView.yaw===y+45,yaw);
    await page.mouse.dblclick(500,205);
    await page.waitForFunction(y=>window.lastView.yaw===y,yaw);
    await page.click("#hideControls");
    await page.waitForFunction(()=>$("player").classList.contains("quiet"));
    await page.mouse.move(450,185);
    assert.ok(await page.evaluate(()=>$("player").classList.contains("quiet")));
    await page.keyboard.press("Escape");
    assert.ok(await page.isHidden("#restoreControls"));
    await page.click("#options");
    await page.check("#showResponse");
    await page.click('[aria-controls="rhythmControl"]');
    await page.check("#soundMotion");
    await page.waitForFunction(()=>window.lastView?.spectrum?.[0]>0);
    await page.click('[aria-controls="pathControl"]');
    await page.click("#drawGuide");
    await page.mouse.move(260,207);
    await page.mouse.down();
    for(let i=0;i<24;i++)await page.mouse.move(260+i*20,255+120*Math.sin(i*.27));
    await page.mouse.up();
    assert.equal(await page.inputValue("#pilotMode"),"path");
    assert.ok((await page.getAttribute("#guideCurve","d")).length>300);
    await page.waitForFunction(()=>window.lastView?.interaction?.cursor[2]>.5);
    const [still]=await Promise.all([page.waitForEvent("download"),page.keyboard.press("p")]);
    const png=fs.readFileSync(await still.path());
    assert.equal(png.toString("ascii",1,4),"PNG");
    assert.equal(png.readUInt32BE(16),960);
    assert.equal(png.readUInt32BE(20),540);
    assert.ok(png.length>50000);
    await page.click("#options");
    const place=async t=>{
      const p=await page.evaluate(t=>{
        const line=$("guideCurve");
        const pt=line.getPointAtLength(t*line.getTotalLength()).matrixTransform(line.getScreenCTM());
        return [pt.x,pt.y];
      },t);
      await page.mouse.click(...p);
    };
    await page.locator("#guideDiagram").scrollIntoViewIfNeeded();
    for(const t of [.06,.21,.42])await place(t);
    assert.equal(await page.locator("#guideMarks circle").count(),3);
    assert.ok(await page.isDisabled("#markCue"));
    await place(.21);
    assert.equal(await page.locator("#guideMarks circle").count(),2);
    await page.selectOption("#pilotMode","scene");
    assert.ok(await page.isDisabled("#clearCues"));
    await page.selectOption("#pilotMode","path");
    assert.equal(await page.locator("#guideMarks circle").count(),2);
    await page.click("#options");
    const [download]=await Promise.all([page.waitForEvent("download"),page.click("#zip")]);
    const zip=await require("jszip").loadAsync(fs.readFileSync(await download.path()),{checkCRC32:true});
    const project=JSON.parse(await zip.file(/\/project.json$/)[0].async("string"));
    assert.equal(project.general.properties.soundmotion.value,true);
    assert.equal(project.general.supportsaudioprocessing,true);
    assert.equal(project.general.properties.reactive.value,true);
    assert.equal(project.general.properties.cycle,undefined);
    assert.equal(project.general.properties.pilot.value,"path");
    const scene=JSON.parse(await zip.file(/\/scene.json$/)[0].async("string"));
    assert.equal(scene.settings.interaction,undefined);
    assert.equal(scene.settings.spectrum,undefined);
    assert.equal(scene.settings.guide.path.length,64);
    assert.equal(scene.settings.guide.pathCues.length,2);
    const playback=await browser.newPage({viewport:{width:720,height:405}});
    playback.on("pageerror",error=>errors.push(error.message));
    const html=await zip.file(/\/index\.html$/)[0].async("string");
    await playback.setContent(html.replace('<script src="scene.js"></script>',""));
    await playback.addScriptTag({content:await zip.file(/\/scene\.js$/)[0].async("string")});
    await playback.waitForFunction(()=>signalInput.phase>0);
    assert.deepEqual(await playback.evaluate(()=>signalInput.releases(state)),scene.settings.guide.pathCues);
    await playback.close();
    const entry=await page.evaluate(async scene=>{
      const file=new File([JSON.stringify(scene)],"scene.json");
      return (await readSceneFile(file)).settings.guide;
    },scene);
    assert.deepEqual(entry,scene.settings.guide);
    await page.click("#editShown");
    await page.click("#exportTab");
    await page.click("#testScene");
    await page.click("#options");
    assert.equal(await page.inputValue("#pilotMode"),"path");
    await page.click("#removeGuide");
    await page.click("#resumeStudio");
    assert.equal(await page.evaluate(()=>state.guide?.path?.length),64);
    await page.click("#testScene");
    await page.click("#options");
    await page.selectOption("#pilotMode","scene");
    await page.click("#options");
    await page.click("#editShown");
    assert.equal(await page.evaluate(()=>state.guide.pilot),"scene");
    await page.goto(url("index.html")+"#show/tau/undertow");
    await page.waitForFunction(()=>$("sceneLabel").textContent==="Обратный прилив");
    await page.click("#options");
    await page.click('[aria-controls="pathControl"]');
    await page.selectOption("#pilotMode","scene");
    for(const [width,height] of [[320,640],[390,844],[844,390],[568,320],[960,540],[1280,720]]){
      await page.setViewportSize({width,height});
      await page.waitForFunction(([w,h])=>innerWidth===w && innerHeight===h,[width,height]);
      await page.waitForTimeout(150);
      const blocked=await page.evaluate(async()=>{
        await new Promise(resolve=>requestAnimationFrame(resolve));
        const ids=["captureFrame","hideControls","resumeStudio","options","zip","editShown","prev","next","tour","play"];
        return ids.filter(id=>{
          const button=$(id),r=button.getBoundingClientRect();
          return !button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        });
      });
      assert.deepEqual(blocked,[],width+"x"+height+" blocked controls: "+blocked.join(", "));
    }
    await page.click("#options");
    await page.click("#backGallery");
    await page.click("#backStudio");
    assert.ok(await page.isVisible("#panel"));
    assert.deepEqual(errors,[]);
    console.log("Viewer controls, reset and return to studio OK");
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
