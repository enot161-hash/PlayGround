import * as THREE from 'three';

const canvas = document.querySelector('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x9b6b78, 0.0058);
const camera = new THREE.PerspectiveCamera(61, innerWidth / innerHeight, 0.1, 420);
const clock = new THREE.Clock();

// A soft procedural dusk dome keeps the whole scene self-contained.
const sky = new THREE.Mesh(new THREE.SphereGeometry(280, 24, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {},
  vertexShader: 'varying vec3 vWorld; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vWorld=normalize(w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: 'varying vec3 vWorld; void main(){ float h=clamp(vWorld.y*.5+.5,0.0,1.0); vec3 low=vec3(.98,.52,.39); vec3 horizon=vec3(.74,.42,.55); vec3 high=vec3(.20,.22,.38); vec3 col=mix(low,horizon,smoothstep(.03,.32,h)); col=mix(col,high,smoothstep(.32,.82,h)); float glow=exp(-pow((vWorld.y+.015)*10.0,2.0)); col+=vec3(.22,.09,.04)*glow; gl_FragColor=vec4(col,1.0); }'
}));
scene.add(sky);
scene.add(new THREE.HemisphereLight(0xffd0ad, 0x3f4358, 1.45));
const sunLight = new THREE.DirectionalLight(0xffbd8b, 3.2);
sunLight.position.set(-25, 34, 20);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.left = -27; sunLight.shadow.camera.right = 27;
sunLight.shadow.camera.top = 33; sunLight.shadow.camera.bottom = -24;
sunLight.shadow.camera.near = 1; sunLight.shadow.camera.far = 95;
sunLight.shadow.bias = -0.00045;
scene.add(sunLight);
scene.add(sunLight.target);
const fill = new THREE.DirectionalLight(0x8e9bbd, 0.65); fill.position.set(12, 12, -28); scene.add(fill);

const mats = {};
const mat = (name, color, roughness = .78, metalness = 0) => mats[name] = new THREE.MeshStandardMaterial({ color, roughness, metalness });
mat('asphalt', 0x373a48, .34); mat('concrete', 0x99949a, .86); mat('concreteLight', 0xc3b7ab, .76);
mat('curb', 0xd1c4b8, .7); mat('rail', 0x9fa7ad, .24, .78); mat('dark', 0x272b38, .52);
mat('paint', 0xe9d2b5, .55); mat('yellow', 0xf3bd78, .5); mat('brick', 0x6a5560, .9);
mat('glass', 0x35475d, .28, .4); mat('rubber', 0x171a20, .92); mat('deck', 0x252835, .4);
mat('hoodie', 0xc97154, .74); mat('pants', 0x303c50, .79); mat('skin', 0xc88966, .72);
mat('shoe', 0xeee1d0, .6); mat('helmet', 0x28313d, .3); mat('wheel', 0xdcae7e, .46);

function box(parent, x, y, z, sx, sy, sz, material, cast = true, receive = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
  mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = receive; parent.add(mesh); return mesh;
}
function cylinder(parent, x, y, z, rt, rb, h, material, radial = 12, cast = true) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, radial), material);
  mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function groundPlane(x, y, z, w, d, material) { return box(scene, x, y, z, w, .22, d, material, false, true); }

