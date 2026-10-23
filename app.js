import * as THREE from './three.module.js';

const stage = document.getElementById('stage');
const button = document.getElementById('sensor-button');
const permissionGate = document.getElementById('permission-gate');
const permissionMessage = document.getElementById('permission-message');
const instruction = document.getElementById('instruction-text');
const scene = new THREE.Scene();
scene.background = null;
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(0, 1.0, 9.8);
camera.lookAt(0, 0.58, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.appendChild(renderer.domElement);

function studioEnvironment() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const x = c.getContext('2d');
  const bg = x.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#dddfe0'); bg.addColorStop(.5, '#f5f2ea'); bg.addColorStop(1, '#b7b7b0');
  x.fillStyle = bg; x.fillRect(0, 0, 1024, 512);
  x.filter = 'blur(26px)'; x.fillStyle = '#ffffff';
  x.fillRect(55, 30, 175, 420); x.fillRect(570, 45, 90, 350); x.fillRect(760, 75, 180, 270);
  x.filter = 'blur(7px)'; x.fillStyle = '#ffffff';
  x.fillRect(97, 50, 85, 330); x.fillRect(610, 75, 32, 235);
  const texture = new THREE.CanvasTexture(c);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(texture).texture;
  texture.dispose(); pmrem.dispose();
}
studioEnvironment();
scene.add(new THREE.HemisphereLight(0xffffff, 0x82918d, 1.35));
const key = new THREE.DirectionalLight(0xffffff, 1.75); key.position.set(-4, 8, 7); key.castShadow = true;
key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -5; key.shadow.camera.right = 5;
key.shadow.camera.top = 6; key.shadow.camera.bottom = -5; key.shadow.bias = -.0003;
scene.add(key);
const fill = new THREE.DirectionalLight(0xbfd9e6, .85); fill.position.set(4, 1, -5); scene.add(fill);
const warm = new THREE.DirectionalLight(0xffd1a8, .55); warm.position.set(4, 4, 4); scene.add(warm);

// The model stays fixed on screen; device and mouse rotation affect only the flakes.
const globe = new THREE.Group(); globe.position.y = .55; scene.add(globe);
const contents = new THREE.Group(); contents.position.y = -.55; globe.add(contents);
const mat = (color, roughness=.55, metalness=0) => new THREE.MeshStandardMaterial({color,roughness,metalness});
const orange = mat('#b74931', .32, .12);
const orangeLight = mat('#d16143', .42, .04);
const orangeDark = mat('#8c3526', .58, .04);
const waterMat = new THREE.MeshStandardMaterial({color:'#278b91',roughness:.42,metalness:.02,emissive:'#083e48',emissiveIntensity:.10});
const deepWaterMat = new THREE.MeshStandardMaterial({color:'#135d69',roughness:.47,metalness:.03});
const greenMat = mat('#3f866a', .9);
const darkGreenMat = mat('#286a57', .92);
const rockMat = mat('#707b79', .98);
const whiteRockMat = mat('#d9dcd4', .95);
const baseMat = new THREE.MeshPhysicalMaterial({color:'#2d3539',roughness:.32,metalness:.23,clearcoat:.32});

function mesh(geometry, material, parent=contents) {const m=new THREE.Mesh(geometry,material);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function box(w,h,d,material,x,y,z,parent=contents){const m=mesh(new THREE.BoxGeometry(w,h,d),material,parent);m.position.set(x,y,z);return m}
function tube(points,r,material,parent=contents){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),Math.max(16,points.length*3),r,5,false),material,parent)}
function cylinder(rt,rb,h,material,x,y,z){const m=mesh(new THREE.CylinderGeometry(rt,rb,h,64),material);m.position.set(x,y,z);return m}

