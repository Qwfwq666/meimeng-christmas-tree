let stopCamera=null,controller=null,lastPose='none',candidate='none',votes=0,lastPinch=0;
function releaseCamera(){
  controller?.abort();controller=null;stopCamera?.();stopCamera=null;
  pressed('gesture',false);$('handBox').hidden=true;
  $('gesture').querySelector('span').textContent='手势互动';
  lastPose=candidate='none';votes=0;
}
function poseEvent(data){
  if(opening||!controller)return;
  const {pose,x,y}=data;
  if(pose===candidate)votes++;else{votes=1;candidate=pose}
  if(votes<(pose==='none'?5:3)||pose===lastPose)return;
  lastPose=pose;
  $('pose').textContent=({open:'张手',fist:'握拳',pinch:'捏合',none:'等待手势'})[pose];
  if(pose==='none')return;
  if(pose==='pinch'){
    if(performance.now()<lastPinch+850)return;
    lastPinch=performance.now();
    if(chosen>=0){view((chosen+1)%9);return}
    let cost=Infinity,slot=0;
    for(let i=0;i<9;i++){
      const p=tree.project(i),d=(p.x/innerWidth-x)**2+(p.y/innerHeight-y)**2;
      if(d<cost){cost=d;slot=i}
    }
    view(slot);
  }else{view(-1);spreadTo(pose==='open'?1:0)}
}
$('gesture').onclick=async()=>{
  if(controller){releaseCamera();return}
  if(!navigator.mediaDevices?.getUserMedia||!window.startGesture){say('请使用可访问摄像头的新版 Edge 或 Chrome 打开。');return}
  const own=controller=new AbortController();
  pressed('gesture',true);$('handBox').hidden=false;$('pose').textContent='正在准备';
  $('gesture').querySelector('span').textContent='关闭手势';
  function failed(e){
    if(controller!==own)return;
    releaseCamera();
    say(e?.name==='NotAllowedError'?'摄像头权限未开启，仍可点击或拖动操作。':e?.name==='NotFoundError'?'未发现摄像头，可用鼠标或触屏操作。':'摄像头或手势识别暂时不可用，仍可点击或拖动操作。',4500);
  }
  try{
    const stop=await window.startGesture($('camera'),poseEvent,failed,own.signal);
    if(own!==controller){stop();return}
    stopCamera=stop;$('pose').textContent='等待手势';
  }catch(e){failed(e)}
};
window.addEventListener('pagehide',releaseCamera);
let opening=true,intro=null,startTime=0,skipAt=-1,prev=0,rendered=false;
let profile=saved.profile??(matchMedia('(prefers-reduced-motion:reduce)').matches?0:1);
let raf=0,waiting=0,due=0,busyUntil=0,pausedAt=null,skyTime=0,lastSky=-1;
const aurora=window.makeAurora($('aurora'));
const profiles=[
  {pixels:1120000, fps:0,drag:24},
  {pixels:1280000, fps:20,drag:30},
  {pixels:2180000, fps:30,drag:30}
];
function applyProfile(i){
  profile=i;
  if(tree){tree.aim.budget=profiles[i].pixels;tree.aim.still=!i}
  body.classList.toggle('still',!profile);
  all('[data-profile]').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
}
all('[data-profile]').forEach((b,j)=>b.onclick=()=>{applyProfile(j);animateFor(260)});
function wake(){
  if(!document.hidden&&!raf&&!waiting)raf=requestAnimationFrame(frame);
}
function animateFor(ms){
  busyUntil=max(busyUntil,performance.now()+ms);
  wake();
}
function planFrame(now){
  if(document.hidden)return;
  const ms=due-now;
  if(ms>13)waiting=setTimeout(()=>{waiting=0;wake()},ms-11);
  else wake();
}
function suspend(){
  if(pausedAt===null)pausedAt=performance.now();
  clearTimeout(waiting);cancelAnimationFrame(raf);waiting=raf=0;
}
function resume(){
  if(document.hidden)return;
  if(pausedAt!==null){
    const gap=performance.now()-pausedAt;
    startTime+=gap;if(skipAt>=0)skipAt+=gap;
    busyUntil+=gap;pausedAt=null;
  }
  prev=performance.now();due=0;lastSky=-1;animateFor(75);
}
document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume());
window.addEventListener('pagehide',suspend);
window.addEventListener('pageshow',resume);
window.addEventListener('resize',()=>{lastSky=-1;animateFor(420)});
for(const name of ['pointerdown','pointerup','keydown','wheel','input','click']){
  document.addEventListener(name,e=>{
    if(e.target===canvas||name==='keydown')animateFor(1080);
    else if(!profile)animateFor(220);
  },{passive:true,capture:true});
}
document.addEventListener('pointermove',e=>{if(e.buttons)animateFor(850)},{passive:true});

