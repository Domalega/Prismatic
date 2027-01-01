"use strict";
// Exercise the real GPU context in a clean, offline Chrome profile. The host
// owns the pause state, including changes made while WebGL is unavailable.
const {chromium}=require("playwright");
const {pathToFileURL}=require("node:url");
const path=require("node:path"),assert=require("node:assert/strict");

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{
    const root=path.resolve(__dirname,"..");
    const files=[path.join(root,"index.html"),path.join(root,"Prismatic/index.html"),
      path.resolve(process.argv[2]||path.join(root,"wallpapers/Prismatic - Signal 02/index.html"))];
    for(const [i,file] of files.entries()){
      const context=await browser.newContext({offline:true,viewport:{width:960,height:540}});
      const page=await context.newPage(),errors=[];
      page.on("pageerror",error=>errors.push(error.message));
      await page.goto(pathToFileURL(file).href+(i===0?"#show/resonance/lightguide":""));
      await page.waitForFunction(()=>!!renderer && art.width===960 && $("error").hidden);
      await page.evaluate(async desktop=>{
        const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
        const once=type=>new Promise(resolve=>art.addEventListener(type,resolve,{once:true}));
        const host=window.wallpaperPropertyListener;
        if(desktop)host.setPaused(true);
        const before=renderer;
        const ext=before.gl.getExtension("WEBGL_lose_context");
        if(!ext)throw Error("WEBGL_lose_context unavailable");
        const lost=once("webglcontextlost");
        ext.loseContext();
        await lost;
        if(!paused)throw Error("Rendering continued on a lost context");
        if(desktop){
          host.setPaused(false);
          if(!paused)throw Error("Resume during loss");
          host.setPaused(true);
        }
        await delay(150);
        const restored=once("webglcontextrestored");
        ext.restoreContext();
        await restored;
        if(renderer===before || paused!==desktop)throw Error("Host pause state changed on recovery");
        const t=time;
        const draw=renderer.draw.bind(renderer);
        window.restoredFrames=0;
        renderer.draw=(...args)=>{draw(...args);window.restoredFrames++;};
        if(desktop){
          await delay(150);
          if(time!==t || window.restoredFrames)throw Error("Playback continued while paused");
          host.setPaused(false);
        }
        if(paused)throw Error("Playback did not resume");
      },i!==0);
      await page.waitForFunction(()=>!paused && window.restoredFrames>0 &&
        $("error").hidden && !renderer.gl.isContextLost() && art.width===960);
      assert.equal(await page.evaluate(()=>renderer.gl.getError()),0);
      assert.deepEqual(errors,[]);
      console.log("WebGL restored",file);
      await context.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
