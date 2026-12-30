// A deterministic, local wireframe study. Geometry uses x right, y down, z toward camera.
// Solving a full periodic pass before drawing makes backward scrubbing and A/B reliable.
function charlesCycle(){
  const cols=19,rows=14,frames=180, points=[],edges=[],out=[];
  const pose=f=>{
    const a=(f%frames)/frames, ease=x=>x*x*(3-2*x);
    const lift=26*(a<.1?0:a<.38?ease((a-.1)/.28):a<.47?1:a<.63?1-ease((a-.47)/.16):0);
    return {lift,sway:Math.sin(a*2*Math.PI)*3};
  };
  function target(u,v,p){
    const x=u*(72-18*v+5*Math.sin(v*Math.PI));
    const y=(131+37*Math.max(0,1-(u/.68)**2)+6*u*u)*(1-v)+v*307-p.lift*(1-v)*(.24+.76*Math.abs(u));
    const z=31+13*Math.sin((.15+v*1.2)*Math.PI)-22*u*u+p.sway*(1-v);
    return [x,y,z];
  }
  function link(a,b,strength){
    const d=points[a].home.map((x,i)=>x-points[b].home[i]);
    edges.push([a,b,Math.hypot(...d),strength]);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const u=2*i/(cols-1)-1,v=j/(rows-1),home=target(u,v,pose(0)),n=points.length;
    points.push({u,v,home,x:home.slice(),old:home.slice(),pin:(j===0&&Math.abs(u)>.64)||(Math.abs(u)>.99&&j<3),soft:0,vel:0});
    if(i)link(n,n-1,.84);
    if(j)link(n,n-cols,.86);
    if(i&&j){link(n,n-cols-1,.23);link(n-1,n-cols,.23);}
    if(i>1)link(n,n-2,.18);
  }
  // The two straps follow the shoulders. Internal nodes can slip and push a compliant
  // contact surface inward. Both displacements are resolved along the same depth axis.
  for(let f=0;f<frames*2;f++){
    const p=pose(f),fixed=[];
    for(const q of points){
      const goal=target(q.u,q.v,p); fixed.push(goal);
      const follow=.009+.024*q.v**2+.032*q.u**4;
      for(let k=0;k<3;k++){
        const x=q.x[k],rate=(x-q.old[k])*.918;
        q.old[k]=x;
        q.x[k]=q.pin?goal[k]:x+rate+(goal[k]-x)*follow+(k===1?.14:0);
      }
      q.vel=q.vel*.77-q.soft*.15;
      q.soft=Math.max(0,q.soft+q.vel);
    }
    for(let pass=0;pass<5;pass++){
      for(const [a,b,rest,s] of edges){
        const m=points[a],n=points[b]; if(m.pin&&n.pin)continue;
        const x=n.x[0]-m.x[0],y=n.x[1]-m.x[1],z=n.x[2]-m.x[2];
        const factor=(1-rest/Math.max(.01,Math.sqrt(x*x+y*y+z*z)))*s/(m.pin||n.pin?1:2);
        if(!m.pin){m.x[0]+=x*factor;m.x[1]+=y*factor;m.x[2]+=z*factor;}
        if(!n.pin){n.x[0]-=x*factor;n.x[1]-=y*factor;n.x[2]-=z*factor;}
      }
      points.forEach((q,i)=>{
        if(q.pin)return;
        const minZ=fixed[i][2]-1.1;
        const depth=minZ-q.soft-q.x[2];
        if(depth>0){
          const give=Math.min(2.4-q.soft,depth*.21);
          q.soft+=give;q.x[2]+=depth-give;
        }
      });
    }
    if(f>=frames)out.push({p,fixed,cloth:points.map(q=>q.x.slice()),contact:points.map(q=>q.soft)});
  }
  return {out,cols,rows};
}
let motionFrames,stopMotion=()=>{};
function motionView(reel=0){
  if(stopped())return;
  const old=$('#short'); if(old){reelMuted=old.muted;old.pause();}
  dialog('Charles · Wireframe',`
   <div class="motion">
    <div class="scene"><canvas id="rig" width="1080" height="656" role="img" aria-label="Charles lifts and lowers his shoulders. The gold dots follow his shoulders while the blue shirt drapes between them."></canvas></div>
    <div class="scrub"><button id="run"></button><input id="phase" type="range" aria-label="Animation frame" min="0" max="179" value="0" step="1"><output id="timecode" for="phase"></output></div>
    <div class="modes"><button id="cloth" aria-pressed="true">Drape</button><button id="fixed" aria-pressed="false">Fixed shirt</button><button id="rotate" aria-pressed="false">Turn</button><button id="slow" aria-pressed="false">½ speed</button></div>
    <div class="advice">${portrait}<div><strong>Charles <span>· Watch the gold dots</span></strong>The shoulders stop. The shirt keeps moving. Pause on the way down and switch shirts to see the difference.</div></div>
    <div class="spread return"><button data-do="episode" data-val="${reel}">Charles’s reels</button><span id="reelClock" class="rest"></span><button class="primary" data-do="close">Back to workout</button></div>
   </div>`);
  const canvas=$('#rig'), ctx=canvas.getContext('2d'), phase=$('#phase'), run=$('#run');
  motionFrames??=charlesCycle();
  const {out,cols,rows}=motionFrames;
  let frame=0,turn=false,fabric=true,slow=false,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  let previousTime=0,handle=0;
  function draw(){
    const f=Math.floor(frame),{p,fixed,cloth}=out[f],mesh=fabric?cloth:fixed;
    const w=ctx;w.setTransform(2,0,0,2,0,0);
    const bg=w.createRadialGradient(270,165,0,270,165,300);bg.addColorStop(0,'#133340');bg.addColorStop(1,'#061015');
    w.fillStyle=bg;w.fillRect(0,0,540,328);w.lineJoin='round';w.lineCap='round';
    const gold='#ffc47d',cyan='#65e5fa',ink='#071720',white='#fff9e9',lime='#d5f935';
    function path(pts,line,fill,width=1){
      w.beginPath();for(const [x,y] of pts)w.lineTo(x,y);
      if(fill){w.closePath();w.fillStyle=fill;w.fill();}
      if(line){w.strokeStyle=line;w.lineWidth=width;w.stroke();}
    }
    for(let x=10;x<540;x+=20)path([[x,0],[x,328]],'#ffffff0a');
    for(let y=8;y<328;y+=20)path([[0,y],[540,y]],'#ffffff0a');
    const a=turn?.68:-.14,cos=Math.cos(a),sin=Math.sin(a);
    const proj=([x,y,z])=>{
      const k=770/(790-z*cos+x*sin);
      return [270+(x*cos+z*sin)*k,154+(y-154)*k];
    };
    const shape=(pts,line=gold,fill=null,width=1)=>path(pts.map(proj),line,fill,width);
    const mark=(pt,col,r)=>{let [x,y]=proj(pt);w.beginPath();w.arc(x,y,r,0,2*Math.PI);w.fillStyle=col;w.fill()};
    function solid(rings,fill,wire,steps=10){
      const grid=rings.map(([cx,cy,cz,rx,rz])=>Array.from({length:steps+1},(_,n)=>{
        const b=(n/steps-.5)*Math.PI-a;return [cx+rx*Math.sin(b),cy,cz+rz*Math.cos(b)];
      }));
      shape([...grid[0],...grid.slice(1).map(row=>row.at(-1)),...grid.at(-1).slice(0,-1).reverse(),...grid.slice(1,-1).reverse().map(row=>row[0])],gold,fill,1.3);
      for(const row of grid)shape(row,wire,null,.65);
      for(let n=1;n<steps;n++)shape(grid.map(row=>row[n]),wire,null,.65);
    }
    const h=p.lift, shoulder=144-h;
    const arm=side=>{
      const rings=[[68,shoulder-10,0,7,8],[80,shoulder-5,0,14,14],[82,shoulder+6,0,20,21],[86,shoulder+22,2,22,23],[90,shoulder+44,2,17,18],[94,shoulder+69,1,18,19],[97,shoulder+89,1,14,15],[98,shoulder+105,0,12,12],[99,shoulder+117,3,16,17],[99,shoulder+132,7,17,17],[96,shoulder+159,16,12,13],[93,shoulder+190,22,9,9],[90,shoulder+208,25,12,12]];
      rings.push([89,shoulder+223,31,11,10],[90,shoulder+239,35,6,6]);
      solid(rings.map(([x,...rest])=>[x*side,...rest]),'#241f1c','#966f49',8);
    };
    const near=turn?-1:1;arm(-near);
    solid([[0,94,0,18,17],[0,114-h*.17,0,21,18],[0,128-h*.64,0,49,21],[0,140-h*.9,0,77,25],[0,162-h*.48,0,72,33],[0,193,0,68,34],[0,235,0,55,28],[0,268,0,50,24],[0,307,0,55,28],[0,336,0,58,26]],'#29221e','#947251');
    // Low-poly head, beard and shades. The small head motion is independent of the shirt.
    const dy=-h*.12;
    const head=pts=>pts.map(([x,y,z])=>[x,y+dy,z]);
    solid([[0,23,0,19,22],[0,29,0,29,26],[0,45,0,33,29],[0,62,0,32,31],[0,76,0,30,30],[0,90,0,25,27],[0,101,1,17,22]].map(([x,y,...rest])=>[x,y+dy,...rest]),'#352a21','#a27b52',11);
    shape(head([[-32,58,9],[-38,39,8],[-30,25,12],[-8,15,16],[12,18,19],[29,26,13],[35,40,14],[31,50,15],[13,40,30],[-10,44,27],[-24,51,20],[-28,64,14]]),gold,'#573824',1.6);
    for(let k=-2;k<=2;k++)shape(head([[k*11,38,23],[k*9,30,23],[k*7+8,22,18]]),'#bd8b5b');
    shape(head([[-28,71,13],[-15,83,28],[-5,79,32],[6,79,32],[16,83,28],[28,70,13],[25,92,17],[10,107,24],[0,111,26],[-14,104,24],[-27,90,15]]),gold,'#4a3021',1.3);
    for(let j=-3;j<=3;j++)shape(head([[j*6,86,30],[j*5,98,26],[j*4,105-Math.abs(j),25]]),'#ae8156');
    for(let side of [-1,1]){
      const half=pts=>head(pts.map(([x,y,z])=>[x*side,y,z]));
      shape(half([[0,56,35],[14,54,31],[31,53,14],[28,66,17],[17,70,31],[7,68,34],[3,60,35]]),gold,'#061116',1.8);
      shape(half([[11,62,34],[20,58,28]]),white,null,1.4);
      shape(half([[30,55,13],[33,55,-3]]),gold,null,2);
    }
    shape(head([[0,60,32],[-4,75,36],[1,77,39],[6,75,33]]),gold,'#34251a');
    shape(head([[-7,87,32],[3,88,34],[8,86,32]]),white,null,1.6);
    for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
      const k=j*cols+i,A=mesh[k],B=mesh[k+1],C=mesh[k+cols+1],D=mesh[k+cols];
      const val=Math.max(18,Math.min(43,30+(A[2]-B[2])*1.6+(D[2]-A[2])*.75));
      shape([A,B,C,D],'#3b9caf99','hsl(193 61% '+val+'%)',.6);
    }
    for(let j=0;j<rows;j+=rows-1)shape(mesh.slice(j*cols,(j+1)*cols),cyan,null,2.2);
    for(const i of [0,cols-1])shape(mesh.filter((_,k)=>k%cols===i),cyan,null,1.7);
    shape([mesh[6*cols+9],mesh[9*cols+9]],white,null,3);
    shape([mesh[7*cols+8],mesh[7*cols+10]],white,null,3);
    arm(near);
    function text(s,x,y,col,size=12,align='left'){
      w.fillStyle=col;w.font='bold '+size+'px Consolas,monospace';w.textAlign=align;w.fillText(s,x,y);
    }
    for(const sign of [-1,1]){
      const pt=[sign*82,shoulder+6,7];mark(pt,ink,8);mark(pt,gold,5);
      if(sign===-1){let [x,y]=proj(pt);path([[x-7,y],[x-25,y],[91,111],[20,111]],gold);text('SHOULDER',20,104,gold,14);}
    }
    const center=mesh[(cols-1)/2], [x,y]=proj(center);
    path([[x+6,y],[x+30,y],[444,205],[520,205]],cyan);mark(center,ink,6);mark(center,cyan,3.6);
    text('NECKLINE',520,198,cyan,14,'right');
    text('WIREFRAME',18,24,gold,14);text('CHARLES  /  01',18,42,white,12);
    text(fabric?'DRAPE':'FIXED',520,24,cyan,15,'right');text('3.0 SEC',520,42,white,12,'right');
    text(f<18?'READY':f<69?'LIFT':f<85?'HOLD':f<114?'LOWER':'SETTLE',18,306,lime,17);
    phase.value=f;$('#timecode').value=(f/60).toFixed(2)+' s';
  }
  function loop(t){
    if(!canvas.isConnected||!panel.open||!playing)return;
    if(previousTime)frame=(frame+Math.min(60,t-previousTime)*.06*(slow?.5:1))%out.length;
    previousTime=t;draw();handle=requestAnimationFrame(loop);
  }
  function start(on){
    cancelAnimationFrame(handle);playing=on;previousTime=0;run.textContent=on?'Pause':'Play';
    if(on)handle=requestAnimationFrame(loop);
  }
  stopMotion=()=>{cancelAnimationFrame(handle);stopMotion=()=>{};};
  run.onclick=()=>start(!playing);
  phase.oninput=()=>{start(false);frame=Number(phase.value);draw()};
  function updateView(){
    for(const [id,v] of [['cloth',fabric],['fixed',!fabric],['rotate',turn],['slow',slow]])$('#'+id).setAttribute('aria-pressed',String(v));
    draw();
  }
  $('#cloth').onclick=()=>{fabric=true;updateView()};
  $('#fixed').onclick=()=>{fabric=false;updateView()};
  $('#rotate').onclick=()=>{turn=!turn;updateView()};
  $('#slow').onclick=()=>{slow=!slow;updateView()};
  start(playing);draw();tick();
}
