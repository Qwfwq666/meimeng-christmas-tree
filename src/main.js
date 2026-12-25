const $=id=>document.getElementById(id),all=q=>Array.from(document.querySelectorAll(q));
const body=document.body,original=document.documentElement.cloneNode(true);
const saved=JSON.parse($('saved').textContent);
const icons={
  scatter:'M9 4h-5v5 M4 4l6 6 M15 4h5v5m0-5l-6 6 M9 20H4v-5m0 5 6-6 M15 20h5v-5m0 5-6-6',
  gather:'M4 4l6 6m-5 0h5V5 M20 4l-6 6m0-5v5h5 M4 20l6-6m-5 0h5v5 M20 20l-6-6m0 5v-5h5',
  image:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M3 16l5-5 4 4 3-3 6 6 M16 6.8a1.4 1.4 0 1 1-.01 0',
  music:'M8 17V5l12-2v12M8 8l12-2M8 17a3.5 2.8 0 1 1-7 1.6 3.5 2.8 0 1 1 7-1.6M20 15a3.5 2.8 0 1 1-7 1.6 3.5 2.8 0 1 1 7-1.6',
  replay:'M3 4v6h6 M3.3 9.8A9 9 0 1 1 4 16',
  x:'M5 5l14 14M19 5 5 19',next:'M5 5l10 7-10 7zM19 5v14',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
  eye:'M2 12C6 3 18 3 22 12 18 21 6 21 2 12z M15.2 12a3.2 3.2 0 1 0-6.4 0 3.2 3.2 0 1 0 6.4 0',
  sliders:'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9 M10 6a2 2 0 1 0-4 0 2 2 0 0 0 4 0M18 12a2 2 0 1 0-4 0 2 2 0 0 0 4 0M12 18a2 2 0 1 0-4 0 2 2 0 0 0 4 0',
  full:'M3 9V4h5 M16 4h5v5 M21 15v5h-5 M8 20H3v-5',
  small:'M3 9h5V4 M16 4v5h5 M21 15h-5v5 M8 20v-5H3',
  hand:'M6.5 13V5.5a1.5 1.5 0 0 1 3 0V11 3.5a1.5 1.5 0 0 1 3 0V11 4.5a1.5 1.5 0 0 1 3 0V11 7a1.5 1.5 0 0 1 3 0v7a7.3 7.3 0 0 1-13.2 4.2l-3.2-5.1a1.65 1.65 0 0 1 2.6-2z',
  home:'M3 6h18v12H3z M12 3v6m0 6v6M1 12h5m12 0h5',
  upload:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
  save:'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5'
};
function icon(button,name){button.querySelector('svg')?.remove();button.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[name]+'"/></svg>')}
all('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
let toastTimer;
function say(s,ms=2800){clearTimeout(toastTimer);$('toast').textContent=s;$('toast').classList.add('on');toastTimer=setTimeout(()=>$('toast').classList.remove('on'),ms)}
const pressed=(id,val)=>$(id).setAttribute('aria-pressed',String(!!val));
const colorsets=[
  ['#ffca63','#fff2bc','#ac162b','#0d523d'],
  ['#74caff','#edfcff','#4544af','#14737c'],
  ['#ff8596','#ffe2c7','#b4294f','#825182']
];
let selectedTheme=saved.theme||0,chosen=-1,previousSpread=0,loaded=false,tree=null;
let cards=[],uploads=Array(9).fill(null),insertAt=0;
const audio=$('audio'); let canvas=$('tree');
const isTouch=matchMedia('(pointer: coarse)').matches;
if(isTouch){$('rotateHint').textContent='滑动旋转';$('zoomHint').textContent='双指缩放'}
const ranges={brightness:x=>tree.lighting(x),snow:x=>tree.snow(x),speed:x=>tree.aim.speed=x,volume:x=>audio.volume=x};
function setTheme(i){
  selectedTheme=i;tree?.theme(colorsets[i]);
  all('[data-theme]').forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)));
}
all('[data-theme]').forEach((el,i)=>el.onclick=()=>setTheme(i));
for(const id of Object.keys(ranges)){
  let el=$(id);if(saved[id]!=null)el.value=saved[id];
  else if(id==='speed'&&matchMedia('(prefers-reduced-motion: reduce)').matches)el.value=0;
  el.oninput=()=>{el.previousElementSibling.querySelector('output').textContent=el.value+'%';if(tree||id==='volume')ranges[id](el.value/100)};
  el.oninput();
}
if(saved.message!=null)$('greeting').value=saved.message;
$('greeting').oninput=()=>$('prologue').textContent=$('message').textContent=$('greeting').value.trim();
$('greeting').oninput();
function updateSound(){
  pressed('music',!audio.paused);
  $('music').title=audio.paused?'播放音乐':'暂停音乐';
  $('music').setAttribute('aria-label',$('music').title);
}
audio.onplay=audio.onpause=updateSound;
$('music').onclick=async()=>{
  if(!audio.paused){audio.pause();return}
  if(!audio.volume){$('volume').value=45;$('volume').oninput()}
  try{await audio.play()}catch(e){if(e.name!=='AbortError')say('音乐未能播放，请再次点击。');updateSound()}
};
function panel(id){
  for(const [trigger,p] of [['album','photos'],['settings','config']]){
    const open=id===p&&$(p).hidden;
    $(p).hidden=!open;$(trigger).setAttribute('aria-expanded',String(open));
  }
}
$('album').onclick=()=>panel('photos');$('settings').onclick=()=>panel('config');
all('[data-close]').forEach(b=>b.onclick=()=>panel());
function clean(on){panel();body.classList.toggle('clean',on);$('show').hidden=!on}
$('hide').onclick=()=>clean(true);$('show').onclick=()=>clean(false);
if(!document.fullscreenEnabled)$('full').hidden=true;
$('full').onclick=async()=>{try{
  if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();
}catch(e){say('此浏览器暂时无法全屏。')}};
document.onfullscreenchange=()=>{let f=!!document.fullscreenElement;icon($('full'),f?'small':'full');$('full').title=f?'退出全屏':'全屏';$('full').setAttribute('aria-label',$('full').title)};

