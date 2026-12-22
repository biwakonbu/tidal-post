"use strict";
function dockRenderer(h,images,soft) {
  const {c,background,box,dot,line,ellipse,ring,poly,star,halo,letter,cream,gold,dark,honey}=h;
  const {round:R,floor:F,min,max,sin,cos,hypot,PI}=Math;
  const glyph={
    0:'7555557',1:'2622227',2:'7117447',3:'7117117',4:'5557111',5:'7447117',6:'7447557',7:'7111222',8:'7557557',9:'7557117'
  };
  function glyphNum(n,x,y,col,s=2){
    const bits=glyph[n];
    for(let i=0;i<7;i++)for(let j=0;j<3;j++)if(Number(bits[i])&(1<<j))box(x+s*(2-j),y+s*i,s,s,col);
  }
  function sprite(name,dir,x,y) {
    const [w,height,a,b,cols]=spriteInfo[name];
    c.drawImage(images[name],dir%cols*w,F(dir/cols)*height,w,height,R(x)-a,R(y)-b,w,height);
  }
  const flap=w=>w>11||w>4&&w<=6?'mail_wing_mid':w>6?'mail_wing_up':'mail_wing_down';
  function sign(a){
    const x=a.x,y=a.y,u=a.to.x,v=a.to.y,d=hypot(x-u,(y-v)*1.38);
    const dx=(u-x)/max(1,d),dy=(v-y)*1.38/max(1,d),r=21;
    const press=a.age/47, last=press>.76;
    const color=last?'#ffe086':'#ff914d',glow=last?'#ff8c3e':'#fb5439';
    const tint=a.state==='strike'?'#ffdd8d66':last?'#ec3e1c91':'#e443254d';
    poly([[x-dy*r,y+dx*r*.72],[x+dy*r,y-dx*r*.72],[u+dy*r,v-dx*r*.72],[u-dy*r,v+dx*r*.72]],tint);
    for(const q of [-1,1]){
      const off=dy*r*q,low=-dx*r*q*.72;
      line(x+off,y+low,u+off,v+low,'#642d35',2);
      line(x+off,y+low,u+off,v+low,color);
    }
    ellipse(u,v,20,14,tint);ring(u,v,21,15,glow);ring(u,v,16,11,color);
    for(let j=(soft?3:(a.age%17));j<d-2;j+=17) {
      const bx=x+j*dx,by=y+j*dy*.72;
      for(const q of [-1,1])line(bx-dx*6+dy*7*q,by-(dy*6+dx*7*q)*.72,bx,by,color,2);
    }
    if(last)halo(u,v,30,19,'255,98,21',.46);
  }
  function hero(p,t,state){
    let pose='mail',rise=0;
    if(p.wing){
      pose=flap(p.wing);rise=sin(PI*p.wing/14)*18;
    }else if(state.result==='lit'){
      pose=state.end%28<13?'mail_wing_up':'mail_wing_mid';
      rise=max(0,sin(PI*state.end/28))*8;
    }else if(p.walk){
      if(p.walk>=3&&p.walk<9)pose='mail_step_l';
      if(p.walk>=12)pose='mail_step_r';
      rise=sin(p.walk*PI/4.5)*1.1;
    }else rise=soft?0:sin(t*4)*.58;
    if(p.hit>76)rise+=3;
    const x=p.x,y=p.y-rise;
    if(p.wing||p.cool===1){
      halo(x,y-12,29,32,'128,252,241',.46);
      star(x+12,y-26,2,'#e1fff9');
    }
    if(p.hit&&!state.result){
      if(p.hit>72)halo(x,y-16,28,38,'255,70,50',.89);
      if(!soft&&p.hit%13>=6)c.globalAlpha=.63;
    }
    window.updateCourier(pose);
    sprite(pose,p.dir,x,y);
    c.globalAlpha=1;
    if(!state.result&&state.age<132){
      const a=y-50+sin(t*5)*2;
      c.globalAlpha=min(1,(132-state.age)/21);
      poly([[x-7,a-1],[x+8,a-1],[x,a+7]],'#17213b');
      poly([[x-5,a],[x+6,a],[x,a+5]],'#88ffe3');
      c.globalAlpha=1;
    }
    if(p.hit>36){
      for(let j=0;j<3;j++)star(x+cos(t*6+j*PI*2/3)*11,y-44+sin(t*6+j*PI*2/3)*4,2,cream);
    }
  }
  function crab(a,t){
    const warn=a.state==='warn',strike=a.state==='strike',recover=a.state==='recover';
    let pose='lamp',y=a.y,x=a.x;
    if(warn){
      pose=a.age>29?'lamp_open':'lamp_windup';
      x-=sin(a.dir*PI/4)*a.age/10;y+=cos(a.dir*PI/4)*a.age/13-1;
    }else if(strike){
      pose=a.age<6?'lamp_open':'lamp_snap';y-=sin(a.age*PI/12)*5;
    }else if(recover){
      if(a.age<20)pose='lamp_snap';
      y+=min(3,max(0,5-a.age*.2));
    }else if(a.walk){
      if(a.walk>=4&&a.walk<11)pose='lamp_step_l';
      if(a.walk>=15)pose='lamp_step_r';
      y-=sin(a.walk*PI/5.5);
    }
    sprite(pose,a.dir,x,y-3);
    const emit=warn&&a.age>29?1:warn?.64:recover?.05:.28;
    const cy=y-36;
    halo(x,cy,15+16*emit,12+12*emit,warn?'255,55,19':honey,emit);
    if(!recover)box(x-2,cy-1,4,2,warn?'#ffe48c':'#ffc15f');
    if(warn){
      const b=cy-10-(a.age<8?sin(a.age*.39)*5:0);
      ellipse(x,b-3,7,8,dark);ellipse(x,b-3,6,7,'#d92a2c');
      box(x-1,b-8,3,6,cream);box(x-1,b,3,2,cream);
      ring(x,b-3,8,9,gold,1,-PI/2,-PI/2+2*PI*a.age/47);
    }
  }
  function heart(x,y,on){
    const col=on?'#ff5d4b':'#4e485d';
    box(x+2,y,4,2,col);box(x+8,y,4,2,col);box(x,y+2,14,5,col);
    box(x+2,y+7,10,2,col);box(x+4,y+9,6,2,col);box(x+6,y+11,2,2,col);
    if(on){box(x+2,y+2,3,2,'#ffe9b9');box(x+6,y+10,2,2,'#e53f41')}
  }
  function ribbon(x,y,w,h){
    box(x+3,y,w-6,h,'#0d152dec');box(x,y+3,3,h-6,'#0d152dec');box(x+w-3,y+3,3,h-6,'#0d152dec');
    box(x+4,y+h-2,w-8,1,'#9b725f90');
  }
  function header(s){
    const p=s.hero,sec=Math.ceil(s.left/60),a=sec<=9?'#ff8361':cream;
    ribbon(10,9,97,34);
    for(let j=0;j<3;j++)heart(17+19*j,15,j<p.hp);
    box(17,33,51,3,'#3c4658');
    box(17,33,51*(1-p.cool/63),3,p.cool?'#4999bc':'#7df9dd');
    line(77,34,89,22,'#81b4d3',2);line(81,29,85,21,'#86cadf',3);line(85,24,95,18,'#9be7e4',3);
    line(85,29,92,26,'#9be7e4',2);line(80,33,86,32,'#86cadf',2);
    if(!p.cool)star(94,19,2,cream);
    ribbon(282,9,76,27);
    ring(297,21,7,7,a,2);line(298,21,298,17,a);line(298,21,301,23,a);box(296,12,4,1,a);
    for(const [j,n] of [0,0,F(sec/10),sec%10].entries()){
      glyphNum(n,311+9*j+(j>=2?5:0),15,a);
    }
    box(328,18,2,2,a);box(328,24,2,2,a);
    ribbon(552,9,78,27);
    for(let k=0;k<3;k++){
      const x=568+23*k,y=22;
      if(s.lit[k]){letter(x,y);star(x+7,y-6,2,cream)}
      else{
        c.globalAlpha=.68;
        const edge='#bca7a3';
        box(x-8,y-5,17,11,edge);box(x-7,y-4,15,9,'#292b49');
        line(x-8,y-5,x,y,edge);line(x+8,y-5,x,y,edge);
        c.globalAlpha=1;
      }
    }
  }

  return function render(s,t,live){
    const p=s.hero;
    const arrived=window.arrivedPosts(s,h);
    background(t,arrived,soft ? -1 : (s.age+s.end)/60,s.lit);
    window.updateDelivery(s,arrived);
    if(p.steps.length){
      const dest=p.steps.at(-1);
      ring(dest.x,dest.y,11+sin(t*8)*1.5,7,'#9cf4db');dot(dest.x,dest.y,cream);
    }
    for(const a of s.enemies){
      if(a.state==='warn'||a.state==='strike')sign(a);
      ellipse(a.x+2,a.y+3,24,8,'#14172c88');
      ellipse(a.x-1,a.y+2,17,6,'#14172c51');
    }
    ellipse(p.x+2,p.y+1,p.wing?10:15,p.wing?4:6,'#1319329e');
    if(!p.wing)ellipse(p.x,p.y+2,9,4,'#13162c8e');
    if(p.hit&&p.hit>71)ring(p.x,p.y,44-p.hit*.4,27-p.hit*.25,'#ff7352',2);
    if(!soft)for(const g of s.ghosts){
      c.globalAlpha=.42*g.n/8;
      sprite(flap(g.wing),g.dir,g.x,g.y-sin(PI*g.wing/14)*18);
    }
    c.globalAlpha=1;
    for(const q of s.fx)if(q.r){
      c.globalAlpha=min(1,q.n/q.max*2);
      const r=q.r*(1-(q.n/q.max)**2);
      ring(q.x,q.y,r,r*.62,q.color,1);
    }
    c.globalAlpha=1;
    for(const a of [...s.enemies,p].sort((a,b)=>a.y-b.y)){
      if(a===p)hero(p,t,s);
      else crab(a,t);
    }
    for(const f of s.fx){
      if(f.r)continue;
      c.globalAlpha=min(1,f.n/7);
      if(f.kind===0){
        star(f.x,f.y,f.n>10?2:1,f.color);
        halo(f.x,f.y,9,9,honey,.47*f.n/f.max);
      }else if(f.kind===1||f.kind===4)box(f.x,f.y,2,2,f.color);
      else line(f.x,f.y,f.x-f.dx*1.8,f.y-f.dy*1.8,f.color);
    }
    c.globalAlpha=1;
    for(const l of s.letters){
      const q=1-l.n/29,x=l.x+(l.tx-l.x)*q,y=l.y+(l.ty-l.y)*q-sin(q*PI)*45;
      halo(x,y,27,20,honey,.52);letter(x,y,q<.41);
    }
    if(live && !window.externalDelivery.matches)header({...s,lit:arrived});
  };
}
