// Northern sky. Only the two precomputed upper curtains move.
window.makeAurora = function makeAurora(canvas) {
  'use strict';
  const ctx=canvas.getContext('2d',{alpha:false});
  const {sin,cos,exp,pow,min,max,floor,ceil,abs,round,sqrt}=Math;
  const sat=v=>min(1,max(0,v)),blend=(a,b,t)=>a+(b-a)*t;
  const ease=t=>t*t*(3-2*t);
  const gauss=t=>exp(-t*t);
  let seed=2543419;
  function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  const table=Float32Array.from({length:4096},()=>rand()*2-1);
  function noise(x){
    const i=floor(x);
    return blend(table[i&4095],table[(i+1)&4095],ease(x-i));
  }
  function layer(w,h,alpha=false){
    const c=document.createElement('canvas');c.width=max(2,round(w));c.height=max(2,round(h));
    return c.getContext('2d',{alpha});
  }
  function stops(g,colors){for(const [pos,color] of colors)g.addColorStop(pos,color);return g}
  function wash(x,y,rx,ry,start,end){
    ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,start);g.addColorStop(1,end);
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  let sky,veil,curtain,sourceW=0,sourceH=0,pixelRatio=0;
  let w=0,h=0,top=0,ratio=0,grain=0;
  function paintStars(){
    const glow=layer(24,24,true);
    glow.fillStyle=stops(glow.createRadialGradient(12,12,0,12,12,12),
      [[0,'#ffffff'],[.105,'#e6fcffcd'],[.21,'#8fbfff48'],[.42,'#79a1ff14'],[1,'#92c2ff00']]);
    glow.fillRect(0,0,24,24);
    const n=round(w*h/1330);
    for(let i=0;i<n;i++){
      const x=rand()*w,y=rand()*.58*h,s=rand();
      ctx.globalAlpha=(1-.98*ease(sat(y/h*3-0.55)))*(.15+.55*rand());
      if(s>.95){
        const r=(2+6*rand())*max(.84,grain);ctx.drawImage(glow.canvas,x-r,y-r,r*2,r*2);
      }else{
        ctx.fillStyle=i%4?'#b6d8ed':'#fff7d7';const a=(.55+.93*s*s)*grain;
        ctx.fillRect(x,y,a,a);
      }
    }
    ctx.globalAlpha=1;
  }
  // Wind-swept ridges, their snow faces and the haze between ranges.
  function paintRidge(knots,bias,color,ice,relief){
    const edge=new Float32Array(w),seg=knots.length-1;
    let j=0;
    for(let x=0;x<w;x++){
      const t=x/w;
      while(j<seg-1&&knots[j+1][0]<t)j++;
      const [xa,ya]=knots[j],[xb,yb]=knots[j+1];
      const u=t*max(1,ratio/1.5);
      let y=blend(ya,yb,(t-xa)/(xb-xa));
      y+=relief*(noise(22*u+bias)*.007+noise(68*u+bias)*.0038+noise(154*u+bias)*.0028+noise(360*u+bias)*.0015+noise(850*u+bias)*.0008);
      edge[x]=y*h;
    }
    ctx.beginPath();ctx.moveTo(0,.634*h);
    for(let x=0;x<w;x++)ctx.lineTo(x,edge[x]);
    ctx.lineTo(w,.634*h);ctx.closePath();ctx.fillStyle=color;ctx.fill();
    ctx.save();ctx.clip();
    const unit=h*.023,reach=h*.042;
    for(let x=0;x<w;x++){
      const sl=(edge[min(w-1,x+6)]-edge[max(0,x-6)])/10;
      const slope=sat(.42+sl*.9+noise(x*.027+bias)*.23);
      const delta=unit*max(.04,(.73+noise(x*.074)*.41+noise(x*.27)*.2+rand()*.19)*slope);
      const offset=delta*(.5+noise(x*.012+bias));
      ctx.globalAlpha=.11+slope*.45;ctx.fillStyle=ice;
      ctx.beginPath();ctx.moveTo(x,edge[x]);ctx.lineTo(x+1.7,edge[x]);ctx.lineTo(x+offset+1,edge[x]+delta);
      ctx.lineTo(x+offset*.4,edge[x]+delta*.54);ctx.closePath();ctx.fill();
      if(x%3===1&&sl>.1){
        const wind=sin(x*.081)*.24+noise(x*.013+bias)*.58;
        ctx.globalAlpha=.10+rand()*.14;ctx.beginPath();ctx.moveTo(x,edge[x]);
        ctx.lineTo(x+reach*.12,edge[x]+delta*.2);
        ctx.lineTo(x+reach*(.24+rand()*.53+wind),edge[x]+reach*(.45+.75*rand()));ctx.closePath();ctx.fill();
      }
    }
    ctx.restore();
  }
  function landscape(){
    ctx.fillStyle=stops(ctx.createLinearGradient(0,0,0,h),[
      [0,'#04091b'],[.21,'#08162c'],[.42,'#10273c'],[.585,'#224056'],
      [.63,'#152438'],[.8,'#0b142b'],[1,'#040918']]);
    ctx.fillRect(0,0,w,h);
    wash(.48*w,.46*h,.62*w,.43*h,'#20647897','#1a536200');
    wash(.87*w,.38*h,.34*w,.40*h,'#1f51684f','#1f516800');
    wash(.59*w,.54*h,.50*w,.20*h,'#7c9fbb2a','#7c9fbb00');
    paintStars();
    const far=[[0,.538],[.07,.567],[.168,.514],[.196,.537],[.217,.524],[.29,.565],[.37,.536],[.47,.57],[.55,.53],[.64,.562],[.722,.509],[.80,.547],[.854,.522],[.881,.54],[.934,.5],[1,.551]];
    const close=[[0,.503],[.024,.528],[.068,.55],[.12,.564],[.144,.557],[.18,.571],[.237,.551],[.254,.556],[.287,.533],[.313,.54],[.347,.566],[.399,.552],[.5,.581],[.597,.557],[.647,.53],[.694,.558],[.729,.549],[.782,.562],[.825,.534],[.85,.54],[.882,.512],[.914,.541],[.958,.564],[1,.516]];
    paintRidge(far,478,'#243953','#88baca',1);
    wash(.48*w,h*.586,w*.86,h*.08,'#5494a675','#37597700');
    paintRidge(close,62,'#13243d','#6a97ac',1.16);
    wash(.5*w,h*.596,w*.65,h*.065,'#6d9ab957','#54668700');
    paintRidge([[0,.564],[.035,.563],[.084,.582],[.152,.596],[.24,.571],[.352,.595],[.46,.574],[.63,.565],[.745,.597],[.812,.578],[.908,.589],[.96,.557],[1,.566]],
      813,'#0c1a30','#41728d',.49);
    // Frosted reflections on the ice, painted once, underneath the tree.
    const shore=.605*h;
    ctx.fillStyle=stops(ctx.createLinearGradient(0,shore,0,h),[[0,'#152b44'],[.14,'#122540'],[.41,'#0c1932'],[1,'#04091a']]);
    ctx.fillRect(0,shore,w,h-shore);
    wash(.49*w,h*.69,w*.48,h*.34,'#35728569','#0b283500');
    wash(.76*w,h*.704,w*.19,h*.24,'#207c842f','#1e657800');
    wash(.31*w,h*.70,w*.17,h*.23,'#538cb125','#44789600');
    for(let i=0;i<1950;i++){
      const z=rand(),x=rand()*w,y=shore+z*z*.258*h;
      const rw=(.001+rand()*.095)*w*(1+z*.64);
      ctx.globalAlpha=(1-z*.84)*rand()*.077;
      ctx.fillStyle=i%2?'#abc9d5':'#05111f';
      ctx.fillRect(x-rw*.5,y,rw,(.0005+z*.0016)*h);
    }
    ctx.globalAlpha=1;
    wash(.51*w,.603*h,.65*w,.049*h,'#7799b57f','#7799b500');
    for(let i=0;i<48;i++){
      const x=rand()*w,y=(.595+rand()*.054)*h;
      wash(x,y,w*(.04+.16*rand()),h*(.004+rand()*.017),'#9ab3c51b','#597c8b00');
    }
    ctx.fillStyle=stops(ctx.createLinearGradient(0,0,w,0),[[0,'#02051370'],[.27,'#0205120f'],[.55,'#02051200'],[1,'#03061946']]);
    ctx.fillRect(0,0,w,h);
    const tex=layer(141,139,true),im=tex.createImageData(141,139);
    for(let i=0;i<im.data.length;i+=4){
      const white=rand()<.34?255:0;
      im.data[i]=im.data[i+1]=im.data[i+2]=white;im.data[i+3]=white?1+rand()*2:rand()*9;
    }
    tex.putImageData(im,0,0);ctx.fillStyle=ctx.createPattern(tex.canvas,'repeat');ctx.fillRect(0,0,w,h);
  }

  // Deposit light along a folded ribbon. Dense folds catch more light.
  function weave(front){
    const size=round(w*1.18),rows=round(h*.49),field=new Float32Array(size*rows);
    const lead=front?0:58,profile=new Float32Array(1025);
    for(let i=0;i<profile.length;i++){
      const q=i/800-.22;
      profile[i]=q>0? .46*gauss(q/.077)+.32*gauss(q/.235)+.22*gauss(q/.62) : gauss(q/.072);
    }
    const intercept=front?.282:.156;
    for(let i=-5;i<size*3+6;i++){
      const t=i/(3*size)*1.18-.09;
      const bend=front?(.019*sin(t*21+.5)+.008*sin(42*t-1.1)+.006*sin(34*t+.6)):(.018*sin(t*23+1.4)+.024*sin(t*13-.7));
      const arc=front?-.047*cos(13.1*t+.73)-.022*cos(7*t-2.8)+.017*sin(23*t-.33):-.041*cos(14.2*t+.4)+.016*cos(25*t-1.6)+.02*sin(7.25*t+.73);
      const anchor=intercept+arc+noise(t*23+lead)*.0048+noise(t*94+lead)*.0015;
      const col=(t+.09+bend)*w;
      if(col<1||col>=size-1)continue;
      const len=(front?.227:.196)*(1.+.34*noise(t*9+52)+.21*noise(t*37+lead)+.16*noise(t*140-8));
      const fib=.66+.26*noise(t*119+lead)+.29*noise(t*256-4)+.24*noise(t*443+lead)+.34*rand();
      const light=(.82+.34*noise(t*13+lead)+.19*noise(41*t+lead))*(.28+.33*gauss((t-.34)/.17)+.74*gauss((t-.77)/.26)+.17*gauss((t-.47)/.29));
      const energy=light*fib/(front?3.25:3);
      const from=max(0,floor(h*(anchor-len))),to=min(rows,ceil(h*(anchor+.22*len)));
      const scale=800/(len*h),pivot=anchor*h;
      const x=floor(col),a=(col-x)*energy,b=energy-a;
      for(let y=from,k=x*rows+y;y<to;y++,k++){
        const val=profile[(176+(pivot-y)*scale)|0];
        field[k]+=val*b;field[k+rows]+=val*a;
      }
    }
    const out=layer(size,rows),image=out.createImageData(size,rows),data=image.data;
    for(let x=0;x<size;x++){
      const u=x/size;
      const left=.39+.61*ease(sat((u-.09)/.31)),right=1-.77*ease(sat((u-.82)/.22));
      const lum=left*right;
      const s=ease(sat((u-.42)/.38));
      for(let y=0;y<rows;y++){
        const k=x*rows+y;
        const f=field[k];
        const q=(f*.58+(x>0?field[k-rows]:0)*.21+(x<size-1?field[k+rows]:0)*.21)*lum;
        const power=q/(.55+q),flame=sat((.34-y/h)*4);
        let i=(y*size+x)*4;
        if(front){
          data[i]=power*(46+28*flame);
          data[i+1]=power*(191-90*flame);
          data[i+2]=power*(137+21*flame);
        } else {
          data[i]=power*(62+59*s);data[i+1]=power*(144-68*s);
          data[i+2]=power*(194+13*s);
        }
        data[i+3]=255;
      }
    }
    out.putImageData(image,0,0);
    const small=layer(size/6,rows/6),soft=layer(size/33,rows/33);
    small.drawImage(out.canvas,0,0,small.canvas.width,small.canvas.height);
    soft.drawImage(small.canvas,0,0,soft.canvas.width,soft.canvas.height);
    out.globalCompositeOperation='lighter';
    out.globalAlpha=.39;out.drawImage(small.canvas,0,0,size,rows);
    out.globalAlpha=.52;out.drawImage(soft.canvas,0,0,size,rows);
    return out.canvas;
  }
  function resize(){
    sourceW=canvas.clientWidth||innerWidth;sourceH=canvas.clientHeight||innerHeight;
    pixelRatio=window.devicePixelRatio||1;
    const scale=min(pixelRatio,1.65,sqrt(1120000/(sourceW*sourceH)),1580/sourceW,1180/sourceH);
    w=canvas.width=round(sourceW*scale);h=canvas.height=round(sourceH*scale);
    ratio=w/h;grain=max(.85,min(h/780,w/1080));
    seed=984689;
    landscape();
    top=ceil(h*.528);sky=layer(w,top);sky.drawImage(canvas,0,0);
    veil=weave(false);curtain=weave(true);
  }
  function draw(time=0){
    if(!sky||sourceW!==(canvas.clientWidth||innerWidth)||sourceH!==(canvas.clientHeight||innerHeight)||pixelRatio!==(devicePixelRatio||1))resize();
    paintAurora(time);
  }
  function blueVeil(t) {
    const x=-.094+.036*sin(t*.85);
    const y=-.014+.012*cos(t*.7);
    const sx=1.18+.012*sin(t+.72);
    const sy=.49+.022*sin(t*.57);
    ctx.drawImage(veil,x*w,y*h,sx*w,sy*h);
  }
  function greenVeil(t) {
    const x=-.091+.027*cos(t);
    const y=-.018+.014*sin(t*.92);
    const sx=1.18+.014*sin(t+.3);
    const sy=.49+.025*cos(t*.65);
    ctx.drawImage(curtain,x*w,y*h,sx*w,sy*h);
  }
  function paintAurora(time) {
    ctx.drawImage(sky.canvas,0,0);
    ctx.globalCompositeOperation='lighter';
    const phase=time*.104;
    ctx.globalAlpha=.55+.10*sin(phase+.62);
    blueVeil(phase);
    ctx.globalAlpha=.68+.067*sin(phase*1.04+.24);
    greenVeil(phase);
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
  return {draw};
};