// Main downhill plaza, asphalt and its warm concrete margins.
groundPlane(0, -.18, -1225, 76, 2500, mats.asphalt);
groundPlane(-43, -.2, -1225, 10, 2500, mats.concrete);
groundPlane(43, -.2, -1225, 10, 2500, mats.concrete);
// Asphalt seams, curb stripes, and painted lane graphics.
for (let z = 20; z > -2440; z -= 42) {
  box(scene, 0, -.061, z, .045, .012, 5.5, new THREE.MeshStandardMaterial({ color: 0x68636a, roughness: .8 }), false, false);
}
for (const x of [-14.1, 14.1]) {
  box(scene, x, -.045, -54, .1, .018, 158, mats.paint, false, false);
  for (let z = 20; z > -2440; z -= 24) box(scene, x + (x < 0 ? 1 : -1), -.04, z, .12, .02, 4.2, mats.yellow, false, false);
}
// Urban blocks provide a graphic, layered skyline beyond the rideable plaza.
const buildingColors = [0x514b5d, 0x67525b, 0x4c5265, 0x785c5c, 0x404b5d, 0x6a626c];
for (let side of [-1, 1]) {
  for (let i = 0; i < 13; i++) {
    const z = -15 - i * 10.5 + (i % 2) * 2.2;
    const w = 7 + (i % 3) * 2.2, h = 10 + ((i * 13) % 17);
    const x = side * (23 + (i % 3) * 5.2);
    const bm = new THREE.MeshStandardMaterial({ color: buildingColors[i % buildingColors.length], roughness: .9, emissive: 0x171019, emissiveIntensity: .16 });
    box(scene, x, h / 2 - .1, z, w, h, 7.7 + (i % 3) * 2, bm, false, true);
    // Recessed-looking window strips, kept low poly for mobile.
    const count = Math.max(2, Math.floor(w / 2.2));
    for (let row = 1; row < Math.floor(h / 2.7); row++) {
      for (let col = 0; col < count; col++) {
        const wx = x - w / 2 + (col + .5) * w / count;
        const wy = row * 2.45;
        const lit = (i * 7 + row * 3 + col) % 8 === 0;
        const wm = new THREE.MeshStandardMaterial({ color: lit ? 0xf1ba8c : 0x293449, emissive: lit ? 0xff9d5a : 0x101723, emissiveIntensity: lit ? .44 : .15, roughness: .3, metalness: .25 });
        box(scene, wx, wy, z + (side < 0 ? 4.03 : -4.03), .72, 1.05, .08, wm, false, false);
      }
    }
  }
}
// Sidewalk ledges, stairs and benches.
function ledge(x, z, length = 8, h = .72) {
  box(scene, x, h / 2 - .03, z, 1.25, h, length, mats.concreteLight);
  box(scene, x, h + .018, z, 1.34, .075, length + .1, mats.curb);
  for (const end of [-1, 1]) box(scene, x, .1, z + end * (length / 2 + .23), 1.3, .2, .4, mats.concrete);
  grindTargets.push({ x, z, length, y: h + .11, kind: 'ledge' });
}
const grindTargets = [];
ledge(-6.3, -15, 9, .8); ledge(6.6, -34, 10, .68); ledge(-7.1, -65, 11, .75); ledge(6.1, -91, 9, .82);
// Metal rails with rounded posts. Their gameplay centerline is registered separately.
function rail(x, z, length = 14, y = 1.0, axis = 'z') {
  const railGeo = new THREE.CylinderGeometry(.065, .065, length, 10);
  const mesh = new THREE.Mesh(railGeo, mats.rail);
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true;
  if (axis === 'z') mesh.rotation.x = Math.PI / 2; else mesh.rotation.z = Math.PI / 2;
  scene.add(mesh);
  const posts = Math.max(3, Math.floor(length / 3.2));
  for (let i = 0; i <= posts; i++) {
    const p = i / posts - .5;
    const px = axis === 'z' ? x : x + p * length;
    const pz = axis === 'z' ? z + p * length : z;
    cylinder(scene, px, y / 2, pz, .06, .08, y, mats.rail, 8, true);
    cylinder(scene, px, .075, pz, .21, .21, .12, mats.dark, 8, false);
  }
  grindTargets.push({ x, z, length, y: y + .07, kind: 'rail', axis });
}
rail(-2.8, -23, 16, .95); rail(3.0, -49, 18, 1.15); rail(-3.4, -78, 15, .95); rail(1.7, -106, 17, 1.1);
rail(10, -53, 8, .92, 'x');
// Kicker boxes and quarter pipes as dimensional, rideable-looking sculpture.
function ramp(x, z, w, len, h, quarter = false) {
  const grp = new THREE.Group(); grp.position.set(x, 0, z); scene.add(grp);
  if (!quarter) {
    const shape = new THREE.Shape(); shape.moveTo(-len / 2, 0); shape.lineTo(len / 2, 0); shape.lineTo(len / 2, h); shape.lineTo(-len / 2, 0);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: .05, bevelThickness: .04 });
    const rampMesh = new THREE.Mesh(geo, mats.concreteLight); rampMesh.position.set(0, .01, -w / 2); rampMesh.castShadow = true; rampMesh.receiveShadow = true; grp.add(rampMesh);
    box(grp, 0, .08, 0, len, .15, w, mats.dark);
    box(grp, 0, .1, w / 2 + .04, len, .08, .08, mats.yellow, false);
  } else {
    const geo = new THREE.CylinderGeometry(w / 2, w / 2, len, 16, 1, true, 0, Math.PI / 2);
    const curve = new THREE.Mesh(geo, mats.concreteLight); curve.rotation.z = Math.PI / 2; curve.position.set(0, h * .45, 0); curve.castShadow = true; curve.receiveShadow = true; grp.add(curve);
    box(grp, 0, .09, 0, len, .18, w, mats.dark);
    box(grp, 0, h * .9, -w * .36, len, .12, .15, mats.rail);
  }
}
ramp(0, -10, 4.4, 3.3, .85); ramp(-10, -40, 4.2, 3.4, .9, true); ramp(10, -74, 4.5, 3.8, 1.05, true); ramp(0, -99, 4.2, 3.2, .85);
// Step-up staircase with recognizable individual treads and handrail.
for (let i = 0; i < 6; i++) box(scene, 9.3, .12 + i * .16, -24 - i * .48, 3.8, .24 + i * .32, .55, mats.concreteLight);
rail(7.1, -25.2, 5.8, 1.25);
// Parked cars, low-poly street furniture, palms and glowing lamps.
function car(x, z, color = 0x9c5e57, rotate = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotate; scene.add(g);
  const bodyMat = new THREE.MeshStandardMaterial({ color, metalness: .28, roughness: .35 });
  box(g, 0, .64, 0, 2.25, .75, 4.15, bodyMat);
  box(g, 0, 1.18, -.12, 1.72, .6, 2.15, mats.glass);
  box(g, 0, 1.47, -.11, 1.45, .08, 1.65, new THREE.MeshStandardMaterial({ color: 0x252a38, metalness: .35, roughness: .32 }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.37, .37, .18, 12), mats.rubber); wheel.rotation.z = Math.PI / 2; wheel.position.set(sx * 1.08, .38, sz * 1.25); g.add(wheel);
    cylinder(g, sx * 1.18, .38, sz * 1.25, .16, .16, .04, mats.rail, 12, false).rotation.z = Math.PI / 2;
  }
  for (const sx of [-.78,.78]) box(g, sx, .72, -2.09, .35, .18, .06, mats.yellow, false, false);
  return g;
}
car(-14, -7, 0x9a5d58, .08); car(15, -29, 0x55677a, -.1); car(-14, -58, 0x877d66, .05); car(14, -87, 0x985c68, -.08); car(-13, -111, 0x55665f, .04);
function lamp(x,z) {
  const pole = cylinder(scene,x,3.3,z,.075,.11,6.6,mats.dark,8,false); pole.castShadow=true;
  box(scene,x,6.65,z,.62,.12,.3,mats.dark,false);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),new THREE.MeshBasicMaterial({color:0xffd596})); bulb.position.set(x,6.48,z); scene.add(bulb);
  const light = new THREE.PointLight(0xffb875, 18, 15, 2); light.position.set(x,6.15,z); scene.add(light);
}
for (const p of [[-18,-18],[18,-43],[-17,-73],[18,-102]]) lamp(...p);
function palm(x,z,scale=1) {
  const trunk = cylinder(scene,x,2.4*scale,z,.22*scale,.36*scale,4.8*scale,new THREE.MeshStandardMaterial({color:0x765d51,roughness:.95}),7,false); trunk.rotation.z=.08;
  const crownY=4.8*scale;
  for(let i=0;i<7;i++){
    const a=i*Math.PI*2/7, leaf=new THREE.Mesh(new THREE.ConeGeometry(.22*scale,2.4*scale,5),new THREE.MeshStandardMaterial({color:i%2?0x485c55:0x5d6656,roughness:.9}));
    leaf.position.set(x+Math.cos(a)*.85*scale,crownY-.35*scale,z+Math.sin(a)*.85*scale); leaf.rotation.z=Math.cos(a)*.93; leaf.rotation.x=Math.sin(a)*.7+Math.PI/2; leaf.castShadow=true; scene.add(leaf);
  }
}
for (const p of [[-20,-4],[20,-17],[-19,-48],[20,-62],[-19,-94],[19,-119]]) palm(...p, .86 + (p[1] % 3)*.035);
// Small plaza bollards along the outer edges.
for(let z=-5;z>-120;z-=13) for(const x of [-19,19]) { cylinder(scene,x,.45,z,.17,.22,.9,mats.yellow,8,false); cylinder(scene,x,.92,z,.2,.2,.1,mats.dark,8,false); }
// Long downhill line: repeat skateable features and city silhouettes all the way through the two-minute session.
for(let i=0;i<17;i++){
  const z=-142-i*142;
  rail(i%2?-3.2:3.1,z-18,12+(i%3)*2,.9+(i%2)*.15);
  if(i%2===0) rail(i%4===0?6.7:-6.6,z-73,10,.98);
  ledge(i%2?6.5:-6.4,z-49,8+(i%3),.65+(i%2)*.12);
  ramp(i%2?-9.8:9.8,z-100,4.2,3.4,.85+(i%3)*.07,i%3===0);
  lamp(i%2?-17:17,z-115);
  palm(i%2?19:-19,z-48,.84);
  if(i%4===0) car(i%2?-14:14,z-128,[0x7d6270,0x596a76,0x988064][(i/4)%3],i%2?.06:-.06);
}
for(let i=0;i<44;i++){
  const z=-158-i*53, side=i%2?1:-1, x=side*(30+(i%3)*4), h=13+(i*7%22), w=11+(i%4)*2;
  const facade=new THREE.MeshStandardMaterial({color:buildingColors[i%buildingColors.length],roughness:.92,emissive:0x151019,emissiveIntensity:.13});
  box(scene,x,h/2-.1,z,w,h,16+(i%3)*3,facade,false,true);
  const windows=new THREE.MeshStandardMaterial({color:i%6===0?0xf0bc8d:0x304056,emissive:i%6===0?0xffa45d:0x111823,emissiveIntensity:i%6===0?.34:.12,roughness:.35,metalness:.2});
  for(let row=1;row<Math.floor(h/3);row++) for(let col=0;col<3;col++) box(scene,x-w/2+1.5+col*(w-3)/3,row*2.7,z+(side<0?8.1:-8.1),1.05,1.3,.09,windows,false,false);
}