// Weighty, subtly tapered cast base with a raised top lip.
cylinder(1.52,1.47,.78,baseMat,0,-1.13,0);
cylinder(1.55,1.52,.105,mat('#3a4142',.35,.12),0,-.71,0);
cylinder(1.48,1.51,.085,mat('#11181b',.48),0,-1.54,0);
// Two nested tones give the shallow water depth without crossing the glass.
const deepSea=cylinder(1.42,1.40,.060,deepWaterMat,0,-.603,0);deepSea.castShadow=false;
const upperSea=mesh(new THREE.CylinderGeometry(1.45,1.43,.047,96,1,true),waterMat);upperSea.position.y=-.551;upperSea.castShadow=false;
function seaSurfaceGeometry(radius,height){
  const vertices=[],indices=[],rings=18,segments=96;
  for(let r=0;r<=rings;r++){
    const distance=radius*r/rings;
    for(let s=0;s<=segments;s++){
      const angle=s*Math.PI*2/segments,x=Math.cos(angle)*distance,z=Math.sin(angle)*distance;
      const ripple=(Math.sin(x*7.4+z*3.7)*.002+Math.sin(z*13.0-x*4.2)*.001)*(.35+distance/radius*.65);
      vertices.push(x,height+ripple,z);
    }
  }
  for(let r=0;r<rings;r++)for(let s=0;s<segments;s++){
    const a=r*(segments+1)+s,b=a+segments+1;
    indices.push(a,a+1,b,b,a+1,b+1);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}
const lowerCurrent=mesh(seaSurfaceGeometry(1.42,-.568),new THREE.MeshBasicMaterial({color:'#176b77',transparent:true,opacity:.78,depthWrite:false,side:THREE.DoubleSide}));
lowerCurrent.castShadow=false;lowerCurrent.renderOrder=1;
const surface=mesh(seaSurfaceGeometry(1.44,-.520),new THREE.MeshStandardMaterial({color:'#318b92',roughness:.42,metalness:.01,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide,emissive:'#0a4d55',emissiveIntensity:.08}));
surface.castShadow=false;surface.renderOrder=2;
// Keep the water flush with the seabed. A raised front tube looked like it
// protruded through the glass when viewed from a low angle.
function rock(x,y,z,sx,sy,sz,material,seed){
  const g=new THREE.SphereGeometry(1,22,16),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const vx=p.getX(i),vy=p.getY(i),vz=p.getZ(i);
    const n=1+.13*Math.sin(vx*9+seed)*Math.sin(vz*13-seed)+.07*Math.cos(vy*15+seed);
    let wx=x+vx*n*sx,wy=Math.max(-.59,y+vy*n*sy),wz=z+vz*n*sz;
    // Clip each sculpted rock to the *inside* of the glass dome.
    const d=Math.hypot(wx,wy-.65,wz);
    if(d>1.87){const q=1.87/d;wx*=q;wy=.65+(wy-.65)*q;wz*=q}
    p.setXYZ(i,(wx-x)/sx,(wy-y)/sy,(wz-z)/sz);
  }
  g.computeVertexNormals();const m=mesh(g,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);return m
}
// Headlands wrap into the distance on either side of the span.
rock(1.14,-.24,-.35,.34,.43,.42,greenMat,1);
rock(1.28,-.32,.10,.27,.36,.34,darkGreenMat,2);
rock(1.24,-.10,-.42,.29,.50,.38,greenMat,7);
rock(1.00,-.40,.48,.31,.27,.31,greenMat,3);
rock(-1.14,-.32,-.27,.29,.35,.36,rockMat,4);
rock(-1.13,-.22,-.42,.24,.36,.29,rockMat,8);
rock(-1.19,-.39,.32,.24,.27,.29,rockMat,5);
rock(-.91,-.40,.60,.25,.20,.22,whiteRockMat,6);
for(let i=0;i<16;i++){const a=i*1.7;let x=1.09+Math.sin(a)*.22,z=Math.cos(a*1.3)*.42;rock(x,-.11+Math.sin(a*.6)*.14,z,.045+Math.random()*.05,.05+Math.random()*.07,.05+Math.random()*.05,i%4?greenMat:darkGreenMat,i)}
for(let i=0;i<14;i++){const x=-1.12+Math.sin(i*3.1)*.14,z=-.68+i*.09;rock(x,-.29,z,.045,.045,.06,i%3?rockMat:whiteRockMat,i)}

// Miniature bridge: four tower legs, crossbeams, road, railings and suspended cables.
const deck=box(3.36,.115,.33,orangeDark,0,.25,0);deck.castShadow=true;
box(3.37,.022,.29,orangeLight,0,.32,0);
for(const z of [-.19,.19]){
  box(3.43,.055,.025,orangeLight,0,.43,z);
  box(3.43,.024,.022,orange,0,.63,z);
  for(let x=-1.65;x<=1.65;x+=.13)box(.017,.22,.018,orange,x,.53,z);
}
for(const x of [-.9,.9]){
  for(const z of [-.19,.19]){
    box(.13,2.12,.12,orange,x,.71,z);
    box(.155,.24,.16,orangeDark,x,-.36,z);
    box(.2,.055,.18,orangeLight,x,1.78,z);
  }
  for(const y of [.67,1.12,1.55])box(.15,.075,.52,orangeLight,x,y,0);
}
function cableY(x){const a=Math.abs(x);if(a<=.9)return .67+1.10*(a/.9)**2;const t=(a-.9)/.78;return 1.77-1.26*(t*t)}
for(const z of [-.23,.23]){
  const pts=[];for(let i=0;i<=92;i++){const x=-1.68+i*3.36/92;pts.push(new THREE.Vector3(x,cableY(x),z))}
  tube(pts,.026,orangeLight);
  for(let x=-1.64;x<=1.65;x+=.125){if(Math.abs(Math.abs(x)-.9)<.08)continue;const top=cableY(x);if(top>.50){const m=box(.012,top-.47,.012,orange,x,(top+.47)/2,z);m.castShadow=false}}
}
for(const x of [-1.68,1.68])box(.07,.34,.36,orange,x,.43,0);

