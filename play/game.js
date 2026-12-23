"use strict";
(async function(){
  const $=id=>document.getElementById(id);
  const canvas=$('port'),curtain=$('curtain'),action=$('action'),wing=$('wing'),pause=$('pause');
  const h=buildHarbor(canvas),images={},sound=postSound(),keys=new Set();
  const report=text=>{$('event').textContent=text};
  try{
    await Promise.all(Object.keys(spriteInfo).map(async name=>{
      const png=new Image();
      png.src=window.TidalSprites?.[name]||name+'.png';
      await png.decode();
      const [w,h,,,cols]=spriteInfo[name];
      if(png.naturalWidth!==w*cols||png.naturalHeight!==h*3)throw Error("pose dimensions");
      images[name]=png;
    }));
  }catch{
    $('message').textContent="配達員を読み込めませんでした。ファイルを確認してください。";
    action.hidden=true;return;
  }
  const soft=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paint=dockRenderer(h,images,soft);
  let touch=matchMedia('(pointer:coarse)').matches;
  let mode='ready',flap=false,pointer=null,round=dispatchRound(h,sound,report,finish);
  let last=0,bank=0,clock=0;
  function release(){
    keys.clear();flap=false;pointer=null;
  }
  function setMode(next){
    const resume=mode==='break';
    release();
    mode=next;
    const live=mode==='run';
    curtain.dataset.mode=next;curtain.hidden=live;wing.hidden=!live||!touch;
    canvas.classList.toggle('live',live);pause.disabled=!live;
    action.disabled=false;
    const s=round.state;
    if(live){report(resume?'配達を再開':'配達開始');return}
    const sec=((2700-s.left)/60).toFixed(2);
    const summary='配達 '+window.arrivedPosts(s,h).filter(Boolean).length+' / 3 通';
    const messages={
      ready:['T I D A L　P O S T','潮灯郵便','45秒で、3つのポストに手紙を届けよう','配達を始める'],
      break:['P A U S E','ひと休み',summary+'　残り '+Math.ceil(s.left/60)+' 秒','配達を続ける'],
      lit:['D E L I V E R E D','港に灯りが戻った',sec+' 秒で配達完了　残ったハート '+s.hero.hp+' 個','もう一度遊ぶ'],
      late:['T I M E　U P','最終便が出た',summary+'　羽ばたくと一気に進めるよ','もう一度遊ぶ'],
      hurt:['R E T R Y','カニにご用心',summary+'　赤い予告の終わりに羽ばたこう','もう一度遊ぶ']
    };
    const [en,title,message,label]=messages[next];
    const posting=next==='break' && s.letters.length>0;
    const edition=$('edition');
    edition.textContent=en;
    if(posting) {
      const space=document.createElement('span'),phase=document.createElement('span');
      space.textContent=en;
      space.setAttribute('aria-hidden','true');
      phase.lang='ja';
      phase.textContent='投函中';
      edition.replaceChildren(space,phase);
    }$('headline').textContent=title;$('message').textContent=message;
    if(next==='ready') {
      const short=document.createElement('span');
      short.className='brief';
      short.setAttribute('aria-hidden','true');
      short.textContent='45秒で3通の手紙を届けよう';
      const original=document.createElement('span');
      original.className='details';
      original.textContent=message;
      $('message').replaceChildren(original,short);
    }
    action.textContent=label;report(next==='break'?
      title+'。'+(posting?'投函中。':'')+window.arrivalNotice(s,h)+'。残り'+Math.ceil(s.left/60)+'秒':title+'。'+message);
  }
  function finish(reason){setMode(reason)}
  function go(){
    if(mode==='run')return;
    const start=mode!=='break';
    if(start)round=dispatchRound(h,sound,report,finish);
    sound.begin(start);
    setMode('run');bank=0;
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  }
  function hold(){
    if(mode==='run'&&!round.state.result)setMode('break');
  }
  function step(){
    const pressed=(a,b)=>keys.has(a)||keys.has(b)?1:0;
    round.step({
      u:pressed('ArrowRight','KeyD')-pressed('ArrowLeft','KeyA'),
      v:pressed('ArrowDown','KeyS')-pressed('ArrowUp','KeyW'),wing:flap
    });
    flap=false;
  }
  const focusControl=()=>['INPUT','BUTTON','A'].includes(document.activeElement?.tagName);
  window.addEventListener('keyup',event=>keys.delete(event.code));
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||document.querySelector('dialog[open]'))return;
    if(e.code==='Escape'||e.code==='KeyP'){
      e.preventDefault();
      if(!e.repeat){if(mode==='run')hold();else if(mode==='break')go()}
      return;
    }
    if(focusControl())return;
    if(e.code==='Enter'&&mode!=='run'){
      if(!e.repeat)go();
      e.preventDefault();return;
    }
    if(mode!=='run')return;
    if(['ArrowRight','ArrowDown','ArrowUp','ArrowLeft','KeyW','KeyS','KeyA','KeyD'].includes(e.code)){
      keys.add(e.code);e.preventDefault();
    }else if(e.code==='Space'||e.code==='ShiftLeft'||e.code==='ShiftRight'){
      if(!e.repeat)flap=true;e.preventDefault();
    }
  });
  function aim(e){
    const bounds=canvas.getBoundingClientRect();
    round.order((e.clientX-bounds.left)*640/bounds.width,(e.clientY-bounds.top)*360/bounds.height);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(mode!=='run'||e.button!==0)return;
    if(e.pointerType!=='mouse'){touch=true;wing.hidden=false}
    document.activeElement?.blur();
    pointer=e.pointerId;canvas.setPointerCapture(pointer);aim(e);
  });
  canvas.addEventListener('pointermove',e=>{if(mode==='run'&&e.pointerId===pointer)aim(e)});
  canvas.addEventListener('lostpointercapture',()=>{pointer=null});
  wing.addEventListener('pointerdown',e=>{e.preventDefault();flap=true});
  wing.addEventListener('click',e=>{if(e.detail===0)flap=true});
  pause.addEventListener('click',hold);
  window.addEventListener('blur',hold);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hold()});
  action.addEventListener('click',go);
  $('help').addEventListener('click',()=>$('how').showModal());
  $('return').addEventListener('click',()=>$('how').close());
  // マウス・タッチでミキサーを触った後もスペースで羽ばたけるようにする。
  $('settings').addEventListener('pointerup',e=>{if(e.target instanceof HTMLElement)e.target.blur()});
  let painted;
  function frame(ts){
    const elapsed=last?Math.min(100,Math.max(0,ts-last)):0;
    last=ts;
    if(mode!=='break')clock+=elapsed/1000;
    if(mode==='run'){
      bank+=elapsed*60;
      while(bank>=999.99999&&mode==='run'){bank-=1000;step()}
      wing.classList.toggle('wait',!!round.state.hero.cool);
    }
    if(mode!=='break' && (mode==='run'||!soft||painted!==mode)){
      paint(round.state,soft?0:clock,mode!=='ready');
      painted=mode;
    }
    requestAnimationFrame(frame);
  }
  setMode('ready');
  requestAnimationFrame(frame);
})()