// The skater: articulated streetwear, board, trucks, wheels and subtle deck graphics.
const skater = new THREE.Group(); scene.add(skater);
const board = new THREE.Group(); scene.add(board);
const boardMat = new THREE.MeshStandardMaterial({ color: 0x383242, roughness: .32, metalness: .08 });
const deckShape = new THREE.Shape(); deckShape.moveTo(-.2,-.61); deckShape.quadraticCurveTo(-.3,-.56,-.3,-.4); deckShape.lineTo(-.27,.4); deckShape.quadraticCurveTo(-.26,.59,-.11,.63); deckShape.lineTo(.11,.63); deckShape.quadraticCurveTo(.26,.59,.27,.4); deckShape.lineTo(.3,-.4); deckShape.quadraticCurveTo(.3,-.56,.2,-.61); deckShape.closePath();
const deckGeo = new THREE.ExtrudeGeometry(deckShape,{depth:.085,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.045,bevelThickness:.025}); deckGeo.rotateX(-Math.PI/2);
const deckMesh = new THREE.Mesh(deckGeo,boardMat); deckMesh.position.y=.12; deckMesh.castShadow=true; deckMesh.receiveShadow=true; board.add(deckMesh);
// Graphic on the underside: warm sun and angular stripe, intentionally simple and graphic.
const graphic = new THREE.Mesh(new THREE.CircleGeometry(.17,16),new THREE.MeshBasicMaterial({color:0xf2a078})); graphic.rotation.x=-Math.PI/2; graphic.position.set(0,.073,-.03); board.add(graphic);
box(board,0,.074,.08,.28,.012,.06,mats.yellow,false,false);
for(const z of [-.38,.38]){
  const truck = box(board,0,.08,z,.42,.13,.12,mats.rail,false); truck.castShadow=true;
  for(const x of [-.235,.235]){
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,.09,14),mats.wheel); wheel.rotation.z=Math.PI/2; wheel.position.set(x,.015,z); wheel.castShadow=true; board.add(wheel); (board.userData.wheels ||= []).push(wheel);
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.095,10),mats.rail); hub.rotation.z=Math.PI/2; hub.position.set(x,.015,z); board.add(hub);
  }
}
const torso = new THREE.Group(); skater.add(torso);
const pelvis=box(torso,0,.91,0,.43,.27,.3,mats.pants);
const chest=box(torso,0,1.28,.01,.58,.63,.36,mats.hoodie); chest.rotation.x=-.06;
const head=new THREE.Mesh(new THREE.SphereGeometry(.22,16,12),mats.skin); head.position.set(0,1.78,-.03); head.castShadow=true; torso.add(head);
const helmet=new THREE.Mesh(new THREE.SphereGeometry(.24,16,10,0,Math.PI*2,0,Math.PI*.56),mats.helmet); helmet.position.set(0,1.89,-.03); helmet.castShadow=true; torso.add(helmet);
const visor=box(torso,0,1.83,-.2,.3,.045,.22,mats.helmet); visor.rotation.x=-.16;
// Face accent and backpack seam.
box(torso,0,1.76,-.238,.09,.025,.02,mats.dark,false,false);
box(torso,0,1.29,.2,.32,.4,.11,mats.dark);
for(const sx of [-1,1]){
  const strap=box(torso,sx*.19,1.32,-.19,.055,.47,.035,mats.yellow,false,false); strap.rotation.z=sx*.12;
}
const limbMat=mats.pants;
function makeLeg(side){
  const hip=new THREE.Group(); hip.position.set(side*.16,.86,0); torso.add(hip);
  const thigh=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.35,4,8),limbMat); thigh.position.y=-.23; thigh.rotation.x=-.02; thigh.castShadow=true; hip.add(thigh);
  const shin=new THREE.Mesh(new THREE.CapsuleGeometry(.07,.34,4,8),limbMat); shin.position.set(0,-.55,-.03); shin.castShadow=true; hip.add(shin);
  const shoe=box(hip,0,-.77,-.13,.21,.15,.37,mats.shoe); shoe.castShadow=true;
  box(hip,0,-.69,-.14,.215,.035,.38,mats.dark,false,false);
  return hip;
}
const legs=[makeLeg(-1),makeLeg(1)];
function makeArm(side){
  const shoulder=new THREE.Group(); shoulder.position.set(side*.34,1.49,0); torso.add(shoulder);
  const upper=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.3,4,8),mats.hoodie); upper.position.set(side*.025,-.22,-.015); upper.rotation.z=-side*.22; upper.castShadow=true; shoulder.add(upper);
  const fore=new THREE.Mesh(new THREE.CapsuleGeometry(.06,.3,4,8),mats.skin); fore.position.set(side*.055,-.5,-.05); fore.rotation.z=side*.16; fore.castShadow=true; shoulder.add(fore);
  const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.073,.073,.11,10),mats.dark); cuff.rotation.z=Math.PI/2; cuff.position.set(side*.06,-.4,-.04); shoulder.add(cuff);
  return shoulder;
}
const arms=[makeArm(-1),makeArm(1)];
const shadowDisc=new THREE.Mesh(new THREE.CircleGeometry(.62,24),new THREE.MeshBasicMaterial({color:0x1d1b27,transparent:true,opacity:.2,depthWrite:false})); shadowDisc.rotation.x=-Math.PI/2; shadowDisc.position.y=-.048; scene.add(shadowDisc);

