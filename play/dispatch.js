"use strict";
function dispatchRound(h,sound,report,finish) {
  const {nodes,inside}=h, {min,max,hypot,round:R,abs,atan2,sin,cos,PI}=Math;
  const [x,y]=nodes[0], slow=1.38;
  const gap=(a,b)=>hypot(b.x-a.x,(b.y-a.y)*slow);
  const heading=(u,v)=>((R(atan2(u,-v)*4/PI)%8)+8)%8;
  const points=nodes.map(([x,y])=>({x,y}));
  function segmentClear(a,b,pad=3){
    const count=Math.ceil(gap(a,b)/2);
    for(let j=1;j<=count;j++){
      if(!inside(a.x+(b.x-a.x)*j/count,a.y+(b.y-a.y)*j/count,pad))return false;
    }
    return true;
  }
  function path(a,b){
    if(segmentClear(a,b))return [b];
    const graph=[a,...points,b],n=graph.length,used=new Set(),dist=graph.map(()=>Infinity),prev=graph.map(()=>-1);
    dist[0]=0;
    while(used.size<n){
      let p=-1;
      for(let i=0;i<n;i++)if(!used.has(i)&&(p<0||dist[p]>dist[i]))p=i;
      if(dist[p]===Infinity||p===n-1)break;
      used.add(p);
      for(let j=1;j<n;j++){
        if(used.has(j))continue;
        const d=dist[p]+gap(graph[p],graph[j]);
        if(d<dist[j]&&segmentClear(graph[p],graph[j])){
          dist[j]=d;prev[j]=p;
        }
      }
    }
    const steps=[];
    for(let i=n-1;prev[i]>=0;i=prev[i])steps.unshift(graph[i]);
    return steps;
  }
  const hero={x,y,dir:5,walk:0,vx:0,vy:0,steps:[],hp:3,hit:0,wing:0,cool:0};
  const crab=(x,y,dir,route,patience)=>({x,y,dir,route,turn:0,age:0,walk:0,cool:patience,
    state:"patrol",steps:[],count:0,bites:0});
  const enemies=[crab(197,201,3,[1,2,4,5,1,4],52),crab(451,166,5,[3,6,0,4,2,3,4],110)];
  const state={age:0,left:45*60,hero,enemies,lit:[false,false,false],letters:[],fx:[],ghosts:[],result:"",end:0};
  const pose=(a,b)=>({x:a.x,y:a.y,...b});
  let noise=9371;
  const rand=()=>((noise=(Math.imul(noise,1664525)+1013904223)>>>0)/4294967296);
  function burst(who,count,color,height=0,force=1,gravity=.052){
    for(let j=0;j<count;j++){
      const u=rand()*PI*2,s=(rand()*1.5+.3)*force;
      const duration=R(12+rand()*19);
      state.fx.push({x:who.x,y:who.y-height,dx:cos(u)*s,dy:sin(u)*s*.65-force,
        color:color[j%color.length],n:duration,max:duration,gravity,kind:j%7});
    }
  }
  function circle(who,color,end,life){
    state.fx.push(pose(who,{n:life,max:life,color,r:end}));
  }
  function order(x,y){
    let q={x,y};
    for(let i=1;i<=3;i++)if(abs(x-points[i].x)<30&&y>=points[i].y-75&&y<=points[i].y+12)q=points[i];
    if(!inside(q.x,q.y,4)){
      let best=38;
      const start=q;
      for(let r=3;r<best;r+=2){
        for(let k=0;k<24;k++){
          const u=k*PI/12,a=start.x+cos(u)*r,b=start.y+sin(u)*r;
          if(inside(a,b,5)){best=r;q={x:a,y:b};break}
        }
      }
      if(best===38)return;
    }
    const steps=path(hero,q);
    if(steps.length){
      hero.steps=steps;circle(q,'#91efde',12,13);
    }
  }
  function travel(who,u,v,speed){
    const d=hypot(u,v);
    if(d<.01)return false;
    const dx=u/d*speed,dy=v/d*speed/slow;
    who.dir=heading(u,v);
    if(inside(who.x+dx,who.y+dy,3)){
      who.x+=dx;who.y+=dy;
    }else if(abs(dx)>.02&&inside(who.x+dx,who.y,3)){
      who.x+=dx;
    }else if(abs(dy)>.02&&inside(who.x,who.y+dy,3)){
      who.y+=dy;
    }else return false;
    return true;
  }
  function along(a,u,v,reach,air){
    const d=hypot(u,v);
    if(!d)return {x:a.x,y:a.y};
    let to={x:a.x,y:a.y};
    for(let i=1;i<=reach;i++){
      const x=a.x+i*u/d,y=a.y+i*v/d/slow;
      if(inside(x,y,air?4:3))to={x,y};
      else if(!air)break;
    }
    return to;
  }
  function mailStep(input){
    const p=hero;
    if(p.hit>0)p.hit--;
    if(p.cool>0)p.cool--;
    if(p.wing===0){
      let {u,v}=input,dist=2;
      if(u||v)p.steps=[];
      while(p.steps.length&&gap(p,p.steps[0])<2)p.steps.shift();
      if(p.steps.length){
        const q=p.steps[0];u=q.x-p.x;v=(q.y-p.y)*slow;dist=gap(p,q);
      }
      if(input.wing&&!p.cool&&p.hit<77){
        const angle=p.dir*PI/4;
        if(!u&&!v){u=sin(angle);v=-cos(angle)}
        p.dir=heading(u,v);
        p.from={x:p.x,y:p.y};
        p.to=along(p,u,v,p.steps.length?min(75,dist):75,true);
        p.wing=14;p.cool=63;
        sound.play("flap");burst(p,9,['#afeee3','#fff4ca','#89b1ce'],3,.8);circle(p,'#8af9e5',17,14);
      }
      if(!p.wing){
        const prev=pose(p);
        if(p.hit>=77){
          const a=(p.hit-76)/8;travel(p,p.kx,p.ky,a*3.6);p.walk=0;
        }else if((u||v)&&travel(p,u,v,min(dist,1.64))){
          p.walk=(p.walk+1)%18;
          if(p.walk%9===5)burst(p,2,['#ecd190','#df9772'],0,.37);
        }else p.walk=0;
        p.vx=p.x-prev.x;p.vy=p.y-prev.y;
      }
    }
    if(p.wing){
      const z=(15-p.wing)/14,k=1-(1-z)*(1-z);
      if(p.wing>3&&p.wing%2===0)state.ghosts.push(pose(p,{dir:p.dir,n:8,wing:p.wing}));
      p.x=p.from.x+(p.to.x-p.from.x)*k;p.y=p.from.y+(p.to.y-p.from.y)*k;
      p.vx=p.vy=0;
      p.wing--;
      if(!p.wing){
        circle(p,'#fff1ab',23,15);burst(p,8,['#ffedbc','#69e3db'],0,.71);
        if(p.steps.length)p.steps=path(p,p.steps.at(-1));
      }
    }
    if(!p.wing&&p.hit<77)for(let i=1;i<=3;i++){
      const q=points[i];
      if(!state.lit[i-1]&&gap(p,q)<=27){
        state.lit[i-1]=true;
        state.letters.push({x:p.x,y:p.y-23,tx:q.x,ty:q.y-34,n:29});
        circle(q,'#ffeb89',44,27);burst(q,19,['#fff5b0','#ffb843','#ffc264'],8,1.15);
        sound.play('stamp');report(['西','北','東'][i-1]+'へ投函中');
      }
    }
  }

  function patrol(a) {
    a.age++;
    if(a.cool>0)a.cool--;
    if(a.state==='patrol'){
      const d=gap(a,hero);
      if(!a.cool&&!hero.wing&&hero.hit<24&&d<152&&segmentClear(a,hero,1)){
        const dx=hero.x+hero.vx*7-a.x,dy=(hero.y+hero.vy*7-a.y)*slow;
        a.from={x:a.x,y:a.y};
        a.to=along(a,dx,dy,min(145,d+34),false);
        if(gap(a,a.to)<min(22,d*.65)){
          a.to=along(a,hero.x-a.x,(hero.y-a.y)*slow,min(145,d+22),false);
        }
        a.dir=heading(a.to.x-a.x,(a.to.y-a.y)*slow);
        a.state='warn';a.age=0;a.walk=0;a.steps=[];a.bites++;
        sound.play('alarm');
        return;
      }
      while(a.steps.length&&gap(a,a.steps[0])<2)a.steps.shift();
      if(!a.steps.length){
        const target=points[a.route[a.turn]];
        a.turn=(a.turn+1)%a.route.length;
        a.steps=path(a,target);
      }
      if(a.steps.length){
        const q=a.steps[0];
        if(travel(a,q.x-a.x,(q.y-a.y)*slow,.68))a.walk=(a.walk+1)%22;
        else a.steps=[];
      }
    }else if(a.state==='warn'){
      if(a.age>=47){
        a.state='strike';a.age=0;
        burst(a,10,['#f65a2a','#feba4d','#c13b45'],0,1.12);sound.play('click');
      }
    }else if(a.state==='strike'){
      const u=a.age/12,k=1-(1-u)*(1-u);
      a.x=a.from.x+(a.to.x-a.from.x)*k;a.y=a.from.y+(a.to.y-a.from.y)*k;
      if(a.age%2)burst(a,3,['#ffdf85','#f28248'],1,1);
      if(gap(a,hero)<30&&!hero.wing&&!hero.hit){
        hero.hit=84;hero.hp--;hero.steps=[];
        hero.kx=hero.x-a.x;hero.ky=(hero.y-a.y)*slow;
        sound.play('ouch');burst(hero,18,['#ff4736','#ffda82','#fff5d4'],16,1.4);
        report('残りのハート '+hero.hp);
      }
      if(a.age>=12){
        a.state='recover';a.age=0;
        burst(a,12,['#ff6139','#ffd276'],3,.86);circle(a,'#ff8734',24,12);
      }
    }else if(a.age>=35){
      a.state='patrol';a.age=0;a.cool=34;
    }
  }
  function animate(){
    for(const letter of state.letters){
      if(--letter.n===0)burst({x:letter.tx,y:letter.ty},14,['#fce496','#fffab9'],0,1.18);
    }
    const flying=state.letters.length;
    state.letters=state.letters.filter(a=>a.n>0);
    if(state.letters.length<flying) report(window.arrivalNotice(state,h));
    for(const k of state.fx){
      k.n--;
      if(k.r)continue;
      k.x+=k.dx;k.y+=k.dy;k.dy+=k.gravity;k.dx*=.965;
    }
    state.fx=state.fx.filter(k=>k.n>0);
    state.ghosts=state.ghosts.filter(k=>--k.n>0);
  }
  function step(input){
    animate();
    if(state.result){
      state.end++;
      if(state.result==='lit'&&state.end%11===0){
        burst({x:90+rand()*460,y:84+rand()*118},21,['#ffad54','#fff1b2','#9ef5d7'],12,1.6);
      }
      if(state.end===84)finish(state.result);
      return;
    }
    state.age++;state.left--;
    mailStep(input);
    if(!state.lit.every(Boolean))for(const enemy of enemies)patrol(enemy);
    if(state.lit.every(Boolean))state.result='lit';
    else if(!hero.hp)state.result='hurt';
    else if(state.left<=0)state.result='late';
    if(state.result){
      hero.walk=0;hero.steps=[];hero.wing=0;
      enemies.forEach(a=>{a.walk=0;a.state='recover'});
      if(state.result==='lit'){
        hero.dir=4;
        sound.play('dawn',.28);
      }else sound.play('dusk',.1);
    }
  }
  return {state,path,order,step};
}
