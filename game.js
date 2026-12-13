const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const mcanvas=document.getElementById('mapCanvas'),mctx=mcanvas.getContext('2d');
let W,H,DPR=1,started=false,last=0,t=0,wanted=0,cash=1250,keys={},touchDir={x:0,y:0};
const world={w:3600,h:3600};
const cam={x:world.w/2,y:world.h/2};
const player={x:1800,y:1900,vx:0,vy:0,a:0,health:100,inCar:null};
const roads=[];for(let p=120;p<world.w;p+=300)roads.push(p);
const buildings=[];for(let gx=0;gx<roads.length-1;gx++)for(let gy=0;gy<roads.length-1;gy++){let x=roads[gx]+35,y=roads[gy]+35,w=230,h=230;if((gx*7+gy)%5===0){w=180;h=170}buildings.push({x,y,w,h,hue:(gx*3+gy*5)%360});}
const cars=[];const palettes=['#ffcf45','#ef4e86','#35c6d4','#8f74ff','#eef1ee','#f47745'];
for(let i=0;i<24;i++){let vertical=i%2===0, lane=roads[(i*3)%roads.length]+(i%4<2?35:-35);cars.push({x:vertical?lane:(i*137)%world.w,y:vertical?(i*127)%world.h:lane,angle:vertical?(i%4<2?Math.PI/2:-Math.PI/2):(i%4<2?0:Math.PI),speed:60+(i%5)*12,color:palettes[i%palettes.length],p:vertical?'v':'h',traffic:true,player:false});}
const traffic=cars;
let mission={stage:0,x:1260,y:1050};

function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0)}addEventListener('resize',resize);resize();
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='e')action();if(e.key.toLowerCase()==='f')interact();if(e.key.toLowerCase()==='m'){const map=document.getElementById('minimap');map.style.display=map.style.display==='none'?'block':'none'}});addEventListener('keyup',e=>keys[e.key.toLowerCase()] = false);

function action(){if(!started)return;if(player.inCar){let c=player.inCar;player.inCar=null;c.player=false;player.x=c.x+45*Math.cos(c.angle);player.y=c.y+45*Math.sin(c.angle);toast('Exited vehicle');}else{let best=null,bd=80;for(const c of cars){let d=Math.hypot(c.x-player.x,c.y-player.y);if(d<bd){bd=d;best=c}}if(best){player.inCar=best;best.player=true;wanted=Math.min(5,wanted+1);toast('Vehicle acquired · heat rising')}else toast('Walk closer to a vehicle')}}
function interact(){if(wanted){wanted=Math.max(0,wanted-1);toast('Heat reduced');}}
function toast(s){let e=document.getElementById('toast');e.textContent=s;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),1300)}

document.getElementById('play').onclick=()=>{started=true;document.getElementById('start').style.display='none';toast('Mission started')};
const stick=document.getElementById('stick'),knob=document.getElementById('knob');let st=null;
stick.addEventListener('pointerdown',e=>{st=e.pointerId;stick.setPointerCapture(st)});stick.addEventListener('pointermove',e=>{if(e.pointerId!==st)return;let r=stick.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),q=Math.min(1,Math.hypot(dx,dy)/42);let a=Math.atan2(dy,dx);touchDir.x=Math.cos(a)*q;touchDir.y=Math.sin(a)*q;knob.style.transform=`translate(${touchDir.x*28}px,${touchDir.y*28}px)`});stick.addEventListener('pointerup',()=>{touchDir={x:0,y:0};knob.style.transform=''});
document.getElementById('enter').addEventListener('pointerdown',action);document.getElementById('brake').addEventListener('pointerdown',()=>keys['s']=true);document.getElementById('brake').addEventListener('pointerup',()=>keys['s']=false);

function update(dt){if(!started)return;t+=dt;
 if(wanted>0&&Math.random()<dt*.035)wanted=Math.max(0,wanted-1);
 document.querySelectorAll('.star').forEach((el,i)=>el.classList.toggle('on',i<wanted));
 const minute=(42+Math.floor(t*2))%60,hour=(20+Math.floor((42+t*2)/60))%24;document.getElementById('time').textContent=String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');
 if(player.inCar){let c=player.inCar,gas=(keys.w||keys.arrowup||touchDir.y<-.2)?1:0,brake=(keys.s||keys.arrowdown||touchDir.y>.2)?1:0,steer=(keys.a||keys.arrowleft||touchDir.x<-.2?-1:0)+(keys.d||keys.arrowright||touchDir.x>.2?1:0);c.speed+=(gas*220-brake*300)*dt;c.speed*=Math.pow(.985,dt*60);c.speed=Math.max(-80,Math.min(320,c.speed));c.angle+=steer*1.55*dt*(c.speed/160);c.x+=Math.cos(c.angle)*c.speed*dt;c.y+=Math.sin(c.angle)*c.speed*dt;c.x=Math.max(60,Math.min(world.w-60,c.x));c.y=Math.max(60,Math.min(world.h-60,c.y));player.x=c.x;player.y=c.y;document.getElementById('gear').textContent='DRIVING';document.getElementById('speedNum').textContent=Math.round(Math.abs(c.speed*.75));}
 else{let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+touchDir.x,dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+touchDir.y;let l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}let sp=(keys.shift||keys[' ']?230:145);player.vx+=(dx*sp-player.vx)*Math.min(1,dt*9);player.vy+=(dy*sp-player.vy)*Math.min(1,dt*9);player.x+=player.vx*dt;player.y+=player.vy*dt;player.x=Math.max(40,Math.min(world.w-40,player.x));player.y=Math.max(40,Math.min(world.h-40,player.y));if(l>.1)player.a=Math.atan2(dy,dx);document.getElementById('gear').textContent='ON FOOT';document.getElementById('speedNum').textContent='0'}
 for(const c of traffic){if(!c.player){c.x+=Math.cos(c.angle)*c.speed*dt;c.y+=Math.sin(c.angle)*c.speed*dt;if(c.x<-100)c.x=world.w+100;if(c.x>world.w+100)c.x=-100;if(c.y<-100)c.y=world.h+100;if(c.y>world.h+100)c.y=-100}}
 cam.x+=(player.x-cam.x)*Math.min(1,dt*5);cam.y+=(player.y-cam.y)*Math.min(1,dt*5);
 if(mission.stage===0){let d=Math.hypot(player.x-mission.x,player.y-mission.y);if(d<75){mission.stage=1;mission.x=2850;mission.y=900;cash+=250;document.getElementById('cash').textContent='$'+cash;document.getElementById('missionTitle').textContent='Neon Delivery';document.getElementById('missionSub').textContent='Deliver the ride to the docks';toast('Package secured +$250')}}
 if(mission.stage===1&&Math.hypot(player.x-mission.x,player.y-mission.y)<110){mission.stage=2;cash+=500;document.getElementById('cash').textContent='$'+cash;document.getElementById('missionTitle').textContent='City Explorer';document.getElementById('missionSub').textContent='Cruise the neon district';toast('Mission complete +$500')}
 document.getElementById('prompt').style.display=(!player.inCar&&nearestCar()<82?'block':'none');document.getElementById('prompt').textContent='E — ENTER VEHICLE';
}
function nearestCar(){let z=999;for(const c of cars)z=Math.min(z,Math.hypot(c.x-player.x,c.y-player.y));return z}