// Dust/spark particle pools avoid allocations while skating.
const particles=[];
const particleGeo=new THREE.SphereGeometry(.045,6,5);
const particleMat=new THREE.MeshBasicMaterial({color:0xffc28c,transparent:true,opacity:.95});
for(let i=0;i<40;i++){const m=new THREE.Mesh(particleGeo,particleMat);m.visible=false;scene.add(m);particles.push({mesh:m,vel:new THREE.Vector3(),life:0,max:0});}
let particleIndex=0;
function burst(position,count=7,kind='dust'){
  for(let i=0;i<count;i++){
    const p=particles[particleIndex++%particles.length], spark=kind==='spark'; p.mesh.visible=true; p.mesh.position.copy(position);
    p.mesh.scale.setScalar(spark?.75+Math.random()*.8:.7+Math.random()*.9);
    p.mesh.material=spark?sparkMaterial:particleMat;
    p.vel.set((Math.random()-.5)*(spark?4:1.6),Math.random()*(spark?3:1.6), (Math.random()-.5)*(spark?4:1.6)); p.life=p.max=spark?.25+Math.random()*.3:.35+Math.random()*.4;
  }
}
const sparkMaterial=new THREE.MeshBasicMaterial({color:0xffd28c,transparent:true,opacity:1});

const input={left:false,right:false,push:false,brake:false,ollie:false,flip:false,grab:false,grind:false};
const state={active:false,ended:false,speed:0,x:0,z:3.5,lateral:0,vy:0,air:false,charge:0,airTime:0,boardSpin:0,bodySpin:0,score:0,best:Number(localStorage.getItem('golden-hour-best')||0),combo:[],comboValue:0,mult:1,comboTime:0,timer:120,grinding:false,grindTime:0,balance:0,balancing:0,lastTrick:'',trickCooldown:0,shake:0,wiped:false,cooldown:0};
const $=s=>document.querySelector(s);
$('#best-score').textContent=`BEST ${String(state.best).padStart(6,'0')}`;
let audio=null, audioNodes={};
function ensureAudio(){
  if(audio)return; const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;audio=new Ctx();
  const gain=audio.createGain();gain.gain.value=.18;gain.connect(audio.destination);
  const osc=audio.createOscillator(),rollGain=audio.createGain();osc.type='triangle';osc.frequency.value=56;rollGain.gain.value=0;osc.connect(rollGain);rollGain.connect(gain);osc.start();
  const noiseBuffer=audio.createBuffer(1,audio.sampleRate, audio.sampleRate);const data=noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const noise=audio.createBufferSource();noise.buffer=noiseBuffer;noise.loop=true;const filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=800;const grindGain=audio.createGain();grindGain.gain.value=0;noise.connect(filter);filter.connect(grindGain);grindGain.connect(gain);noise.start();
  audioNodes={gain,osc,rollGain,noise,grindGain};
}
function tone(freq=440,dur=.14,wave='sine',vol=.12,slide=0){if(!audio)return;const o=audio.createOscillator(),g=audio.createGain();o.type=wave;o.frequency.setValueAtTime(freq,audio.currentTime);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),audio.currentTime+dur);g.gain.setValueAtTime(vol,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+dur);o.connect(g);g.connect(audioNodes.gain);o.start();o.stop(audio.currentTime+dur+.02)}
function popSound(){tone(110,.16,'sawtooth',.19,-65);tone(680,.07,'triangle',.1,-260)}
function scoreTone(){tone(540,.11,'sine',.09,220);tone(820,.16,'sine',.07,330)}

