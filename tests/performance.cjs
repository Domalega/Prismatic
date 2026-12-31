"use strict";
// Optional Playwright benchmark. Run with node tests/performance.cjs [--active] [--4k] [preset ...].
// Measures intervals between calls to the renderer, not monitor presentation.
const {chromium}=require("playwright");
const path=require("node:path");
const {pathToFileURL}=require("node:url");

async function benchmark(){
  const browser=await chromium.launch({channel:"chrome",headless:true});
  try {
    const active=process.argv.includes("--active");
    const viewport=process.argv.includes("--4k")?{width:3840,height:2160}:{width:1920,height:1080};
    const page=await browser.newPage({viewport,deviceScaleFactor:1,reducedMotion:"no-preference"});
    page.setDefaultTimeout(90000);
    const url=pathToFileURL(path.resolve(__dirname,"../index.html"));
    await page.goto(url.href);
    const ids=await page.evaluate(active=>collections.find(c=>c.id===(active?"series":"all")).items.map(p=>p.id),active);
    const requested=process.argv.slice(2).filter(arg=>!arg.startsWith("--"));
    const result=[];
    for(const id of requested.length?requested:ids){
      if(!ids.includes(id))throw Error("Unknown preset "+id);
      await page.evaluate(id=>{location.hash="show/all/"+id;},id);
      await page.waitForFunction(id=>$("film").children[collections[0].items.findIndex(p=>p.id===id)]?.getAttribute("aria-current")==="true" && !!renderer,id);
      const record=await page.evaluate(async ({id,active,viewport})=>{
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
        let count=0,timer,sampled=false;
        if(active){
          $("soundMotion").checked=true;
          $("soundMotion").onchange();
          timer=setInterval(()=>{
            const a=count++*.093;
            $("player").dispatchEvent(new PointerEvent("pointermove",{isPrimary:true,
              clientX:innerWidth*(.5+.24*Math.cos(a)),clientY:innerHeight*(.5+.29*Math.sin(2*a))}));
            if(count%14===1)$("player").dispatchEvent(new KeyboardEvent("keydown",{code:"Enter",key:"Enter",bubbles:true}));
          },32);
        }
        renderer.draw=(...args)=>{
          times.push(performance.now());
          sampled||=!!(args[3].interaction?.echoB && args[3].spectrum);
          return draw(...args);
        };
        try {await wait(2300);} finally {renderer.draw=draw;clearInterval(timer);}
        if(active && !sampled)throw Error(id+" inactive");
        if(!$("error").hidden||gl.getError()||gl.drawingBufferWidth!==viewport.width||gl.drawingBufferHeight!==viewport.height)
          throw Error(id+" "+$("error").textContent+" WebGL or resolution error");
        if(times.length<2)return {id,fps:0,stall:true};
        const intervals=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
        const round=v=>Math.round(v*10)/10;
        return {id,fps:round(1000*intervals.length/(times.at(-1)-times[0])),
          p95ms:round(intervals[Math.floor(.95*intervals.length)]),
          maxMs:round(intervals.at(-1)),over25ms:intervals.filter(t=>t>25).length};
      },{id,active,viewport});
      result.push(record);
      console.log(JSON.stringify(record));
    }
    console.log("Scenes with no interval over 25 ms and at least 59.5 fps:",
      result.filter(r=>r.fps>=59.5 && !r.over25ms).length,"/",result.length);
  } finally {await browser.close();}
}
benchmark().catch(error=>{console.error(error);process.exitCode=1;});
