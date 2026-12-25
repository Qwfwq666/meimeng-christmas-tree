// A soft reflection of the lights on the lake.
function paintIce() {
  const size = 640;
  const ice = document.createElement('canvas');
  ice.width = ice.height = size;
  const ctx = ice.getContext('2d');
  ctx.translate(size / 2, size / 2);
  ctx.scale(size / 18, size / 18);
  function mist(x, y, w, h, stops) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(w,h);
    const light = ctx.createRadialGradient(0,0,0,0,0,1);
    for (const [offset, color] of stops) light.addColorStop(offset,color);
    ctx.fillStyle=light;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
  mist(0,0,8.8,6.6,[[0,'#4980aa50'],[.46,'#2b5a8041'],[1,'#2d719700']]);
  mist(0,.32,5.9,5.8,[[0,'#ffc9873b'],[.6,'#f2c17f16'],[1,'#fae7bb00']]);
  mist(0,1.7,1.75,6.6,[[0,'#ffe7ae55'],[.34,'#fbb76427'],[1,'#f3c58d00']]);
  let seed=8771;
  function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  for(let i=0;i<1900;i++){
    const z=random()*9.6-1.1;
    const x=(random()+random()+random()-1.5)*(1+random()*3.5);
    ctx.globalAlpha=random()*.37*(1-z/9)/(1+abs(x));
    ctx.fillStyle=i%3?'#ffd590':'#96e4f6';
    ctx.fillRect(x,z,random()*.52+.02,.022+random()*.042);
  }
  ctx.globalAlpha=1;
  return ice;
}
