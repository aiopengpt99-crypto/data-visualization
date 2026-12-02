
'use strict';
/*
 * SOCIAL JETLAG / Motion Studio
 * Standalone browser-based timeline. No external libraries and no build step.
 * Text/scene length/palette edits auto-save in THIS browser (localStorage).
 * Export JSON to carry edits to another browser or to share with a collaborator.
 * The recordings are supplied as separate files in assets/.
 */
const PROJECT_KEY = 'social-jetlag-motion-studio-v1';
const DEFAULT_PROJECT = {
  version: 1,
  accent: '#B8E8DB',
  typeScale: 100,
  portalTime: 2.8,
  planeCurve: 100,
  scenes: [
    {id:'01', name:'오프닝', short:'TITLE', duration:3, eyebrow:'INTRODUCTION  /  01', title:'SOCIAL JETLAG', subtitle:'reshape our natural rhythms', description:'중앙 정렬 타이틀과 서브카피 / 장식 선 없음'},
    {id:'02', name:'월요일의 피곤함', short:'QUESTION', duration:3, eyebrow:'MONDAY MORNING', title:'우리는 왜 월요일에\n피곤할까?', subtitle:'금요일엔 늦게 자고, 월요일엔 일찍 일어나는 우리.', description:'질문이 순차 등장하고 핵심 단어를 강조'},
    {id:'03', name:'매주 겪는 시차', short:'FLIGHT', duration:4, eyebrow:'A SHIFT WITHOUT TRAVEL', title:'비행기를 타지 않아도,\n매주 겪는 시차', subtitle:'평일과 주말의 수면 중간 시각 차이', description:'비행기 곡선 이동 + 평일·주말 수면 구간'},
    {id:'04', name:'48,621개 기록', short:'DATA', duration:4, eyebrow:'2024  /  TIME USE SURVEY', title:'48,621', subtitle:'개의 수면 기록', description:'숫자 카운트업 / 데이터 소개'},
    {id:'05', name:'구 등장', short:'GLOBE REVEAL', duration:7.5, eyebrow:'VISUALIZING THE INVISIBLE', title:'수면 패턴을\n지구에 담다', subtitle:'흩어진 수면 기록이 하나의 구로 펼쳐집니다.', description:'비행기가 중앙으로 진입하고 원이 확장되며 구 등장'},
    {id:'06', name:'연령대별 탐색', short:'AGE TERRAIN', duration:8, eyebrow:'AGE / SLEEP LANDSCAPE', title:'연령대에 따라\n구를 탐구해보세요', subtitle:'', description:'큰 타이포가 왼쪽에서 빠르게 등장한 후 중간에 왼쪽으로 퇴장 / 구 영상 유지'},
    {id:'07', name:'시차 게이지', short:'SHIFT GAUGE', duration:4.5, eyebrow:'THREE SLEEP PATTERNS', title:'시차의 차이를\n탐험해보세요', subtitle:'거의 같음  /  보통  /  큼', description:'원형 게이지와 수치가 1.5초 간격으로 전환'},
    {id:'08', name:'나의 시차 찾기', short:'PERSONAL SEARCH', duration:5, eyebrow:'FIND MY SOCIAL JETLAG', title:'당신의 시차는\n어디에 위치하나요?', subtitle:'내 수면 패턴과 비슷한 기록 찾기', description:'이미 입력된 검색 UI → 확인 → 구로 이동'},
    {id:'09', name:'마지막 질문', short:'REFLECTION', duration:4, eyebrow:'ONE DAY, DIFFERENT RHYTHMS', title:'주말의 늦잠은\n게으름일까요?', subtitle:'같은 24시간, 서로 다른 시간표.', description:'검은 배경으로 전환 후 마지막 질문 유지'},
    {id:'10', name:'사회적 시차의 의미', short:'MESSAGE', duration:6, eyebrow:'RETHINKING REST', title:'게으름이 아닌,\n어긋난 시간의 흔적.', subtitle:'하나의 시간표 안에서, 우리는 서로 다른 리듬으로 살아갑니다.\n그 차이를 이해하는 것이 변화의 시작입니다.', description:'게으름에 대한 시선을 바꾸는 메시지 / 페이드 인과 잔향'},
    {id:'11', name:'엔딩', short:'ENDING', duration:3, eyebrow:'SLEEP ATLAS', title:'SOCIAL JETLAG', subtitle:'reshape our natural rhythms', description:'최종 타이틀 + 서브카피 / 잔향'}
  ]
};
const copy = x => JSON.parse(JSON.stringify(x));
const C = {bg:'#050507',white:'#F6F5F8',muted:'#A6A5B1',soft:'#656571',pink:'#E7ABCC',lav:'#B7A6E0',mint:'#B8E8DB'};
let project = loadProject();
let duration = totalDuration();
let playing = false, loop = false, speed = 1, time = 0, lastFrame = 0, currentIndex = -1, needsSync = true, scrubbing = false;
const canvas=document.getElementById('screen'),ctx=canvas.getContext('2d',{alpha:true});
const globe=document.getElementById('videoGlobe'),age=document.getElementById('videoAge');
const searchMovie=document.getElementById('videoSearch'),searchPoster=document.getElementById('scene8Poster');
const W=1280,H=720;
const $=id=>document.getElementById(id);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,v)=>a+(b-a)*v;
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const easeOut=x=>1-Math.pow(1-clamp(x),3);
const easeInOut=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
const appear=(v,a,d=.6)=>easeOut((v-a)/d);
const exit=(v,a,d=.4)=>1-smooth((v-a)/d);
const span=(v,a,b,d=.35)=>appear(v,a,d)*exit(v,b-d,d);
function normalizeProject(p){
  if(!p||!Array.isArray(p.scenes)||![10,11].includes(p.scenes.length))return copy(DEFAULT_PROJECT);
  // Upgrade previously saved 10-scene projects while retaining user edits.
  const incoming=p.scenes.length===10
    ? [...p.scenes.slice(0,9),copy(DEFAULT_PROJECT.scenes[9]),p.scenes[9]]
    : p.scenes;
  return {...copy(DEFAULT_PROJECT),...p,scenes:incoming.map((s,i)=>{
    const merged={...copy(DEFAULT_PROJECT.scenes[i]),...s,id:DEFAULT_PROJECT.scenes[i].id};
    // Upgrade only the prior default Scene 06 copy. Keep any custom text edits.
    if(i===5 && merged.title==='연령대별 수면 지형' && merged.subtitle==='연령대에 따라 지형을 탐구해보세요'){
      merged.title='연령대에 따라\n구를 탐구해보세요';
      merged.subtitle='';
    }
    return merged;
  })};
}
function loadProject(){try{return normalizeProject(JSON.parse(localStorage.getItem(PROJECT_KEY)))}catch{}return copy(DEFAULT_PROJECT)}
function saveProject(){try{localStorage.setItem(PROJECT_KEY,JSON.stringify(project))}catch{}}
function totalDuration(){return project.scenes.reduce((n,s)=>n+Number(s.duration||0),0)}
function starts(){let t=0;return project.scenes.map(s=>{const v=t;t+=Number(s.duration);return v})}
function whichScene(at){const positions=starts();for(let i=positions.length-1;i>=0;i--)if(at>=positions[i]-1e-6)return i;return 0}
function currentInfo(){const idx=whichScene(time),start=starts()[idx];return {index:idx,start,local:clamp(time-start,0,project.scenes[idx].duration),scene:project.scenes[idx]}}
const formatted=s=>{const mm=Math.floor(s/60),ss=Math.floor(s%60),t=Math.floor((s-Math.floor(s))*10+1e-5);return `${String(mm).padStart(2,'0')}:${String(ss).padStart(2,'0')}.${t}`};
function font(px=30,weight=700){return `${weight} ${Math.round(px*project.typeScale/100)}px Inter,"Helvetica Neue","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif`}
function tx(text,x,y,size=28,weight=700,color=C.white,opt={}){
 ctx.save();ctx.font=font(size,weight);ctx.fillStyle=color;ctx.globalAlpha=opt.alpha??1;ctx.textBaseline='alphabetic';ctx.textAlign=opt.align||'left';
 if(opt.shadow){ctx.shadowBlur=22;ctx.shadowColor='#000'}
 if(opt.maxWidth)ctx.fillText(String(text),x,y,opt.maxWidth);else ctx.fillText(String(text),x,y);
 ctx.restore();
}
function multiline(text,x,y,size=32,weight=700,color=C.white,opt={}){
 let lines=String(text||'').split('\n');const h=opt.lineHeight||size*1.16;
 lines.forEach((line,i)=>tx(line,x,y+i*h,size,weight,color,opt));return y+(lines.length-1)*h;
}
function line(x1,y1,x2,y2,color='#5B5B68',w=1,alpha=1){ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.restore()}
function ellipse(x,y,r,color,w=1,alpha=1){ctx.save();ctx.globalAlpha=alpha;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();ctx.restore()}
function rect(x,y,w,h,color,alpha=1,r=0){ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();ctx.restore()}
function reveal(text,x,y,size,weight,color,p,start,d=.55,dir=0){
  const a=appear(p,start,d);if(a<=0)return;
  ctx.save();ctx.globalAlpha=a;
  multiline(text,x+dir*(1-a)*48,y+(1-a)*size*.48,size,weight,color,{align:'center'});
  ctx.restore();
}

