"use strict";

// Convert a browser FFT to the three frequency ranges that the wallpaper
// uses. Bins are logarithmic within each range. The stereo analyser's mono
// output is mirrored because the shader uses power, not stereo position.
function makeBandSampler(sampleRate,fftSize){
  const ranges=[[35,180,6],[180,2600,19],[2600,15500,39]];
  const edges=[];
  for(const [low,high,count] of ranges){
    for(let i=0;i<count;i++){
      const bin=f=>Math.max(1,Math.min(fftSize/2-1,Math.round(f*fftSize/sampleRate)));
      const start=bin(low*Math.pow(high/low,i/count));
      const end=Math.max(start+1,bin(low*Math.pow(high/low,(i+1)/count)));
      edges.push([start,end]);
    }
  }
  return (db,out)=>{
    for(let i=0;i<edges.length;i++){
      const [a,b]=edges[i];
      let energy=0;
      for(let j=a;j<b;j++){
        const value=db[j];
        if(Number.isFinite(value) && value>-90)energy+=Math.pow(10,Math.min(0,value)/10);
      }
      out[i]=out[i+64]=Math.sqrt(energy/(b-a))*3;
    }
  };
}

function createAudioPreview(onStart,onClear){
  const audio=$("testTrack"),file=$("trackFile"),status=$("trackStatus");
  const bars=Array.from({length:32},()=>{
    const el=document.createElement("i");
    $("spectrumChart").append(el);
    return el;
  });
  const groups=[[0,6,8],[6,25,14],[25,64,10]];
  const levels=new Float32Array(32);
  let context,analyser,source,bins,sample,url="",elapsed=0;
  function reset(){
    levels.fill(0);
    for(const bar of bars)bar.style.removeProperty("transform");
    onClear();
  }
  function unload(){
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    if(url)URL.revokeObjectURL(url);
    url="";
    audio.hidden=$("closeTrack").hidden=true;
    $("chooseTrack").textContent="Выбрать аудиофайл";
    status.textContent="Демонстрация без звука";
    status.title="";
    reset();
  }
  function init(){
    if(context)return;
    context=new AudioContext();
    analyser=context.createAnalyser();
    analyser.fftSize=4096;
    analyser.smoothingTimeConstant=.32;
    bins=new Float32Array(analyser.frequencyBinCount);
    sample=makeBandSampler(context.sampleRate,analyser.fftSize);
    source=context.createMediaElementSource(audio);
    source.connect(analyser);
    analyser.connect(context.destination);
  }
  $("chooseTrack").onclick=()=>file.click();
  $("closeTrack").onclick=unload;
  file.onchange=()=>{
    const track=file.files[0];
    file.value="";
    if(!track)return;
    if(!audio.canPlayType(track.type) && !/\.(wav|mp3|flac|aac|ogg|m4a|opus|webm)$/i.test(track.name)){
      notify("Выберите аудиофайл, поддерживаемый браузером.");
      return;
    }
    unload();
    try{
      init();
      url=URL.createObjectURL(track);
      audio.src=url;
      audio.hidden=$("closeTrack").hidden=false;
      $("chooseTrack").textContent="Заменить";
      status.textContent=status.title=track.name;
    }catch{
      unload();
      status.textContent="Анализ звука в этом браузере недоступен.";
    }
  };
  audio.onplay=async()=>{
    if(!url)return;
    try{
      if(context.state!=="running")await context.resume();
      if(audio.paused || !url)return;
      onStart();
    }catch{
      audio.pause();
      status.textContent="Не удалось запустить звук. Нажмите ▶ ещё раз.";
    }
  };
  audio.onpause=()=>{
    if(context?.state==="running")context.suspend().catch(()=>{});
    reset();
  };
  audio.onerror=()=>{
    if(!url || !audio.getAttribute("src"))return;
    unload();
    status.textContent="Не удалось открыть файл. Попробуйте MP3 или WAV.";
  };
  document.addEventListener("visibilitychange",()=>{if(document.hidden)audio.pause();});
  window.addEventListener("pagehide",e=>{if(!e.persisted && url)unload();});
  return {
    pause:()=>audio.pause(),
    unload(){if(url)unload();},
    read(out){
      if(!url)return false;
      if(audio.paused || context.state!=="running")out.fill(0);
      else {
        analyser.getFloatFrequencyData(bins);
        sample(bins,out);
      }
      return true;
    },
    display(bands,dt){
      elapsed+=dt;
      if(elapsed<1/30)return;
      const decay=Math.exp(-elapsed*9);
      elapsed=0;
      let pos=0;
      for(const [start,end,n] of groups){
        for(let i=0;i<n;i++,pos++){
          const a=start+Math.floor((end-start)*i/n),b=start+Math.floor((end-start)*(i+1)/n);
          let value=bands[a];
          for(let j=a+1;j<b;j++)value=Math.max(value,bands[j]);
          const height=Math.min(1,Math.sqrt(value)*1.3);
          levels[pos]=Math.max(height,levels[pos]*decay);
          bars[pos].style.transform="scaleY("+Math.max(.04,levels[pos]).toFixed(3)+")";
        }
      }
    },
    reset,
  };
}
