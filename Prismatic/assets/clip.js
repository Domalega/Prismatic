"use strict";

// Capture only the rendered wallpaper and its authored layers. Never ask for
// screen, tab, system audio or microphone access.
function createClipRecorder(onRecording){
  const format=typeof MediaRecorder!=="undefined" && HTMLCanvasElement.prototype.captureStream &&
    ["video/webm;codecs=vp8","video/webm;codecs=vp9","video/webm","video/mp4"].find(type=>MediaRecorder.isTypeSupported(type));
  $("clipTools").hidden=!format;
  let job;
  function end(save){
    if(!job || job.ending)return;
    if(save && $("clipFinish").disabled && performance.now()-job.start<2500)return;
    const run=job;
    run.ending=true;
    run.save=save;
    clearTimeout(run.timeout);
    $("clipBar").hidden=true;
    onRecording(false);
    if(run.recorder.state!=="inactive")run.recorder.stop();
    else finish(run);
  }
  function finish(run){
    if(run.finished)return;
    run.finished=true;
    run.stream.getTracks().forEach(track=>track.stop());
    if(job===run)job=null;
    run.canvas.width=run.canvas.height=1;
    if(!run.save)return;
    if(!run.frames || !run.chunks.length){
      notify("Нет готовых кадров. Запустите запись ещё раз.");
      return;
    }
    const blob=new Blob(run.chunks,{type:run.recorder.mimeType||format});
    if(blob.size<512){
      notify("Видеокодер не успел записать кадры. Попробуйте ролик подлиннее.");
      return;
    }
    const url=URL.createObjectURL(blob);
    download(url,run.name);
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    notify("Видео сохранено · "+run.name);
  }
  function start(id){
    if(!format){notify("Браузер не поддерживает запись видео.");return;}
    if(job)return;
    const canvas=document.createElement("canvas");
    const scale=Math.min(1,1920/Math.max(art.width,art.height));
    canvas.width=Math.max(2,Math.floor(art.width*scale/2)*2);
    canvas.height=Math.max(2,Math.floor(art.height*scale/2)*2);
    const ctx=canvas.getContext("2d",{alpha:false});
    const seconds=Number($("clipDuration").value);
    let stream;
    try{
      stream=canvas.captureStream(30);
      const recorder=new MediaRecorder(stream,{mimeType:format,videoBitsPerSecond:9000000});
      const ext=format.startsWith("video/mp4")?"mp4":"webm";
      const run={canvas,ctx,stream,recorder,chunks:[],seconds,frames:0,deadline:0,
        name:"Prismatic-"+id+"-"+canvas.width+"x"+canvas.height+"."+ext};
      recorder.ondataavailable=e=>{if(e.data.size)run.chunks.push(e.data);};
      recorder.onstop=()=>finish(run);
      recorder.onerror=()=>{
        if(job===run){end(false);notify("Браузер прервал запись.");}
      };
      recorder.start(500);
      job=run;
      run.start=performance.now();
      run.timeout=setTimeout(()=>end(true),1000*seconds);
      // Some hardware encoders emit just a container header when stopped
      // before the first full group of frames. Cancellation is always available.
      $("clipFinish").disabled=true;
      $("clipClock").textContent=seconds+" с";
      $("clipBar").hidden=false;
      onRecording(true);
    }catch{
      stream?.getTracks().forEach(track=>track.stop());
      if(job)end(false);
      notify("Не удалось запустить запись видео.");
    }
  }
  function frame(now){
    if(!job || job.ending)return;
    const due=nextFrameTime(now,job.deadline,30);
    if(!due)return;
    job.deadline=due;
    const {ctx,canvas:{width,height}}=job;
    ctx.fillStyle="#08080b";
    ctx.fillRect(0,0,width,height);
    const fit=Math.min(width/art.width,height/art.height);
    const w=art.width*fit,h=art.height*fit;
    ctx.globalAlpha=Number(art.style.opacity||1);
    for(const layer of [art,$("graphics")])ctx.drawImage(layer,(width-w)/2,(height-h)/2,w,h);
    ctx.globalAlpha=1;
    job.stream.getVideoTracks()[0]?.requestFrame?.();
    job.frames++;
    if(now-job.start>=2500)$("clipFinish").disabled=false;
    const remaining=Math.max(0,Math.ceil(job.seconds-(now-job.start)/1000));
    if(job.remaining!==remaining){
      job.remaining=remaining;
      $("clipClock").textContent=remaining+" с";
    }
  }
  $("clipFinish").onclick=()=>end(true);
  $("clipCancel").onclick=()=>end(false);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)end(false);});
  return {start,frame,end,get active(){return !!job && !job.ending;}};
}
