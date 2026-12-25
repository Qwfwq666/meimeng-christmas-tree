const codeMedia=matchMedia('(max-width:760px), (max-aspect-ratio: 1/1)');
const source=$('source'),track=$('codeTrack'),viewport=$('codeWindow');
let manualCode=saved.code??null,hold=!!saved.hold,codeY=0,codeHeight=0,sections=[],lastFile='',scrollUntil=0;
function measureCode(){
  const lines=[...track.children];
  const n=lines.length/2;
  if(!track.offsetHeight)return;
  codeHeight=lines[n].offsetTop-lines[0].offsetTop;
  sections=lines.slice(0,n).map(c=>[c.offsetTop,c.dataset.file]);
  if(!codeMedia.matches)source.style.setProperty('--code-top',Math.max(0,document.querySelector('header').getBoundingClientRect().bottom+innerHeight*.052)+'px');
}
function openCode(){
  const open=manualCode??!codeMedia.matches;
  source.classList.toggle('collapsed',!open);
  $('codeToggle').setAttribute('aria-expanded',String(open));
  $('codeToggle').title=open?'收起代码':'展开代码';
  if(open)measureCode();
}
function pauseCode(b){
  hold=b;pressed('holdCode',b);
  $('holdCode').title=b?'继续滚动':'暂停滚动';
  $('holdCode').setAttribute('aria-label',$('holdCode').title);
  $('holdCode').querySelector('path').setAttribute('d',b?'M6 4 20 12 6 20z':'M6 4h4v16H6zM14 4h4v16h-4z');
}
function paintCode(move=0){
  if(!codeHeight)return;
  codeY=((codeY+move)%codeHeight+codeHeight)%codeHeight;
  track.style.transform='translate3d(0,'+(-Math.floor(codeY))+'px,0)';
  let file=sections[0][1];
  for(const [start,label] of sections)if(start<=codeY+16)file=label;
  if(file!==lastFile){$('moduleName').textContent=file;lastFile=file}
}
function scrollCode(dt,now){
  if(!profile||hold||scrollUntil>now||chosen>=0||!$('photos').hidden||source.classList.contains('collapsed')||body.classList.contains('clean'))return;
  paintCode(12*dt);
}
for(const child of [...track.children]){
  const copy=child.cloneNode(true);
  copy.setAttribute('aria-hidden','true');track.appendChild(copy);
}
viewport.onclick=e=>{
  if(!codeMedia.matches&&tree&&!window.getSelection().toString()&&chosen<0){
    const hit=tree.hit(e.clientX,e.clientY);
    if(hit>=0)view(hit);
  }
};
pauseCode(hold);openCode();
$('codeToggle').onclick=()=>{manualCode=source.classList.contains('collapsed');openCode()};
$('holdCode').onclick=()=>{scrollUntil=0;pauseCode(!hold)};
function scrubCode(d){scrollUntil=performance.now()+4500;paintCode(d)}
viewport.onwheel=e=>{e.preventDefault();scrubCode(e.deltaY*(e.deltaMode===1?16:1)*.55)};
let fingerY;
viewport.ontouchstart=e=>{fingerY=e.touches[0].clientY};
viewport.ontouchmove=e=>{e.preventDefault();scrubCode(fingerY-e.touches[0].clientY);fingerY=e.touches[0].clientY};
viewport.onkeydown=e=>{
  if(!['ArrowDown','ArrowUp',' '].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  if(e.key===' ')$('holdCode').click();else scrubCode(e.key==='ArrowDown'?35:-35);
};
codeMedia.addEventListener('change',()=>{manualCode=null;openCode()});
new ResizeObserver(measureCode).observe(document.querySelector('header'));
window.addEventListener('resize',()=>{measureCode();paintCode()});
document.fonts.ready.then(measureCode);