function spreadTo(k){
  if(!tree)return;
  tree.aim.spread=k;animateFor(1850);
  icon($('scatter'),k?'gather':'scatter');$('scatter').querySelector('span').textContent=k?'聚拢':'散开';
}
function view(index){
  if(!tree)return;
  if(chosen<0&&index>=0){previousSpread=tree.aim.spread;panel();spreadTo(1)}
  if(index<0&&chosen>=0)spreadTo(previousSpread);
  chosen=index;tree.choose(index);animateFor(1800);$('viewer').hidden=index<0;
  body.classList.toggle('looking',index>=0);
  $('num').textContent=String(index+1).padStart(2,'0')+' / 09';
}
$('next').onclick=()=>view((chosen+1)%9);$('prev').onclick=()=>view((chosen+8)%9);
$('dismiss').onclick=()=>view(-1);$('scatter').onclick=()=>spreadTo(1-tree.aim.spread);
$('home').onclick=()=>{view(-1);tree.reset();spreadTo(0);panel()};
function install(i,c){
  cards[i]=c;
  const tile=$('tiles').children[i];tile.replaceChildren(c);
  if(loaded)tree.setPhoto(i,c);
}
function makeCards(){
  for(let i=0;i<9;i++){
    const tile=document.createElement('button');tile.title='查看相框 '+(i+1);tile.setAttribute('aria-label',tile.title);
    tile.onclick=()=>view(i);$('tiles').append(tile);
    const c=document.createElement('canvas');c.width=c.height=704;
    window.drawGreeting(c,i);install(i,c);
  }
}
async function putImage(url,i,remote=false){
  const img=new Image();img.src=url;await img.decode();
  const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d',{alpha:false});
  g.fillStyle='#100f18';g.fillRect(0,0,1024,1024);
  const w=img.naturalWidth,h=img.naturalHeight,m=1024/Math.max(w,h),ratio=1024/Math.min(w,h);
  if(!remote){
    g.save();g.globalAlpha=.48;g.filter='blur(30px)';g.drawImage(img,(1024-w*ratio)/2,(1024-h*ratio)/2,w*ratio,h*ratio);g.restore();
    g.drawImage(img,(1024-w*m)/2,(1024-h*m)/2,w*m,h*m);
    g.strokeStyle='#e8ca85';g.lineWidth=3;g.strokeRect(11,11,1002,1002);
  }else g.drawImage(img,0,0,1024,1024);
  uploads[i]=remote?url:c.toDataURL('image/jpeg',.91);
  install(i,c);animateFor(120);
}
function lockPhotos(locked){for(const id of ['add','defaults','export'])$(id).disabled=locked}
$('add').onclick=()=>$('files').click();
$('files').onchange=async e=>{
  const files=Array.from(e.target.files||[]);if(!files.length)return;
  e.target.value='';let added=0;lockPhotos(true);
  try{
    if(files.length>1)insertAt=0;
    for(const f of files.slice(0,9)){
      if(!/^image\/(jpeg|png|avif|webp)$/.test(f.type))continue;
      const path=URL.createObjectURL(f);
      try{await putImage(path,insertAt);insertAt=(insertAt+1)%9;added++}catch{}finally{URL.revokeObjectURL(path)}
    }
  }finally{lockPhotos(false)}
  say(added?'已挂上 '+added+' 张照片'+(files.length>added?'，其余图片未导入。':'。'):'请选择有效的 JPG、PNG、WebP 或 AVIF 图片。');
};
$('defaults').onclick=()=>{
  uploads.forEach((s,i)=>{if(s){const c=document.createElement('canvas');c.width=c.height=704;window.drawGreeting(c,i);install(i,c)}});
  uploads.fill(null);insertAt=0;say('已恢复默认贺卡');
};
$('export').onclick=()=>{
  const config={theme:selectedTheme,photos:uploads,message:$('greeting').value,profile,code:manualCode,hold:hold};
  for(let key of Object.keys(ranges))config[key]=$(key).value;
  original.querySelector('#saved').textContent=JSON.stringify(config).replace(/</g,'\\u003c');
  const blob=new Blob(['<!DOCTYPE html>\n',original.outerHTML],{type:'text/html;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='美萌圣诞树.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),40000);
  say('已生成网页，请在浏览器的下载记录中查看。');
};