// The real globe's fog is a dense cloud of tiny silver flakes that hangs in water.
const lowPower=matchMedia('(pointer:coarse)').matches||(typeof navigator.deviceMemory==='number'&&navigator.deviceMemory<=4);
const fogCount=lowPower?12000:18000, glitterCount=lowPower?36000:58000, total=fogCount+glitterCount;
const positions=new Float32Array(total*3),velocity=new Float32Array(total*3);
const fallFactor=new Float32Array(total),wallRadius=new Float32Array(total);
let energy=0,burstTime=0;
function randomPoint(){let x,y,z;do{x=(Math.random()-.5)*2.8;y=-.27+Math.pow(Math.random(),.82)*2.55;z=(Math.random()-.5)*2.8}while(x*x+(y-.65)**2+z*z>3.1);return [x,y,z]}
for(let i=0;i<total;i++){
  positions.set(randomPoint(),i*3);
  fallFactor[i]=.55+Math.random()*.9;
  // A little depth at the wall keeps settled glitter from becoming a flat white arc.
  wallRadius[i]=1.965-Math.random()*(i<fogCount?.24:.18);
}
const fogPos=new Float32Array(fogCount*3),fogSize=new Float32Array(fogCount),fogAlpha=new Float32Array(fogCount),fogSeed=new Float32Array(fogCount);
for(let i=0;i<fogCount;i++){
  fogPos.set(positions.subarray(i*3,i*3+3),i*3);
  fogSize[i]=i%11===0?.034+Math.random()*.021:.013+Math.random()*.020;
  fogAlpha[i]=i%11===0?.22+Math.random()*.10:.24+Math.random()*.15;
  fogSeed[i]=Math.random()*20;
}
const fogGeometry=new THREE.BufferGeometry();
fogGeometry.setAttribute('position',new THREE.BufferAttribute(fogPos,3));
fogGeometry.setAttribute('aSize',new THREE.BufferAttribute(fogSize,1));
fogGeometry.setAttribute('aOpacity',new THREE.BufferAttribute(fogAlpha,1));
fogGeometry.setAttribute('aSeed',new THREE.BufferAttribute(fogSeed,1));
const fogMaterial=new THREE.ShaderMaterial({
  uniforms:{uScale:{value:800},uEnergy:{value:0},uTime:{value:0}},
  vertexShader:`attribute float aSize;attribute float aOpacity;attribute float aSeed;uniform float uScale;varying float vOpacity;varying float vSeed;varying float vTop;varying float vShell;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(aSize*uScale/-mv.z,2.,72.);vOpacity=aOpacity;vSeed=aSeed;vTop=smoothstep(1.55,2.45,position.y);vShell=smoothstep(1.55,1.95,length(position-vec3(0.,.65,0.)));}`,
  fragmentShader:`varying float vOpacity;varying float vTop;varying float vShell;void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;float a=exp(-r*r*5.5)*vOpacity*.58*mix(1.,.30,vTop)*mix(1.,.25,vShell);gl_FragColor=vec4(.83,.88,.89,a);}`,
  transparent:true,depthWrite:false,depthTest:true,blending:THREE.NormalBlending,toneMapped:false
});
const fogPoints=new THREE.Points(fogGeometry,fogMaterial);fogPoints.frustumCulled=false;contents.add(fogPoints);