function draw(){ctx.clearRect(0,0,W,H);ctx.fillStyle='#4b8b82';ctx.fillRect(0,0,W,H);let sx=cam.x-W/2,sy=cam.y-H/2;
 ctx.save();ctx.translate(-sx,-sy);
 ctx.fillStyle='#d5c7a1';ctx.fillRect(0,0,world.w,world.h);
 ctx.fillStyle='#172126';for(const r of roads){ctx.fillRect(r-105,0,210,world.h);ctx.fillRect(0,r-105,world.w,210)}
 ctx.strokeStyle='#eecb62';ctx.lineWidth=3;ctx.setLineDash([18,22]);ctx.beginPath();for(const r of roads){ctx.moveTo(r,0);ctx.lineTo(r,world.h);ctx.moveTo(0,r);ctx.lineTo(world.w,r)}ctx.stroke();ctx.setLineDash([]);
 for(const b of buildings){ctx.fillStyle='#10191f';ctx.fillRect(b.x-8,b.y-8,b.w+16,b.h+16);ctx.fillStyle=`hsl(${b.hue} 28% ${28+(b.hue%5)*3}%)`;ctx.fillRect(b.x,b.y,b.w,b.h);ctx.fillStyle='#8adbd0';for(let yy=b.y+18;yy<b.y+b.h-10;yy+=38)for(let xx=b.x+18;xx<b.x+b.w-10;xx+=38){if((xx+yy+b.hue)%4<2)ctx.fillRect(xx,yy,17,9)}}
 // beach and ocean
 ctx.fillStyle='#f2d5a4';ctx.fillRect(0,world.h-180,world.w,180);ctx.fillStyle='#176a83';ctx.fillRect(0,world.h-40,world.w,40);
 // mission marker
 ctx.save();ctx.translate(mission.x,mission.y);ctx.strokeStyle=mission.stage===0?'#ffeb68':'#ff4aa2';ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,34+Math.sin(t*4)*5,0,Math.PI*2);ctx.stroke();ctx.fillStyle=mission.stage===0?'#ffeb68':'#ff4aa2';ctx.beginPath();ctx.moveTo(-16,-30);ctx.lineTo(16,-30);ctx.lineTo(0,-68);ctx.closePath();ctx.fill();ctx.restore();
 for(const c of traffic){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.angle);ctx.fillStyle='#05090b';ctx.fillRect(-31,-19,62,38);ctx.fillStyle=c.color;ctx.fillRect(-27,-16,54,32);ctx.fillStyle='#13242a';ctx.fillRect(-11,-14,23,28);ctx.fillStyle='#d7eff0';ctx.fillRect(20,-12,5,8);ctx.fillRect(20,4,5,8);ctx.restore()}
 ctx.save();ctx.translate(player.x,player.y);ctx.rotate(player.a);ctx.fillStyle='#ff4aa2';ctx.beginPath();ctx.arc(0,0,13,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffe1ca';ctx.beginPath();ctx.arc(6,0,7,0,Math.PI*2);ctx.fill();ctx.restore();ctx.restore();
 drawMap();
}
function drawMap(){let s=170/world.w;mctx.clearRect(0,0,170,170);mctx.fillStyle='#1e3a3c';mctx.fillRect(0,0,170,170);mctx.fillStyle='#536269';for(const r of roads){mctx.fillRect(r*s-5,0,10,170);mctx.fillRect(0,r*s-5,170,10)}mctx.fillStyle='#ff4aa2';mctx.beginPath();mctx.arc(mission.x*s,mission.y*s,5,0,Math.PI*2);mctx.fill();mctx.fillStyle='#fff';mctx.beginPath();mctx.arc(player.x*s,player.y*s,4,0,Math.PI*2);mctx.fill()}

function loop(now){let dt=Math.min(.033,(now-last)/1000||0);last=now;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
