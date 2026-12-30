"use strict";
// Optional Playwright benchmark. Run with node tests/performance.cjs [preset ...].
// Measures intervals between calls to the renderer, not monitor presentation.
const {chromium}=require("playwright");
const path=require("node:path");
const {pathToFileURL}=require("node:url");

async function benchmark(){
  const browser=await chromium.launch({channel:"chrome",headless:true});
  try {
    const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1,reducedMotion:"no-preference"});
    page.setDefaultTimeout(90000);
    const url=pathToFileURL(path.resolve(__dirname,"../index.html"));
    await page.goto(url.href);
    const ids=await page.evaluate(()=>collections[0].items.map(p=>p.id));
    const requested=process.argv.slice(2);
    const result=[];
    for(const id of requested.length?requested:ids){
      if(!ids.includes(id))throw Error("Unknown preset "+id);
      await page.evaluate(id=>{location.hash="show/all/"+id;},id);
      await page.waitForFunction(id=>$("film").children[collections[0].items.findIndex(p=>p.id===id)]?.getAttribute("aria-current")==="true" && !!renderer,id);
      const record=await page.evaluate(async id=>{
        const {gl,draw}=renderer;
        const wait=async ms=>{
          const end=performance.now()+ms;
          while(performance.now()<end)await new Promise(r=>requestAnimationFrame(r));
        };
        // Finish cold compilation and texture upload before the timed interval.
        await wait(300);
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
        await wait(800);
        const times=[];
        renderer.draw=(...args)=>{times.push(performance.now());return draw(...args);};
        try {await wait(2300);} finally {renderer.draw=draw;}
        if(!$("error").hidden||gl.getError()||gl.drawingBufferWidth!==1920||gl.drawingBufferHeight!==1080)
          throw Error(id+" "+$("error").textContent+" WebGL or resolution error");
        if(times.length<2)return {id,fps:0,stall:true};
        const intervals=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
        const round=v=>Math.round(v*10)/10;
        return {id,fps:round(1000*intervals.length/(times.at(-1)-times[0])),
          p95ms:round(intervals[Math.floor(.95*intervals.length)]),
          maxMs:round(intervals.at(-1)),over25ms:intervals.filter(t=>t>25).length};
      },id);
      result.push(record);
      console.log(JSON.stringify(record));
    }
    console.log("Scenes with no interval over 25 ms and at least 59.5 fps:",
      result.filter(r=>r.fps>=59.5 && !r.over25ms).length,"/",result.length);
  } finally {await browser.close();}
}
benchmark().catch(error=>{console.error(error);process.exitCode=1;});
