  // A fine wire carrying a mixture of warm and ruby fairy lights.
  const helix=[],beads=[],bulbs=[];
  function garland(t) {
    const angle = t * TAU * 5.18 + 1.65;
    const radius = .13 + 3.56 * pow(t, .95);
    const x = radius * cos(angle);
    const y = 9.45 - 7.30 * t;
    const z = radius * sin(angle);
    return v3(x, y, z);
  }
  function windLights(count) {
    for (let i=0; i<=count; i++) {
      const t=i/count;
      helix.push(garland(t));
    }
  }
  windLights(520);
  const filament=mesh(new T.TubeGeometry(new T.CatmullRomCurve3(helix),330,.014,4,false),
    new T.MeshBasicMaterial({color:0xe8be6d,transparent:true,opacity:.85,depthWrite:false}));
  function stringBulbs(count) {
    for(let i=0; i<count; i++){
      const t=pow(i/count,.58);
      const p=garland(t);
      beads.push(p.x,p.y,p.z);
      const red=i%13===0;
      const blue=i%7===0;
      const hue=red?2:blue?1:0;
      bulbs.push(hue,rnd()*TAU);
    }
  }
  stringBulbs(520);
  dots({position:[3,beads],bead:[2,bulbs]},`
    uniform float uTime,uPixels,uLight;
    uniform vec3 uGold,uWhite,uRed;
    attribute vec2 bead; varying vec3 tint;varying float b;
    void main(){
      vec4 v=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*v;
      gl_PointSize=clamp(.244*uPixels/max(1.,-v.z),2.,80.);
      tint=bead.x>1.5?uRed:(bead.x>.5?vec3(.52,.86,.89):mix(uGold,uWhite,.28));
      b=(.71+.21*sin(bead.y+uTime*2.1))*uLight;
    }`,`
    varying vec3 tint;varying float b;
    void main(){vec2 p=(gl_PointCoord-.5)*2.;float d=dot(p,p);
      float a=1.25*(1.-smoothstep(.032,.105,d))+.29*exp(-d*12.)+.17*exp(-d*3.5);
      gl_FragColor=vec4(tint*a*b,min(1.,a*b*.9));
    }`,true,tree,2);
  // Drawn environment for polished gold reflections.
  const env=document.createElement('canvas');env.width=512;env.height=256;
  const ec=env.getContext('2d'),gr=ec.createLinearGradient(0,0,0,256);
  [[0,'#ffe0a1'],[.14,'#302723'],[.22,'#18142a'],[.45,'#6c4d27'],[.53,'#fff1cd'],[.58,'#161523'],[.79,'#160e0b'],[1,'#bd8f56']].forEach(([v,c])=>gr.addColorStop(v,c));
  ec.fillStyle=gr;ec.fillRect(0,0,512,256);
  for(let i=0;i<150;i++){
    ec.fillStyle=pick(['#f9b342','#ffecb5','#ffffff','#fff9d9']);ec.beginPath();ec.arc(rnd()*512,rand(32,142),rand(.6,3.8),0,TAU);ec.fill();
  }
  ec.fillStyle='#fffceb';ec.fillRect(73,39,36,61);ec.fillRect(340,48,22,80);ec.fillRect(185,74,40,10);
  const reflection=new T.CanvasTexture(env);reflection.colorSpace=T.SRGBColorSpace;reflection.mapping=T.EquirectangularReflectionMapping;
  scene.add(new T.HemisphereLight(0xffecd4,0x857567,1.03));
  function light(x,y,z,color,i){const l=new T.DirectionalLight(color,i);l.position.set(x,y,z);scene.add(l)}
  light(-3,6,4,0xffebbd,1.45);light(4,2,-5,0xffd881,2.52);light(1,0,5,0xfff4e0,.44);
  const gloss=(color,k=.46)=>new T.MeshPhongMaterial({color,envMap:reflection,reflectivity:k,combine:T.MixOperation,specular:0xffeab6,shininess:36});
  const gold=gloss(0xc2872b,.34);
  // Instanced parcels, ribbons and baubles move outwards as the tree opens.
  const parcels=[],baubles=[];
  function ornament(t,a,r,size,isBall,yOffset){
    const x=cos(a)*r,z=sin(a)*r,y=max(9.48-t*7.96+yOffset, 1.08+.463*r+.119*sin(a*4)),far=a+rand(-.5,.5),s=rand(4.75,7.92);
    const q={home:v3(x,y,z),out:v3(cos(far)*s,max(.42,rand(.4,11.2)*(t>.79?.27:1)),sin(far)*s),size,a,tw:rand(0,TAU),phase:rand(.45,1.25),c:rnd()};
    (isBall?baubles:parcels).push(q);
  }
  for(let i=0;i<139;i++){
    const [t,a,r]=pick(sprays);
    ornament(t,a+rand(-.18,.18),max(r*1.02,3.28*t),rand(.086,.24)*(.66+t*.49),rnd()<.61,rand(-.10,.1));
  }
  for(let i=0;i<52;i++){
    const a=rnd()*TAU;
    ornament(rand(.965,1.03),a,rand(2.6,4.14),rand(.10,.23),rnd()<.52,0);
  }
  function batch(geo,material,objects){
    const group=new T.InstancedMesh(geo,material,objects.length);
    group.frustumCulled=false;group.instanceMatrix.setUsage(T.DynamicDrawUsage);tree.add(group);return group;
  }
  const orb=batch(new T.SphereGeometry(.56,9,7),gloss(0xffffff,.44),baubles);
  const parcel=batch(new T.BoxGeometry(1,1,1),gloss(0xffffff,.065),parcels);
  const band1=batch(new T.BoxGeometry(.155,1.018,1.022),gold,parcels);
  const band2=batch(new T.BoxGeometry(1.018,1.022,.155),gold,parcels);
  function colors(tone){
    baubles.forEach((q,i)=>orb.setColorAt(i,col(q.c<.63?tone[0]:q.c<.88?tone[2]:tone[1])));
    parcels.forEach((q,i)=>parcel.setColorAt(i,col(q.c<.48?tone[2]:q.c<.83?tone[3]:tone[0])));
    orb.instanceColor.needsUpdate=parcel.instanceColor.needsUpdate=true;
  }
  const temp=new T.Object3D();
  function place(arr,batches,balls,t,s){
    for(let i=0;i<arr.length;i++){
      const q=arr[i],k=s*s*(3-2*s);
      temp.position.copy(q.home).lerp(q.out,k);
      temp.position.y+=sin(t*q.phase+q.a)*(.076+.23*s);
      temp.rotation.set(.15+sin(q.a+t*q.phase)*.35+q.tw*s,q.a+t*.37+q.tw*s,cos(q.tw+t*.52)*.34);
      temp.scale.setScalar(q.size*(balls?1.13:1.18));
      temp.updateMatrix();for(const b of batches)b.setMatrixAt(i,temp.matrix);
    }
    for(const b of batches)b.instanceMatrix.needsUpdate=true;
  }
  const star=new T.Group();star.position.y=9.995;tree.add(star);
  const edge=[],faces=[],facets=[];
  for(let i=0;i<10;i++){
    const ang=i*PI/5,r=i%2?.233:.516;
    edge.push([sin(ang)*r,cos(ang)*r]);
  }
  for(let i=0;i<10;i++){
    const a=edge[i],b=edge[(i+1)%10];
    faces.push(0,0,.182,...b,.042,...a,.042,0,0,-.182,...a,-.042,...b,-.042,...a,.042,...b,.042,...a,-.042,...a,-.042,...b,.042,...b,-.042);
    for(let j=0;j<12;j++)facets.push(...col(j>5?'#d68518':i%2?'#ffc23a':'#ffea95').toArray());
  }
  const gem=new T.BufferGeometry();
  gem.setAttribute('position',new T.Float32BufferAttribute(faces,3));gem.setAttribute('color',new T.Float32BufferAttribute(facets,3));gem.computeVertexNormals();
  const starMat=new T.MeshPhongMaterial({vertexColors:true,emissive:0x603503,shininess:50,specular:0xffe6ac,side:T.DoubleSide});
  mesh(gem,starMat,star);
  dots({position:[3,[0,9.995,0]]},`
    uniform float uPixels;
    void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(uPixels*2.84/max(1.,-v.z),12.,384.);}`,`
    uniform vec3 uGold;uniform float uTime;
    void main(){
      vec2 p=gl_PointCoord-.5;
      float d=length(p),a=.53+.47*pow(.5+.5*cos(uTime*1.8),3.);
      float g=exp(-11.*d)*.81+.08*exp(-3.5*d);
      g+=a*.43*exp(-110.*min(abs(p.x),abs(p.y))-8.*d);
      g*=1.-smoothstep(.30,.50,d);gl_FragColor=vec4(g*uGold,g*.83);
    }`,true,tree,3);

