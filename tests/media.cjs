"use strict";
// Local non-musical broadband test signal. No microphone or external file.
const fs=require("node:fs"),path=require("node:path"),{pathToFileURL}=require("node:url");
const assert=require("node:assert/strict"),{chromium}=require("playwright");
function calibration(){
  const n=48000*10,b=Buffer.alloc(44+2*n);
  b.write("RIFF");b.writeUInt32LE(b.length-8,4);b.write("WAVEfmt ",8);b.writeUInt32LE(16,16);
  b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(48000,24);b.writeUInt32LE(96000,28);
  b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write("data",36);b.writeUInt32LE(2*n,40);
  for(let i=0;i<n;i++)b.writeInt16LE((Math.random()-.5)*4100,44+2*i);
  return b;
}
(async()=>{
  const browser=await chromium.launch({channel:"chrome",args:["--mute-audio"]});
  try{
    const p=await browser.newPage({viewport:{width:960,height:540}});
    const errors=[],requests=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.on("request",r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
    p.setDefaultTimeout(12000);
    await p.goto(pathToFileURL(path.resolve(__dirname,"../index.html")).href+"#show/resonance/clavier");
    await p.click("#options");
    await p.click("[aria-controls=rhythmControl]");
    await p.setInputFiles("#trackFile",{name:"probe.wav",mimeType:"audio/wav",buffer:calibration()});
    await p.waitForFunction(()=>$("testTrack").readyState>0);
    assert.ok(await p.evaluate(()=>$("testTrack").paused));
    await p.evaluate(()=>$("testTrack").play());
    await p.waitForFunction(()=>$("soundMotion").checked &&
      Array.from($("spectrumChart").children).some(bar=>parseFloat(bar.style.transform.slice(7))>.05));
    await p.click("[aria-controls=captureControl]");
    await p.click("#clipStart");
    await p.waitForSelector("#clipBar");
    await p.mouse.move(170,200);
    await p.mouse.click(180,200);
    await p.mouse.move(775,260,{steps:22});
    await p.waitForTimeout(3000);
    const [download]=await Promise.all([p.waitForEvent("download"),p.click("#clipFinish")]);
    const file=fs.readFileSync(await download.path());
    console.log("Recorded",download.suggestedFilename(),file.length);
    assert.ok(file.length>0);
    assert.ok(!file.includes(Buffer.from("A_OPUS")));
    const frame=await p.evaluate(async bytes=>{
      const video=document.createElement("video");
      video.muted=true;
      video.src=URL.createObjectURL(new Blob([Uint8Array.from(atob(bytes),c=>c.charCodeAt(0))],{type:"video/webm"}));
      await video.play();
      await new Promise(resolve=>video.requestVideoFrameCallback(resolve));
      const c=document.createElement("canvas");
      c.width=video.videoWidth;c.height=video.videoHeight;
      const ctx=c.getContext("2d");
      ctx.drawImage(video,0,0);
      const data=ctx.getImageData(0,0,c.width,c.height).data;
      const tracks=video.captureStream().getAudioTracks().length;
      video.pause();
      URL.revokeObjectURL(video.src);
      return [c.width,c.height,tracks,data.some((v,i)=>i%4!==3 && v>65)];
    },file.toString("base64"));
    assert.deepEqual(frame,[960,540,0,true]);
    await p.keyboard.press("v");
    await p.waitForSelector("#clipBar");
    await p.keyboard.press("Escape");
    assert.ok(await p.isHidden("#clipBar"));
    const [archive]=await Promise.all([p.waitForEvent("download"),p.click("#zip")]);
    const payload=fs.readFileSync(await archive.path());
    assert.ok(!payload.includes(Buffer.from("probe.wav")) && !payload.includes(Buffer.from("blob:")));
    await p.click("#backGallery");
    assert.ok(await p.evaluate(()=>$("testTrack").paused && !$("testTrack").hasAttribute("src")));
    assert.deepEqual(requests,[]);
    assert.deepEqual(errors,[]);
    console.log("Local audio, analyser, video playback, silent track, cancel and cleanup OK",file.length);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