function drawBg(sceneNumber=0){ctx.save();let grad=ctx.createRadialGradient(750,350,80,640,360,950);grad.addColorStop(0,'#13111B');grad.addColorStop(.46,'#08080E');grad.addColorStop(1,C.bg);ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);ctx.restore()}
function frameMarks(num){
  // Minimal centered film metadata; no horizontal decorative rules.
  tx('SLEEP  /  ATLAS',640,42,12,600,C.muted,{align:'center'});
  if(num!==8)tx('DATA VISUALIZATION  /  2024    ·    '+String(num).padStart(2,'0')+' / '+project.scenes.length,640,687,11,500,C.soft,{align:'center'});
}

function cubic(p0,p1,p2,p3,t){let s=1-t;return [s*s*s*p0[0]+3*s*s*t*p1[0]+3*s*t*t*p2[0]+t*t*t*p3[0],s*s*s*p0[1]+3*s*s*t*p1[1]+3*s*t*t*p2[1]+t*t*t*p3[1]]}
function deriv(p0,p1,p2,p3,t){let s=1-t;return [3*s*s*(p1[0]-p0[0])+6*s*t*(p2[0]-p1[0])+3*t*t*(p3[0]-p2[0]),3*s*s*(p1[1]-p0[1])+6*s*t*(p2[1]-p1[1])+3*t*t*(p3[1]-p2[1])]}
function aircraft(x,y,angle,s=1,a=1){ctx.save();ctx.globalAlpha=a;ctx.translate(x,y);ctx.rotate(angle);ctx.scale(s,s);ctx.fillStyle='#F7F6FA';ctx.shadowColor='#C2B6D3';ctx.shadowBlur=8;ctx.beginPath();ctx.moveTo(31,0);ctx.lineTo(2,-4);ctx.lineTo(-18,-23);ctx.lineTo(-25,-23);ctx.lineTo(-12,-3);ctx.lineTo(-37,-9);ctx.lineTo(-40,-3);ctx.lineTo(-15,5);ctx.lineTo(-23,17);ctx.lineTo(-16,17);ctx.lineTo(2,6);ctx.closePath();ctx.fill();ctx.restore()}
function airplaneExhaust(x,y,angle,scale=1,alpha=1){
  if(alpha<=.001)return;
  ctx.save();
  ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);
  ctx.lineCap='round';
  // Exhaust stays within 65px of the tail, with no persistent curve.
  for(let i=0;i<2;i++){
    const yoff=i===0?3:-4;
    const gradient=ctx.createLinearGradient(-110,0,-44,0);
    gradient.addColorStop(0,'rgba(183,177,200,0)');
    gradient.addColorStop(.65,'rgba(183,177,200,.36)');
    gradient.addColorStop(1,'rgba(218,212,230,.73)');
    ctx.strokeStyle=gradient;
    ctx.lineWidth=i===0?1.8:1.05;
    ctx.globalAlpha=alpha*(i===0?1:.4);
    ctx.beginPath();ctx.moveTo(-110,yoff+2);ctx.lineTo(-44,yoff);ctx.stroke();
  }
  ctx.restore();
}
function planeTail(u,p0,p1,p2,p3,col='#B7B1C8',alpha=.65){
  // The line is attached behind the moving airplane, never accumulated on the canvas.
  const front=Math.max(0,u-.023),back=Math.max(0,front-.14);
  if(front<=0||alpha<=.001)return;
  const parts=28;
  for(let i=0;i<parts;i++){
    const a=back+(front-back)*i/parts;
    const b=back+(front-back)*(i+1)/parts;
    const start=cubic(p0,p1,p2,p3,a),end=cubic(p0,p1,p2,p3,b);
    const fade=Math.pow((i+.5)/parts,1.5);
    line(start[0],start[1],end[0],end[1],col,1.7,alpha*fade);
  }
}
function planePath(u,p0,p1,p2,p3,col='#BBB6CC',alpha=.6){let pts=Math.max(2,Math.ceil(u*95));ctx.save();ctx.strokeStyle=col;ctx.globalAlpha=alpha;ctx.lineWidth=1.5;ctx.beginPath();for(let i=0;i<=pts;i++){let [x,y]=cubic(p0,p1,p2,p3,u*i/pts);if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.stroke();ctx.restore()}
function hint(s){tx(s,83,610,13,500,C.soft)}
function draw0(l,d,s){
  const p=l*(3/d);
  drawBg(1);
  // Scene 01: centered hero typography; no underline or decorative frame rules.
  // Normalize line breaks so previous localStorage edits also display as one title.
  const title=String(s.title||'SOCIAL JETLAG').replace(/\s*\n\s*/g,' ').replace(/\s+/g,' ').trim();
  const titleReveal=appear(p,.12,.95);
  const subReveal=appear(p,.88,.62);
  const nominalSize=122;
  ctx.save();
  ctx.font=font(nominalSize,800);
  const measured=ctx.measureText(title).width;
  ctx.restore();
  const fittedSize=nominalSize*Math.min(1,1100/Math.max(1,measured));
  tx(title,640,366+(1-titleReveal)*27,fittedSize,800,C.white,{alpha:titleReveal,align:'center'});
  tx(s.subtitle,640,449+(1-subReveal)*14,27,400,C.muted,{alpha:subReveal,align:'center'});
}
function draw1(l,d,s){
  const p=l*(3/d);drawBg(2);frameMarks(2);
  tx(s.eyebrow,640,163,14,600,C.muted,{alpha:appear(p,.4,.35),align:'center'});
  const lines=String(s.title||'').split('\n');
  reveal(lines[0]||'',640,296,64,700,C.white,p,.35,.55);
  if(lines.length>1)reveal(lines.slice(1).join(' '),640,444,126,800,project.accent,p,.83,.65);
  tx(s.subtitle,640,535,24,500,C.muted,{alpha:appear(p,1.4,.6),align:'center',maxWidth:1140});
}

function draw2(l,d,s){
  const p=l*(4/d);drawBg(3);frameMarks(3);
  tx(s.eyebrow,640,114,13,550,C.muted,{alpha:appear(p,.2,.5),align:'center'});
  const lines=String(s.title||'').split('\n');
  reveal(lines[0]||'',640,205,60,750,C.white,p,.2,.7);
  if(lines.length>1)reveal(lines.slice(1).join(' '),640,318,90,850,project.accent,p,.75,.9);
  tx(s.subtitle,640,391,21,500,C.muted,{alpha:appear(p,1.6,.6),align:'center'});
  const a=appear(p,1.65,.6);
  line(430,518,990,518,'#343640',11,a);line(430,588,990,588,'#343640',11,a);
  tx('평일',342,526,20,500,C.muted,{alpha:a,align:'center'});
  tx('주말',342,596,20,500,C.muted,{alpha:a,align:'center'});
  line(460,518,796,518,C.mint,13,a);
  const dx=94*easeInOut((p-1.96)/1.2);line(460+dx,588,796+dx,588,'#F4F0F5',13,a);
  const h=project.planeCurve/100;
  const p0=[65,612],p1=[330,500-190*(h-1)],p2=[620,110-180*(h-1)],p3=[1123,210];
  const u=easeInOut((p-.40)/3.25);
  const xy=cubic(p0,p1,p2,p3,u),dv=deriv(p0,p1,p2,p3,u);
  const angle=Math.atan2(dv[1],dv[0]);
  // Only a tiny gradient exhaust is drawn in the plane's local coordinates.
  // No flight-path geometry is drawn in scene 03.
  const flightAlpha=Math.min(1,appear(p,.15,.4));
  airplaneExhaust(xy[0],xy[1],angle,.9,flightAlpha*(1-smooth((p-3.35)/.5)));
  aircraft(xy[0],xy[1],angle,.9,flightAlpha);
  ellipse(p3[0],p3[1],18,project.accent,1.5,appear(p,3.45,.35));
}

// Scene 04 top-view mosaic: staggered, deterministic pixel reveals from opposite corners.
function drawTopviewPixels(t){
  const size=21,gap=2,cols=Math.ceil(W/size),rows=Math.ceil(H/size);
  const upper=clamp((t-.20)/2.75),lower=clamp((t-.73)/2.6);
  if(upper<=0&&lower<=0)return;
  // A soft rose -> ochre -> mint -> cyan -> midnight gradient like the supplied top view.
  const stops=[
    [0,[138,87,102]], [.18,[138,111,83]], [.33,[156,155,102]],
    [.47,[167,193,162]], [.59,[102,170,176]],
    [.76,[52,113,160]], [1,[52,64,110]]
  ];
  const rand=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v)};
  ctx.save();
  for(let row=0;row<rows;row++){
    const fy=(row+.5)/rows;
    let k=0;while(k<stops.length-2&&fy>stops[k+1][0])k++;
    const a=stops[k],b=stops[k+1],blend=clamp((fy-a[0])/(b[0]-a[0]));
    const red=Math.round(lerp(a[1][0],b[1][0],blend));
    const green=Math.round(lerp(a[1][1],b[1][1],blend));
    const blue=Math.round(lerp(a[1][2],b[1][2],blend));
    for(let col=0;col<cols;col++){
      const fx=(col+.5)/cols;
      const hash=rand(col+9,row+7);
      const stagger=(hash-.5)*.085;
      const topDist=Math.hypot(fx*.89,fy*1.06)/1.31;
      const bottomDist=Math.hypot((1-fx)*.98,(1-fy)*.98)/1.31;
      const a1=upper>0?smooth((upper*1.12-topDist+stagger)*7):0;
      const a2=lower>0?smooth((lower*1.12-bottomDist+stagger)*7):0;
      const reveal=Math.max(a1,a2);
      if(reveal<.01)continue;
      const crest=(Math.sin(col*.31+row*.41)+Math.cos(col*.63-row*.17)+2)/4;
      const lit=hash>.63 || (crest>.73&&hash>.39);
      const brilliance=lit ? .52+.36*hash : .14+.12*hash;
      ctx.globalAlpha=reveal*brilliance*.9;
      ctx.fillStyle='rgb('+red+','+green+','+blue+')';
      ctx.fillRect(col*size+1,row*size+1,size-gap,size-gap);
    }
  }
  // Keep the number highly legible without hiding the mosaic in the two corners.
  const shade=ctx.createRadialGradient(640,376,120,640,376,500);
  shade.addColorStop(0,'rgba(5,5,8,.75)');
  shade.addColorStop(.55,'rgba(5,5,8,.35)');
  shade.addColorStop(1,'rgba(5,5,8,0)');
  ctx.globalAlpha=1;ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
  ctx.restore();
}
function draw3(l,d,s){
  const p=l*(4/d);drawBg(4);
  // Pixels appear first, with the typography on top.
  drawTopviewPixels(p);
  frameMarks(4);
  tx(s.eyebrow,640,157,15,600,C.muted,{alpha:appear(p,.25,.5),align:'center'});
  const count=Math.round(48621*easeOut((p-.45)/1.6));
  const final=(s.title||'48,621').replace(/[^0-9]/g,'');
  const display=final==='48621'?count.toLocaleString('en-US'):s.title;
  tx(display,640,396,174,800,C.white,{alpha:appear(p,.25,.6),align:'center',maxWidth:1080});
  tx(s.subtitle,640,491,54,700,project.accent,{alpha:appear(p,1.55,.5),align:'center'});
  tx('통계청 생활시간조사 2024',640,566,21,450,C.muted,{alpha:appear(p,2,.5),align:'center'});
}

