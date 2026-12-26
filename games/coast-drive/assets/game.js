const T = THREE;
const el = id => document.getElementById(id);
const scene = new T.Scene();
scene.background = new T.Color(0xffdfbd);
scene.fog = new T.FogExp2(0xffdfbd, 0.0038);
const camera = new T.PerspectiveCamera(61, 1, 0.1, 1000);
let renderer;
try { renderer = new T.WebGLRenderer({canvas:el('view'), antialias:true}); }
catch (error) { el('panel').textContent = 'تعذّر تشغيل العرض ثلاثي الأبعاد. تأكد من دعم WebGL وتحديث Android System WebView.'; throw error; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
resize(); addEventListener('resize', resize);
scene.add(new T.HemisphereLight(0xfff4e3, 0x9ca5ad, 2));
const sun = new T.DirectionalLight(0xffddb4, 2.2);
sun.position.set(-80,120,70); scene.add(sun);

// Static scenery shares three instanced meshes, including all lane markings.
const batches = {box:[], cone:[], trunk:[]};
function place(shape,x,y,z,w,h,d,color) { batches[shape].push({x,y,z,w,h,d,color}); }
const solid = [];
const box = (...args) => place('box', ...args);
box(0,-2.5,0,1800,2,1800,0x459fa3);
box(0,-1.2,0,562,1.8,562,0xedc98d);
box(0,-0.5,0,542,1,542,0x94af77);
const street = [-240,-160,-80,0,80,160,240];
for (const n of street) {
  box(n,0.02,0,12,0.04,516,0x48515a);
  box(0,0.023,n,516,0.04,12,0x48515a);
  for(let m=-252;m<=252;m+=12) {
    if(street.some(s=>Math.abs(s-m)<8)) continue;
    box(n,0.06,m,0.18,0.03,4,0xf5df9a);
    box(m,0.06,n,4,0.03,0.18,0xf5df9a);
  }
}
let seed = 894;
function random() { seed = (1664525*seed+1013904223)>>>0; return seed/4294967296; }
const paint = [0xe8c5a6,0xc98d78,0xb6c4ac,0xe4b080,0xb3c6c6];
for(let x=-200;x<=200;x+=80) for(let z=-200;z<=200;z+=80) {
  if(random()<0.25) {
    for(let i=0;i<11;i++) {
      const tx=x+(random()-.5)*53, tz=z+(random()-.5)*53;
      place('trunk',tx,1.4,tz,.65,2.8,.65,0x816249);
      place('cone',tx,4.4,tz,4,6,4,0x418572);
      solid.push([tx,tz,.5,.5]);
    }
  } else {
    for(const ox of [-16,16]) for(const oz of [-16,16]) {
      const bx=x+ox,bz=z+oz,w=12+random()*11,d=12+random()*10,h=6+random()*22;
      box(bx,h/2,bz,w,h,d,paint[Math.floor(random()*paint.length)]);
      box(bx,h,bz,w+1,.6,d+1,0xf1dec1);
      for(let y=3;y<h-1;y+=4) box(bx,y,bz,w+.08,1.25,d+.08,0x758989);
      solid.push([bx,bz,w/2,d/2]);
    }
  }
}
for(let a=0;a<6.28;a+=.17) {
  place('cone',Math.sin(a)*440,25,Math.cos(a)*440,70+random()*80,50+random()*80,110,0x9aa397);
}
const shapes = {box:new T.BoxGeometry(),cone:new T.ConeGeometry(.5,1,7),trunk:new T.CylinderGeometry(.4,.5,1,7)};
for(const [shape,items] of Object.entries(batches)) {
  const mesh = new T.InstancedMesh(shapes[shape],new T.MeshLambertMaterial(),items.length);
  const transform = new T.Object3D();
  items.forEach(({x,y,z,w,h,d,color},i)=>{
    transform.position.set(x,y,z); transform.scale.set(w,h,d); transform.updateMatrix();
    mesh.setMatrixAt(i,transform.matrix); mesh.setColorAt(i,new T.Color(color));
  }); scene.add(mesh);
}

const car = new T.Group(); scene.add(car); car.position.set(0,.085,14);
const models = cars.map(data=>{
  const group = new T.Group();
  for(const [name,indices] of Object.entries(data.faces)) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(data.v.flat(),3));
    geo.setIndex(indices); geo.computeVertexNormals();
    group.add(new T.Mesh(geo,new T.MeshStandardMaterial({color:new T.Color(...data.colors[name]),side:T.DoubleSide,roughness:.5})));
  }
  group.rotation.y = data.flip ? Math.PI : 0;
  car.add(group); group.visible=false; return group;
});
let selected=0; models[0].visible=true;
el('swap').onclick = ()=>{
  models[selected].visible=false; selected=1-selected; models[selected].visible=true;
  el('swap').textContent=['Ravelle Tempest ⇄','Kaiden Yukon ⇄'][selected];
};
const destinations=[[0,-80],[160,-80],[160,160],[-160,160],[-160,-160],[0,0]];
let checkpoint=0;
const gate=new T.Mesh(new T.TorusGeometry(4,.25,8,48),new T.MeshBasicMaterial({color:0xffbd3d}));
scene.add(gate);
function showGate(){
  gate.visible=checkpoint<destinations.length;
  if(gate.visible) gate.position.set(destinations[checkpoint][0],2.7,destinations[checkpoint][1]);
  el('status').textContent=gate.visible?`البوابة ${checkpoint+1} / 6`:'اكتملت الجولة ✓';
}
showGate();
const keys=new Set();
const buttons=[...document.querySelectorAll('[data-key]')];
function release(){ keys.clear(); buttons.forEach(b=>b.classList.remove('on')); }
for(const b of buttons){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId); keys.add(b.dataset.key); b.classList.add('on');};
  b.onlostpointercapture=()=>{ keys.delete(b.dataset.key); b.classList.remove('on'); };
}
addEventListener('keydown',e=>keys.add(e.key.toLowerCase()));
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
addEventListener('blur',release); document.addEventListener('visibilitychange',release);
let driving=false, velocity=0, angle=0;
function menu(open){ driving=!open; release(); velocity=0; document.body.classList.toggle('menu',open); el('panel').hidden=!open; }
el('play').onclick=()=>menu(false); el('garage').onclick=()=>menu(true);
function blocked(x,z){return Math.max(Math.abs(x),Math.abs(z))>278 || solid.some(([a,b,w,d])=>Math.abs(x-a)<w+1.6 && Math.abs(z-b)<d+1.6);}
function advance(dt){
  const gas=keys.has('w')||keys.has('arrowup'), brake=keys.has('s')||keys.has('arrowdown');
  if(gas!==brake) velocity+=(gas?(velocity<0?22:10):velocity>0?-23:-7)*dt;
  else velocity*=Math.exp(-1.1*dt);
  velocity=Math.max(-10,Math.min(38,velocity));
  const turn=Number(keys.has('a')||keys.has('arrowleft'))-Number(keys.has('d')||keys.has('arrowright'));
  angle+=turn*Math.sign(velocity)*Math.min(1,Math.abs(velocity)/6)*1.5*dt;
  const x=car.position.x-Math.sin(angle)*velocity*dt,z=car.position.z-Math.cos(angle)*velocity*dt;
  if(!blocked(x,z)) car.position.set(x,.085,z); else velocity*=-.23;
  car.rotation.y=angle;
  if(gate.visible && Math.hypot(x-gate.position.x,z-gate.position.z)<4.4){checkpoint++;showGate();}
}
const map=el('map').getContext('2d');
function drawMap(){
  map.clearRect(0,0,78,78); map.fillStyle='#648080';
  for(const n of street){map.fillRect(39+n*.136,3,1,72);map.fillRect(3,39+n*.136,72,1);}
  if(gate.visible){map.fillStyle='#ffcb55';map.beginPath();map.arc(39+gate.position.x*.136,39+gate.position.z*.136,3,0,Math.PI*2); map.fill();}
  map.save();map.translate(39+car.position.x*.136,39+car.position.z*.136);map.rotate(-angle);
  map.fillStyle='#fff';map.beginPath();map.moveTo(0,-4);map.lineTo(-3,3);map.lineTo(3,3);map.fill();map.restore();
}
const target=new T.Vector3(),look=new T.Vector3();
camera.position.set(5,3.8,21);
let last=performance.now(), hudTime=0;
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(driving) advance(dt);
  const yaw=driving?angle:angle+.85;
  target.set(Math.sin(yaw)*8,driving?4:3.3,Math.cos(yaw)*8).add(car.position);
  camera.position.lerp(target,1-Math.exp(-7*dt));
  look.set(-Math.sin(angle)*(driving?4:0),1,-Math.cos(angle)*(driving?4:0)).add(car.position);camera.lookAt(look);
  gate.rotation.y+=dt*.7;
  if(now>hudTime){el('speed').textContent=Math.round(Math.abs(velocity)*3.6);drawMap();hudTime=now+90;}
  renderer.render(scene,camera); requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
