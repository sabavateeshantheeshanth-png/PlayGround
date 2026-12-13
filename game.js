import * as THREE from './vendor/three.module.js';

const canvas=document.getElementById('game');
const mcanvas=document.getElementById('mapCanvas'),mctx=mcanvas.getContext('2d');
let started=false,last=0,t=0,wanted=0,cash=1250,keys={},touchDir={x:0,y:0};
const world={w:3600,h:3600};
const player={x:1800,y:1900,vx:0,vy:0,a:0,health:100,inCar:null};
const roads=[];for(let p=120;p<world.w;p+=300)roads.push(p);
const buildings=[];for(let gx=0;gx<roads.length-1;gx++)for(let gy=0;gy<roads.length-1;gy++){let x=roads[gx]+35,y=roads[gy]+35,w=230,h=230;if((gx*7+gy)%5===0){w=180;h=170}buildings.push({x,y,w,h,hue:(gx*3+gy*5)%360});}

const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x78b7c2);scene.fog=new THREE.Fog(0x78b7c2,900,2600);
const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,5000);camera.position.set(1800,650,2150);
const hemi=new THREE.HemisphereLight(0xb9efff,0x31462f,1.55);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffdfaa,2.4);sun.position.set(-800,1400,-500);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-900;sun.shadow.camera.right=900;sun.shadow.camera.top=900;sun.shadow.camera.bottom=-900;sun.shadow.camera.far=2600;scene.add(sun);

function mat(color,rough=.8,metal=0){return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});}
const ground=new THREE.Mesh(new THREE.PlaneGeometry(world.w,world.h),mat(0x78906a,.95));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const roadMat=mat(0x20282b,.9);const curbMat=mat(0xcbbf9b,.82);
for(const r of roads){const roadV=new THREE.Mesh(new THREE.BoxGeometry(210,.18,world.h),roadMat);roadV.position.set(r,.11,world.h/2);roadV.receiveShadow=true;scene.add(roadV);const roadH=new THREE.Mesh(new THREE.BoxGeometry(world.w,.18,210),roadMat);roadH.position.set(world.w/2,.12,r);roadH.receiveShadow=true;scene.add(roadH);for(let z=80;z<world.h;z+=44){const dash=new THREE.Mesh(new THREE.BoxGeometry(3,.025,18),mat(0xeedb78,.5));dash.position.set(r-.1,.23,z);scene.add(dash);}for(let x=80;x<world.w;x+=44){const dash=new THREE.Mesh(new THREE.BoxGeometry(18,.025,3),mat(0xeedb78,.5));dash.position.set(x,.24,r);scene.add(dash)}}
for(let i=0;i<world.w;i+=300){for(let j=0;j<world.h;j+=300){const z=new THREE.Mesh(new THREE.BoxGeometry(280,.12,280),mat(((i/300+j/300)%2)?0x91a481:0x829873,.95));z.position.set(i+30,.08,j+30);z.receiveShadow=true;scene.add(z)}}

for(const b of buildings){const h=110+(b.hue%5)*28;const group=new THREE.Group();const shell=new THREE.Mesh(new THREE.BoxGeometry(b.w,h,b.h),mat(new THREE.Color().setHSL((b.hue%360)/360,.24,.23),.72,.04));shell.position.y=h/2;shell.castShadow=true;shell.receiveShadow=true;group.add(shell);const roof=new THREE.Mesh(new THREE.BoxGeometry(b.w*.92,8,b.h*.92),mat(0x18242a,.65));roof.position.y=h+4;group.add(roof);const windowMat=mat(b.hue%2?0x76d4d1:0xffcf67,.25,.15);for(let yy=22;yy<h-12;yy+=38)for(let xx=-b.w/2+20;xx<b.w/2-10;xx+=38){const lit=(Math.abs(Math.floor(xx+yy+b.hue))%7)<3;if(lit){const win=new THREE.Mesh(new THREE.PlaneGeometry(14,10),windowMat);win.position.set(xx,yy,b.h/2+.02);group.add(win);const winBack=win.clone();winBack.position.z=-b.h/2-.02;winBack.rotation.y=Math.PI;group.add(winBack)}}group.position.set(b.x+b.w/2,0,b.y+b.h/2);scene.add(group)}
// Beach and ocean
const beach=new THREE.Mesh(new THREE.BoxGeometry(world.w,2,180),mat(0xe7c58b,.95));beach.position.set(world.w/2,.2,world.h-90);scene.add(beach);
const water=new THREE.Mesh(new THREE.PlaneGeometry(world.w,280),new THREE.MeshPhysicalMaterial({color:0x2789a0,roughness:.18,metalness:.05,transparent:true,opacity:.92}));water.rotation.x=-Math.PI/2;water.position.set(world.w/2,1.5,world.h+100);scene.add(water);

