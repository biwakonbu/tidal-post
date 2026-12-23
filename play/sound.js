"use strict";
function postSound() {
  const settings=new BoxelSound.Settings('tidal-post',true);
  const panel=document.querySelector('#settings'),button=document.querySelector('#silence');
  const files=['tide','stamp','alarm','click','flap','ouch','dawn','dusk','welcome'];
  let context,buses,music,scheduled=0,take=0;
  const jobs=new Map();
  const sounds={},active=new Set();
  const sync=settings.bind(panel,()=>{
    const sample=settings.levels.sfx!==lastFX&&settings.levels.sfx>0;
    mix(sample);
  });
  let lastFX=settings.levels.sfx;
  function badge(){
    sync();button.textContent=settings.on?'消音する':'消音中';lastFX=settings.levels.sfx;
  }
  function stopAll(){
    take++;
    if(!context)return;
    const end=context.currentTime+.022;
    if(music){music.stop(end);music=null}
    for(const voice of active)voice.stop(end);
    active.clear();
    scheduled=0;
  }
  async function unlock(){
    if(!settings.on||document.hidden)return;
    if(!context){
      context=new AudioContext();
      buses=new BoxelSound.Buses(context,context.destination);
    }
    const resume=context.resume();
    function load(name){
      if(jobs.has(name))return jobs.get(name);
      const job=decode(name).catch(e=>{
        jobs.delete(name);
        if(settings.levels[name==='tide'?'music':'sfx'])throw e;
      });
      jobs.set(name,job);
      return job;
    }
    async function decode(name){
      const bytes=window.TidalSamples?.[name]?
        Uint8Array.from(atob(window.TidalSamples[name]),ch=>ch.charCodeAt(0)).buffer:
        await fetch(name+'.wav').then(r=>{if(!r.ok)throw Error(name);return r.arrayBuffer()});
      sounds[name]=await context.decodeAudioData(bytes);
    }
    const requested=files.filter(name=>settings.levels[name==='tide'?'music':'sfx']);
    await Promise.all([resume,...requested.map(load)]);
    if(!settings.on||document.hidden)return;
    buses.apply(settings.levels);
    if(!music&&settings.levels.music&&sounds.tide) {
      music=context.createBufferSource();
      music.buffer=sounds.tide;music.loop=true;music.connect(buses.music);music.start();
    }
  }
  function effect(key,delay=0) {
    if(!settings.levels.sfx||!context||!sounds[key]||document.hidden||context.state!=='running')return;
    const voice=context.createBufferSource();
    voice.buffer=sounds[key];
    voice.connect(buses.sfx);
    active.add(voice);
    voice.onended=()=>{active.delete(voice);voice.disconnect()};
    voice.start(context.currentTime+delay);
  }
  function error(){
    settings.mute();badge();stopAll();
    document.querySelector('#event').textContent="音声ファイルを読み込めませんでした";
  }
  function mix(sample) {
    badge();settings.remember();
    if(buses)buses.apply(settings.levels);
    if(!settings.on){stopAll();return}
    const ver=++take;
    unlock().then(()=>{
      if(context&&sample&&ver===take&&context.currentTime>=scheduled){
        effect('stamp',.04);
        scheduled=context.currentTime+.22;
      }
    }).catch(error);
  }
  button.addEventListener('click',()=>{settings.toggle();mix(false)});
  function leave(){
    settings.mute();badge();
    if(buses)buses.apply(settings.levels);
    stopAll();
  }
  window.addEventListener("pagehide",leave);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&context)context.suspend().catch(()=>{});
  });
  badge();
  return {
    begin(start){
      if(!settings.on)return;
      const ver=take;
      unlock().then(()=>{if(start&&ver===take)effect('welcome')}).catch(error);
    },
    play:effect
  };
}