function draw4(l,d,s){
  const p=l*(7.5/d);ctx.clearRect(0,0,W,H);
  // Figma frame 05: upper-left title + lower-right second line over the expanding globe.
  const parts=String(s.title||'수면 패턴을\n지구에 담다').split('\n');
  const first=parts[0]||'수면 패턴을',second=parts.slice(1).join(' ')||'지구에 담다';
  const top=appear(p,.15,.78),bottom=appear(p,1.13,.85),sub=appear(p,1.50,.68);
  tx(first,73,146+(1-top)*29,77,800,C.white,{alpha:top,shadow:true,maxWidth:790});
  tx(second,1211,651+(1-bottom)*28,78,800,C.white,{alpha:bottom,align:'right',shadow:true,maxWidth:680});
  tx(s.subtitle||'흩어진 수면 기록이 하나의 구로 펼쳐집니다.',78,654,26,440,C.muted,{alpha:sub,shadow:true,maxWidth:615});
  // Keep the underlying reveal footage, approaching plane and expanding portal.
  const u=easeInOut((p-.2)/1.75);
  const p0=[90,610],p1=[285,520],p2=[530,180],p3=[640,360];
  if(p<2.25){
    const xy=cubic(p0,p1,p2,p3,u),dv=deriv(p0,p1,p2,p3,u);
    airplaneExhaust(xy[0],xy[1],Math.atan2(dv[1],dv[0]),.72,(1-smooth((p-1.9)/.3))*.6);
    aircraft(xy[0],xy[1],Math.atan2(dv[1],dv[0]),.72,1);
  }
  const progress=easeInOut((p-1.8)/project.portalTime);
  ellipse(640,360,12+progress*466,project.accent,1.2,(1-progress)*.9);
  ctx.save();ctx.globalAlpha=(1-progress)*.62;
  ellipse(640,360,20+progress*468,C.lav,1,.8);ctx.restore();
}
function draw5(l,d,s){
  const p=l*(8/d);
  ctx.clearRect(0,0,W,H);
  // Scene 06 — oversized Figma-like headline at the top left.
  // Fast slide-in, a brief hold, then a fast exit off the left edge at mid-scene.
  const enter=easeOut((p-.07)/.55);
  const leave=easeInOut((p-3.35)/.62);
  const x=76-(1-enter)*990-leave*1160;
  const textAlpha=appear(p,.07,.28)*(1-smooth((p-3.48)/.48));
  if(textAlpha>.002){
    // The soft gradient keeps the moving letters readable over the rotating globe.
    ctx.save();
    const shade=ctx.createLinearGradient(0,0,810,0);
    shade.addColorStop(0,'rgba(0,0,0,.82)');
    shade.addColorStop(.54,'rgba(0,0,0,.39)');
    shade.addColorStop(1,'rgba(0,0,0,0)');
    ctx.globalAlpha=textAlpha*.82;
    ctx.fillStyle=shade;
    ctx.fillRect(0,0,840,260);
    ctx.restore();
    const lines=String(s.title||'연령대에 따라\n구를 탐구해보세요').split('\n');
    const headline=lines.length>1 ? lines : ['연령대에 따라',lines[0]||'구를 탐구해보세요'];
    headline.forEach((part,i)=>tx(part,x,120+i*88,77,800,C.white,{
      alpha:textAlpha,align:'left',maxWidth:1050,shadow:true
    }));
  }
  // Preserve the original age transitions and their position beneath the globe.
  const idx=Math.min(2,Math.floor(p/2.6));
  const ages=['10대','20대','30대'],wp=appear(p,.6,.6);
  rect(504,591,272,59,'#0D0E12',.9,5);
  tx(ages[idx]+'   /   SLEEP TERRAIN',640,629,21,650,idx===0?C.lav:idx===1?C.pink:C.mint,{alpha:wp,align:'center'});
  for(let i=0;i<3;i++)rect(508+i*89,661,70,3,i===idx?project.accent:'#404049',.9);
}

