  // Each card lives in the scene. Its transform eases into camera space to open.
  const album=[],ray=new T.Raycaster(),frameGeo=new T.BoxGeometry(1.07,1.07,.069);
  const faceGeo=new T.PlaneGeometry(1,1),frameMat=gloss(0x9b6d32,.34);
  function setPhoto(i,source){
    const p=album[i],map=p.face.material.map;
    const tex=new T.CanvasTexture(source);
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=map.anisotropy;
    p.face.material.map=tex;map.dispose();
  }
  for(let i=0;i<photos.length;i++){
    const group=new T.Group();scene.add(group);
    const map=new T.CanvasTexture(photos[i]);map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=min(4,renderer.capabilities.getMaxAnisotropy());
    const frame=mesh(frameGeo,frameMat,group);
    const face=mesh(faceGeo,new T.MeshBasicMaterial({map}),group);
    face.position.z=.036;
    album.push({group,face,frame,mix:0,a:TAU*i/photos.length-.14,y:[5.5,3.88,6.75,4.6,5.95,3.96,6.3,4.45,3.75][i]});
  }
  function choose(index=-1){photoTarget=index}
  function hit(x,y){
    let best=-1,dist=Infinity;
    ray.setFromCamera(new T.Vector2(x/width*2-1,1-y/height*2),camera);
    for(let i=0;i<album.length;i++){
      let h=ray.intersectObject(album[i].frame,false)[0];
      if(h&&h.distance<dist){dist=h.distance;best=i}
    }
    if(best<0){
      for(let i=0;i<album.length;i++){
        const p=project(i),d=Math.hypot(x-p.x,y-p.y);
        if(p.z>0&&p.z<1&&d<22&&d<dist){best=i;dist=d}
      }
    }
    return best;
  }
  function project(index){
    const pos=album[index].group.position.clone().project(camera);
    return {x:(pos.x+1)*width/2,y:(1-pos.y)*height/2,z:pos.z}
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const ratio=min(window.devicePixelRatio||1,1.55,Math.sqrt(aim.budget/w/h));
    if(width===w&&height===h&&ratio===dpr)return;
    width=w;height=h;dpr=ratio;mobile=w/h<.86;
    renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);
    camera.aspect=w/h;offset=mobile?.043:0;
    camera.setViewOffset(w,h,0,-offset*h,w,h);
    camera.updateProjectionMatrix();
    pixels.value=h*dpr*camera.projectionMatrix.elements[5]/2;
  }
  function turnStar(time) {
    const sway=sin(time*.72)*.59;
    const lean=sin(spin*3)*.23;
    const gem=star.rotation;
    gem.y=sway-spin+lean;
    gem.z=sin(time*.9)*.043;
  }
  function update(dt){
    resize();
    const response=1-Math.exp(-7*dt);
    const t=clock.value+=dt;
    const base=max(mobile?25:22.5,14.25*height/width);
    radius+=(base/aim.zoom-radius)*response;
    tilt+=(aim.angle-tilt)*response;angle.value=tilt;
    if(!aim.still&&!aim.freeze&&photoTarget<0)aim.spin+=dt*.19*aim.speed;
    spin+=(aim.spin-spin)*(1-Math.exp(-dt*11));
    explosion+=clamp(aim.spread-explosion,-dt/1.35,dt/1.48);
    const s=spread.value=explosion;
    branches.visible=s<.39;
    snow.visible=flakeCount.value>.001;
    floor.material.opacity=1-.22*s;
    camera.position.set(0,viewY+radius*sin(tilt),radius*cos(tilt));
    camera.lookAt(0,viewY,0);camera.updateMatrixWorld();
    tree.rotation.y=spin;
    turnStar(t);
    place(parcels,[parcel,band1,band2],false,t,s);
    place(baubles,[orb],true,t,s);
    const center=v3(0,0,0).unproject(camera).sub(camera.position);
    center.multiplyScalar(4.3/center.dot(camera.getWorldDirection(v3()))).add(camera.position);
    const photoSize=4.3*2/ camera.projectionMatrix.elements[5]*min(.64,.82*width/height);
    for(let i=0;i<album.length;i++){
      const p=album[i],obj=p.group;
      const a=p.a+spin*.82;
      p.mix+=clamp((photoTarget===i?1:0)-p.mix,-dt*1.8,dt*1.25);
      const mix=p.mix*p.mix*(3-2*p.mix),r=(mobile?3.73:5.08)+s*1.75;
      const front=cos(a),size=.695+.12*front;
      obj.position.set(sin(a)*r,p.y+sin(t*.73+i*1.1)*.155,front*r);
      obj.position.lerp(center,mix);
      obj.rotation.set(-tilt*.67+.07*sin(t*.7+i),sin(a)*.74,.09*cos(a*2.+t*.56),'YXZ');
      obj.quaternion.slerp(camera.quaternion,mix);
      obj.scale.setScalar(size+(photoSize-size)*mix);
      const tint=clamp(.35+.37*front+.25*s+mix,.25,1);
      p.face.material.color.setScalar(tint);
      obj.visible=true;
    }
    renderer.render(scene,camera);
  }
  function theme(palette){
    hue.value=rgb(palette[0]);cool.value=rgb(palette[1]);accent.value=rgb(palette[2]);colors(palette);
    filament.material.color.set(palette[0]);
  }
  function reset(){
    aim.spin=spin%TAU;spin=aim.spin;
    aim.freeze=false;aim.spread=0;aim.angle=.258;aim.zoom=1;
    choose(-1);
  }
  function start(){resize();radius=max(mobile?25:22.5,14.25*height/width)*.92;spin=aim.spin=0;reset()}
  start();
  return {aim,hit,choose,setPhoto,theme,update,reset,project,start,
    lighting(x){intensity.value=x},snow(x){flakeCount.value=x},
    get open(){return photoTarget},get spread(){return explosion}};
}