function triggerTrick(kind){
  if(!state.air||state.grinding||state.trickCooldown>0)return;
  state.trickCooldown=.24;
  const steer=input.left?-1:input.right?1:0;
  let name,base;
  if(kind==='grab') {name=steer<0?'MELON GRAB':steer>0?'INDY GRAB':'INDY GRAB';base=280;state.bodySpin+=steer*.28;}
  else if(steer===-1){name='HEELFLIP';base=360;state.boardSpin-=Math.PI*2;}
  else if(steer===1){name='360 FLIP';base=520;state.boardSpin+=Math.PI*4;state.bodySpin+=Math.PI/2;}
  else {name='KICKFLIP';base=320;state.boardSpin+=Math.PI*2;}
  const trick={name,base,done:false};state.combo.push(trick);state.lastTrick=name;state.comboTime=4.3;state.comboValue+=base*state.mult;state.mult=Math.min(8,state.mult+1);
  showTrick(name,Math.round(base*state.mult));scoreTone();
  if(kind==='grab'){arms[0].rotation.x=-1.05;arms[1].rotation.x=-1.05;}
}
function showTrick(name,points){$('#pop-name').textContent=name;$('#pop-points').textContent=`+ ${points}`;const pop=$('#trick-pop');pop.classList.remove('show');void pop.offsetWidth;pop.classList.add('show');clearTimeout(showTrick.timeout);showTrick.timeout=setTimeout(()=>pop.classList.remove('show'),900);}
function toast(text){const el=$('#toast');el.textContent=text;el.classList.add('show');clearTimeout(toast.timeout);toast.timeout=setTimeout(()=>el.classList.remove('show'),1300);}
function addLandedTrick(name,base){
  const points=Math.round(base*state.mult);state.score+=points;state.combo.push({name,base,done:true});state.lastTrick=name;state.comboTime=4.3;state.comboValue+=points;state.mult=Math.min(8,state.mult+1);showTrick(name,points);scoreTone();
}
function doOllie(){if(!state.active||state.air||state.grinding||state.cooldown>0)return;state.air=true;state.airTime=0;state.vy=4.1+Math.min(state.charge,1.15)*3.1;state.charge=0;state.cooldown=.25;popSound();burst(new THREE.Vector3(state.x,.16,state.z),5,'dust');}
function releaseOllie(){if(input.ollie){input.ollie=false;if(state.active&&!state.air)doOllie()}}
function nearbyTarget(){let best=null,bestDist=Infinity;for(const t of grindTargets){const along=t.axis==='x'?Math.abs(state.x-t.x):Math.abs(state.z-t.z);const across=t.axis==='x'?Math.abs(state.z-t.z):Math.abs(state.x-t.x);if(along>t.length/2+1.5||across>1.8)continue;const d=across+along*.018+Math.abs(state.y||0);if(d<bestDist){best=t;bestDist=d}}return best}
function startGrind(){if(!state.active||state.grinding||state.air)return;const t=nearbyTarget();if(!t){toast('GET CLOSER TO A RAIL OR LEDGE');return}state.grinding=true;state.grindTime=0;state.balance=(Math.random()-.5)*.16;state.grindTarget=t;state.combo.push({name:'50-50 GRIND',base:0,done:false});state.lastTrick='50-50 GRIND';state.comboTime=5;state.mult=Math.max(2,state.mult);state.shake=.18;tone(170,.17,'sawtooth',.09,-60);toast('LOCKED IN  ·  BALANCE WITH LEFT / RIGHT');}
function bail(){state.grinding=false;state.air=false;state.wiped=true;state.cooldown=1.05;state.speed*=.46;state.combo=[];state.mult=1;state.comboValue=0;state.comboTime=0;state.vy=0;state.boardSpin=0;state.bodySpin=0;state.shake=.45;burst(new THREE.Vector3(state.x,.3,state.z),15,'dust');$('#balance-wrap').classList.remove('show');$('#message span').textContent='WIPEOUT  ·  GET BACK UP';$('#message').classList.add('show');toast('COMBO LOST');setTimeout(()=>$('#message').classList.remove('show'),1100);tone(100,.27,'triangle',.2,-60);}
function bankCombo(){if(state.combo.length){const value=Math.round(state.comboValue);state.score+=value;state.shake=Math.max(state.shake,.16);if(value>0)toast(`CLEAN LANDING  ·  +${value.toLocaleString()}`);state.combo=[];state.comboValue=0;state.mult=1;state.comboTime=0;$('#combo-name').textContent='Find your line';$('#combo-card').classList.remove('active');$('#combo-fill').style.width='0%';}}
function startGame(){ensureAudio();if(audio?.state==='suspended')audio.resume();state.active=true;state.ended=false;state.timer=120;$('#start-screen').classList.add('hidden');$('#message').classList.remove('show');}
function resetGame(){state.active=false;state.ended=false;state.x=0;state.z=3.5;state.speed=0;state.lateral=0;state.vy=0;state.air=false;state.grinding=false;state.charge=0;state.score=0;state.timer=120;state.combo=[];state.mult=1;state.comboValue=0;state.comboTime=0;state.boardSpin=0;state.bodySpin=0;state.cooldown=0;skater.position.set(0,0,0);board.position.set(0,0,0);$('#start-screen').classList.remove('hidden');$('#message').classList.remove('show');$('#score').textContent='000000';$('#timer').textContent='2:00';$('#combo-name').textContent='Find your line';$('#combo-card').classList.remove('active');$('#combo-fill').style.width='0%';toast('SESSION RESET');}
$('#start-button').addEventListener('click',startGame);$('#restart').addEventListener('click',resetGame);