const glitterGeometry=new THREE.BufferGeometry(),glitterPos=new Float32Array(glitterCount*3);
const glitterSize=new Float32Array(glitterCount),glitterLum=new Float32Array(glitterCount),glitterSeed=new Float32Array(glitterCount);
for(let i=0;i<glitterCount;i++){
  glitterPos.set(positions.subarray((fogCount+i)*3,(fogCount+i)*3+3),i*3);
  const rare=i%29===0;
  glitterSize[i]=rare?.066+Math.random()*.040:.019+Math.random()*.025;
  glitterLum[i]=rare?.83+Math.random()*.17:.48+Math.random()*.47;
  glitterSeed[i]=Math.random()*30;
}
glitterGeometry.setAttribute('position',new THREE.BufferAttribute(glitterPos,3));
glitterGeometry.setAttribute('aSize',new THREE.BufferAttribute(glitterSize,1));
glitterGeometry.setAttribute('aLum',new THREE.BufferAttribute(glitterLum,1));
glitterGeometry.setAttribute('aSeed',new THREE.BufferAttribute(glitterSeed,1));
const glitterMaterial=new THREE.ShaderMaterial({
  uniforms:{uScale:{value:800},uEnergy:{value:0},uTime:{value:0}},
  vertexShader:`attribute float aSize;attribute float aLum;attribute float aSeed;uniform float uScale;varying float vLum;varying float vSeed;varying float vTop;varying float vShell;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(aSize*uScale/-mv.z,1.,10.);vLum=aLum;vSeed=aSeed;vTop=smoothstep(1.55,2.45,position.y);vShell=smoothstep(1.55,1.95,length(position-vec3(0.,.65,0.)));}`,
  fragmentShader:`uniform float uTime;varying float vLum;varying float vSeed;varying float vTop;varying float vShell;void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;float core=exp(-r*r*11.);float cross=(exp(-abs(p.x)*26.)*exp(-abs(p.y)*5.)+exp(-abs(p.y)*26.)*exp(-abs(p.x)*5.))*.15;float twinkle=.82+.18*sin(uTime*3.+vSeed*9.);float a=(core+cross)*vLum*twinkle*.27*mix(1.,.30,vTop)*mix(1.,.25,vShell);vec3 c=mix(vec3(.62,.72,.76),vec3(1.,1.,.98),vLum);gl_FragColor=vec4(c,a);}`,
  transparent:true,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,toneMapped:false
});
const glitters=new THREE.Points(glitterGeometry,glitterMaterial);glitters.frustumCulled=false;contents.add(glitters);

// A refractive physical shell plus directional highlights gives the globe visual thickness.
// The photo has a wide glass foot on the base, so use a cut sphere rather than a full ball.
const domeArc=2.265;
const glass=new THREE.Mesh(new THREE.SphereGeometry(2.05,72,48,0,Math.PI*2,0,domeArc),new THREE.MeshPhysicalMaterial({color:'#e9f5f5',metalness:0,roughness:.04,transmission:.16,transparent:true,opacity:.12,depthWrite:false,ior:1.47,clearcoat:1,clearcoatRoughness:.018,envMapIntensity:1.3,side:THREE.FrontSide}));
glass.position.y=.65;glass.castShadow=false;glass.receiveShadow=false;glass.renderOrder=4;contents.add(glass);
const rim=new THREE.Mesh(new THREE.SphereGeometry(2.062,64,40,0,Math.PI*2,0,domeArc),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.FrontSide,uniforms:{},vertexShader:`varying vec3 vNormal;varying vec3 vView;varying vec3 vPos;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vNormal=normalize(normalMatrix*normal);vView=normalize(-mv.xyz);vPos=position;gl_Position=projectionMatrix*mv;}`,fragmentShader:`varying vec3 vNormal;varying vec3 vView;varying vec3 vPos;void main(){float f=pow(1.-max(dot(normalize(vNormal),normalize(vView)),0.),3.3);float shine=exp(-pow((vPos.x+1.12)*1.8,2.))*exp(-pow((vPos.y-1.4)*.75,2.))*.26;vec3 col=mix(vec3(.73,.88,.91),vec3(1.),shine);gl_FragColor=vec4(col,clamp(f*.55+shine,0.,.72));}`}));
rim.position.y=.65;rim.renderOrder=5;contents.add(rim);
const collar=cylinder(1.55,1.55,.09,mat('#333c3e',.22,.28),0,-.72,0);collar.castShadow=false;

// Contact shadow under the collectible.
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
const sx=shadowCanvas.getContext('2d');const sg=sx.createRadialGradient(64,64,10,64,64,64);sg.addColorStop(0,'#33404470');sg.addColorStop(1,'#33404400');sx.fillStyle=sg;sx.fillRect(0,0,128,128);
const contact=new THREE.Mesh(new THREE.PlaneGeometry(5.5,3.8),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));contact.rotation.x=-Math.PI/2;contact.position.y=-1.61;scene.add(contact);