function arc(x,y,r,start,angle,color,width,alpha=1){ctx.save();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.globalAlpha=alpha;ctx.lineCap='round';ctx.beginPath();ctx.arc(x,y,r,start,start+angle);ctx.stroke();ctx.restore()}
function draw6(l,d,s){
  const p=l*(4.5/d);drawBg(7);frameMarks(7);
  tx(s.eyebrow,640,118,13,600,C.muted,{align:'center'});
  multiline(s.title,640,186,53,780,C.white,{alpha:appear(p,.12,.5),align:'center',lineHeight:61});
  const stages=[{label:'거의 같음',num:'+2분',a:4.10,b:3.48},{label:'보통',num:'+21분',a:4.60,b:4.01},{label:'큼',num:'+77분',a:5.37,b:5.01}];
  const v=p<1.5?0:p<3?1:2;
  const transfer=p<1.5?0:p<3?smooth((p-1.5)/.28):smooth((p-3)/.28);
  const prev=Math.max(v-1,0);
  const a=v===0?stages[0].a:lerp(stages[prev].a,stages[v].a,transfer);
  const b=v===0?stages[0].b:lerp(stages[prev].b,stages[v].b,transfer);
  const cx=646,cy=420;
  arc(cx,cy,124,-Math.PI/2,Math.PI*2,'#2D2D34',17);
  arc(cx,cy,98,-Math.PI/2,Math.PI*2,'#323239',13);
  arc(cx,cy,124,-Math.PI/2,a,C.mint,16);
  arc(cx,cy,98,-Math.PI/2,b,C.white,12);
  tx(stages[v].num,cx,cy+19,68,750,project.accent,{align:'center'});
  tx(stages[v].label,cx,cy-38,20,500,C.muted,{align:'center'});
  const names=['거의 같음','보통','큼'];
  for(let i=0;i<3;i++){const x=473+i*170;rect(x,599,140,35,i===v?'#263E37':'#1B1B22',1,17);tx(names[i],x+70,622,17,600,i===v?project.accent:C.muted,{align:'center'});}
}

