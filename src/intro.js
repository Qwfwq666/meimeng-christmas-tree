/* The prologue runs entirely on the supplied clock, including on replay. */
window.makeIntro = function makeIntro(canvas) {
  'use strict';
  const ctx = canvas.getContext('2d', {alpha:true});
  const {sin,cos,pow,PI,min,max,sqrt} = Math, tau = PI*2;
  let seed = 403734;
  function random() {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const normal = () => random()+random()+random()-1.5;
  const clamp = v => min(1,max(0,v));
  function smooth(v) {
    v=clamp(v);
    return v*v*(3-2*v);
  }
  function buffer(w,h) {
    const c = document.createElement('canvas');
    c.width=w;
    c.height=h;
    return c;
  }
  function mist(g,x,y,rx,ry,rgb,stops,rotation=0) {
    g.save();
    g.translate(x,y);
    g.rotate(rotation);
    g.scale(rx,ry);
    const color=g.createRadialGradient(0,0,0,0,0,1);
    for(const [distance,opacity] of stops)
      color.addColorStop(distance,'rgba('+rgb+','+opacity+')');
    g.fillStyle=color;
    g.fillRect(-1,-1,2,2);
    g.restore();
  }
  function light(rgb) {
    const c=buffer(40,40), g=c.getContext('2d');
    mist(g,20,20,20,20,rgb,[[0,1],[.14,.99],[.22,.8],[.33,.26],[.5,.072],[.77,.019],[1,0]]);
    return c;
  }
  const lights = ['255,240,202','255,220,151','255,252,233'].map(light);
  const flare=buffer(288,288);
  {
    const g=flare.getContext('2d');
    mist(g,144,144,144,144,'255,189,85',[[0,1],[.12,.56],[.24,.31],[.45,.11],[.69,.03],[1,0]]);
    g.globalCompositeOperation='lighter';
    for(let i=0;i<4;i++) {
      const length=i%2===0 ? 67 : 36;
      mist(g,144,144,length,i%2===0 ? 6 : 4,'255,222,150',
        [[0,1],[.36,.85],[.68,.24],[1,0]],PI*i/4);
    }
    mist(g,144,144,29,29,'255,246,215',[[0,1],[.46,1],[.65,.28],[1,0]]);
  }
  const sky=Array.from({length:280},()=>({
    x:random(), y:random(), size:1.6+random()*3.5,
    a:random()*tau, speed:random()*1.6+.2, k:random()*.32+.04
  }));
  // Specks travel inward along different orbits before finding the cone.
  const dust=Array.from({length:8900},()=>{
    const u=pow(random(),.695), a=random()*tau;
    const size=1.78+3*pow(random(),1.75)+random()*.8;
    const r=(1.7+u*152)*(.99+normal()*.096+.044*sin(u*62+sin(a*3.7)*1.35))*sqrt(.28+.72*random());
    return {
      u,a,r,size,seed:random()*tau,drift:random()*tau,
      brightness:.52+.66*random(), speed:2.5+5.5*random(),
      dy:normal()*4.8, spray:40+random()*208,
      start:random()*1.2, late:random()*.65, scatter:normal()*149
    };
  });
  const glints=Array.from({length:390},()=>({
    depth:random(), seed:random()*tau, speed:2+random()*4, size:1.7+3.2*random(), offset:normal()*2
  }));
  const floor=Array.from({length:600},()=>({
    a:random()*tau,r:sqrt(random()),size:1+random()*4,
    k:random()*.24+.04, drift:random()*tau
  }));
  // Accumulate radiance in one pass. This keeps tiny moving lights smooth
  // at fractional positions without thousands of separate canvas draws.
  const dustCanvas=buffer(1,1), surface=dustCanvas.getContext('2d',{alpha:true});
  let field, pixels, words, unit, nx, ny;
  const colors=new Uint32Array(1536), kernel=new Float32Array(256);
  for(let i=0;i<colors.length;i++){
    const lum=278*(1-Math.exp(-i/233));
    const a=min(255,lum*1.24)|0;
    const r=255,g=237,b=min(255,145+lum*.221)|0;
    colors[i]=(a<<24)+(b<<16)+(g<<8)+r;
  }
  for(let i=0;i<256;i++)
    kernel[i]=341*Math.exp(-i/14)+21*Math.exp(-i/68);
  function splat(x,y,r,alpha) {
    x=x*unit+nx*.5;
    y=(y-285)*unit+ny*.5;
    r*=unit;
    const l=(x-r)|0, right=(x+r)|0, top=(y-r)|0, bottom=(y+r)|0;
    if(l<0 || right>=nx || top<0 || bottom>=ny) return;
    const inv=255/(r*r);
    for(let j=top;j<=bottom;j++) {
      const yy=j+.5-y, delta=yy*yy;
      let pos=j*nx+l;
      for(let i=l;i<=right;i++,pos++){
        const xx=i+.5-x, ix=(inv*(xx*xx+delta))|0;
        if(ix<256) field[pos]+=alpha*kernel[ix];
      }
    }
  }
  let bg=buffer(1,1), width=0, height=0, ratio=0, scale=1;
  function resize() {
    const w=max(1,canvas.clientWidth), h=max(1,canvas.clientHeight);
    const dpr=min(window.devicePixelRatio||1,1.5,sqrt(1330000/(w*h)));
    if(w===width && h===height && dpr===ratio) return;
    width=w; height=h; ratio=dpr;
    const W=canvas.width=bg.width=Math.round(w*dpr);
    const H=canvas.height=bg.height=Math.round(h*dpr);
    scale=min(H/608,W/388);
    unit=min(1.53,max(1.1,scale));
    nx=dustCanvas.width=Math.round(unit*754);
    ny=dustCanvas.height=Math.round(unit*550);
    field=new Float32Array(nx*ny);
    pixels=surface.createImageData(nx,ny);
    words=new Uint32Array(pixels.data.buffer);
    const g=bg.getContext('2d');
    g.setTransform(W/1184,0,0,H/608,0,0);
    g.fillStyle='#02071642';
    g.fillRect(0,0,1184,608);
    mist(g,600,276,316,265,'64,48,27',[[0,.46],[.63,.22],[1,0]]);
    g.setTransform(scale,0,0,scale,W/2,H*.5-304*scale);
    mist(g,0,472,295,60,'104,74,24',[[0,.84],[.25,.51],[.49,.21],[.72,.06],[1,0]]);
    mist(g,0,474,115,19,'240,173,73',[[0,.13],[.37,.074],[1,0]]);
  }
  function shine(x,y,r,strength) {
    ctx.globalAlpha=clamp(strength);
    ctx.drawImage(flare,x-r,y-r,2*r,2*r);
  }
  function ribbon(t,tip,show) {
    const phase=4.233*tau;
    const offset=.797*phase + (t-4)*.141;
    ctx.lineCap='round';
    let px,py,x,y;
    for(let i=0;i<=520;i++) {
      const u=1.034-(1.034-tip)*i/520;
      const angle=offset-u*phase, z=sin(angle), r=u*159+3;
      x=r*cos(angle);
      y=104+359*u-0.128*z*r;
      if(i!==0) {
        const a=show*(.03+.97*smooth(.58+z*.64))*smooth((1.034-u)*19);
        ctx.beginPath();
        ctx.moveTo(px,py);ctx.lineTo(x,y);
        ctx.strokeStyle='#ffcb69';
        ctx.lineWidth=5;
        ctx.globalAlpha=a*.064;
        ctx.stroke();
        ctx.strokeStyle='#fff0bc';
        ctx.lineWidth=1.08+.36*z+.12*sin(i*.21+t*1.8);
        ctx.globalAlpha=a*.59;
        ctx.stroke();
      }
      px=x; py=y;
    }
    for(const p of glints) {
      const u=p.depth;
      if(u<tip) continue;
      const angle=offset-u*phase, z=sin(angle), r=u*159+3;
      const xx=r*cos(angle)+p.offset, yy=104+359*u-0.128*z*r+.52*p.offset;
      const k=smooth(.63+z*.8)*(.47+.45*sin(t*p.speed+p.seed));
      ctx.globalAlpha=k*show;
      const d=p.size*.82;
      ctx.drawImage(lights[0],xx-d,yy-d,2*d,2*d);
      if(k>.89 && p.size>4.42) shine(xx,yy,11,show*(k-.89)*8.5);
    }
    shine(x,y,38,show*(1-smooth((t-3.6)*6)));
  }
  function draw(t) {
    resize();
    const W=canvas.width,H=canvas.height;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=1;
    ctx.clearRect(0,0,W,H);
    ctx.drawImage(bg,0,0);
    ctx.globalCompositeOperation='lighter';
    ctx.setTransform(scale,0,0,scale,W/2,H*.5-304*scale);
    for(const p of sky) {
      const x=(p.x-.5)*W/scale + 6*sin(t*.36+p.a);
      const y=((p.y+.004*t*p.speed)%1-.5)*H/scale + 304;
      const r=p.size;
      ctx.globalAlpha=p.k*(.51+.47*sin(t*p.speed+p.a));
      ctx.drawImage(lights[2],x-r,y-r,r*2,r*2);
    }
    const glow=smooth((t-1.3)*.5);
    for(const p of floor) {
      const a=p.a+t*.125;
      const x=cos(a)*p.r*153,y=463+sin(a)*p.r*23;
      const r=p.size;
      ctx.globalAlpha=(.22+.78*glow)*p.k*(.58+.42*sin(p.drift+t*3));
      ctx.drawImage(lights[1],x-r,y-r,r*2,r*2);
    }
    const tip=1-clamp((t-2.14)/1.58);
    const fade=smooth((t-1.96)/1.39);
    const turn=t*.173;
    field.fill(0);
    for(const p of dust) {
      const birth=smooth((t-1.39-p.start)*1.56);
      if(!birth && p.late>.04) continue;
      const loosen=1-smooth((t-1.79-p.late-.37*(1-p.u))*.94);
      const a=p.a+turn+loosen*(p.drift*.5+1.1);
      const z=sin(a);
      const dist=p.r + loosen*p.spray*(.48+loosen*.27);
      const x=cos(a)*dist+sin(t*.86+p.drift)*1.45;
      const y=104+p.u*359-p.r*z*.109+p.dy+sin(t*1.31+p.seed)*1.45
        +loosen*((.525-p.u)*223+p.scatter);
      const bright=.62+.31*sin(t*p.speed+p.seed)+.15*sin(t*2.22+p.drift);
      const lit=smooth((p.u-tip+.245)*3.65)*fade;
      const k=p.brightness*bright*(.723+.28*z)*(.66+.5*p.u);
      const alpha=k*((.58+lit*.82)*birth*(1-loosen*.7)+.11*(1-birth));
      if(alpha<.009) continue;
      const size=p.size*(.83+.2*bright+.088*z);
      splat(x,y,size,alpha);
      if(alpha>1.21 && p.size>4.8) shine(x,y,11,(alpha-1.21)*.82);
    }
    for(let i=0;i<field.length;i++)
      words[i]=colors[min(1535,field[i]|0)];
    surface.putImageData(pixels,0,0);
    ctx.globalAlpha=1;
    ctx.drawImage(dustCanvas,-nx/(2*unit),285-ny/(2*unit),nx/unit,ny/unit);
    if(t>2.14) ribbon(t,tip,smooth((t-2.14)*2.8));
    const star=smooth((t-3.59)*1.84);
    if(star>0) {
      const flicker=1+.04*sin(t*7)+.022*cos(t*12);
      shine(0,89,46*flicker,star);
      shine(0,89,26*flicker,star*.68);
      shine(0,89,96,star*.12);
    }
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
    ctx.setTransform(1,0,0,1,0,0);
  }
  return {draw,dispose(){
    width=height=0;
    bg.width=bg.height=1;
    dustCanvas.width=dustCanvas.height=1;
    field=pixels=words=null;
    canvas.width=canvas.height=1;
  }};
};