let targetX=0,targetY=0,targetZ=0,dragging=false,lastPointer=null,lastPointerVelocity=0;
function throwFog(force,dx=0,dy=0){
  const n=Math.min(3.1,Math.max(.25,force));
  energy=Math.min(4.5,energy+n);burstTime=performance.now();
  instruction.textContent=n>1.5?'The fog tumbles as you flip the globe':'The silver fog is moving';
  for(let i=0;i<total;i++){
    const j=i*3;
    // Stir without teleporting particles or overriding their falling direction.
    velocity[j]+=(Math.random()-.5)*.003*n+dx*.00010;
    velocity[j+1]+=(Math.random()-.5)*.001*n-dy*.00006;
    velocity[j+2]+=(Math.random()-.5)*.003*n;
  }
}
function releaseFlakes(){
  energy=Math.min(4.5,energy+2.0);burstTime=performance.now();
  instruction.textContent='Silver flakes swirl';
  for(let i=0;i<total;i++){
    const j=i*3;
    const angle=Math.random()*Math.PI*2;
    const spread=.012+Math.random()*.038;
    velocity[j]+=Math.cos(angle)*spread;
    velocity[j+1]-=.008+Math.random()**2*.070;
    velocity[j+2]+=Math.sin(angle)*spread;
  }
}
stage.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse')return;
  dragging=true;lastPointer={x:e.clientX,y:e.clientY,t:performance.now()};
  lastPointerVelocity=0;stage.classList.add('grabbing');stage.setPointerCapture(e.pointerId)
});
stage.addEventListener('pointermove',e=>{
  if(!dragging||e.pointerType!=='mouse')return;
  const now=performance.now(),dx=e.clientX-lastPointer.x,dy=e.clientY-lastPointer.y;
  const dt=Math.max(8,now-lastPointer.t),speed=Math.hypot(dx,dy)/dt;
  targetY+=dx*.004;
  targetX+=dy*.018; // About 175 px simulates turning the phone over.
  targetZ=THREE.MathUtils.clamp(targetZ-dx*.012,-1.35,1.35);
  if(Math.abs(dx)>1)setSpin(0,0,-dx/dt*140,now);
  if(speed>2.3&&now-burstTime>400)throwFog(.42,dx,dy);
  lastPointer={x:e.clientX,y:e.clientY,t:now};lastPointerVelocity=speed
});
function endDrag(){dragging=false;stage.classList.remove('grabbing')}
stage.addEventListener('pointerup',endDrag);stage.addEventListener('pointercancel',endDrag);