function draw7(l,d,s){
  const p=l*(5/d);ctx.clearRect(0,0,W,H);
  // Figma frame 08: no search-form box or decorative rules, just separated typography
  // framing the embedded moving spherical data visualization.
  const parts=String(s.title||'당신의 시차는\n어디에 위치하나요?').split('\n');
  const topText=parts[0]||'당신의 시차는';
  const bottomText=parts.slice(1).join(' ')||'어디에 위치하나요?';
  const top=appear(p,.13,.72),bottom=appear(p,.84,.85);
  tx(topText,73,143+(1-top)*25,72,800,C.white,{alpha:top,shadow:true,maxWidth:820});
  tx(bottomText,1215,658+(1-bottom)*29,70,800,C.white,{alpha:bottom,align:'right',shadow:true,maxWidth:1030});
}
function draw8(l,d,s){
  const p=l*(4/d);drawBg(9);frameMarks(9);
  tx(s.eyebrow,640,158,14,600,C.muted,{alpha:appear(p,.28,.5),align:'center'});
  const lines=String(s.title||'').split('\n');
  reveal(lines[0]||'',640,332,78,780,C.white,p,.38,.8);
  if(lines.length>1)reveal(lines.slice(1).join(' '),640,468,99,820,project.accent,p,1.25,.8);
  tx(s.subtitle,640,573,26,460,C.muted,{alpha:appear(p,2.1,.55),align:'center'});
}

