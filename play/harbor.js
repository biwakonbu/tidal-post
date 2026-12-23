(() => {
  const $=id=>document.getElementById(id);
  const marks=[...document.querySelectorAll('.ports span')];
  const style=matchMedia('(prefers-reduced-motion: reduce)');
  const external=window.externalDelivery=matchMedia('(max-aspect-ratio: 4/5) and (min-height:540px)');
  const poses={
    mail:'perch',mail_wing_up:'reach',mail_wing_mid:'lift',mail_wing_down:'beat',
    mail_step_r:'step',mail_step_l:'land'
  };
  // 受領後も封筒の飛行中は未着。盤面、進捗、停止画面、通知で同じ判定を使う。
  window.arrivedPosts=(s,h)=>s.lit.map((on,k)=>on && !s.letters.some(l=>
    l.tx===h.nodes[k+1][0] && l.ty===h.nodes[k+1][1]-34));
  window.arrivalNotice=(s,h)=>'3通中'+window.arrivedPosts(s,h).filter(Boolean).length+'通を配達済み';
  let priorTime,priorHp,priorCool,priorCount,previousPose='';
  const priorStates=[];
  window.updateDelivery = (s,arrived) => {
    if (!external.matches) return;
    const {hp,cool}=s.hero;
    const time=Math.ceil(s.left/60);
    if (priorTime!==time) {
      $('watch').textContent='00:'+String(time).padStart(2,'0');
      if (priorTime===undefined || (priorTime<=9)!==(time<=9))
        $('watch').dataset.urgent=time<=9?'yes':'no';
      priorTime=time;
    }
    let count=0;
    for(let k=0;k<marks.length;k++) {
      const state=arrived[k]?'done':s.lit[k]?'flying':'waiting';
      if (arrived[k]) count++;
      if (priorStates[k]!==state) {
        marks[k].dataset.state=state;
        marks[k].setAttribute('aria-label',['西','北','東'][k]+(arrived[k]?' 配達済み':s.lit[k]?' 投函中':' 未配達'));
        priorStates[k]=state;
      }
    }
    if (priorCount!==count) {
      $('count').textContent='配達 '+count+' / 3 通';
      priorCount=count;
    }
    if (priorHp!==hp) {
      $('hearts').textContent='♥'.repeat(Math.max(0,hp))+'♡'.repeat(Math.max(0,3-hp));
      $('hearts').setAttribute('aria-label','体力 '+hp+' / 3');
      priorHp=hp;
    }
    // ゲージの幅だけが変わるコマでは文言も読み上げも更新しない。
    if (priorCool!==cool) {
      $('charge').style.width=(1-cool/63)*100+'%';
      if (priorCool===undefined || !!priorCool!==!!cool)
        $('next').textContent=cool?'回復中':'羽ばたく';
      priorCool=cool;
    }
  };
  function selectPose(img,cut) {
    const prefix='../art/'+cut+'-';
    img.srcset=prefix+'4.png 1.8x, '+prefix+'8.png 3.7x, '+prefix+'12.png 5.5x';
    img.src=prefix+'4.png';
  }
  let prepared=false;
  window.updateCourier = pose => {
    if (!external.matches) return;
    // 移動や羽ばたきは 1 回の通信より短い。縦画面で遊び始めた時だけ切手の差分を先に読む。
    if (!prepared && !style.matches && $('port').classList.contains('live')) {
      prepared=true;
      for (const cut of Object.values(poses)) {
        if (cut==='perch') continue;
        const img=new Image();
        img.decoding='async';
        img.fetchPriority='low';
        selectPose(img,cut);
      }
    }
    const cut=style.matches?'perch':poses[pose];
    if (cut && previousPose!==cut) {
      selectPose($('courier'),cut);
      previousPose=cut;
    }
  };
})();
