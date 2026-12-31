"use strict";
const path=require("node:path"),{pathToFileURL}=require("node:url");
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{
    const p=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"no-preference"});
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.setDefaultTimeout(7500);
    await p.goto(pathToFileURL(path.resolve(__dirname,"../index.html")).href);
    const all=await p.locator("#galleryGrid [data-scene]").evaluateAll(els=>els.map(e=>e.dataset.scene));
    assert.ok(all.length>=47);
    for(const id of all){
      const card=p.locator('[data-scene="'+id+'"]');
      await p.mouse.move(2,2);
      await card.scrollIntoViewIfNeeded();
      await p.waitForTimeout(70);
      await card.hover({position:{x:75,y:90}});
      await card.locator("canvas").waitFor({timeout:30000});
      const ok=await p.evaluate(()=>{
        const imgs=document.querySelectorAll(".card-preview");
        if(imgs.length!==1 || renderer.gl.getError() || !$("error").hidden)return false;
        const data=imgs[0].getContext("2d").getImageData(0,0,512,288).data;
        return data.some((v,i)=>i%4!==3 && v>40);
      });
      assert.ok(ok,id);
    }
    await p.mouse.move(1,1);
    await p.waitForFunction(()=>pendingFrame===0 && !document.querySelector(".card-preview"));
    await p.keyboard.press("/");
    await p.keyboard.type("quicksilver");
    assert.equal(await p.locator("#galleryGrid article:visible").count(),1);
    await p.click("[data-include=quicksilver]");
    assert.equal(await p.getAttribute("[data-include=quicksilver]","aria-pressed"),"true");
    await p.focus("#gallerySearch");
    await p.keyboard.press("Enter");
    await p.waitForSelector("#player");
    assert.ok(p.url().endsWith("#show/all/quicksilver"));
    await p.click("#backGallery");
    await p.fill("#gallerySearch","неизвестная сцена");
    assert.ok(await p.isVisible("#galleryEmpty"));
    await p.click("#clearSearch");
    assert.equal(await p.locator("#galleryGrid article:visible").count(),all.length);
    await p.click("#liveCards");
    await p.hover("[data-scene=pole]");
    await p.waitForTimeout(400);
    assert.equal(await p.locator(".card-preview").count(),0);
    await p.reload();
    assert.equal(await p.getAttribute("#liveCards","aria-pressed"),"false");
    assert.deepEqual(errors,[]);
    console.log("Live cards, idle renderer, search, preferences and add to mix OK",all.length);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