let sensorOn=false,receivedMotion=false,receivedOrientation=false,lastAccel=null,lastShake=0;
const measuredGravity=new THREE.Vector3(),orientationGravity=new THREE.Vector3(0,-1,0);
const smoothedGravity=new THREE.Vector3(0,-1,0);
const linearInput=new THREE.Vector3(),linearFlow=new THREE.Vector3();
const spinInput=new THREE.Vector3(),spinFlow=new THREE.Vector3(),still=new THREE.Vector3();
const sensorEuler=new THREE.Euler(0,0,0,'ZXY');
const sensorOrientation=new THREE.Quaternion(),previousSensorOrientation=new THREE.Quaternion(),sensorDelta=new THREE.Quaternion();
let hasGravitySample=false,gravityLastAt=0,orientationLastAt=0,sensorStartedAt=0;
let latestBeta=null,sensorPolarity=null,polarityCheckedWithOrientation=false;
let linearLastAt=0,spinLastAt=0,gyroLastAt=0,hasSensorOrientation=false;
function setSpin(x,y,z,now){
  const degreesPerSecond=Math.hypot(x,y,z);
  if(!Number.isFinite(degreesPerSecond)||degreesPerSecond<8)return false;
  spinInput.set(x,y,z).multiplyScalar(Math.PI/180).clampLength(0,2.4);
  spinLastAt=now;
  return true;
}
function motion(e){
  const now=performance.now();
  receivedMotion=true;
  const rate=e.rotationRate;
  if(rate&&[rate.alpha,rate.beta,rate.gamma].some(Number.isFinite)){
    if(setSpin(rate.alpha||0,rate.beta||0,rate.gamma||0,now))gyroLastAt=now;
  }
  const free=e.acceleration,hasFree=free&&[free.x,free.y,free.z].some(Number.isFinite);
  const a=hasFree?free:e.accelerationIncludingGravity;if(!a)return;
  const x=a.x||0,y=a.y||0,z=a.z||0;
  const mag=hasFree?Math.hypot(x,y,z):lastAccel?Math.hypot(x-lastAccel.x,y-lastAccel.y,z-lastAccel.z):0;
  lastAccel={x,y,z};
  if(hasFree){
    // The water keeps moving briefly opposite a sideways jolt of the phone.
    linearInput.set(-x,-y,-z).clampLength(0,8);
    linearLastAt=now;
  }
  // Browsers disagree on the sign of accelerationIncludingGravity. Determine
  // the polarity from the phone's upright orientation instead of assuming it.
  if(e.accelerationIncludingGravity){
    const raw=e.accelerationIncludingGravity;
    if([raw.x,raw.y,raw.z].every(Number.isFinite)){
      const current=new THREE.Vector3(raw.x,raw.y,raw.z);
      const strength=current.length();
      if(strength>7.2&&strength<12.2){
        const y=current.y/strength;
        const uprightness=latestBeta===null?0:Math.sin(THREE.MathUtils.degToRad(latestBeta));
        const orientationUsable=Math.abs(uprightness)>.65&&Math.abs(y)>.55;
        if(orientationUsable&&!polarityCheckedWithOrientation){
          const corrected=-Math.sign(uprightness*y);
          if(sensorPolarity!==null&&sensorPolarity!==corrected){
            smoothedGravity.copy(current).multiplyScalar(corrected/strength);
          }
          sensorPolarity=corrected;
          polarityCheckedWithOrientation=true;
        }else if(sensorPolarity===null&&now-sensorStartedAt>400&&Math.abs(y)>.55){
          // Orientation permission can be unavailable; ask users to start upright.
          sensorPolarity=-Math.sign(y);
        }
        if(sensorPolarity!==null){
          measuredGravity.copy(current).multiplyScalar(sensorPolarity/strength);
          hasGravitySample=true;
          gravityLastAt=now;
        }
      }
    }
  }
  if(mag>13&&now-lastShake>400){throwFog(Math.min(.55,mag/45),x*2,y*2);lastShake=now}
}
function orientation(e){
  if(e.beta==null||e.gamma==null)return;
  receivedOrientation=true;
  latestBeta=e.beta;
  const now=performance.now();
  const interval=(now-orientationLastAt)/1000;
  sensorEuler.set(
    THREE.MathUtils.degToRad(e.beta),
    THREE.MathUtils.degToRad(e.gamma),
    THREE.MathUtils.degToRad(Number.isFinite(e.alpha)?e.alpha:0),
    'ZXY'
  );
  sensorOrientation.setFromEuler(sensorEuler);
  if(hasSensorOrientation&&interval>.012&&interval<.3&&now-gyroLastAt>250){
    // The orientation delta is converted back into device-local axes, so a
    // portrait phone turning left/right still stirs the flakes without a gyro.
    sensorDelta.copy(previousSensorOrientation).invert().multiply(sensorOrientation);
    if(sensorDelta.w<0)sensorDelta.set(-sensorDelta.x,-sensorDelta.y,-sensorDelta.z,-sensorDelta.w);
    const sinHalf=Math.hypot(sensorDelta.x,sensorDelta.y,sensorDelta.z);
    if(sinHalf>1e-5){
      const rate=THREE.MathUtils.radToDeg(2*Math.atan2(sinHalf,sensorDelta.w))/interval/sinHalf;
      setSpin(sensorDelta.x*rate,sensorDelta.y*rate,sensorDelta.z*rate,now);
    }
  }
  previousSensorOrientation.copy(sensorOrientation);hasSensorOrientation=true;
  orientationLastAt=now;
  const beta=THREE.MathUtils.degToRad(e.beta),gamma=THREE.MathUtils.degToRad(e.gamma);
  // Device orientation is Z-X-Y. Heading does not affect the direction of down.
  orientationGravity.set(
    Math.sin(gamma)*Math.cos(beta),
    -Math.sin(beta),
    -Math.cos(gamma)*Math.cos(beta)
  ).normalize();
}
function startSensors(){
  if(!sensorOn){
    sensorStartedAt=performance.now();
    if(typeof DeviceMotionEvent!=='undefined')window.addEventListener('devicemotion',motion);
    if(typeof DeviceOrientationEvent!=='undefined')window.addEventListener('deviceorientation',orientation);
    sensorOn=true;
  }
  permissionGate.hidden=true;
  instruction.textContent='Try flipping your phone upside down and back';
  setTimeout(()=>{
    if(!receivedMotion&&!receivedOrientation){
      permissionGate.hidden=false;
      permissionMessage.textContent='No motion data received. Check your browser motion settings.';
    }
  },3500);
}
async function enableSensors(){
  if(!window.isSecureContext){
    permissionMessage.textContent='Phone motion sensors require HTTPS.';
    return;
  }
  const hasMotion=typeof DeviceMotionEvent!=='undefined';
  const hasOrientation=typeof DeviceOrientationEvent!=='undefined';
  if(!hasMotion&&!hasOrientation){
    permissionMessage.textContent='Motion sensors are unavailable in this browser.';
    return;
  }
  button.disabled=true;
  try{
    let motionGranted=false;
    let orientationGranted=false;
    if(hasMotion){
      motionGranted=typeof DeviceMotionEvent.requestPermission==='function'?
        await DeviceMotionEvent.requestPermission()==='granted':true;
    }
    if(hasOrientation){
      try{
        orientationGranted=typeof DeviceOrientationEvent.requestPermission==='function'?
          await DeviceOrientationEvent.requestPermission()==='granted':true;
      }catch{orientationGranted=false}
    }
    if(!motionGranted&&!orientationGranted){
      permissionMessage.textContent='Motion access is required. Check your browser settings and tap Allow again.';
      return;
    }
    startSensors();
  }catch{
    permissionMessage.textContent='Unable to request motion access. Check your browser settings.';
  }finally{button.disabled=false}
}
button.addEventListener('click',enableSensors);
if(matchMedia('(pointer:coarse)').matches){
  const needsPrompt=(typeof DeviceMotionEvent!=='undefined'&&typeof DeviceMotionEvent.requestPermission==='function')||
    (typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function');
  if(!window.isSecureContext)permissionMessage.textContent='Phone motion sensors require HTTPS.';
  else if(!needsPrompt)enableSensors();
}else permissionGate.hidden=true;
if(matchMedia('(hover:hover) and (pointer:fine)').matches){instruction.textContent='Drag up and down to flip the globe'}

function resize(){
  const w=stage.clientWidth,h=stage.clientHeight;
  camera.aspect=w/h;camera.fov=w<600?38:34;
  const radians=THREE.MathUtils.degToRad(camera.fov);
  const diameter=Math.min(w*.83,h*.73);
  camera.position.z=THREE.MathUtils.clamp(2.05*h/(diameter*Math.tan(radians/2)),7,18);
  camera.updateProjectionMatrix();renderer.setSize(w,h,false);
  const scale=h*renderer.getPixelRatio()/(2*Math.tan(radians/2));
  fogMaterial.uniforms.uScale.value=scale;
  glitterMaterial.uniforms.uScale.value=scale;
}
resize();window.addEventListener('resize',resize);
const clock=new THREE.Clock();
const gravityLocal=new THREE.Vector3(),inverseRotation=new THREE.Quaternion();
const previousGravity=new THREE.Vector3(0,-1,0);
const virtualRotation=new THREE.Euler();
const spinAxis=new THREE.Vector3(),spinRotation=new THREE.Quaternion(),spinMatrix=new THREE.Matrix4();
let renderTime=0,inverted=false,releasePending=false,releaseCooldown=0;
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04),step=dt*60;
  const now=performance.now();
  renderTime+=dt;
  virtualRotation.x=THREE.MathUtils.damp(virtualRotation.x,targetX,7,dt);
  virtualRotation.y=THREE.MathUtils.damp(virtualRotation.y,targetY,7,dt);
  virtualRotation.z=THREE.MathUtils.damp(virtualRotation.z,targetZ,7,dt);
  inverseRotation.setFromEuler(virtualRotation).invert();
  if(hasGravitySample&&now-gravityLastAt<1200){
    smoothedGravity.lerp(measuredGravity,1-Math.exp(-dt*7));
    gravityLocal.copy(smoothedGravity);
  }else if(sensorOn&&receivedOrientation&&now-orientationLastAt<1200){
    smoothedGravity.lerp(orientationGravity,1-Math.exp(-dt*7));
    gravityLocal.copy(smoothedGravity);
  }else gravityLocal.set(0,-1,0).applyQuaternion(inverseRotation);
  // A quick change of tilt carries the suspended flakes across the globe.
  const sideJoltX=THREE.MathUtils.clamp(gravityLocal.x-previousGravity.x,-.12,.12);
  const sideJoltZ=THREE.MathUtils.clamp(gravityLocal.z-previousGravity.z,-.12,.12);
  previousGravity.copy(gravityLocal);
  linearFlow.lerp(now-linearLastAt<220?linearInput:still,1-Math.exp(-dt*12));
  spinFlow.lerp(now-spinLastAt<250?spinInput:still,1-Math.exp(-dt*(now-spinLastAt<250?10:3.5)));
  const spinning=spinFlow.lengthSq()>.0025,moving=linearFlow.lengthSq()>.01;
  if(spinning){
    const rate=spinFlow.length();
    spinAxis.copy(spinFlow).multiplyScalar(1/rate);
    spinRotation.setFromAxisAngle(spinAxis,-rate*.008*step);
    spinMatrix.makeRotationFromQuaternion(spinRotation);
  }
  const rotation=spinMatrix.elements;
  const spinLift=spinning?Math.min(spinFlow.length(),2.4)*.000013*step:0;
  // Hysteresis prevents a half-turned phone from repeatedly firing the release.
  if(!inverted&&gravityLocal.y>.18)inverted=true;
  else if(inverted&&gravityLocal.y<-.18){inverted=false;releasePending=true}
  if(releasePending&&gravityLocal.y<-.90){
    releaseFlakes();releasePending=false;releaseCooldown=1.6;
  }
  releaseCooldown=Math.max(0,releaseCooldown-dt);
  energy*=Math.pow(.996,step);
  if(performance.now()-burstTime>2900&&burstTime>0){
    instruction.textContent=matchMedia('(hover:hover) and (pointer:fine)').matches?
      'Drag up and down to flip the globe':'Try flipping your phone again';
  }
  // Viscous water limits fall speed. The stronger inverted drift gathers flakes
  // without an abrupt, perfectly flat cap; upright flakes stay suspended longer.
  const invertedPull=THREE.MathUtils.smoothstep(gravityLocal.y,-.25,.85);
  const damping=Math.pow(inverted?.977:releaseCooldown>0?.965:.983,step);
  for(let i=0;i<total;i++){
    const j=i*3;
    let x=positions[j],y=positions[j+1],z=positions[j+2];
    const baseGravity=(i<fogCount?.000009:.000018)*fallFactor[i];
    const g=baseGravity*(1+invertedPull*27);
    const lateralG=baseGravity*10;
    velocity[j]+=gravityLocal.x*lateralG*step+sideJoltX*.012;
    velocity[j+1]+=gravityLocal.y*g*step;
    velocity[j+2]+=gravityLocal.z*lateralG*step+sideJoltZ*.012;
    if(spinLift&&y<.28)velocity[j+1]+=spinLift*Math.min(1,(.28-y)*1.6);
    if(moving){
      const inertia=.00022*step;
      velocity[j]+=linearFlow.x*inertia;
      velocity[j+1]+=linearFlow.y*inertia;
      velocity[j+2]+=linearFlow.z*inertia;
    }
    if(energy>.015){
      velocity[j]+=(Math.random()-.5)*energy*.00025*step;
      velocity[j+1]+=(Math.random()-.5)*energy*.00010*step;
      velocity[j+2]+=(Math.random()-.5)*energy*.00025*step;
      if(i<fogCount){velocity[j]+=-z*energy*.000035*step;velocity[j+2]+=x*energy*.000035*step}
    }
    velocity[j]*=damping;velocity[j+1]*=damping;velocity[j+2]*=damping;
    x+=velocity[j]*step;y+=velocity[j+1]*step;z+=velocity[j+2]*step;
    if(spinning){
      // Rotate suspended water around the globe's centre. Rotating positions
      // preserves their radius, unlike a perpetual tangential force that
      // drives glitter into an artificial bright ring against the glass.
      const ox=x,oy=y-.65,oz=z;
      x=rotation[0]*ox+rotation[4]*oy+rotation[8]*oz;
      y=.65+rotation[1]*ox+rotation[5]*oy+rotation[9]*oz;
      z=rotation[2]*ox+rotation[6]*oy+rotation[10]*oz;
    }
    // Suspended flakes cannot leave the inner wall or pass through the model's floor.
    const d=Math.hypot(x,y-.65,z);
    const limit=wallRadius[i];
    if(d>limit){
      const nx=x/d,ny=(y-.65)/d,nz=z/d;
      x=nx*limit;y=.65+ny*limit;z=nz*limit;
      const outward=velocity[j]*nx+velocity[j+1]*ny+velocity[j+2]*nz;
      if(outward>0){velocity[j]-=outward*nx;velocity[j+1]-=outward*ny;velocity[j+2]-=outward*nz}
      velocity[j]*=.98;velocity[j+1]*=.98;velocity[j+2]*=.98;
    }
    if(y<-.31){y=-.31;if(velocity[j+1]<0)velocity[j+1]=0;velocity[j]*=.84;velocity[j+2]*=.84}
    positions[j]=x;positions[j+1]=y;positions[j+2]=z;
    if(i<fogCount){fogPos[j]=x;fogPos[j+1]=y;fogPos[j+2]=z}
    else{const q=(i-fogCount)*3;glitterPos[q]=x;glitterPos[q+1]=y;glitterPos[q+2]=z}
  }
  fogGeometry.attributes.position.needsUpdate=true;
  glitterGeometry.attributes.position.needsUpdate=true;
  fogMaterial.uniforms.uEnergy.value=energy;
  fogMaterial.uniforms.uTime.value=renderTime;
  glitterMaterial.uniforms.uEnergy.value=energy;
  glitterMaterial.uniforms.uTime.value=renderTime;
  renderer.render(scene,camera)
}
animate();