function draw9(l,d,s){
  const p=l*(6/d);drawBg(10);
  // A gentle staggered reveal for the conclusion after the final question.
  const words=String(s.title||'게으름이 아닌,\n어긋난 시간의 흔적.').split('\n');
  const first=words[0]||'게으름이 아닌,';
  const second=words.slice(1).join(' ')||'어긋난 시간의 흔적.';
  const a=appear(p,.28,.95),b=appear(p,1.28,1.0),c=appear(p,2.65,1.0);
  tx(first,640,282+(1-a)*35,76,800,C.white,{align:'center',alpha:a,maxWidth:1150});
  tx(second,640,408+(1-b)*30,80,800,project.accent,{align:'center',alpha:b,maxWidth:1160});
  const supporting=String(s.subtitle||'').split('\n');
  supporting.forEach((sentence,i)=>tx(sentence,640,536+i*43+(1-c)*15,25,450,C.muted,{alpha:c,align:'center',maxWidth:1140}));
}
function draw10(l,d,s){
  const p=l*(3/d);drawBg(11);
  const words=String(s.title||'SOCIAL JETLAG').trim().split(/\s+/);
  tx(words[0]||'',640,301,159,800,C.white,{alpha:appear(p,.18,.9),align:'center',maxWidth:1110});
  if(words.length>1)tx(words.slice(1).join(' '),640,461,157,800,C.white,{alpha:appear(p,.55,.75),align:'center',maxWidth:1110});
  tx(s.subtitle,640,553,30,450,C.muted,{alpha:appear(p,1.35,.6),align:'center'});
  tx('평일과 주말 사이, 어긋나는 수면의 리듬',640,613,17,500,C.soft,{alpha:appear(p,1.85,.5),align:'center'});
  tx('SLEEP ATLAS  /  2024',640,676,12,550,C.muted,{alpha:appear(p,2.0,.45),align:'center'});
}
const drawScene=[draw0,draw1,draw2,draw3,draw4,draw5,draw6,draw7,draw8,draw9,draw10];

function videoSync(video, active, target, rate){if(!active){if(!video.paused)video.pause();video.style.opacity='0';return}video.style.opacity='1';const d=Number.isFinite(video.duration)?video.duration:999;const to=clamp(target,0,Math.max(0,d-.05));try{video.playbackRate=rate;if(!playing || Math.abs(video.currentTime-to)>.38){if(Math.abs(video.currentTime-to)>.055)video.currentTime=to;}if(playing&&video.paused)video.play().catch(()=>{});if(!playing&&!video.paused)video.pause()}catch{}}
function render(at=time){const idx=whichScene(at),sc=project.scenes[idx],st=starts()[idx],local=clamp(at-st,0,sc.duration);ctx.clearRect(0,0,W,H);ctx.save();
  // When paused at the very beginning, show a readable opening still instead of an empty black frame.
  // Playback continues to render from true t=0, preserving the requested title fade-in.
  const openingPreview=(!playing && idx===0 && local<.02);
  drawScene[idx](openingPreview?Math.min(1.85,sc.duration*.65):local,sc.duration,sc);
  ctx.restore();const isGlobe=idx===4,isAge=idx===5,isSearch=idx===7;
  let scene5p=local*(7.5/sc.duration),rad=easeInOut((scene5p-1.8)/project.portalTime);
  globe.style.clipPath=`circle(${Math.max(.01,rad*79)}% at 50% 50%)`;
  age.style.clipPath='none';
  videoSync(globe,isGlobe,Math.max(0,(scene5p-1.0)*.86),speed*.86*7.5/sc.duration);
  videoSync(age,isAge,local*(8/sc.duration),speed*8/sc.duration);
  videoSync(searchMovie,isSearch,Math.max(0,local*8/sc.duration),speed*8/sc.duration);
  searchPoster.style.opacity=isSearch?String(Math.max(0,1-appear(local,.1,.8))):'0';if(currentIndex!==idx){currentIndex=idx;updateSceneUI(idx,false)}let pr=duration>0?at/duration:0;$('timelineNeedle').style.left=(pr*100)+'%';$('scrub').value=at;$('timecode').innerHTML=formatted(at)+' <span>/ '+formatted(duration)+'</span>'}