function makeCar(color){const g=new THREE.Group();const paint=mat(color,.38,.18);const dark=mat(0x10181b,.3,.55);const glass=mat(0x18323b,.12,.45);const body=new THREE.Mesh(new THREE.BoxGeometry(62,14,32),paint);body.position.y=12;body.castShadow=true;g.add(body);const hood=new THREE.Mesh(new THREE.BoxGeometry(22,5,30),paint);hood.position.set(24,22,0);hood.castShadow=true;g.add(hood);const cabin=new THREE.Mesh(new THREE.BoxGeometry(27,16,28),glass);cabin.position.set(-5,24,0);cabin.castShadow=true;g.add(cabin);for(const x of [-20,20])for(const z of [-17,17]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(7,7,6,16),dark);wheel.rotation.x=Math.PI/2;wheel.position.set(x,7,z);wheel.castShadow=true;g.add(wheel)}const head=new THREE.Mesh(new THREE.BoxGeometry(2,5,7),mat(0xfff1b8,.2,.2));head.position.set(32,13,-10);g.add(head.clone());head.position.z=10;g.add(head);return g}

const palettes=['#ffcf45','#ef4e86','#35c6d4','#8f74ff','#eef1ee','#f47745'];
const cars=[];
for(let i=0;i<24;i++){let vertical=i%2===0,lane=roads[(i*3)%roads.length]+(i%4<2?35:-35);const c={x:vertical?lane:(i*137)%world.w,y:vertical?(i*127)%world.h:lane,angle:vertical?(i%4<2?Math.PI/2:-Math.PI/2):(i%4<2?0:Math.PI),speed:60+(i%5)*12,color:palettes[i%palettes.length],p:vertical?'v':'h',traffic:true,player:false};c.mesh=makeCar(c.color);c.mesh.position.set(c.x,0,c.y);c.mesh.rotation.y=-c.angle;scene.add(c.mesh);cars.push(c)}

function makePerson(shirt,pants){const g=new THREE.Group();const skin=mat(0xd69b78,.72);const shirtMat=mat(shirt,.8);const pantsMat=mat(pants,.85);const torso=new THREE.Mesh(new THREE.CapsuleGeometry(6,15,4,8),shirtMat);torso.position.y=24;torso.castShadow=true;g.add(torso);const head=new THREE.Mesh(new THREE.SphereGeometry(7,12,8),skin);head.position.y=43;head.castShadow=true;g.add(head);for(const z of [-4,4]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(3,12,3,6),pantsMat);leg.position.set(z,7,0);leg.castShadow=true;g.add(leg)}g.scale.setScalar(1.15);return g}
const pedestrians=[];for(let i=0;i<34;i++){const axis=i%2===0,street=roads[(i*5+2)%roads.length]+(i%4<2?126:-126);const p={x:axis?street:(i*193)%world.w,y:axis?(i*167)%world.h:street,axis,dir:i%2?1:-1,phase:i*1.7,shirt:['#eb9d72','#549eaa','#d9c46b','#826a9f','#e17d89'][i%5],pants:['#243a50','#342e33','#3e4b45'][i%3]};p.mesh=makePerson(p.shirt,p.pants);p.mesh.position.set(p.x,0,p.y);scene.add(p.mesh);pedestrians.push(p)}
const playerMesh=makePerson('#ff4aa2','#3a3153');scene.add(playerMesh);