function setAction(action,down){
  if(action==='ollie'){
    if(down&&!input.ollie&&state.active&&!state.air&&!state.grinding){input.ollie=true;state.charge=0;}
    else if(!down)releaseOllie();
    return;
  }
  if(down&&!input[action]){
    input[action]=true;
    if(action==='flip')triggerTrick('flip');
    if(action==='grab')triggerTrick('grab');
    if(action==='grind')startGrind();
  }else if(!down)input[action]=false;
}
const keyMap={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'push',KeyW:'push',ArrowDown:'brake',KeyS:'brake',Space:'ollie',KeyJ:'flip',KeyK:'grab',KeyL:'grind'};
window.addEventListener('keydown',e=>{const action=keyMap[e.code];if(!action)return;e.preventDefault();if(action==='left'||action==='right'||action==='push'||action==='brake')input[action]=true;else setAction(action,true);});
window.addEventListener('keyup',e=>{const action=keyMap[e.code];if(!action)return;e.preventDefault();if(action==='left'||action==='right'||action==='push'||action==='brake')input[action]=false;else setAction(action,false);});
window.addEventListener('blur',()=>{for(const k of Object.keys(input))input[k]=false;state.charge=0;});
for(const button of document.querySelectorAll('.action-btn')){
  const action=button.dataset.action;
  button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);button.classList.add('pressed');setAction(action,true);});
  const release=e=>{e.preventDefault();button.classList.remove('pressed');setAction(action,false);};
  button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);
}
const stickZone=$('#stick-zone'), stickKnob=$('#stick-knob');let stickPointer=null,stickVector={x:0,y:0};
function updateStick(e){const r=stickZone.querySelector('.stick-ring').getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,max=r.width*.34,d=Math.hypot(dx,dy),scale=d>max?max/d:1;stickVector.x=dx*scale/max;stickVector.y=dy*scale/max;stickKnob.style.left=`${50+stickVector.x*34}%`;stickKnob.style.top=`${50+stickVector.y*34}%`;input.left=stickVector.x<-.22;input.right=stickVector.x>.22;input.push=stickVector.y<-.23;input.brake=stickVector.y>.38;}
stickZone.addEventListener('pointerdown',e=>{e.preventDefault();stickPointer=e.pointerId;stickZone.setPointerCapture(e.pointerId);updateStick(e);});
stickZone.addEventListener('pointermove',e=>{if(e.pointerId===stickPointer)updateStick(e);});
function resetStick(e){if(e.pointerId!==stickPointer)return;stickPointer=null;stickVector={x:0,y:0};stickKnob.style.left='50%';stickKnob.style.top='50%';input.left=input.right=input.push=input.brake=false;}
stickZone.addEventListener('pointerup',resetStick);stickZone.addEventListener('pointercancel',resetStick);stickZone.addEventListener('lostpointercapture',resetStick);