function play(){if(time>=duration-.01)time=0;playing=true;lastFrame=0;$('playToggle').textContent='Ⅱ';$('playToggle').setAttribute('aria-label','일시정지');requestAnimationFrame(loopFrame)}
function pause(){playing=false;lastFrame=0;$('playToggle').textContent='▶';$('playToggle').setAttribute('aria-label','재생');globe.pause();age.pause();searchMovie.pause()}
function loopFrame(ms){if(!playing)return;if(lastFrame){const dt=Math.min((ms-lastFrame)/1000,.07);time+=dt*speed;if(time>=duration){if(loop){time%=duration;needsSync=true}else{time=duration;pause()}}}lastFrame=ms;render();if(playing)requestAnimationFrame(loopFrame)}
function seek(to){time=clamp(to,0,duration);needsSync=true;render()}
function sceneStart(i){return starts()[clamp(i,0,project.scenes.length-1)]}
function buildSceneList(){const parent=$('sceneList');parent.innerHTML='';project.scenes.forEach((sc,i)=>{const card=document.createElement('button');card.className='scene-card';card.type='button';card.dataset.index=i;const icon=i===4||i===5?'◉ ':'';card.innerHTML=`<span class="scene-index">${sc.id}</span><span class="scene-meta"><strong>${escapeHTML(sc.name)}</strong><small>${icon}${escapeHTML(sc.short)} · ${sc.duration.toFixed(1)}s</small></span>`;card.addEventListener('click',()=>{pause();seek(sceneStart(i));updateSceneUI(i,true)});parent.append(card)})}
function buildTimeline(){const bar=$('timelineSegments');bar.innerHTML='';project.scenes.forEach((sc,i)=>{const part=document.createElement('div');part.className='timeline-segment';part.dataset.index=i;part.dataset.media=(i===4||i===5)?'video':'canvas';part.style.flex=`${sc.duration} 1 0`;part.innerHTML=`<span class="seg-name">${sc.id} · ${escapeHTML(sc.short)}</span><span class="seg-time">${sc.duration.toFixed(1)}s</span>`;bar.append(part)});duration=totalDuration();$('scrub').max=duration;$('headerDuration').textContent=duration.toFixed(1)+'s';$('timelineTicks').innerHTML=`<span>00:00</span><span>${formatted(duration)}</span>`}
function escapeHTML(v){return String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function updateSceneUI(i,full){const sc=project.scenes[i];$('currentSceneName').textContent=sc.id+' · '+sc.short;$('sceneNo').textContent=sc.id+' / '+project.scenes.length;$('inspectorSceneTitle').textContent=sc.name;$('inspectorSummary').textContent=sc.description;document.querySelectorAll('.scene-card').forEach((e,j)=>e.classList.toggle('active',i===j));document.querySelectorAll('.timeline-segment').forEach((e,j)=>e.classList.toggle('active',i===j));if(full || document.activeElement!==$('editTitle'))$('editTitle').value=sc.title;if(full || document.activeElement!==$('editSubtitle'))$('editSubtitle').value=sc.subtitle;if(full || document.activeElement!==$('editEyebrow'))$('editEyebrow').value=sc.eyebrow;$('editDuration').value=sc.duration;$('durationValue').textContent=sc.duration.toFixed(1)+'s';$('portalSettings').hidden=i!==4;$('planeSettings').hidden=i!==2;const videoPanel=$('scene8VideoSettings');if(videoPanel)videoPanel.hidden=i!==7;}
function refreshProject(keepTime=true){duration=totalDuration();buildSceneList();buildTimeline();seek(keepTime?Math.min(time,duration):0);updateSceneUI(whichScene(time),true);saveProject()}
function toast(t){let el=$('toast');el.textContent=t;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2600)}
function bindEditor(){['editTitle','editSubtitle','editEyebrow'].forEach(id=>{$(id).addEventListener('input',()=>{let idx=whichScene(time),key=id==='editTitle'?'title':id==='editSubtitle'?'subtitle':'eyebrow';project.scenes[idx][key]=$(id).value;saveProject();render()})});$('editDuration').addEventListener('input',()=>{pause();let idx=whichScene(time),sc=project.scenes[idx],oldStart=sceneStart(idx),local=time-oldStart;sc.duration=Number($('editDuration').value);refreshProject(false);seek(oldStart+Math.min(local,sc.duration));$('durationValue').textContent=sc.duration.toFixed(1)+'s'});$('typeScale').value=project.typeScale;$('typeScaleValue').textContent=project.typeScale+'%';$('typeScale').addEventListener('input',()=>{project.typeScale=Number($('typeScale').value);$('typeScaleValue').textContent=project.typeScale+'%';saveProject();render()});$('portalTime').value=project.portalTime;$('portalValue').textContent=project.portalTime.toFixed(1)+'s';$('portalTime').addEventListener('input',()=>{project.portalTime=Number($('portalTime').value);$('portalValue').textContent=project.portalTime.toFixed(1)+'s';saveProject();render()});$('planeCurve').value=project.planeCurve;$('planeValue').textContent=project.planeCurve+'%';$('planeCurve').addEventListener('input',()=>{project.planeCurve=Number($('planeCurve').value);$('planeValue').textContent=project.planeCurve+'%';saveProject();render()});document.querySelectorAll('#palettePicker button').forEach(btn=>{btn.addEventListener('click',()=>{project.accent=btn.dataset.color;updatePalette();saveProject();render()})});updatePalette();}
function updatePalette(){document.querySelectorAll('#palettePicker button').forEach(btn=>btn.classList.toggle('selected',btn.dataset.color.toLowerCase()===project.accent.toLowerCase()));document.documentElement.style.setProperty('--accent',project.accent)}
function bindPlayer(){$('playToggle').addEventListener('click',()=>playing?pause():play());$('stagePlayOverlay').parentElement.addEventListener('click',()=>playing?pause():play());$('goStart').addEventListener('click',()=>{pause();seek(0)});$('stepBack').addEventListener('click',()=>{pause();let i=whichScene(time),st=sceneStart(i);seek(time>st+.35?st:sceneStart(i-1))});$('stepForward').addEventListener('click',()=>{pause();seek(sceneStart(whichScene(time)+1))});$('scrub').addEventListener('input',()=>{pause();seek(Number($('scrub').value))});$('playbackSpeed').addEventListener('change',()=>{speed=Number($('playbackSpeed').value)});$('loopEnabled').addEventListener('change',()=>{loop=$('loopEnabled').checked});$('toggleGrid').addEventListener('click',()=>{$('guideLines').classList.toggle('show');$('toggleGrid').classList.toggle('active')});$('fullscreen').addEventListener('click',()=>{const el=$('playerStage');if(document.fullscreenElement){document.exitFullscreen()}else{el.requestFullscreen?.()}});document.addEventListener('keydown',e=>{if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)||e.metaKey||e.ctrlKey||e.altKey)return;if(e.code==='Space'){e.preventDefault();playing?pause():play()}else if(e.code==='ArrowRight'){e.preventDefault();pause();seek(sceneStart(whichScene(time)+1))}else if(e.code==='ArrowLeft'){e.preventDefault();pause();seek(sceneStart(whichScene(time)-1))}})}
function bindStorage(){$('saveJson').addEventListener('click',()=>{const content=JSON.stringify(project,null,2),blob=new Blob([content],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='SOCIAL_JETLAG_motion_settings.json';a.click();URL.revokeObjectURL(url);toast('현재 설정을 JSON으로 저장했어요')});$('loadJson').addEventListener('click',()=>$('jsonFile').click());$('jsonFile').addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;try{let p=JSON.parse(await file.text());if(!Array.isArray(p.scenes)||![10,11].includes(p.scenes.length))throw Error('올바른 Motion Studio 설정 파일이 아닙니다');project=normalizeProject(p);pause();refreshProject(false);$('typeScale').value=project.typeScale;$('typeScaleValue').textContent=project.typeScale+'%';$('portalTime').value=project.portalTime;$('portalValue').textContent=Number(project.portalTime).toFixed(1)+'s';$('planeCurve').value=project.planeCurve;$('planeValue').textContent=project.planeCurve+'%';updatePalette();toast('설정을 불러왔어요')}catch(err){toast('설정 파일을 읽지 못했어요')}});$('resetProject').addEventListener('click',()=>{if(!confirm('모든 텍스트와 시간 설정을 기본값으로 되돌릴까요?'))return;project=copy(DEFAULT_PROJECT);pause();refreshProject(false);$('typeScale').value=100;$('typeScaleValue').textContent='100%';$('portalTime').value=2.8;$('portalValue').textContent='2.8s';$('planeCurve').value=100;$('planeValue').textContent='100%';updatePalette();toast('기본 설정으로 되돌렸어요')})}

