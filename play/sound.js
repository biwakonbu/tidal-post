"use strict";
function postSound() {
  const settings=new BoxelSound.Settings('tidal-post',true);
  const panel=document.querySelector('#settings'),button=document.querySelector('#silence');
  let context,buses,music,scheduled=0,take=0,intro=false;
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
  async function decode(name){
    const read=async ext=>{
      const response=await fetch(name+ext);
      if(!response.ok)throw Error(name);
      return context.decodeAudioData(await response.arrayBuffer());
    };
    if(window.TidalSamples?.[name]){
      return context.decodeAudioData(Uint8Array.from(atob(window.TidalSamples[name]),ch=>ch.charCodeAt(0)).buffer);
    }
    try {return await read('.flac')}
    catch(e){
      if(!settings.levels[name==='tide'?'music':'sfx'])throw e;
      return read('.wav');
    }
  }
  function load(name){
    if(jobs.has(name))return jobs.get(name);
    const job=decode(name).then(buffer=>{sounds[name]=buffer}).catch(e=>{
      jobs.delete(name);
      if(settings.levels[name==='tide'?'music':'sfx'])throw e;
    });
    jobs.set(name,job);
    return job;
  }
  async function unlock(cue,ready){
    if(!settings.on||document.hidden)return;
    if(!context){
      context=new AudioContext();
      buses=new BoxelSound.Buses(context,context.destination);
    }
    const resume=context.resume();
    // BGM が未着でも効果音は鳴らす。音楽のフェードは実際の開始時から。
    buses.apply({music:music?settings.levels.music:0,sfx:settings.levels.sfx});
    async function effects(){
      if(!settings.levels.sfx)return;
      const lead=[load('welcome'),load('alarm')];
      const signal=cue&&Promise.all([resume,load(cue)]).then(ready);
      async function rest(){
        // 出発か警告の先に届いた方から、操作音と結果の音へ進む。
        await Promise.race(lead);
        if(!settings.levels.sfx||document.hidden)return;
        await Promise.all(['flap','click','stamp','ouch'].map(load));
        if(!settings.levels.sfx||document.hidden)return;
        await Promise.all(['dawn','dusk'].map(load));
      }
      await Promise.all([...lead,signal,rest()]);
    }
    async function score(){
      if(!settings.levels.music)return;
      await Promise.all([resume,load('tide')]);
      if(music||!settings.levels.music||!sounds.tide||document.hidden)return;
      buses.apply(settings.levels);
      music=context.createBufferSource();
      music.buffer=sounds.tide;music.loop=true;music.connect(buses.music);music.start();
    }
    await Promise.all([resume,effects(),score()]);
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
    if(!settings.on){
      if(buses)buses.apply(settings.levels);
      stopAll();return;
    }
    const ver=++take;
    unlock(sample&&'stamp',()=>{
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
      intro=start;
      const ver=++take;
      unlock(start&&'welcome',()=>{if(intro&&ver===take)effect('welcome')}).catch(error);
    },
    play(key,delay){
      // 最初の合図の後に、遅れて出発音を重ねない。
      intro=false;
      effect(key,delay);
    }
  };
}
