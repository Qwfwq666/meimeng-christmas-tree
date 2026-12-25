// Perspective projection and software point lights for browsers without WebGL.
window.makeSimpleTree = function makeSimpleTree(canvas, photos) {
  'use strict';
  const ctx=canvas.getContext('2d',{alpha:false}),{PI,sin,cos,pow,min,max,sqrt,abs}=Math,TAU=PI*2;
  let seed=9021025;
  function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const range=(a,b)=>a+(b-a)*rnd(),clamp=(v,a=0,b=1)=>min(b,max(a,v));
  const ease=x=>x*x*(3-2*x),mix=(a,b,t)=>a+(b-a)*t;
  const make=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const aim={budget:1280000,angle:.245,zoom:1,speed:1,spin:0,spread:0,freeze:false};
  let width=0,height=0,ratio=0,mobile=false,tilt=.225,radius=21.5,spin=0,explosion=0,target=-1;
  let time=0,light=1,snowfall=.65,lens=1,cx=0,cy=0,sa=0,ca=1,ss=0,cs=1,palette;
  function buffer(w,h=w){const el=document.createElement('canvas');el.width=w;el.height=h;return el}
  function gradient(g,stops){stops.forEach(([t,c])=>g.addColorStop(t,c));return g}
  function polygon(g,color,...pts){
    g.fillStyle=color;g.beginPath();g.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
    g.closePath();g.fill();
  }
  function ellipse(g,x,y,w,h,fill){
    g.fillStyle=fill;g.beginPath();g.ellipse(x,y,w,h,0,0,TAU);g.fill();
  }
  function sprite(stops){
    const c=buffer(64),g=c.getContext('2d');
    g.fillStyle=gradient(g.createRadialGradient(32,32,0,32,32,32),stops);g.fillRect(0,0,64,64);
    return c;
  }
  const snowflake=sprite([[0,'#fff'],[.14,'#e6eaff'],[.32,'#c2d3fe73'],[.63,'#d4deff20'],[1,'#e6ecff00']]);
  const flakes=make(4200,()=>({x:range(-32,32),y:rnd()*30,z:range(-25,19.5),a:rnd()*TAU,speed:range(.33,1.09),size:pow(rnd(),3)}));
  const dots=[],tips=[],gifts=[];
  function point(t,a,r,size,heat,kind) {
    const f=range(-1,1),rr=range(5.2,9.1)*sqrt(1-f*f),angle=a+range(-1.1,1.1);
    dots.push({x:cos(a)*r,y:9.48-7.97*t,z:sin(a)*r,tx:cos(angle)*rr,ty:6.35+6.45*f+range(-.65,.65),tz:sin(angle)*rr,
      phase:TAU*rnd(),size,heat,kind});
  }
  for(let i=0;i<10;i++)for(let j=0;j<7+3*i;j++){
    const a=TAU*(j+rnd()*.35)/(7+3*i)+i*1.53,t=(i+range(.52,1.11))*.1,r=.075+3.4*pow(t,.92)*range(.89,1.03);
    tips.push([t,a,r]);
    for(let k=0;k<39;k++){
      const u=pow(rnd(),.61),q=range(-1,1),d=max(.035,(.24+u*.76)*r+range(-.10,.08)*sqrt(t));
      const b=a+q*(.18+.048/t)*(1.17-.80*u)+range(-.04,.04);
      const h=clamp(t-(1-u)*(.059+.13*t)+q*q*.021+range(-.034,.034),.003,1.055);
      const kind=rnd()<.26 ? 2 : rnd()<.60 ? 1 : 0;
      point(h,b,d,range(.52,1.27),range(.22,1),kind);
    }
  }
  for(let i=0;i<2400;i++){
    const u=pow(rnd(),.75);
    point(u,rnd()*TAU,(.065+3.32*pow(u,.94))*range(.5,1.05),range(.4,1.15),rnd(),rnd()<.2?2:1);
  }
  for(let i=0;i<730;i++)point(range(.83,1.12),rnd()*TAU,range(.65,4.25),range(.32,1.12),rnd(),3);
  const wire=make(520,i=>{
    const t=pow(i/520,.58),a=t*TAU*5.18+1.65,r=.13+3.63*pow(t,.95);
    return {x:r*cos(a),z:r*sin(a),y:9.45-7.30*t,a:rnd()*TAU,color:i%13===0?1:i%7===0?2:0};
  });
  for(let i=0;i<185;i++){
    let [t,a,r]=tips[~~(rnd()*tips.length)];
    if(i>=130){t=range(.98,1.081);a=rnd()*TAU;r=range(2.6,4.14)}else{a+=range(-.18,.18);r=max(1.02*r,3.28*t)}
    const f=a+range(-.5,.5),far=range(5.8,8.45),ball=rnd()<.6,c=rnd();
    gifts.push({
      x:cos(a)*r,y:max(9.48-t*7.96,1.08+.463*r+.119*sin(a*4)),z:sin(a)*r,tx:cos(f)*far,ty:max(.42,range(.4,11.2)*(t>1?.34:1)),tz:sin(f)*far,
      size:range(.11,.28)*(.68+t*.55),a,speed:range(.45,1.25),tw:rnd()*TAU,ball,
      color:ball?(c<.63?0:c<.88?2:1):(c<.48?2:c<.83?3:0),pos:{}
    });
  }
  function thumb(src){
    const c=buffer(108),g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,0,0,108,108);return c;
  }
  const album=photos.map((src,i)=>({src,small:thumb(src),i,a:TAU*i/photos.length-.14,y:[5.5,3.88,6.75,4.6,5.95,3.96,6.3,4.45,3.75][i]||4.5,k:0,pos:{}}));
  const ordered=album.slice(),glow=buffer(1),gc=glow.getContext('2d',{alpha:false});
  const colors=new Uint32Array(1536),falloff=new Float32Array(256);
  let unit=0,nx=0,ny=0,words,field,image,baubles,parcels,bulbs,sky;
  for(let i=0;i<256;i++)falloff[i]=275*Math.exp(-i/14)+30*Math.exp(-i/64);
  function theme(p) {
    palette=p.slice();
    const convert=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
    const main=convert(palette[0]),bright=convert(palette[1]);
    for(let i=0;i<colors.length;i++){
      const value=k=>clamp((i/255)*mix(main[k],bright[k],.26+.4*clamp(i/440)),0,255)|0;
      colors[i]=(255<<24)+(value(2)<<16)+(value(1)<<8)+value(0);
    }
    baubles=p.map(color=>{
      const c=buffer(64),g=c.getContext('2d');
      ellipse(g,32,32,31,31,color);
      ellipse(g,32,32,31,31,gradient(g.createRadialGradient(21,16,0,34,30,36),[
        [0,'#fff'],[.10,'#ffecccba'],[.34,'#fff5d816'],[.55,'#ffdfa033'],[.60,'#28181746'],[.85,'#210d08ae'],[1,'#ffe37baa']]));
      ellipse(g,16,20,4,5,'#fff9ea');ellipse(g,47,35,2,3,'#ffdfa3ec');
      return c;
    });
    parcels=p.map(color=>{
      const c=buffer(72),g=c.getContext('2d');
      g.fillStyle=color;g.fillRect(3,16,48,52);
      polygon(g,color,3,16,22,5,70,5,51,16);polygon(g,color,51,16,70,5,70,57,51,68);
      g.fillStyle='#efb562';g.fillRect(21,16,8,52);g.fillRect(3,38,48,6);
      polygon(g,'#ffdb82',21,16,40,5,48,5,29,16);polygon(g,'#e3a84e',51,38,70,27,70,33,51,44);
      polygon(g,'#fff2cb44',3,16,22,5,70,5,51,16);polygon(g,'#1f0c0b66',51,16,70,5,70,57,51,68);
      return c;
    });
    bulbs=[p[0],p[2],'#85ced3'].map(c=>sprite([[0,'#ffffff'],[.2,c],[.4,c+'62'],[.6,c+'27'],[1,c+'00']]));
    sky=null;
  }
  function pointLight(x,y,r,intensity) {
    x*=unit;y*=unit;r=clamp(r*unit,1.05,10);
    const l=max(0,(x-r)|0),m=min(nx-1,(x+r)|0),top=max(0,(y-r)|0),bottom=min(ny-1,(y+r)|0);
    const factor=255/(r*r);
    for(let j=top;j<=bottom;j++) {
      const yy=j+.5-y, delta=yy*yy;
      let index=j*nx+l;
      for(let i=l;i<=m;i++,index++){
        const xx=i+.5-x, ix=(factor*(xx*xx+delta))|0;
        if(ix<256) field[index]+=intensity*falloff[ix];
      }
    }
  }
  function resize(){
    const w=max(1,canvas.clientWidth),h=max(1,canvas.clientHeight);
    const dpr=min(window.devicePixelRatio||1,1.4,sqrt(min(aim.budget,1150000)/(w*h)));
    if(w===width&&h===height&&dpr===ratio)return;
    width=w;height=h;mobile=w/h<.86;ratio=dpr;
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    unit=min(ratio,sqrt(800000/(w*h)));
    nx=glow.width=Math.round(w*unit);ny=glow.height=Math.round(h*unit);
    field=new Float32Array(nx*ny);
    image=gc.createImageData(nx,ny);
    words=new Uint32Array(image.data.buffer);
    lens=h/(2*Math.tan(17.5*PI/180));cx=w*.5;cy=h*(mobile?.543:.5);sky=null;
  }
  function projectPoint(x,y,z,out={}) {
    y-=4.97;
    const d=radius-y*sa-z*ca,k=lens/max(.08,d);
    out.x=cx+x*k;out.y=cy+(z*sa-y*ca)*k;out.d=d;out.scale=k;
    return out;
  }
  function ground(){
    const sky=document.getElementById('aurora');
    if(sky)ctx.drawImage(sky,0,0,width,height);else{ctx.fillStyle='#061328';ctx.fillRect(0,0,width,height)}
    const light=projectPoint(0,0,2.65);
    const spread=light.scale;
    ctx.save();
    ctx.translate(light.x,light.y);
    ctx.scale(spread*2.15,spread*(1.04+sa*1.82));
    const shimmer=gradient(ctx.createRadialGradient(0,0,0,0,0,1),[
      [0,'#ffd7a326'],[.45,'#f5be7710'],[1,'#f3c58d00']]);
    ctx.fillStyle=shimmer;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
  function paintSnow(){
    ctx.globalCompositeOperation='lighter';
    const p={};
    for(let i=0;i<flakes.length*snowfall;i++){
      const f=flakes[i],y=((f.y-time*f.speed)%30+30)%30;
      projectPoint(f.x+sin(f.a+y*.42+time*.52)*.56,y,f.z,p);
      if(p.d<1.4||p.x<-24||p.x>width+24||p.y<-24||p.y>height+24)continue;
      const r=clamp((.024+.064*f.size)*p.scale,1.2,16);
      ctx.globalAlpha=clamp((.4+.64*f.size)*(.8+.2*sin(time*1.8+f.a))*clamp(y)*clamp((p.d-1.4)/4.6));
      ctx.drawImage(snowflake,p.x-r,p.y-r,2*r,2*r);
    }
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  }
  function paintDust(s) {
    const p={};
    field.fill(0);
    for(const d of dots){
      const u=ease(clamp(s/(.79+.21*d.heat))),q=.015+.27*u,w=u*(1-u)*1.37;
      const x=mix(d.x,d.tx,u)+sin(time*.67+d.phase)*q,z=mix(d.z,d.tz,u)+cos(time*.72+d.phase)*q;
      const front=z*cs-x*ss;
      const y=mix(d.y,d.ty,u)+w*(1.5+sin(d.phase))+sin(time*.92+d.x*2+d.phase)*(d.kind===3?.18:q);
      projectPoint(x*cs+z*ss,y,front,p);
      if(p.d<1||p.x<-18||p.y<-18||p.x>width+18||p.y>height+18)continue;
      const twinkle=.5+.5*sin(time*(1.6+d.heat*2)+d.phase+d.y*2);
      const flash=pow(max(0,cos(time*2.1+d.phase*2.8+d.z*4)),18);
      let intensity=(.26+.68*d.heat)*(.22+.75*twinkle+.58*flash),r=.047;
      if(d.kind===0){intensity*=.18;r=.066}
      if(d.kind>1){intensity=intensity*1.36+.3;r=.08+.045*flash}
      if(d.kind===3){intensity*=.6;r=.065}
      const shade=mix(.45+.55*clamp((front+3.8)/6.25),.86,u);
      pointLight(p.x,p.y,r*d.size*p.scale,light*intensity*shade*(1.02+.45*u));
    }
    for(let i=0;i<field.length;i++)words[i]=colors[min(1535,field[i]|0)];
    gc.putImageData(image,0,0);
    ctx.globalCompositeOperation='lighter';ctx.drawImage(glow,0,0,width,height);
    ctx.strokeStyle=palette[0];ctx.lineWidth=max(.6,height*.0011);ctx.globalAlpha=clamp(.75*light);ctx.beginPath();
    for(const b of wire){
      projectPoint(b.x*cs+b.z*ss,b.y,b.z*cs-b.x*ss,p);
      ctx.lineTo(p.x,p.y);
    }
    ctx.stroke();
    for(const b of wire){
      projectPoint(b.x*cs+b.z*ss,b.y,b.z*cs-b.x*ss,p);
      const r=p.scale*.105;ctx.globalAlpha=clamp((.77+.2*sin(time*2.1+b.a))*light);
      ctx.drawImage(bulbs[b.color],p.x-r,p.y-r,2*r,2*r);
    }
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  }
  function positionGifts(s){
    const k=ease(s);
    for(const g of gifts){
      const x=mix(g.x,g.tx,k),z=mix(g.z,g.tz,k),y=mix(g.y,g.ty,k)+sin(time*g.speed+g.a)*(.076+.23*s);
      g.front=z*cs-x*ss;
      projectPoint(x*cs+z*ss,y,g.front,g.pos);
    }
    gifts.sort((a,b)=>b.pos.d-a.pos.d);
  }
  function paintGifts(front){
    for(const g of gifts){
      if(front!==(g.front>0))continue;
      const p=g.pos,side=p.scale*g.size*(g.ball?1.04:1.21);
      if(p.d<1||p.x<-side||p.x>width+side||p.y<-side||p.y>height+side)continue;
      if(g.ball)ctx.drawImage(baubles[g.color],p.x-side/2,p.y-side/2,side,side);
      else{
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(.38*cos(g.tw+time*.52)+g.tw*explosion);
        ctx.drawImage(parcels[g.color],-side/2,-side/2,side,side);ctx.restore();
      }
    }
  }
  function topper(){
    const p=projectPoint(0,9.995,0),r=.516*p.scale;
    ctx.save();ctx.translate(p.x,p.y);
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha=clamp(light*.44);
    ctx.drawImage(bulbs[0],-2.6*r,-2.6*r,5.2*r,5.2*r);
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    ctx.rotate(sin(time*.9)*.043);
    ctx.scale(r*(.36+.64*abs(cos(.32*spin+.62*sin(time*.72)))),r*max(.3,ca));
    for(let i=0;i<10;i++){
      const a=i*PI/5,b=a+PI/5,ra=i%2?.45:1,rb=i%2?1:.45;
      polygon(ctx,['#ffed98','#e69928','#fff7c7','#f3b339','#ffdf70','#b97017','#ffc649','#df8e26','#fff6a8','#ffca53'][i],
        0,0,sin(a)*ra,-cos(a)*ra,sin(b)*rb,-cos(b)*rb);
    }
    ctx.restore();
  }
  function positionCards(dt){
    for(const c of album){
      const a=c.a+spin*.82,front=cos(a),r=(mobile?3.73:5.08)+explosion*1.75;
      c.k+=clamp((target===c.i?1:0)-c.k,-dt*1.8,dt*1.25);
      const k=ease(c.k),p=c.pos;
      projectPoint(sin(a)*r,c.y+sin(time*.73+c.i*1.1)*.155,front*r,p);
      const depth=mix(p.d,4.3,k),portion=4.3*k/depth;
      p.x=mix(p.x,cx,portion);p.y=mix(p.y,height*.5,portion);p.d=depth;
      c.h=mix(.695+.12*front,4.3*min(.64*height,.82*width)/lens,k)*lens/depth;
      c.w=c.h*mix(cos(sin(a)*.74),1,k);c.angle=.09*cos(a*2+time*.56)*(1-k);
      c.front=front>0||c.k>0;
      c.alpha=clamp(.44+.48*front+.18*explosion+k,.32,1);
    }
    ordered.sort((a,b)=>b.pos.d-a.pos.d);
  }
  function paintCards(front) {
    for(const c of ordered){
      if(c.front!==front||c.pos.d<1)continue;
      ctx.save();ctx.translate(c.pos.x,c.pos.y);ctx.rotate(c.angle);ctx.scale(c.w,c.h);
      const frame=gradient(ctx.createLinearGradient(-.5,-.5,.5,.5),[[0,'#ffd77e'],[.38,'#a07342'],[.82,'#f8d79b'],[1,'#865627']]);
      ctx.fillStyle=frame;ctx.fillRect(-.535,-.535,1.07,1.07);
      ctx.strokeStyle='#65441b';ctx.lineWidth=.006;ctx.strokeRect(-.535,-.535,1.07,1.07);
      ctx.drawImage(c.w*ratio<102?c.small:c.src,-.5,-.5,1,1);
      ctx.globalAlpha=1-c.alpha;ctx.fillStyle='#070810';ctx.fillRect(-.535,-.535,1.07,1.07);ctx.restore();
    }
  }
  function project(index){
    const p=album[index].pos;
    return {x:p.x,y:p.y,z:1.001334-.160107/p.d};
  }
  function hit(x,y) {
    for(let j=ordered.length-1;j>=0;j--){
      const c=ordered[j],dx=x-c.pos.x,dy=y-c.pos.y,a=cos(c.angle),b=sin(c.angle);
      if(c.pos.d>1 && abs(dx*a+dy*b)<.54*c.w && abs(dy*a-dx*b)<.54*c.h)return c.i;
    }
    return -1;
  }
  function update(dt){
    resize();time+=dt;
    const response=1-Math.exp(-7*dt),base=max(mobile?25:22.5,14.25*height/width);
    radius+=(base/aim.zoom-radius)*response;
    tilt+=(clamp(aim.angle,-.08,1.56)-tilt)*response;
    if(!aim.still&&!aim.freeze&&target<0)aim.spin+=dt*.19*aim.speed;
    spin+=(aim.spin-spin)*(1-Math.exp(-dt*11));
    explosion+=clamp(aim.spread-explosion,-dt/1.35,dt/1.48);
    sa=sin(tilt);ca=cos(tilt);ss=sin(spin);cs=cos(spin);
    positionCards(dt);positionGifts(explosion);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ground();paintCards(false);paintGifts(false);paintDust(explosion);
    paintGifts(true);topper();paintSnow();paintCards(true);
  }
  function reset(){
    aim.spin=spin%TAU;spin=aim.spin;aim.freeze=false;aim.spread=0;aim.angle=.258;aim.zoom=1;target=-1;
  }
  function start(){
    resize();radius=max(mobile?25:22.5,14.25*height/width)*.92;spin=aim.spin=0;reset();
  }
  theme(['#ffd276','#fff4c4','#b51d34','#136149']);start();
  return {aim,hit,theme,update,reset,project,start,
    choose(i=-1){target=i},setPhoto(i,source){album[i].src=source;album[i].small=thumb(source)},
    lighting(x){light=x},snow(x){snowfall=clamp(x)},
    get open(){return target},get spread(){return explosion}};
};
