import * as T from 'three';

const PI=Math.PI,TAU=2*PI,{sin,cos,sqrt,pow,max,min,abs}=Math;
const clamp=(n,l=0,h=1)=>min(h,max(l,n));
const uniform=(value)=>({value});
let seed=9021025;
function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const rand=(a,b)=>a+(b-a)*rnd(),pick=a=>a[~~(rnd()*a.length)];
const v3=(...p)=>new T.Vector3(...p),col=s=>new T.Color(s),rgb=s=>col(s).convertLinearToSRGB();

export function makeTree(canvas, photos,context) {
  const renderer=new T.WebGLRenderer({canvas,context,antialias:false,alpha:true,premultipliedAlpha:true,powerPreference:'low-power'});
  renderer.setClearColor(0,0);
  const scene=new T.Scene(),tree=new T.Group(),camera=new T.PerspectiveCamera(35,1,.08,120);
  scene.add(tree);
  const clock=uniform(0),spread=uniform(0),pixels=uniform(1),angle=uniform(.23),flakeCount=uniform(.65),intensity=uniform(1),
        hue=uniform(rgb('#ffd276')),cool=uniform(rgb('#fff4c4')),accent=uniform(rgb('#d43d43'));
  const uni={uTime:clock,uSpread:spread,uPixels:pixels,uAngle:angle,uSnow:flakeCount,uLight:intensity,uGold:hue,uWhite:cool,uRed:accent};
  let width=0,height=0,dpr=0,mobile=false,tilt=.258,radius=22.5,spin=0,
      explosion=0,photoTarget=-1,viewY=4.97,offset=0;
  const aim={budget:1300000,angle:.245,zoom:1,speed:1,spin:0,spread:0,freeze:false};
  function mesh(g,m,where=tree){const obj=new T.Mesh(g,m);where.add(obj);return obj}
  const shader=(vs,fs,extra={})=>new T.ShaderMaterial({uniforms:uni,vertexShader:vs,fragmentShader:fs,...extra});
  function dots(attrs,vs,fs,additive,where=tree,order=2){
    const geometry=new T.BufferGeometry();
    for(const [name,[size,a]] of Object.entries(attrs))geometry.setAttribute(name,new T.Float32BufferAttribute(a,size));
    const blend=additive?{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
      blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor}:{};
    const material=shader(vs,fs,{transparent:true,depthWrite:false,...blend});
    const p=new T.Points(geometry,material);p.frustumCulled=false;p.renderOrder=order;where.add(p);return p;
  }
  const iceMap = new T.CanvasTexture(paintIce());
  iceMap.colorSpace = T.SRGBColorSpace;
  const iceMaterial = new T.MeshBasicMaterial({
    map: iceMap, transparent: true, depthWrite: false
  });
  const floor = mesh(new T.PlaneGeometry(18,18), iceMaterial, scene);
  floor.rotation.x = -PI / 2;
  floor.renderOrder = -5;

  let pos=[],m=[];
  for(let i=0;i<4700;i++){
    pos.push(rand(-32,32),rand(0,1),rand(-25,19.5));
    m.push(rand(0,6.28),rand(.18,1.08),pow(rnd(),3),rnd());
  }
  const snow=dots({position:[3,pos],params:[4,m]},`
    attribute vec4 params;uniform float uTime,uPixels,uSnow;
    varying float a,k;
    void main(){
      vec3 p=position;
      p.y=mod(p.y*30.-uTime*(params.y*.84+.18),30.)-.1;
      p.x+=sin(params.x+p.y*.42+uTime*.52)*.56;
      vec4 v=modelViewMatrix*vec4(p,1.);
      float z=-v.z;
      a=(.45+.63*params.z)*(.8+.2*sin(uTime*1.8+params.x));
      a*=smoothstep(0.,1.,p.y)*smoothstep(1.4,6.,z)*(1.-.46*smoothstep(20.,55.,z))*step(params.w,uSnow);
      k=(1.-smoothstep(3.,17.,z))*params.z;
      gl_Position=projectionMatrix*v;
      gl_PointSize=clamp((.044+.125*params.z)*uPixels/max(1.,z),1.9,32.);
      if(a<.012)gl_Position.x=-10.*gl_Position.w;
    }`,`
    varying float a,k;
    void main(){
      vec2 q=gl_PointCoord-.5;float r=length(q)*2.;
      float g=.75*exp(-r*r*6.)+.21*exp(-r*r*2.)+.34*(1.-smoothstep(.08,.29,r));
      float alpha=clamp(a*mix(g,1.-smoothstep(.2,.91,r),k)*.79,0.,1.);
      gl_FragColor=vec4(vec3(.84,.88,1.)*alpha,alpha);
    }`,true,scene,4);

  // Individual whorls, sprays of twigs and a cloud of fine golden needles.
  pos=[];m=[];const free=[],sprays=[];
  function pin(t,a,r,type,size,shine,phase){
    let x=r*cos(a),z=r*sin(a),y=9.48-7.97*t;
    const f=rand(-1,1),fR=rand(4.7,8.12)*sqrt(1-f*f),theta=a+rand(-1.1,1.1);
    pos.push(x,y,z); free.push(cos(theta)*fR,6.35+f*6.45+rand(-.65,.65),sin(theta)*fR);
    m.push(type,size,shine,phase);
  }
  for(let i=0;i<10;i++){
    const count=7+i*3;
    for(let j=0;j<count;j++){
      const a=TAU*(j+rnd()*.35)/count+i*1.53;
      const t=(i+rand(.52,1.11))/10;
      const endR=.075+3.4*pow(t,.92)*rand(.89,1.03);
      sprays.push([t,a,endR]);
      for(let l=0;l<49;l++){
        const s=pow(rnd(),.61),jitter=rand(-1,1),r=max(.035,(.24+s*.76)*endR+rand(-.10,.08)*sqrt(t));
        const a1=a+jitter*(.18+.048/t)*(1.17-.80*s)+rand(-.04,.04);
        const t1=clamp(t-(1-s)*(.059+.13*t)+jitter*jitter*.021+rand(-.034,.034),.003,1.055);
        const hot=rnd()<.23,lit=hot||rnd()<.52;
        pin(t1,a1,r,lit?(hot?2:1):0,rand(.52,1.27)*(hot?1.15:1),rand(.22,1),rand(0,TAU));
      }
    }
  }
  for(let i=0;i<3050;i++){
    const t=pow(rnd(),.75);
    const a=rand(0,TAU);
    pin(t,a,(.065+3.32*pow(t,.94))*rand(.5,1.05),rnd()<.17?2:1,rand(.4,1.15),rnd(),rand(0,TAU));
  }
  // Floating sparks beneath the boughs.
  for(let i=0;i<860;i++){
    const t=rand(.865,1.087),a=rand(0,TAU);
    pin(t,a,rand(1.43,4.17),3,rand(.32,1.12),rnd(),rand(0,TAU));
  }
  // Soft shadow and warm halo inside each whorl.
  const boughs=[],leaf=[];
  for(const [t,a,r] of sprays){
    for(let j=0;j<7;j++){
      const z=(j+1)/7, r0=r*z*.935, theta=a+.037*sin(j*6+t*3);
      const level=9.42-7.92*(t-(1-z)*(.05+.12*t));
      if(level<1.72)continue;
      boughs.push(r0*cos(theta),level,r0*sin(theta));
      leaf.push((.14+t*.88)*(.42+(1-z)*1.15)*clamp((level-1.6)*1.1,.19,1),a+j);
    }
  }
  const branches=dots({position:[3,boughs],leaf:[2,leaf]},`
    uniform float uPixels;
    attribute vec2 leaf;varying float tone;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      tone=leaf.y;gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(uPixels*leaf.x/max(1.,-p.z),1.,166.);
    }`,`
    varying float tone;uniform float uSpread;
    uniform vec3 uGold;
    void main(){
      vec2 p=gl_PointCoord-.5;
      float d=length(p);
      float w=(1.-smoothstep(.02,.49,d))*(1.-smoothstep(.0,.39,uSpread));
      gl_FragColor=vec4(mix(vec3(.028,.057,.056),uGold*.209,.54+.41*sin(tone)),.86*w);
    }`,false,tree,0);
  dots({position:[3,pos],scatter:[3,free],data:[4,m]},`
    uniform float uTime,uSpread,uPixels,uLight;
    uniform vec3 uGold,uWhite;
    attribute vec3 scatter;attribute vec4 data;
    varying vec3 tint;varying float energy,ray,kind;
    void main(){
      float t=uTime;float phase=data.w;kind=data.x;
      float s=smoothstep(0.,.79+data.z*.21,uSpread);
      vec3 p=mix(position,scatter,s);
      float w=(1.-s)*s*1.37;
      if(w>0.){p.xz=mat2(cos(w),-sin(w),sin(w),cos(w))*p.xz;p.y+=w*(1.5+sin(phase));}
      p+=vec3(sin(t*.67+phase),sin(t*.92+position.x*2.+phase),cos(t*.72+phase))*(.015+.27*s);
      if(kind>2.5)p.y+=.17*sin(phase+t*.95);
      vec4 v=modelViewMatrix*vec4(p,1.);
      float z=max(1.,-v.z),twinkle=.5+.5*sin(t*(1.6+data.z*2.)+phase+position.y*2.);
      float flash=smoothstep(.85,1.,cos(t*2.1+phase*2.8+position.z*4.));flash*=flash;
      float shade=mix(.45,1.,smoothstep(-3.8,2.45,(modelMatrix*vec4(p,1.)).z));
      tint=mix(uGold,uWhite,.12+.43*data.z);
      float scale=.107;
      energy=(.26+.68*data.z)*(.22+.75*twinkle+.58*flash);
      if(kind<.5){
        tint=mix(vec3(.07,.095,.065),uGold*.51,data.z);
        energy*=.52;scale=.132;
      }else if(kind>1.5){
        scale=.177+.097*flash;
        tint=mix(uGold,uWhite,.36+.27*twinkle);
        energy=energy*1.36+.30;
      }
      if(kind>2.5){energy*=.63;scale=.132;}
      ray=flash*step(1.5,kind);
      energy*=.80*uLight*mix(shade,.86,s)*mix(1.,1.13,s);
      gl_PointSize=clamp(scale*data.y*uPixels/z,2.,64.);
      gl_Position=projectionMatrix*v;
    }`,`
    varying vec3 tint;varying float energy,ray,kind;
    void main(){
      vec2 q=(gl_PointCoord-.5)*2.;float d=dot(q,q);
      float g=1.29*(1.-smoothstep(.015,.085,d))+.32*exp(-12.*d)+.095*exp(-3.6*d);
      g+=ray*.42*exp(-22.*min(abs(q.x),abs(q.y))-3.*d);
      gl_FragColor=vec4(tint*energy*g,min(1.,energy*g*.84));
    }`,true,tree,1);