function update(dt,time){
  if(!state.active)return;
  state.timer=Math.max(0,state.timer-dt);
  if(state.timer===0){state.active=false;state.ended=true;$('#start-screen').classList.remove('hidden');$('.start-kicker').innerHTML='<span></span> SESSION COMPLETE <span></span>';$('.start-card h1').innerHTML='THAT WAS<br/><em>A LINE.</em>';$('.start-card p').textContent=`Final score  ${Math.floor(state.score+state.comboValue).toLocaleString()}  ·  Best line starts tomorrow.`;$('#start-button span').textContent='SKATE AGAIN';$('#message').classList.remove('show');return;}
  state.cooldown=Math.max(0,state.cooldown-dt);state.trickCooldown=Math.max(0,state.trickCooldown-dt);
  const steering=(input.right?1:0)-(input.left?1:0);
  if(input.ollie)state.charge=Math.min(1.15,state.charge+dt);
  if(state.grinding){
    state.grindTime+=dt;
    state.balance=THREE.MathUtils.clamp(state.balance+(Math.sin(time*2.8+state.grindTime)*.23-steering*1.28)*dt,-1.2,1.2);
    if(Math.abs(state.balance)>.98){bail();return;}
    const t=state.grindTarget;
    if(t.axis==='x')state.z=THREE.MathUtils.damp(state.z,t.z,9,dt);else state.x=THREE.MathUtils.damp(state.x,t.x,11,dt);
    state.speed=Math.max(5.2,state.speed-dt*.42);
    const along=t.axis==='x'?Math.abs(state.x-t.x):Math.abs(state.z-t.z);
    if(along>t.length/2+.1){
      state.grinding=false;$('#balance-wrap').classList.remove('show');state.vy=1.2;state.air=true;state.airTime=0;state.comboTime=4.4;state.shake=.1;
    }else if(state.grindTime>.7&&Math.floor(state.grindTime*1.15)>Math.floor((state.grindTime-dt)*1.15)){
      const add=95*state.mult;state.comboValue+=add;state.combo.push({name:'50-50 GRIND',base:95,done:true});state.lastTrick='50-50 GRIND';scoreTone();
      burst(new THREE.Vector3(state.x,.93,state.z),3,'spark');
    }
    state.lateral=THREE.MathUtils.damp(state.lateral,0,9,dt);
  }else{
    const accel=(input.push?8.2:0)+(state.speed<.2?.3:.72)-(input.brake?12:0);
    state.speed=THREE.MathUtils.clamp(state.speed+accel*dt-(input.brake?0:state.speed*.09*dt),0,23);
    const turnPower=(2.25+state.speed*.19);
    state.lateral=THREE.MathUtils.damp(state.lateral,steering*turnPower,4.4,dt);
    state.x+=state.lateral*dt;
    state.x=THREE.MathUtils.clamp(state.x,-13.1,13.1);
    state.z-=state.speed*dt;
    if(state.air){
      state.airTime+=dt;state.vy-=9.8*dt;state.height=(state.height||0)+state.vy*dt;
      if(state.height<=0){
        state.height=0;state.air=false;state.vy=0;state.shake=Math.max(state.shake,.2);burst(new THREE.Vector3(state.x,.08,state.z),8,'dust');
        if(state.combo.length){bankCombo();tone(190,.16,'triangle',.13,55);}
        arms[0].rotation.x=arms[1].rotation.x=0;state.boardSpin=0;state.bodySpin=0;
      }
    }
  }
  if(!state.air&&!state.grinding)state.height=0;
  state.boardSpin*=Math.pow(.985,dt*60);state.bodySpin*=Math.pow(.978,dt*60);
  state.comboTime=Math.max(0,state.comboTime-dt);
  if(state.comboTime===0&&state.combo.length&&!state.air&&!state.grinding)bankCombo();
  // Score-driven balance/timer HUD and subtle contact feedback.
  const shown=Math.floor(state.score+state.comboValue);
  $('#score').textContent=String(shown).padStart(6,'0');
  $('#timer').textContent=`${Math.floor(state.timer/60)}:${String(Math.ceil(state.timer%60)).padStart(2,'0')}`;
  $('#speed-value').textContent=Math.round(state.speed*3.6);
  if(state.combo.length){
    $('#combo-card').classList.add('active');$('#combo-name').textContent=state.combo.length>1?`${state.combo.at(-2).name}  +  ${state.combo.at(-1).name}`:state.combo.at(-1).name;
    $('#multiplier').textContent=`×${state.mult}`;$('#combo-fill').style.width=`${Math.max(3,state.comboTime/4.4*100)}%`;
  }
  if(state.grinding){$('#balance-wrap').classList.add('show');$('#balance-needle').style.left=`${50+state.balance*45}%`;$('#balance-label').textContent=Math.abs(state.balance)<.3?'CENTER':state.balance<0?'LEAN RIGHT':'LEAN LEFT';}
  else $('#balance-wrap').classList.remove('show');
  // Ground plane travel is practically endless; moving features stay ahead through the 2-minute run.
  if(state.z < -2450){state.z=3;state.combo=[];state.comboValue=0;state.mult=1;state.comboTime=0;toast('NEW STRETCH  ·  KEEP THE LINE');}
  skater.position.set(state.x,state.height||0,state.z);
  board.position.set(state.x,(state.height||0),state.z);
  skater.rotation.y=-steering*.25-(state.lateral*.025);
  torso.rotation.z=THREE.MathUtils.damp(torso.rotation.z,-steering*.1-(state.speed/23)*.04,5,dt);
  torso.rotation.y=state.bodySpin;
  torso.position.y=state.air?Math.sin(state.airTime*Math.PI)*.035:0;
  legs[0].rotation.x=state.air?-.35:Math.sin(time*8)*.04;
  legs[1].rotation.x=state.air?.25:Math.sin(time*8+1)*.04;
  if(state.air){arms[0].rotation.z=-.42;arms[1].rotation.z=.42;arms[0].rotation.x=-.25;arms[1].rotation.x=-.25;}
  else if(!input.grab){arms[0].rotation.z=THREE.MathUtils.damp(arms[0].rotation.z,.13,5,dt);arms[1].rotation.z=THREE.MathUtils.damp(arms[1].rotation.z,-.13,5,dt);arms[0].rotation.x=arms[1].rotation.x=0;}
  board.rotation.set(0,skater.rotation.y,state.boardSpin);
  for(const w of board.userData.wheels)w.rotation.x+=state.speed*dt*2.2;
  shadowDisc.position.set(state.x,-.045,state.z);shadowDisc.scale.setScalar(1+Math.min(.5,(state.height||0)*.18));shadowDisc.material.opacity=Math.max(.07,.22-(state.height||0)*.07);
  if(state.grinding&&Math.random()<.42)burst(new THREE.Vector3(state.x+(Math.random()-.5)*.18,.92,state.z+(Math.random()-.5)*.2),1,'spark');
  for(const p of particles){if(!p.mesh.visible)continue;p.life-=dt;if(p.life<=0){p.mesh.visible=false;continue}p.mesh.position.addScaledVector(p.vel,dt);p.vel.y-=3.8*dt;p.mesh.material.opacity=Math.max(0,p.life/p.max);}
  const desiredFov=61+Math.max(0,state.speed-8)*.55;camera.fov=THREE.MathUtils.damp(camera.fov,desiredFov,2.1,dt);camera.updateProjectionMatrix();
  const camOffset=new THREE.Vector3(-steering*.55,4.2+(state.height||0)*.2,9.3+Math.min(1.2,state.speed*.027));
  const desiredCam=new THREE.Vector3(state.x,state.height||0,state.z).add(camOffset);
  state.shake=Math.max(0,state.shake-dt*1.7);
  if(state.shake>0){desiredCam.x+=(Math.random()-.5)*state.shake;desiredCam.y+=(Math.random()-.5)*state.shake*.55;}
  camera.position.lerp(desiredCam,1-Math.exp(-4.3*dt));
  const lookAt=new THREE.Vector3(state.x+steering*.5,1.15+(state.height||0)*.28,state.z-5.3);camera.lookAt(lookAt);
  if(audio){audioNodes.rollGain.gain.setTargetAtTime(.015+Math.min(.11,state.speed*.005),audio.currentTime,.12);audioNodes.osc.frequency.setTargetAtTime(45+state.speed*6,audio.currentTime,.1);audioNodes.grindGain.gain.setTargetAtTime(state.grinding?.08:0,audio.currentTime,.06);}
}

function resize(){renderer.setSize(window.innerWidth,window.innerHeight);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);
function frame(){requestAnimationFrame(frame);const dt=Math.min(.04,clock.getDelta()),time=clock.elapsedTime;update(dt,time);renderer.render(scene,camera);}
// Start view looks down the plaza even before the first run begins.
camera.position.set(0,4.2,12.8);camera.lookAt(0,1.1,-3.5);
frame();