let mission={stage:0,x:1260,y:1050};
const marker=new THREE.Mesh(new THREE.CylinderGeometry(34,34,4,32),new THREE.MeshBasicMaterial({color:0xffeb68,transparent:true,opacity:.38,depthWrite:false}));marker.position.set(mission.x,3,mission.y);scene.add(marker);
const beacon=new THREE.Mesh(new THREE.ConeGeometry(18,55,24),new THREE.MeshBasicMaterial({color:0xffeb68,transparent:true,opacity:.85}));beacon.position.set(mission.x,58,mission.y);scene.add(beacon);

function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}addEventListener('resize',resize);
function action(){if(!started)return;if(player.inCar){const c=player.inCar;player.inCar=null;c.player=false;player.x=c.x+45*Math.cos(c.angle);player.y=c.y+45*Math.sin(c.angle);toast('Exited vehicle')}else{let best=null,bd=80;for(const c of cars){let d=Math.hypot(c.x-player.x,c.y-player.y);if(d<bd){bd=d;best=c}}if(best){player.inCar=best;best.player=true;wanted=Math.min(5,wanted+1);toast('Vehicle acquired · heat rising')}else toast('Walk closer to a vehicle')}}
function interact(){if(wanted){wanted=Math.max(0,wanted-1);toast('Heat reduced')}}
function toast(s){let e=document.getElementById('toast');e.textContent=s;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),1300)}
document.getElementById('play').onclick=()=>{started=true;document.getElementById('start').style.display='none';toast('Mission started')};
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='e')action();if(e.key.toLowerCase()==='f')interact();if(e.key.toLowerCase()==='m'){const map=document.getElementById('minimap');map.style.display=map.style.display==='none'?'block':'none'}});addEventListener('keyup',e=>keys[e.key.toLowerCase()] = false);
const stick=document.getElementById('stick'),knob=document.getElementById('knob');let st=null;
stick.addEventListener('pointerdown',e=>{st=e.pointerId;stick.setPointerCapture(st)});stick.addEventListener('pointermove',e=>{if(e.pointerId!==st)return;let r=stick.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),q=Math.min(1,Math.hypot(dx,dy)/42),a=Math.atan2(dy,dx);touchDir.x=Math.cos(a)*q;touchDir.y=Math.sin(a)*q;knob.style.transform=`translate(${touchDir.x*28}px,${touchDir.y*28}px)`});stick.addEventListener('pointerup',()=>{touchDir={x:0,y:0};knob.style.transform=''});
document.getElementById('enter').addEventListener('pointerdown',action);document.getElementById('brake').addEventListener('pointerdown',()=>keys['s']=true);document.getElementById('brake').addEventListener('pointerup',()=>keys['s']=false);

