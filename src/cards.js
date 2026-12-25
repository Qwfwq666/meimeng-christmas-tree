// Nine little winter prints. Coordinates are in a square 800-unit artboard.
window.drawGreeting = function drawGreeting(canvas,index=0){
  const i=(index%9+9)%9, C=canvas.getContext('2d'), TAU=2*Math.PI;
  let seed=4951+i*117;
  function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  const [ink,sky,mist,snow,accent]=[
    ['#071124','#132c4e','#447092','#bdd0dc','#d85139'],
    ['#290715','#61142a','#a64c53','#fae3cc','#c63738'],
    ['#041c23','#093c3c','#237164','#c6d8c6','#be3031'],
    ['#0b1434','#283464','#6879a3','#d0d8e8','#ce4e32'],
    ['#310a18','#721927','#a65755','#f6d9bd','#d83a27'],
    ['#032127','#0d4346','#3f7874','#c9e5da','#cb342e'],
    ['#091b32','#153c65','#598eb2','#dbebf2','#dd593c'],
    ['#2c0a21','#581227','#a43e51','#f2d5c5','#be2435'],
    ['#051f20','#0b3834','#337569','#cee4d5','#c52d2a']
  ][i];
  const gold='#efd196',white='#fff1ca',dark='#9c6938';
  function circle(x,y,r,fill,stroke,w=1){
    C.beginPath();C.arc(x,y,r,0,TAU);
    if(fill){C.fillStyle=fill;C.fill()}if(stroke){C.lineWidth=w;C.strokeStyle=stroke;C.stroke()}
  }
  function path(d,fill,stroke,w=1.5){
    const p=new Path2D(d);
    if(fill){C.fillStyle=fill;C.fill(p)}if(stroke){C.strokeStyle=stroke;C.lineWidth=w;C.stroke(p)}
  }
  const line=(d,col=gold,w=1.5)=>path(d,null,col,w);
  function group(x,y,s,r,fn){C.save(); C.translate(x,y);C.rotate(r);C.scale(s,s);fn();C.restore()}
  function gradient(x,y,a,b,...colors){
    const g=C.createLinearGradient(x,y,a,b);colors.forEach((col,k)=>g.addColorStop(k/(colors.length-1),col));return g
  }
  function light(x,y,r,col='#ffc76a',a=.4){
    const g=C.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col+'00');
    C.save();C.globalAlpha*=a;C.fillStyle=g;C.fillRect(x-r,y-r,2*r,2*r);C.restore()
  }
  function star(x,y,r,col=white){
    group(x,y,r,0,()=>path('M0 -1 Q.06 -.1 .76 0 Q.06 .1 0 1 Q-.06 .1 -.76 0 Q-.06 -.1 0 -1Z',col))
  }
  function pointStar(x,y,s,rot=0){
    group(x,y,s,rot,()=>{
      path('M0 -1 L.24 -.32 .96 -.31 .39 .1 .59 .81 0 .4 -.59 .81 -.39 .1 -.96 -.31 -.24 -.32Z',gold,white,.024);
      path('M0 0 L0 -1 .24 -.32Z M0 0 L.96 -.31 .39 .1Z M0 0 L.59 .81 0 .4Z M0 0 L-.59 .81 -.39 .1Z M0 0 L-.96 -.31 -.24 -.32Z','#be8847')
    })
  }
  C.save();C.setTransform(canvas.width/800,0,0,canvas.height/800,0,0);
  C.globalAlpha=1;C.globalCompositeOperation='source-over';C.lineJoin='round';C.lineCap='round';
  C.fillStyle=gradient(0,0,0,720,ink,sky,sky,mist);C.fillRect(0,0,800,800);
  light(400,675,400,snow,.46);light(400,215,140,gold,.17);
  for(let j=0;j<52;j++){
    let x=rand()*800,y=rand()*730;
    if(Math.abs(400-x)>214||y>490) light(x,y,10+rand()*86,j%4?white:gold,rand()*.085)
  }
  function snowfield(n,min,max){
    for(let j=0;j<n;j++){
      const x=rand()*800,y=rand()*800;
      if((Math.abs(x-400)<300&&y>325&&y<500)||(Math.hypot(x-400,y-210)<128)) continue;
      let r=rand()**4;
      C.globalAlpha=.17+.74*rand();circle(x,y,min+r*max,j%3?white:gold);
      if(r>.8&&j%3===0)light(x,y,12,white,.22)
    }
    C.globalAlpha=1
  }
  snowfield(600,.6,1.85);
  // Frosted pines and a lighted cottage.
  function fir(x,y,h,tone,frost,alpha=1){
    C.save();C.translate(x,y);C.scale(h/100,h/100);C.globalAlpha=alpha;
    C.fillStyle=tone;C.fillRect(-1.05,-98,2.1,98);
    for(let k=0;k<8;k++){
      let v=-101+k*10.5,r=(4+k*2.65)*(.97+rand()*.06),z=v+15+k*.9;
      const d='M0 '+v+' Q'+(-r*.52)+' '+(z-5)+' '+(-r)+' '+z+' L'+(-r*.58)+' '+(z-1)+' l-1.4 2.8 L0 '+(z-2)+' L'+(r*.72)+' '+(z+2)+' l-1.2 -2.6 L'+r+' '+z+' Q'+(r*.52)+' '+(z-5)+' 0 '+v+'Z';
      path(d,tone);
      if(frost)path('M0 '+(v+2)+' Q'+(-r*.65)+' '+(z-4)+' '+(-r-1)+' '+z+' L'+(-r*.42)+' '+(z-3)+' l-2 2 L0 '+(z-7)+' Q'+r*.32+' '+(z-2)+' '+r+' '+z+' Q'+(r*.4)+' '+(z-6)+' 0 '+(v+2),frost)
    }
    C.restore()
  }
  function lodge(x,y,s){
    group(x,y,s,0,()=>{
      path('M-42 0 V-31 L-15 -59 H27 L43 -32 V0Z',ink);
      path('M-41 0 V-30 L-15 -59 9 -30 V0Z',sky);
      path('M-50 -28 L-16 -68 H28 L51 -28 H9 L-15 -55 -43 -27Z',white);
      path('M-16 -68 L9 -28 H51 L28 -68Z',snow);
      path('M12 -59 V-77 H21 V-59Z',ink);line('M11 -77 H22',white,4);
      line('M17 -83 C13 -93 29 -95 20 -104 S16 -120 27 -121',snow+'80',3);
      for(const [a,b] of [[-15,-37],[-29,-16],[22,-15],[36,-15],[-1,-16]]){
        light(a,b,16,'#ffb843',.55);C.fillStyle='#ffdd82';C.fillRect(a-3,b-4,6,9)
      }
      C.fillStyle=ink;C.fillRect(-19,-22,10,22);
      C.fillStyle=gold;C.fillRect(-17,-20,6,9)
    })
  }
  const horizon=573+i%3*12;
  for(let k=0;k<72;k++){
    const x=rand()*780+10;
    fir(x,horizon+40+17*Math.sin(x/90),18+rand()*54+Math.abs(x-400)*.119,sky,null,.57)
  }
  path('M0 542 Q130 621 340 584 T800 562 V800 H0Z',snow);
  path('M0 577 Q210 555 392 617 T800 551 V800 H0Z',mist);
  const home=300+(i*119%210);
  for(let j=0;j<45;j++){
    const x=rand()*800,h=26+rand()*68+Math.abs(400-x)*.15;
    if(Math.abs(x-home)<59)continue;
    fir(x,662+Math.sin(x/90)*9,h,sky,snow,.94)
  }
  const hX=(home-400)/400, hY=646+44*hX-(hX>0?106:2)*hX*hX;
  light(home,hY-23,100,'#ffd686',.68);lodge(home,hY+4,1.05);
  path('M0 602 Q170 624 400 646 T800 584 V800 H0Z',gradient(0,608,0,800,white,snow,mist));
  path('M0 735 Q188 651 412 692 T800 633 V800 H0Z',snow);
  path('M0 656 Q232 745 416 718 T800 719 V800 H0Z',mist);
  path('M'+home+' '+hY+' C'+(home+123)+' 667 350 673 465 700 C647 747 279 747 373 800 H195 C211 737 613 764 440 707 C352 677 '+(home+99)+' 667 '+home+' '+hY+'Z',white);
  for(let sign of [-1,1])for(let k=6;k>=0;k--){
    const x=400+sign*(365-k*39+rand()*24);
    fir(x,727+k*11+rand()*11,257-k*32+rand()*45,ink,k%2?mist:snow)
  }
  path('M0 705 Q191 783 338 792 Q572 786 800 694 V800 H0Z',ink);
  snowfield(180,1.25,2.9);
  // Gold-stamped centrepiece.
  group(400,211,1,0,()=>{
    const foil=gradient(-96,-57,102,66,'#b77b40','#ffeec1','#e4b66b','#fff0b8','#bc843f');
    circle(0,0,116,null,gold+'70',1);C.setLineDash([1,8]);circle(0,0,124,null,gold+'b8',2);C.setLineDash([]);
    for(let s of [-1,1])for(let j=0;j<5;j++){
      const x=s*(139+rand()*104),y=rand()*203-112;
      star(x,y,rand()*9+4,j%2?white:gold)
    }
    star(-124,0,14);star(124,0,14);star(0,-124,10);star(0,124,10);
    function ribbon(x,y,s){
      group(x,y,s,0,()=>{
        path('M-4 -1 Q-17 29 -44 33 L-31 38 -34 52 Q-10 42 0 8 Q7 43 35 53 L32 39 46 35 Q16 25 4 -1Z',accent,gold,1.6);
        path('M0 0 C-51 -56 -65 27 -6 8 L5 8 C64 27 59 -56 0 0Z',accent,white,2.2);
        line('M-5 4 Q-37 -6 -36 6 Q-36 12 -9 7 M6 3 Q36 -6 36 5 Q35 11 7 7',gold,1.6);
        circle(0,4,7,gold,white)
      })
    }
    function bell(x,y,a){
      group(x,y,1,a,()=>{
        circle(0,0,9,null,gold,4);
        path('M-49 87 Q-32 74 -34 48 C-36 -9 35 -9 34 48 Q31 74 49 87Z',foil,white,2);
        line('M-20 58 Q-24 31 -8 20',white,5);
        line('M-34 66 Q0 60 34 66',dark,3);
        C.beginPath();C.ellipse(0,87,49,9,0,0,TAU);C.fillStyle=dark;C.fill();C.lineWidth=3;C.strokeStyle=gold;C.stroke();
        circle(0,91,11,foil,white,1.5)
      })
    }
    function flake(x,y,s){
      group(x,y,s,0,()=>{
        for(let a=0;a<6;a++)group(0,0,1,a*TAU/6,()=>{
          line('M0 0 V-91 M-25 -57 L0 -35 25 -57 M-15 -74 L0 -60 15 -74 M-18 -10 L0 -36 18 -10',foil,4);
          circle(0,-92,4,white);path('M-6 -86 L0 -99 6 -86 0 -76Z',white)
        });circle(0,0,8,white)
      })
    }
    function wreath(){
      circle(0,0,80,null,foil,3);
      for(let j=0;j<36;j++){
        group(0,0,1,j*TAU/36,()=>{
          path('M0 -79 Q4 -98 29 -102 Q20 -85 0 -79Z',j%2?gold:dark,white,1);
          path('M0 -80 Q5 -63 18 -60 Q13 -78 0 -80Z',j%2?dark:gold,white,1)
        })
      }
      for(let j=0;j<8;j++)group(0,0,1,j*TAU/8,()=>{
        circle(0,-78,6,accent,gold);circle(9,-83,7,accent,gold)
      });
      star(0,-8,32);ribbon(0,68,.95)
    }
    switch(i){
      case 0:
        line('M0 -63 V88',gold,7);
        for(let n=0;n<5;n++)group(0,-75+n*24,1+n*.31,0,()=>path('M0 0 Q-12 27 -34 35 L-14 34 -16 37 0 33 16 37 14 34 34 35 Q13 27 0 0Z',foil,white,1.25));
        for(let j=0;j<4;j++){
          for(let n=-j-1;n<j+2;n++){
            const x=n*12,y=-33+j*33-.008*x*x;
            circle(x,y,3.8,(j+n)%2?white:accent)
          }
        }
        light(0,-75,48);pointStar(0,-77,20);break;
      case 1:bell(-18,-41,.54);bell(18,-41,-.54);ribbon(0,-59,1.23);break;
      case 2:
        line('M0 -115 V-52',gold,3); circle(0,-54,11,null,gold,3);
        path('M-17 -39 V-56 H17 V-39Z',foil,white,2);
        circle(0,21,66,accent,foil,5);circle(0,21,59,null,gold,1.7);
        light(-25,-5,38,white,.32);flake(0,21,.51);ribbon(0,-71,.84);break;
      case 3:
        fir(-52,49,96,foil,white);fir(63,48,119,foil,white);
        lodge(1,53,1.24);path('M-83 51 Q5 39 84 51 Q0 69 -83 51Z',foil);
        star(-42,-61,17);star(18,-72,9);break;
      case 4:
        for(let k=0;k<4;k++)line('M-91 '+(30+k*9)+' Q-25 '+(-52+k*13)+' 39 '+(-44+k*6),foil,4-k*.65);
        pointStar(39,-27,55,.29);star(17,48,29);star(-48,-49,18);star(-21,19,13);break;
      case 5:
        for(let s of [-1,1]){
          C.save();C.scale(s,1);
          line('M13 6 Q89 -44 42 -92 M41 -19 Q57 -29 84 -33 L93 -60 M54 -32 Q79 -47 74 -76 M52 -50 Q35 -54 31 -72 M29 -9 Q20 -21 27 -44',foil,5);
          path('M14 19 Q17 -1 63 6 Q43 33 14 19Z',foil,white,2);C.restore()
        }
        path('M0 -4 Q43 -2 25 35 L14 71 Q0 89 -14 71 L-25 35 Q-43 -2 0 -4Z',foil,white,2);
        circle(-16,28,3.8,ink);circle(16,28,3.8,ink);circle(0,64,10,accent);star(0,-49,20);break;
      case 6:flake(0,0,1);light(0,0,48,white,.25);break;
      case 7:
        path('M-26 -18 H26 V63 H-26Z',foil,white,2);
        path('M-26 -18 H26 Q24 23 17 7 Q11 -15 4 2 Q-1 12 -10 -3 L-19 -1Z',white);
        line('M0 -18 V-39',ink,3);
        light(0,-48,82,'#ffbc42',.74);
        path('M0 -29 C-39 -43 2 -75 7 -94 C5 -71 44 -43 0 -29Z',foil,white,1.8);
        star(1,-46,18);
        path('M-70 52 Q-44 94 0 84 Q46 91 70 52Z',foil,white,3);
        line('M27 37 C73 -7 83 57 38 62',gold,7);ribbon(0,53,.75);break;
      case 8:wreath();break
    }
  });
  C.textAlign='center';C.textBaseline='middle';C.fillStyle=white;
  const name=['Merry Christmas','Joy to the World','Peace & Light','Home for Christmas','Make a Wish','Winter Magic','Let It Snow','Warmest Wishes','Season’s Greetings'][i];
  C.font='500 22px Georgia,"Times New Roman",serif';
  const label='CHRISTMAS  0'+(i+1);
  [...label].forEach((ch,k)=>C.fillText(ch,400+(k-(label.length-1)/2)*19,381));
  line('M191 381 H252 M548 381 H609',gold,1.6);star(181,381,6);star(619,381,6);
  C.font='italic 74px Georgia,"Times New Roman",serif';
  C.shadowColor=ink;C.shadowBlur=canvas.width*.014;
  C.fillText(name,400,448,635);C.shadowBlur=0;
  // Fine paper tooth and small bevelled corner marks.
  const paper=document.createElement('canvas');paper.width=paper.height=144;
  const p=paper.getContext('2d'),data=p.createImageData(144,144);
  for(let n=0;n<data.data.length;n+=4){
    data.data[n]=data.data[n+1]=data.data[n+2]=rand()>.5?255:0;data.data[n+3]=rand()*22
  }
  p.putImageData(data,0,0);C.fillStyle=C.createPattern(paper,'repeat');C.fillRect(0,0,800,800);
  C.lineWidth=24;C.strokeStyle=ink;C.strokeRect(0,0,800,800);
  C.lineWidth=3;C.strokeStyle=gold;C.strokeRect(12,12,776,776);
  C.lineWidth=1.2;C.strokeRect(22,22,756,756);
  for(let k=0;k<4;k++)group(400,400,1,k*TAU/4,()=>{
    line('M-378 -292 V-324 Q-324 -324 -324 -378 H-292',gold,2);
    star(-357,-357,12,gold)
  });
  C.restore();
};