// Scene 08: user-selected high-resolution footage, saved locally in IndexedDB.
const SCENE8_ASSET_DB='social-jetlag-local-assets';
let scene8ObjectUrl=null;
function openScene8Db(){
  return new Promise((resolve,reject)=>{
    if(!window.indexedDB)return reject(new Error('IndexedDB unavailable'));
    const request=indexedDB.open(SCENE8_ASSET_DB,1);
    request.onupgradeneeded=()=>{
      const db=request.result;
      if(!db.objectStoreNames.contains('media'))db.createObjectStore('media');
    };
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error||new Error('Failed to open video storage'));
  });
}
async function saveScene8Video(file){
  const db=await openScene8Db();
  try{
    await new Promise((resolve,reject)=>{
      const transaction=db.transaction('media','readwrite');
      transaction.objectStore('media').put({blob:file,name:file.name},'scene08');
      transaction.oncomplete=resolve;
      transaction.onerror=()=>reject(transaction.error);
      transaction.onabort=()=>reject(transaction.error);
    });
  }finally{db.close();}
}
async function restoreScene8Video(){
  const db=await openScene8Db();
  try{
    const item=await new Promise((resolve,reject)=>{
      const request=db.transaction('media','readonly').objectStore('media').get('scene08');
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    if(item&&item.blob)applyScene8Video(item.blob,item.name||'저장된 고화질 영상');
  }finally{db.close();}
}
function applyScene8Video(file,name){
  if(scene8ObjectUrl)URL.revokeObjectURL(scene8ObjectUrl);
  scene8ObjectUrl=URL.createObjectURL(file);
  searchMovie.dataset.userVideo='true';
  searchMovie.pause();
  searchMovie.src=scene8ObjectUrl;
  searchMovie.load();
  const status=$('scene8VideoStatus');
  if(status)status.textContent='적용됨: '+name+' · 이 브라우저에 저장됨';
  if(!playing&&whichScene(time)===7)render();
}
function bindScene8VideoPicker(){
  const btn=$('scene8ChooseVideo'),input=$('scene8VideoFile'),status=$('scene8VideoStatus');
  if(!btn||!input)return;
  btn.addEventListener('click',()=>input.click());
  input.addEventListener('change',async()=>{
    const file=input.files&&input.files[0];
    if(!file)return;
    if(!file.type.startsWith('video/')){toast('영상 파일을 선택해 주세요');return;}
    try{
      await saveScene8Video(file);
      applyScene8Video(file,file.name);
      pause();
      seek(sceneStart(7)+.4);
      toast('8번 장면 고화질 영상으로 교체했어요');
    }catch(error){
      console.warn('Scene 08 video storage failed',error);
      applyScene8Video(file,file.name);
      if(status)status.textContent='현재 탭에서 교체됨 · 브라우저 저장은 실패했어요';
      toast('현재 장면에 영상을 적용했어요');
    }
    input.value='';
  });
}

function init(){
  // Frame 08: load the web-optimized MP4 made from the user-provided MOV.
  // Start with the bundled globe movie as a safe fallback, then switch to actual footage.
  if(!searchMovie.getAttribute('src')) searchMovie.src=globe.src;
  fetch('./assets/scene08-motion.b64.txt')
    .then(r=>{if(!r.ok)throw new Error('Scene 08 movie HTTP '+r.status);return r.text()})
    .then(encoded=>{
      if(searchMovie.dataset.userVideo==='true')return;
      const payload=encoded.trim();
      if(payload.length<100000)throw new Error('Scene 08 movie asset incomplete');
      searchMovie.pause();
      searchMovie.src='data:video/mp4;base64,'+payload;
      searchMovie.load();
      if(!playing&&whichScene(time)===7)render();
    })
    .catch(error=>console.warn('Scene 08 using built-in video fallback:',error));
  buildSceneList();buildTimeline();bindEditor();bindPlayer();bindStorage();bindScene8VideoPicker();seek(0);
  restoreScene8Video().catch(error=>console.warn('No stored Scene 08 clip',error));updateSceneUI(0,true);['loadeddata','seeked'].forEach(evt=>{globe.addEventListener(evt,()=>{if(!playing&&whichScene(time)===4)render()});age.addEventListener(evt,()=>{if(!playing&&whichScene(time)===5)render()});searchMovie.addEventListener(evt,()=>{if(!playing&&whichScene(time)===7)render()})});window.SJ_STUDIO={get project(){return project},get time(){return time},seek,play,pause,render,scenes:DEFAULT_PROJECT.scenes};}
try { init(); document.documentElement.classList.add('motion-ready'); } catch (error) { console.error('Motion Studio startup error:', error); const notice=document.getElementById('startupNotice'); if(notice){notice.hidden=false; notice.textContent='미리보기를 불러오지 못했습니다. 새로고침하거나 오류 정보를 공유해 주세요.';} }