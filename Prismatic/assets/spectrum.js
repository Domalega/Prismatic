"use strict";

// Each channel supplies 64 linear magnitudes. Retain only band energies
// and envelopes, never the incoming sample buffer.
function createSignalSpectrum() {
  const band=new Float64Array(3),peak=new Float64Array(3),level=new Float64Array(3);
  let enabled=false,gain=.7,age=1,beat=0,average=0,refractory=0;
  function clear(){
    band.fill(0);
    level.fill(0);
    peak.fill(0);
    beat=average=refractory=0;
    age=1;
  }
  function receive(samples){
    if(!enabled || samples?.length!==128)return;
    band.fill(0);
    for(let i=0;i<64;i++){
      const l=samples[i],r=samples[i+64];
      const left=Number.isFinite(l)?Math.max(0,Math.min(l,64)):0;
      const right=Number.isFinite(r)?Math.max(0,Math.min(r,64)):0;
      band[i<6?0:i<25?1:2]+=left*left+right*right;
    }
    band[0]=Math.sqrt(band[0]/12);
    band[1]=Math.sqrt(band[1]/38);
    band[2]=Math.sqrt(band[2]/78);
    age=0;
  }
  function sample(dt){
    if(!enabled || (age>=.5 && !beat && !level.some(Boolean)))return;
    age+=dt;
    const release=Math.exp(-.6*dt);
    let attack=0;
    for(let i=0;i<3;i++){
      const raw=age<.35?Math.max(0,band[i]-.00035):0;
      peak[i]=Math.max(.018,peak[i]*release,raw);
      const target=raw/peak[i];
      // Separate a transient bass attack from a sustained low note.
      if(i===0)attack=Math.max(0,target-Math.max(average,level[i])-.17);
      level[i]+=(target-level[i])*(1-Math.exp(-dt*(target>level[i]?24:5.8)));
      if(level[i]<.001)level[i]=0;
    }
    average+=(level[0]-average)*(1-Math.exp(-dt*2.7));
    refractory=Math.max(0,refractory-dt);
    beat*=Math.exp(-dt*5.2);
    if(attack>.1 && !refractory){
      beat=Math.min(1,attack*1.6);
      refractory=.21;
    }
    if(beat<.001)beat=0;
    if(!beat && !level.some(Boolean))return;
    return [gain*level[0],gain*level[1],gain*level[2],gain*beat];
  }
  function configure(values){
    if(values.soundmotion){
      enabled=[true,1,"true"].includes(values.soundmotion.value);
      if(!enabled)clear();
    }
    if(Number.isFinite(+values.soundgain?.value))
      gain=Math.max(.05,Math.min(+values.soundgain.value/100,1));
  }
  return {receive,sample,configure,clear};
}
