"use strict";
const path=require("node:path"),{pathToFileURL}=require("node:url");
const assert=require("node:assert/strict");
const {chromium}=require("playwright");

(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{
    const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:375,height:740}});
    p.setDefaultTimeout(15000);
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    await p.goto(pathToFileURL(path.resolve(__dirname,"../index.html")).href);
    await p.tap("#interactiveSet a.primary");
    await p.waitForFunction(()=>!!renderer && $("sceneLabel").textContent==="Световод");
    const visible=async()=>p.waitForFunction(()=>{
      const film=$("film").getBoundingClientRect();
      const item=$("film").querySelector('[aria-current=true]').getBoundingClientRect();
      return item.left>=film.left && item.right<=film.right && film.right<=innerWidth &&
        item.width>=44 && item.bottom<=innerHeight;
    });
    await visible();
    await p.tap("#next");
    await visible();
    assert.equal(await p.textContent("#sceneLabel"),"Феррополе");
    await p.tap("#options");
    await p.tap("#showDrag");
    await p.tap("[aria-controls=imageControl]");
    for(const [width,height] of [[320,640],[390,844],[740,375],[768,1024]]){
      await p.setViewportSize({width,height});
      await visible();
      await p.tap("[aria-controls=captureControl]");
      await p.tap("[aria-controls=imageControl]");
      assert.ok(await p.evaluate(()=>["tune","tuneModes","player"].every(k=>$(k).scrollWidth<=$(k).clientWidth+1)),width+" overflow");
    }
    await p.tap("#options");
    await p.tap("#film button[aria-current=true] + button");
    await visible();
    assert.equal(await p.textContent("#sceneLabel"),"Эклиптика");
    assert.deepEqual(errors,[]);
    console.log("Touch navigation, active thumbnail, portrait and landscape controls OK");
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