function init(){
  if(loaded)return;
  makeCards();
  try{
    const options={antialias:false,alpha:true,premultipliedAlpha:true,powerPreference:'low-power'};
    const gl=canvas.getContext('webgl2',options)||canvas.getContext('webgl',options);
    if(!gl)throw new Error('WebGL 不可用');
    tree=makeTree(canvas,cards,gl);
  }
  catch(err){
    console.warn('兼容绘制模式',err);
    let fallback=canvas.cloneNode();canvas.replaceWith(fallback);canvas=fallback;
    tree=window.makeSimpleTree(canvas,cards);
  }
  setTheme(selectedTheme);loaded=true;applyProfile(profile);
  for(const id of Object.keys(ranges))$(id).oninput();
  if(saved.photos?.some(Boolean)){
    lockPhotos(true);
    Promise.allSettled(saved.photos.map((url,i)=>url?putImage(url,i,true):null)).then(()=>{lockPhotos(false);insertAt=uploads.findIndex(x=>!x);if(insertAt<0)insertAt=0});
  }
  attachControl();
}
function begin(){
  opening=true;startTime=performance.now();skipAt=-1;rendered=false;
  panel();clean(false);releaseCamera();
  if(loaded){view(-1);tree.start();spreadTo(0)}
  $('intro').hidden=false;body.classList.add('opening');
  $('intro').style.opacity=1;
  intro=window.makeIntro($('sparkles'));
  intro.draw(0);wake();
}
function skip(){if(opening&&skipAt<0)skipAt=performance.now()}
$('skip').onclick=skip;$('intro').onclick=skip;
$('replay').onclick=()=>{audio.currentTime=0;begin()};
function frame(now){
  raf=0;
  if(document.hidden)return;
  if(now<due-1.8){planFrame(now);return}
  const policy=profiles[profile];
  const active=busyUntil>now;
  const fps=opening?24:active?policy.drag:policy.fps;
  const dt=clamp((now-prev)/1000,.001,.14);prev=now;
  const span=1000/(fps||20);
  due=(now-due>span*.86?now:due)+span;
  if(profile||opening)skyTime+=dt;
  if(lastSky<0||skyTime-lastSky>=.148){
    aurora.draw(skyTime);lastSky=skyTime;
  }
  if(opening){
    const time=max(0,(now-startTime)/1000);
    intro.draw(min(7.4,time));
    if(!loaded&&(time>.48||skipAt>=0))init();
    if(loaded&&!rendered&&(time>1.1||skipAt>=0)){tree.update(.01);rendered=true}
    const mix=skipAt<0?clamp((time-6.6)/.78):clamp((now-skipAt)/.43);
    if(mix>0&&loaded){
      tree.update(dt);
      $('scene').style.opacity=mix*mix*(3-2*mix);
      $('intro').style.opacity=1-mix*mix*(3-2*mix);
      if(mix>=1){
        opening=false;body.classList.remove('opening');$('intro').hidden=true;$('scene').style.removeProperty('opacity');measureCode();
        intro.dispose();intro=null;
      }
    }
  }else{
    tree.update(dt);
    scrollCode(dt,now);
  }
  if(opening||profile||now<busyUntil)planFrame(performance.now());
}
function attachControl(){
  const points=new Map(),aim=tree.aim;
  let down=null,drag=false,prior=null,lastZoom=1,dist=0,stay=null;
  const pair=()=>{const [a,b]=Array.from(points.values());return Math.hypot(a.x-b.x,a.y-b.y)};
  function current(e){return {x:e.clientX,y:e.clientY}}
  canvas.addEventListener('pointerdown',e=>{
    if(e.button>0)return;
    if(!$('config').hidden||!$('photos').hidden){panel();return}
    canvas.setPointerCapture(e.pointerId);
    const p=current(e);points.set(e.pointerId,p);clearTimeout(stay);aim.freeze=true;
    if(points.size===1){prior=down=p;drag=false}
    if(points.size===2){drag=true;lastZoom=aim.zoom;dist=max(4,pair())}
  });
  canvas.addEventListener('pointermove',e=>{
    const p=current(e);
    if(!points.has(e.pointerId)){
      if(e.pointerType==='mouse')canvas.style.cursor=chosen>=0||tree.hit(p.x,p.y)>=0?'pointer':'grab';
      return;
    }
    points.set(e.pointerId,p);
    if(!down)return;
    if(Math.hypot(p.x-down.x,p.y-down.y)>5)drag=true;
    if(points.size===2&&chosen<0)aim.zoom=clamp(lastZoom*pair()/dist,.63,2.18);
    if(points.size===1&&drag&&chosen<0){
      aim.spin+=(p.x-prior.x)*5.5/min(innerWidth,innerHeight);
      aim.angle=clamp(aim.angle+(p.y-prior.y)*3.5/innerHeight,.025,PI/2-.001);
      canvas.style.cursor='grabbing';
    }
    prior=p;
  });
  function release(e){
    if(!points.has(e.pointerId))return;
    points.delete(e.pointerId);
    if(points.size){prior=Array.from(points.values())[0];return}
    aim.freeze=false;canvas.style.cursor='grab';
    if(e.type==='pointerup'&&down){
      if(chosen>=0){
        if(abs(e.clientX-down.x)>55)view((chosen+(e.clientX>down.x?8:1))%9);
        else if(!drag)view(-1);
      }else if(!drag){
        const idx=tree.hit(e.clientX,e.clientY);
        if(idx>=0)view(idx);else spreadTo(1-tree.aim.spread);
      }else{
        aim.freeze=true;stay=setTimeout(()=>aim.freeze=false,1400);
      }
    }
    down=null;prior=null;
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,release);
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();if(chosen<0)aim.zoom=clamp(aim.zoom*Math.exp(-clamp(e.deltaY,-170,170)*.0016),.63,2.18);
  },{passive:false});
}
document.addEventListener('keydown',e=>{
  if(e.target.closest('input,textarea')&&e.key!=='Escape')return;
  if(e.key==='Escape'){
    if(opening)skip();else if(chosen>=0)view(-1);else{panel();clean(false);document.activeElement?.blur()}
    return;
  }
  if(e.target.closest('button')&&[' ','Enter'].includes(e.key))return;
  if(opening){if([' ','Enter'].includes(e.key))skip();return}
  switch(e.key.toLowerCase()){
    case 'h':clean(!body.classList.contains('clean'));break;
    case 'm':$('music').click();break;
    case 'f':$('full').click();break;
    case ' ':e.preventDefault();if(!e.repeat){if(chosen>=0)view(-1);else spreadTo(1-tree.aim.spread)}break;
    case 'arrowleft':if(chosen>=0)$('prev').click();else tree.aim.spin-=.36;break;
    case 'arrowright':if(chosen>=0)$('next').click();else tree.aim.spin+=.36;break;
    case 'arrowup':tree.aim.zoom=min(2.18,tree.aim.zoom*1.095);break;
    case 'arrowdown':tree.aim.zoom=max(.63,tree.aim.zoom/1.095);break;
    case '0':$('home').click();break;
  }
});
applyProfile(profile);begin();prev=performance.now();