function nearestCar(){let z=999;for(const c of cars)z=Math.min(z,Math.hypot(c.x-player.x,c.y-player.y));return z}
function update(dt){if(!started)return;t+=dt;if(wanted>0&&Math.random()<dt*.035)wanted=Math.max(0,wanted-1);document.querySelectorAll('.star').forEach((el,i)=>el.classList.toggle('on',i<wanted));const minute=(42+Math.floor(t*2))%60,hour=(20+Math.floor((42+t*2)/60))%24;document.getElementById('time').textContent=String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');
 if(player.inCar){const c=player.inCar,gas=(keys.w||keys.arrowup||touchDir.y<-.2)?1:0,brake=(keys.s||keys.arrowdown||touchDir.y>.2)?1:0,steer=(keys.a||keys.arrowleft||touchDir.x<-.2?-1:0)+(keys.d||keys.arrowright||touchDir.x>.2?1:0);c.speed+=(gas*220-brake*300)*dt;c.speed*=Math.pow(.985,dt*60);c.speed=Math.max(-80,Math.min(320,c.speed));c.angle+=steer*1.55*dt*(c.speed/160);c.x+=Math.cos(c.angle)*c.speed*dt;c.y+=Math.sin(c.angle)*c.speed*dt;c.x=Math.max(60,Math.min(world.w-60,c.x));c.y=Math.max(60,Math.min(world.h-60,c.y));player.x=c.x;player.y=c.y;c.mesh.position.set(c.x,0,c.y);c.mesh.rotation.y=-c.angle;document.getElementById('gear').textContent='DRIVING';document.getElementById('speedNum').textContent=Math.round(Math.abs(c.speed*.75));}
 else{let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+touchDir.x,dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+touchDir.y,l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}let sp=(keys.shift||keys[' ']?230:145);player.vx+=(dx*sp-player.vx)*Math.min(1,dt*9);player.vy+=(dy*sp-player.vy)*Math.min(1,dt*9);player.x+=player.vx*dt;player.y+=player.vy*dt;player.x=Math.max(40,Math.min(world.w-40,player.x));player.y=Math.max(40,Math.min(world.h-40,player.y));if(l>.1)player.a=Math.atan2(dy,dx);document.getElementById('gear').textContent='ON FOOT';document.getElementById('speedNum').textContent='0'}
 for(const c of cars){if(!c.player){c.x+=Math.cos(c.angle)*c.speed*dt;c.y+=Math.sin(c.angle)*c.speed*dt;if(c.x<-100)c.x=world.w+100;if(c.x>world.w+100)c.x=-100;if(c.y<-100)c.y=world.h+100;if(c.y>world.h+100)c.y=-100;c.mesh.position.set(c.x,0,c.y);c.mesh.rotation.y=-c.angle}}
 for(const p of pedestrians){p.phase+=dt*5;const walk=p.dir*23*dt;if(p.axis)p.y+=walk;else p.x+=walk;if(p.x<80||p.x>world.w-80||p.y<80||p.y>world.h-80)p.dir*=-1;p.mesh.position.set(p.x,0,p.y);p.mesh.rotation.y=p.axis?0:Math.PI/2}
 playerMesh.visible=!player.inCar;playerMesh.position.set(player.x,0,player.y);playerMesh.rotation.y=-player.a;
 if(mission.stage===0){if(Math.hypot(player.x-mission.x,player.y-mission.y)<75){mission.stage=1;mission.x=2850;mission.y=900;cash+=250;document.getElementById('cash').textContent='$'+cash;document.getElementById('missionTitle').textContent='Neon Delivery';document.getElementById('missionSub').textContent='Deliver the ride to the docks';toast('Package secured +$250')}}
 if(mission.stage===1&&Math.hypot(player.x-mission.x,player.y-mission.y)<110){mission.stage=2;cash+=500;document.getElementById('cash').textContent='$'+cash;document.getElementById('missionTitle').textContent='City Explorer';document.getElementById('missionSub').textContent='Cruise the neon district';toast('Mission complete +$500')}
 marker.position.set(mission.x,3,mission.y);beacon.position.set(mission.x,58+Math.sin(t*4)*5,mission.y);marker.material.color.set(mission.stage===0?0xffeb68:0xff4aa2);beacon.material.color.set(marker.material.color);
 document.getElementById('prompt').style.display=(!player.inCar&&nearestCar()<82?'block':'none');document.getElementById('prompt').textContent='E — ENTER VEHICLE';drawMap()
}
function drawMap(){const s=170/world.w;mctx.clearRect(0,0,170,170);mctx.fillStyle='#1e3a3c';mctx.fillRect(0,0,170,170);mctx.fillStyle='#536269';for(const r of roads){mctx.fillRect(r*s-5,0,10,170);mctx.fillRect(0,r*s-5,170,10)}mctx.fillStyle='#ff4aa2';mctx.beginPath();mctx.arc(mission.x*s,mission.y*s,5,0,Math.PI*2);mctx.fill();mctx.fillStyle='#fff';mctx.beginPath();mctx.arc(player.x*s,player.y*s,4,0,Math.PI*2);mctx.fill()}

function loop(now){const dt=Math.min(.033,(now-last)/1000||0);last=now;update(dt);
 const target=player.inCar?new THREE.Vector3(player.x,0,player.y):new THREE.Vector3(player.x,0,player.y);const angle=player.inCar?player.inCar.angle:player.a+Math.PI/2;const dist=player.inCar?210:170;const height=player.inCar?125:105;const desired=new THREE.Vector3(target.x-Math.cos(angle)*dist,height,target.z-Math.sin(angle)*dist);camera.position.lerp(desired,Math.min(1,dt*5));camera.lookAt(target.x,player.inCar?20:28,target.z);
 water.position.y=1.5+Math.sin(t*1.2)*.7;renderer.render(scene,camera);requestAnimationFrame(loop)}
requestAnimationFrame(loop);
