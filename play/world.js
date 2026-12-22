"use strict";
// 港の地形と色を同じシードから組み立てる。判定は足元の座標に対して行う。
function buildHarbor(canvas) {
  const W=640,H=360,TAU=Math.PI*2, {round:R,floor:F,ceil:C,sin,cos,sqrt,abs,min,max,hypot}=Math;
  const main=canvas.getContext('2d',{alpha:false});
  main.imageSmoothingEnabled=false;
  let c=main,seed=16931;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=a=>a[F(rand()*a.length)], span=(min,max)=>min+F(rand()*(max-min+1));
  function layer(paint) {
    const sheet=document.createElement("canvas"); sheet.width=W; sheet.height=H;
    const prev=c;c=sheet.getContext('2d');c.imageSmoothingEnabled=false;paint();c=prev;
    return sheet;
  }
  function box(x,y,w,h,color) {
    c.fillStyle=color;c.fillRect(R(x),R(y),R(w),R(h));
  }
  function dot(x,y,color) {box(x,y,1,1,color)}
  function line(x1,y1,x2,y2,color,w=1) {
    const dx=x2-x1,dy=y2-y1,n=max(1,C(max(abs(dx),abs(dy))));
    c.fillStyle=color;
    for(let i=0;i<=n;i++)c.fillRect(R(x1+dx*i/n),R(y1+dy*i/n),w,w);
  }
  function ellipse(x,y,a,b,col) {
    a=R(a);b=R(b);x=R(x);y=R(y);
    if(b<=0||a<=0)return;
    c.fillStyle=col;
    for(let j=-b;j<=b;j++) {
      const w=R(a*sqrt(max(0,1-j*j/((b+.27)*(b+.27)))));
      c.fillRect(x-w,y+j,w*2+1,1);
    }
  }
  function ring(x,y,a,b,col,wide=1,start=0,end=TAU) {
    const n=C((end-start)*max(a,b)*1.38);
    for (let j=0;j<n;j++){const an=start+(end-start)*j/n;box(x+cos(an)*a,y+sin(an)*b,wide,wide,col)}
  }
  function poly(points,col) {
    const low=F(min(...points.map(p=>p[1]))),high=C(max(...points.map(p=>p[1])));
    c.fillStyle=col;
    for(let y=low;y<high;y++){
      const xs=[];
      for(let i=0,j=points.length-1;i<points.length;j=i++){
        let [x0,y0]=points[j],[x1,y1]=points[i];
        if((y0<=y)!=(y1<=y))xs.push(x0+(x1-x0)*(y+.5-y0)/(y1-y0));
      }
      xs.sort((a,b)=>a-b);
      for(let i=0;i+1<xs.length;i+=2)c.fillRect(R(xs[i]),y,max(1,R(xs[i+1])-R(xs[i])),1)
    }
  }
  function halo(x,y,a,b,rgb,amount) {
    if(a<=0||b<=0||amount<=0)return;
    c.save();c.translate(R(x),R(y));c.scale(a,b);c.globalCompositeOperation="screen";
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'rgba('+rgb+','+min(1,amount)+')');
    g.addColorStop(.37,'rgba('+rgb+','+min(1,amount*.5)+')');
    g.addColorStop(1,'rgba('+rgb+',0)');c.fillStyle=g;c.fillRect(-1,-1,2,2);
    c.restore();
  }
  function grad(y0,y1,colors){
    const g=c.createLinearGradient(0,y0,0,y1);
    colors.forEach(([at,col])=>g.addColorStop(at,col));box(0,y0,W,y1-y0,g);
  }
  function star(x,y,r,col){
    box(x-r,y,r*2+1,1,col);box(x,y-r,1,2*r+1,col);if(r>=3)box(x-1,y-1,3,3,col);
  }
  function rope(x,y,x2,y2,depth,ink) {
    for(let j=0;j<=(x2-x);j++){const u=j/(x2-x);dot(j+x,y+(y2-y)*u+4*u*(1-u)*depth,ink)}
  }
  const dark='#10192e',gold='#ffc369',cream='#fff5bc',honey='255,137,37';
  const towns=[],stars=[],rays=[],bobs=[];
  function town(x,y,w,h,facade,roof,lights,color,flag=false) {
    const end=x+w,hp=h*.5;h=R(h);
    box(x,y-h,w,h,facade);
    const r=R(w*.39);
    box(x+3,y-h-r+3,2,r,roof);
    poly([[x-2,y-h+1],[x+R(w*.43),y-h-r],[end+2,y-h+1]],roof);
    line(x+R(w*.43),y-h-r,end+1,y-h,color);
    box(end-2,y-h,2,h,roof);
    for(let j=0;j<2;j++)for(let i=2;i<w-3;i+=4)if(rand()<lights){
      const y0=y-h+3+j*5;
      if(y0>y-1)continue;
      const col=pick(['#fa844d','#ffc16c','#fec77d','#ffdc95']);
      box(x+i,y0,2,span(1,3),col);if(j===0)towns.push([x+i,y0,y,col])
    }
    if(flag){line(end-1,y-h-r-3,end-1,y,roof);box(end-7,y-h-r-3,6,2,'#db5660')}
  }
  const sky=layer(()=>{
    grad(0,100,[[0,'#192947'],[.22,'#433f79'],[.56,'#ad6782'],[.82,'#ec987d'],[1,'#ffce85']]);
    for(let i=0;i<157;i++){
      const x=span(0,W-1),y=span(0,66);
      stars.push([x,y,rand()*TAU,rand()]);dot(x,y,pick(['#efd3ae','#995f90','#b2a0d1','#ecbaa2']));
    }
    for(let i=0;i<25;i++){
      const x=span(0,675),y=span(2,65),w=span(20,97);
      const col=y<36?'#584779':'#bb6e86';
      box(x-w,y,w,1,col);
      for(let j=0;j<6;j++){const off=span(0,w/2);box(x-w+off,y-span(0,3),span(3,w*.56),span(1,3),col)}
      box(x-w+5,y+1,span(7,w-8),1,y<36?'#755588':'#ee9089');
    }
    const mx=430,my=44;
    halo(mx,my,158,88,'255,137,92',.47);
    ellipse(mx,my,25,25,'#ffd589');ellipse(mx-1,my-2,23,22,'#ffebb1');
    for(let i=0;i<55;i++){
      const a=rand()*TAU,r=rand()*22;
      box(mx+cos(a)*r,my+sin(a)*r,span(1,3),1,pick(['#ffedb4','#fff4bf','#ffdfa3']));
    }
    for(let i=0;i<13;i++) {
      const x=span(355,460),y=span(41,67),w=span(16,88);
      box(x,y,w,1,y>54?'#f6ae87':'#f6c393');
      if(i%3===0)box(x+8,y-1,w*.48,1,'#ffdb9c');
    }
    for(let k=0;k<3;k++){
      const col=['#ad6880','#81577d','#524571'][k];
      let x=-38;
      while(x<640){
        const w=span(27,123),lift=span(10,30)*(k===0?1.12:.7);
        const a=x+span(13,w-4),y=77+k*6-R(lift);
        poly([[x,90],[x+6,y+16],[a-12,y+9],[a-5,y+3],[a,y],[a+7,y+6],[x+w+22,90]],col);
        x+=F(.68*w);
      }
    }
    for(let i=0;i<2;i++){
      const distant=i===0;
      for(let x=-8;x<656;){
        const w=span(7,17),h=span(5,17)+(x<142||x>474?span(0,9):0),y=distant?83:90;
        if(x<313||x>484||rand()<.39)
           town(x,y,w,h*(distant?.84:1),distant?'#68496a':'#39355c',distant?'#574165':'#2c2e51',distant?.27:.55,distant?'#b27887':'#784f76',rand()<.1);
        x+=w-1;
      }
    }
    // 港口の時計塔と家並み
    for(const [cx,cy,k] of [[137,84,1],[194,87,.59],[48,77,.86]]){
      const h=R(32*k),w=R(13*k),base=cy-h;
      box(cx-w/2,base,w,h,'#383556');box(cx+2,base,4,h,'#594063');
      box(cx-w*.63,base,w*1.28,2,'#2d2c4a');
      for(let j=-1;j<=1;j++)box(cx+j*3,base+3,1,4,'#ffb369');
      poly([[cx-w*.72,base],[cx,base-15*k],[cx+w*.72,base]],'#303050');
      line(cx,base-18*k,cx,base-12*k,'#322847');dot(cx,base-18*k,'#fc9f55');
      if(k===1){ellipse(cx,cy-18,4,4,'#221d3b');ellipse(cx,cy-18,3,3,'#ffcd78');line(cx,cy-18,cx+1,cy-19,'#673856')}
    }
    // 防波堤、停泊した帆船
    for(const [x,y,k] of [[231,89,1],[515,87,-1],[383,90,1],[289,91,-1]]){
      box(x-11,y-3,23,3,'#242b4c');box(x-8,y,16,1,'#2f3457');
      box(x,y-18,1,15,'#302f50');line(x,y-17,x+k*9,y-3,'#413257');
      poly([[x-k,y-14],[x-k*8,y-5],[x-k,y-6]],'#d29084');
      dot(x-7,y-4,cream);dot(x,y-18,'#ff9a65');
    }
    for(const [x,y,k] of [[94,92,1],[26,88,1],[588,90,.76]]) {
      const roof='#282d4e', wall='#453356';
      town(x-17,y,31,26*k,wall,roof,.82,'#b15664');
      town(x+11,y-1,20,18*k,'#553658',roof,.5,'#c06569');
      box(x-9,y-42,4,12,roof);box(x-10,y-42,6,2,'#262b49');
      rope(x-28,y-31,x+29,y-35,8,roof);
      for(let j=0;j<7;j++)box(x-25+j*8,y-27-j*.5+sin(j*.5)*5,2,2,gold)
    }
    box(0,90,640,5,'#43365e');
    for(let i=0;i<400;i++)box(span(0,639),span(88,95),span(1,7),1,pick(['#6d5071','#996078','#302e53','#423458']));
    for(let k=0;k<5;k++) {
      const x=span(19,185),y=55+span(0,12);
      box(x,y,1,33,'#232d4f');line(x-6,y+7,x+5,y+7,'#232d4f');line(x,y+2,x+8,y+25,'#313656');
    }
    // 灯台
    poly([[495,96],[508,85],[543,79],[580,90],[638,86],[644,100]],'#303051');
    poly([[523,87],[530,32],[544,32],[551,87]],'#fbbe8d');
    poly([[537,33],[544,32],[551,87],[541,87]],'#a96367');
    for(let i=0;i<2;i++){
      const y=45+20*i,w=10+2*i;
      box(537-w,y,w*2,9,'#b63e49');box(539,y,w-1,9,'#73304a');
      box(533,y-7,3,5,'#4a3453');dot(534,y-5,gold);
    }
    box(523,32,29,3,dark);box(528,21,19,11,dark);
    box(530,22,15,9,'#ffad55');box(533,22,8,8,'#fff7bf');
    for(const x of [529,533,540,544])box(x,21,1,11,'#633246');
    box(526,20,23,2,'#262541');
    poly([[526,20],[535,13],[540,13],[549,20]],'#842f50');line(537,13,546,19,'#ed7c51');
    box(537,9,1,5,'#33273e');box(536,9,3,2,'#ffca62');
    box(535,77,6,9,dark);box(535,77,5,3,gold);
    for(const x of [517,554,570])town(x-8,90,16,12,'#402f4b','#2e2842',.76,'#bc5655');
    halo(537,26,29,25,honey,.78);
    for(let i=0;i<180;i++)dot(span(0,W-1),span(89,96),pick(['#cc7d65','#814c65','#eea565','#e49477']));
  });
  const sea=layer(()=>{
    grad(94,360,[[0,'#b36d81'],[.07,'#784e7a'],[.21,'#414770'],[.42,'#21456b'],[.75,'#143557'],[1,'#0a1b39']]);
    for(let i=0;i<2700;i++){
      const y=span(95,360),x=span(-13,W-1),len=span(1,13+(y-90)/16);
      c.globalAlpha=rand()*.36+.09;
      box(x,y,len,1,pick(y<141?['#dfa3ac','#fd936e','#cc6875','#394a7e']:['#4982a7','#126c92','#132345','#061932']));
    }
    c.globalAlpha=1;
    for(let k=0;k<11;k++){
      const x=span(10,629);
      for(let i=0;i<9;i++)box(x+span(-6,7),span(94,119),span(1,7),1,'#e0958055')
    }
    for(let i=0;i<648;i++){
      const y=span(94,349),isMoon=i<124,near=y>156;
      const x=isMoon?R(429+(rand()-.5)*(24+(y-78)*.45)):span(2,638);
      rays.push([x,y,span(1,(y-49)/18+1),rand()*TAU,rand()*2+1,
        isMoon?(near?'#fc9a72':'#ffcf89'):(near?'#53b7cf':'#ffb69d'),isMoon?.94:.51]);
    }
  });

  const nodes=[[320,294,65,34],[100,188,62,38],[320,139,60,33],[540,188,62,38],
    [320,217,46,27],[183,253,37,24],[457,253,37,24]];
  const edges=[[0,5],[5,1],[1,2],[2,3],[3,6],[6,0],[2,4],[4,0],[1,4],[4,3]];
  const type=new Uint8Array(W*H), cut=new Float32Array(W*H), side=new Float32Array(W*H);
  // 一枚の地表マスクを通行判定と水切り、輪郭、落ち影に使う。
  for(const [ai,bi] of edges) {
    const [a,b]=nodes[ai],[u,v]=nodes[bi];
    const dx=u-a,dy=(v-b)*1.38,len=hypot(dx,dy);
    for(let y=min(b,v)-20;y<=max(b,v)+20;y++)for(let x=min(a,u)-26;x<=max(a,u)+26;x++){
      const dist=((x-a)*dx+(y-b)*1.38*dy)/len,cross=((x-a)*dy-(y-b)*1.38*dx)/len;
      if(dist<0||dist>len||abs(cross)>25)continue;
      const i=y*W+x;
      type[i]=1;cut[i]=dist;side[i]=cross;
    }
  }
  nodes.forEach(([x,y,rx,ry],j)=>{
    for(let b=-ry;b<=ry;b++)for(let a=-rx;a<=rx;a++)if(abs(a)/rx+abs(b)/ry<1.61){
      type[(y+b)*W+x+a]=j+2;
    }
  });
  const idx=(x,y)=>R(y)*W+R(x);
  function inside(x,y,pad=3) {
    if(x<pad||y<pad||x>=W-pad||y>=H-pad)return false;
    const i=idx(x,y);
    return !!(type[i]&&type[i-pad]&&type[i+pad]&&type[i-W*pad]&&type[i+W*pad]);
  }
  const dock=layer(()=>{
    const wood=['#865769','#90606a','#865969','#915d6b','#975f66','#9c6367'];
    const stone=['#4c5370','#515570','#515775','#555876','#555c7a','#4d526e'];
    const rubble=['#2e324b','#2e354d','#393855','#373652'];
    for(let y=108;y<330;y++)for(let x=24;x<616;x++){
      const i=y*W+x,t=type[i];
      if(!t||type[i+W])continue;
      const a=t===1?8:13;
      box(x,y,1,a+8,'#10213b');box(x,y+a+8,1,span(0,4),'#1b3049');
      if(rand()<.27)box(x,y+a+span(6,11),span(2,6),1,'#366079');
      box(x,y,1,a+2,dark);box(x,y,1,a,t===1?'#4b3044':rubble[F(x/15)%4]);
      if(x%15===1)box(x,y,1,a,t===1?'#2f2239':'#242b44');
      if(x%15===2)box(x,y+4,1,a-4,t===1?'#68404c':'#534055');
      if(x%15===6&&rand()<.5)box(x,y+a-2,6,1,'#443f57');
      if(t!==1&&rand()<.44)box(x,y+a-2,1,span(2,5),pick(['#214356','#215060','#19324b']));
      box(x,y+1,1,3,'#2d273f');box(x,y,1,2,t===1?'#77404a':'#82505a');
    }
    for(let y=100;y<330;y++)for(let x=26;x<614;x++){
      const i=y*W+x,t=type[i];
      if(t===0)continue;
      let col;
      if(t===1){
        const d=F(cut[i]),tx=d%9,j=R(side[i]),s=abs(j),k=F(d/9);
        col=wood[(k*1237+F(k/4)+F(k/3))%6];
        if(tx===0||s>=24)col='#603e55';
        else if(tx===1)col='#ae7173';
        else if(s===20)col='#713d52';
        else if(s>=21)col=s===21?'#f7aa65':'#b96f58';
        else if(s===17&&tx===4)col='#4e3046';
        else if((s+d+k*177)%17===1&&tx>3)col='#89495c';
      }else{
        const row=F(y/10),u=(x+row%2*10)%21,v=y%10,z=F((x+row%2*10)/21);
        const key=(z*1117+row*3517+F(z*row/2));
        col=stone[key%6];
        if(u===0||v===0)col='#444962';
        else if(v===1&&u>1&&u<19)col='#61637c';
        else if((u===1||u===20)&&v===9)col='#474964';
        else if(v===6&&u>=key%13+3&&u<=key%13+6&&key%4===2)col='#484d66';
        if(type[i+W]!==t||type[i+1]!==t)col='#30293e';
        else if(type[i-W]!==t||type[i-1]!==t)col='#fca26a';
        else if(type[i+2*W]!==t||type[i+2]!==t)col='#d8825b';
        else if(type[i-3*W]!==t||type[i-4]!==t||type[i+4*W]!==t||type[i+5]!==t)col='#786274';
        else if(type[i-4*W]!==t||type[i-5]!==t||type[i+5*W]!==t||type[i+6]!==t)col='#41435e';
      }
      dot(x,y,col);
    }
    for(const [x,y,rx,ry] of nodes) {
      // 使い込んだ真鍮で縁を取った埠頭。
      for(const dx of [-1,1])for(const dy of [-1,1]) {
        const a=x+dx*(rx-4),b=y+dy*R(ry*.47);
        box(a-2,b-1,5,3,'#453b51');box(a-1,b-1,3,2,'#c68b62');dot(a-1,b-1,'#ffe5a6');
      }
    }
    for(const k of [0,4,5,6]){
      const [x,y,rx,ry]=nodes[k],s=k===0?26:k===4?21:13;
      ring(x,y,s+3,(s+3)*.59,'#373a58');
      ring(x,y,s,s*.59,'#938072');
      ring(x,y,s-3,(s-3)*.59,'#3e4463');
      for(let j=0;j<8;j++){
        const ang=j*Math.PI/4, d=s*(j%2?.65:1.12);
        poly([[x,y],[x+cos(ang-.85)*s*.23,y+sin(ang-.85)*s*.14],[x+cos(ang)*d,y+sin(ang)*d*.63]],'#ab8068');
        poly([[x,y],[x+cos(ang+.85)*s*.23,y+sin(ang+.85)*s*.14],[x+cos(ang)*d,y+sin(ang)*d*.63]],'#6f5c6e');
      }
      ellipse(x,y,3,2,'#333c5d');box(x-1,y-1,3,2,'#f8bb6b');
    }
    for(let j=1;j<=3;j++){
      const [x,y]=nodes[j];
      ring(x,y,29,17,'#37334f',2);
      ring(x,y,29,17,'#f3ac70');
      ring(x,y,25,14,'#998078');
      for(const dx of [-31,31])poly([[x+dx,y],[x+dx*1.19,y-3],[x+dx*1.19,y+4]],'#f3ae66');
      ellipse(x+2,y-14,18,6,'#363350');
    }
    const moors=[[48,171],[48,204],[138,156],[150,261],[262,303],[378,303],[490,261],[502,156],[592,204],[592,171],[271,124],[369,124],[281,204],[359,204]];
    const rails=[[0,1,8],[6,8,18],[8,9,8],[3,4,19],[5,6,19]];
    rails.forEach(([a,b,n])=>{
      const [x,y]=moors[a],[u,v]=moors[b];
      if(a===6||a===3||a===5)return;
      if(x===u){box(x-4,y-10,2,v-y,dark);box(x-3,y-10,1,v-y,'#d18362');return;}
      rope(x,y-11,u,v-11,n,'#181f38');
      rope(x,y-10,u,v-10,n,'#d18362');
    });
    for(const [j,[x,y]] of moors.entries()) {
      const lit=[3,4,5,6].includes(j);
      ellipse(x+1,y+1,6,3,'#222742');
      box(x-4,y-13,9,14,'#171c32');box(x-3,y-13,7,12,'#563444');
      box(x-3,y-13,2,12,'#a95145');box(x-4,y-5,9,2,'#2f2a41');
      ellipse(x,y-13,5,3,'#713e43');ellipse(x,y-14,4,2,'#f3a763');
      if ([0,2,7,9,10,11].includes(j)){
        bobs.push([x,y,j]);
        box(x-4,y-24,9,11,dark);box(x-5,y-17,11,2,dark);
        box(x-3,y-23,7,6,'#364662');box(x-2,y-22,4,4,'#6a7994');
        poly([[x,y-29],[x+7,y-23],[x-7,y-23]],dark);box(x-1,y-29,3,2,gold);
      }
      if(lit){
        box(x-4,y-24,9,11,dark);box(x-5,y-17,11,2,dark);
        box(x-3,y-23,7,6,'#f67331');box(x-2,y-22,4,5,cream);dot(x+3,y-22,'#fde491');
        poly([[x,y-29],[x+7,y-23],[x-7,y-23]],dark);box(x-1,y-29,3,2,gold);
        halo(x,y-19,21,21,honey,.55);halo(x,y,23,9,honey,.34);
        bobs.push([x,y,j]);
      }
    }
  });

  function letter(x,y,open=false,ink=dark){
    box(x-9,y-6,19,13,ink);box(x-8,y-5,17,11,'#ffc771');box(x-7,y-5,15,10,cream);
    if(open) {
      poly([[x-9,y-6],[x,y-13],[x+10,y-6]],ink);
      poly([[x-7,y-6],[x,y-11],[x+7,y-6]],'#ffe5a8');
      box(x-6,y-8,13,9,'#fff6d1');
    }
    line(x-8,y+5,x,y-1,'#e89557');line(x+8,y+5,x,y-1,'#e89557');
    line(x-8,y-5,x,y+1,'#bb5f48');line(x+8,y-5,x,y+1,'#bb5f48');
    box(x-2,y-1,5,3,'#c33932');box(x-1,y-2,3,5,'#d73d32');dot(x-1,y-1,'#fff1ae');
  }
  function mailbox(j,t,lit,incoming){
    const [x,y0]=nodes[j],y=y0-15;
    const p=2.4*sin(t*3.6+j),top=y-34;
    box(x-12,y-2,25,5,dark);box(x-10,y-4,21,5,'#a0614c');
    box(x-9,y-10,19,7,dark);box(x-7,y-9,15,6,'#19445a');
    box(x-11,y-26,23,20,dark);box(x-10,y-25,20,17,'#166870');
    box(x+6,y-25,4,18,'#17354d');box(x-9,y-22,2,14,'#389b92');
    box(x-10,y-9,19,2,'#b77943');
    box(x-12,y-27,25,5,dark);box(x-10,y-30,21,5,dark);box(x-7,y-32,15,3,dark);
    box(x-11,y-26,23,3,'#b5313d');box(x-9,y-29,19,4,'#e8503f');box(x-6,y-31,13,2,'#f97945');
    box(x-8,y-29,9,1,gold);box(x-11,y-23,22,1,'#fd9c4f');
    box(x-7,y-20,14,5,dark);box(x-6,y-20,12,1,'#75aaa4');
    box(x-3,y-14,6,3,lit?cream:'#fbba56');box(x-2,y-13,4,1,'#c16a36');
    box(x+10,y-32,2,17,dark);box(x+12,y-31,6,5,lit?'#83ffe4':'#e64436');dot(x+12,y-31,cream);
    if(lit) {
      box(x-6,y-19,12,3,cream);halo(x,y-17,48,38,honey,.7);halo(x,y0,55,21,honey,.57);
      ring(x,y0,30,18,'#ffda7b');ring(x,y0,29,17,'#ffc97b');
      halo(x,y-28,25,23,honey,.6);star(x,y-32,3,cream);
      line(x-7,top-7,x-1,top-1,cream,3);line(x-1,top-1,x+8,top-11,cream,3);
    }else if(!incoming){
      halo(x,top-12+p,22,18,honey,.46);
      letter(x,top-12+p);box(x-2,top-4+p,5,1,gold);box(x-1,top-3+p,3,1,gold);dot(x,top-2+p,cream);
    }
  }
  function vessel(x,y,t,scale=1){
    const b=sin(x+t*1.6);
    c.save();c.translate(R(x),R(y+b));c.scale(scale,abs(scale));
    ellipse(2,1,36,5,'#0a1d3b');
    poly([[-35,-13],[-8,-9],[32,-12],[24,-1],[10,1],[-22,0]],'#101932');
    poly([[-32,-12],[-8,-10],[31,-13],[23,-6],[-22,-5]],'#603047');
    line(-32,-12,-10,-10,'#ff8a50');line(-10,-10,31,-13,'#bd5f4e');
    box(2,-25,23,13,'#12203d');box(3,-24,19,10,'#674158');box(4,-23,17,7,'#f28e4b');
    box(7,-23,3,9,'#442841');box(16,-23,3,9,'#442841');box(5,-21,2,4,cream);box(12,-23,4,6,cream);
    box(0,-28,28,4,'#191c34');box(1,-29,25,1,'#c1503e');box(18,-39,5,10,'#161834');box(17,-37,7,3,'#922d3f');
    box(-12,-42,2,32,dark);box(-20,-42,9,4,'#df4e3d');line(-30,-13,-11,-38,'#191b36');line(-11,-38,18,-30,'#191b36');
    halo(11,-20,24,20,honey,.46);
    c.restore();
    halo(x+10*scale,y+14,15,26,honey,.25);
    for(let i=0;i<7;i++)box(x+(6+i%3)*scale+sin(3*t+i)*5,y+i*4+3+sin(2*t+i),i%3*5+3,1,i%2?'#ff955879':'#ffae5834');
  }
  const foreground=layer(()=>{
    for(const sign of [1,-1]){
      c.save();
      if(sign<0){c.translate(639,0);c.scale(-1,1)}
      poly([[0,251],[15,257],[42,292],[97,318],[143,355],[147,360],[0,360]],'#101930');
      poly([[0,299],[44,303],[138,350],[157,360],[0,360]],'#0c142a');
      rope(5,252,99,329,26,'#10182f');rope(6,254,99,333,26,'#111833');
      for(const [x,y] of [[7,244],[40,286],[99,316],[146,346]]){
        box(x-6,y,13,91,'#0c1329');ellipse(x,y,7,4,'#151930');ellipse(x,y-1,6,2,'#593448');
        box(x-5,y+6,2,12,'#422434');
        if(x===40){
          box(x-10,y-32,21,32,'#0b132b');box(x-13,y-5,27,4,'#0b132b');
          poly([[x,y-45],[x+16,y-30],[x-16,y-30]],'#0c1329');
          box(x-2,y-46,5,5,'#0c1329');box(x-7,y-28,15,20,'#d04322');box(x-6,y-26,12,16,'#ff832c');
          box(x-3,y-20,6,11,'#ffe76e');box(x-2,y-21,3,10,cream);
          box(x-8,y-23,16,2,'#93401f');box(x-5,y-28,2,21,'#7e321e');
          halo(x,y-18,55,59,honey,.43);halo(x,y-18,25,23,honey,.61);
        }
      }
      for(let i=0;i<96;i++){
        const x=span(0,140),y=R(286+x*.50)+span(-8,24),h=span(4,31);
        poly([[x,y+8],[x+span(-13,15),y-h],[x+6,y+4]],pick(['#0a1729','#0b1c33','#16243b']));
      }
      c.restore();
    }
  });
  const postLamps={0:0,2:0,10:1,11:1,7:2,9:2};
  const warmed=[0,0,0];
  function background(t,lit,seconds=0,accepted=lit) {
    lit.forEach((on,i)=>{
      if (!on) warmed[i]=0;
      if (on && !warmed[i]) warmed[i]=seconds;
    });
    c.drawImage(sky,0,0);
    for(const [x,y,phase,scale] of stars){
      const f=sin(phase+t*1.2);
      if(f>.4&&scale>.86){c.globalAlpha=(f-.4)*1.3;star(x,y,scale>.93?2:1,cream)}
    }
    c.globalAlpha=1;
    const sl=sin(.48*t);
    if(sl<0){
      c.globalAlpha=.115*(-sl);
      const beam=c.createLinearGradient(536+355*sl,0,536,0);
      beam.addColorStop(0,'#ffdb9400');beam.addColorStop(1,'#ffe79f');
      poly([[536,25],[536+355*sl,12+13*cos(t*.48)],[536+355*sl,77+11*cos(t*.48)],[536,29]],beam);
      c.globalAlpha=1;
    }
    halo(537,26,32+15*sl,26+6*sl,honey,.67);
    for(let i=0;i<4;i++){
      const x=(612-i*12+720-(t*8)%720)%720-35,y=43+i%2*7+sin(i+t*.7)*3;
      const h=sin(t*4+i*.3)*2;
      line(x-4,y-h,x,y,'#312744');line(x,y,x+4,y-h,'#312744');
    }
    c.drawImage(sea,0,0);
    for(const [x,y,w,p,speed,col,opacity] of rays){
      const val=sin(p+t*speed);
      if(val<-.52)continue;
      c.globalAlpha=(val+.52)*.65*opacity;box(x+cos(t*speed*.7+p)*5,y,w,1,col);
    }
    c.globalAlpha=1;
    vessel(55,135,t,.8);vessel(598,136,t,-.7);
    for (const [x,y,j] of bobs){
      if(j===10||j===11||j===0||j===9)continue;
      halo(x,y+27,17,23,honey,.19);
      for(let i=0;i<8;i++)
        box(x-5+sin(t*2.5+i*1.7)*5,y+14+i*4+sin(t*2+i),4+(i*13%7),1,i%3?'#ffa93b77':'#ff77463d');
    }
    for(let j=1;j<=3;j++)if(lit[j-1]){
      const [x,y]=nodes[j];
      halo(x,y+54,37,75,honey,.33);
      for(let i=0;i<18;i++)box(x-10+sin(t*2+i)*9,y+40+i*4,8+i%4*3,1,i%2?'#ff884466':'#ffce7799');
    }
    c.drawImage(dock,0,0);
    for(const [x,y,j] of bobs){
      const index=postLamps[j];
      if(index===undefined) {
        halo(x,y-19,14,14,honey,.28+.16*sin(j+t*4));
        continue;
      }
      if(!lit[index])continue;
      const dt=seconds-warmed[index];
      const power=seconds===-1 ? 1 : Math.min(1,.18+dt*5);
      c.globalAlpha=power;
      box(x-3,y-23,7,6,'#ff8734');box(x-2,y-22,4,5,cream);dot(x+3,y-22,'#fde491');
      halo(x,y-19,37,36,honey,.79);halo(x,y,32,13,honey,.49);
      if(dt>.075 && dt<.49)star(x,y-20,dt<.23?5:3,cream);
      c.globalAlpha=1;
    }
    for(let j=1;j<=3;j++)mailbox(j,t,lit[j-1],accepted[j-1] && !lit[j-1]);
    c.drawImage(foreground,0,0);
  }
  return {c:main,background,inside,nodes,edges,box,dot,line,ellipse,ring,poly,star,halo,letter,cream,gold,dark,honey};
}
