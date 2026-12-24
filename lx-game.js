(()=>{'use strict';
const $=id=>document.getElementById(id);const screens=['welcome','creator','game'];let active=false,paused=false,inVehicle=false,waypoint=null,discovered=[],vehicleType='CITY SEDAN',vehicleMaxSpeed=340,vehicleAcceleration=390,player={x:0,y:0,name:'PLAYER',avatar:'blue',wallet:250},keys={},joy={x:0,y:0},running=false,mission=0,toastTimer;
const canvas=$('world'),ctx=canvas.getContext('2d'),mini=$('miniMap').getContext('2d');let W=1000,H=700,scale=1,last=0,worldTime=0,interiorOpen=false,vehicleHeading=0,vehicleSpeed=0,playerHeading=0,vehicleCondition=100,lastImpact=0;
const blocks=[
{x:-700,y:-600,w:250,h:170,n:'WEST RESIDENCES',c:'#637b78'},{x:-350,y:-600,w:240,h:170,n:'CITY LIBRARY',c:'#9b8b70'},{x:80,y:-600,w:270,h:170,n:'CENTRAL MALL',c:'#647b94'},{x:500,y:-600,w:270,h:170,n:'EAST HOMES',c:'#7d8071'},
{x:-700,y:-260,w:250,h:190,n:'POLICE HQ',c:'#536d87'},{x:-350,y:-260,w:240,h:190,n:'LX UNIVERSITY',c:'#9a8769'},{x:80,y:-260,w:270,h:190,n:'CITY HOSPITAL',c:'#82969b'},{x:500,y:-260,w:270,h:190,n:'BUSINESS PLAZA',c:'#60788b'},
{x:-700,y:160,w:250,h:180,n:'STADIUM',c:'#647f65'},{x:-350,y:160,w:240,h:180,n:'MARKET SQUARE',c:'#a17c55'},{x:80,y:160,w:270,h:180,n:'RAILWAY STATION',c:'#64778a'},{x:500,y:160,w:270,h:180,n:'GHALI INTERNATIONAL AIRPORT',c:'#627c91'},
{x:-700,y:520,w:250,h:180,n:'INDUSTRIAL PARK',c:'#786f65'},{x:-350,y:520,w:240,h:180,n:'RIVER VIEW',c:'#628a86'},{x:80,y:520,w:270,h:180,n:'TECH DISTRICT',c:'#687d8e'},{x:500,y:520,w:270,h:180,n:'AIRPORT TERMINAL',c:'#647d90'}];
const roads=[-725,-425,-15,395,805];
const garage={x:410,y:570,n:'LX AUTO GARAGE'};
const emergencyUnits=[{x:-590,y:-310,axis:'v',dir:1,type:'POLICE',c:'#286fe8',flash:0},{x:230,y:430,axis:'h',dir:-1,type:'AMBULANCE',c:'#f2f4f7',flash:1}];let aircraftX=560,aircraftDir=1;
const traffic=[{x:-725,y:-760,axis:'v',dir:1,c:'#e95b55'},{x:-425,y:800,axis:'v',dir:-1,c:'#f0bd4e'},{x:-15,y:-700,axis:'v',dir:1,c:'#55a8ed'},{x:395,y:760,axis:'v',dir:-1,c:'#f2f4f7'},{x:805,y:-650,axis:'v',dir:1,c:'#62c995'},{x:-900,y:-560,axis:'h',dir:1,c:'#e95b55'},{x:900,y:-220,axis:'h',dir:-1,c:'#55a8ed'},{x:-900,y:120,axis:'h',dir:1,c:'#f0bd4e'},{x:900,y:460,axis:'h',dir:-1,c:'#62c995'},{x:-900,y:800,axis:'h',dir:1,c:'#f2f4f7'}];
const pedestrians=Array.from({length:34},(_,i)=>({x:-650+(i*173)%1300,y:-680+(i*227)%1450,phase:i*.9,pace:18+(i%4)*5,c:['#e7b56d','#7eb9e8','#d98c91','#b4d49b','#d4b8ec'][i%5]}));
const vehicles=[{x:-80,y:-100,c:'#e64d4d',w:38,h:20,type:'SPORT SEDAN',max:340,accel:390},{x:130,y:80,c:'#e6b94d',w:44,h:23,type:'CITY TAXI',max:265,accel:330},{x:440,y:-10,c:'#4c9ce6',w:46,h:25,type:'LX SUV',max:300,accel:350},{x:-500,y:440,c:'#e6e6e6',w:54,h:25,type:'DELIVERY VAN',max:230,accel:290},{x:610,y:450,c:'#54bd8b',w:38,h:20,type:'CITY SEDAN',max:285,accel:340},{x:-590,y:-100,c:'#a58be8',w:46,h:24,type:'CROSSOVER',max:295,accel:345},{x:270,y:610,c:'#e9e9e9',w:54,h:25,type:'SERVICE VAN',max:220,accel:280}];
function show(id){screens.forEach(s=>$(s).classList.toggle('hidden',s!==id));$('pauseMenu').classList.add('hidden');}
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2100)}
function resize(){const r=canvas.getBoundingClientRect();const d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);ctx.setTransform(d,0,0,d,0,0);W=r.width;H=r.height;scale=Math.min(W/900,H/620);if(threeRenderer)resizeThree()}
function start(){active=true;paused=false;show('game');if(mission===0){$('missionTitle').textContent='Visit LX UNIVERSITY';$('missionText').textContent='Explore the city and reach LX University.';$('missionProgress').style.width='0%'}else if(mission===1){$('missionTitle').textContent='Find a vehicle';$('missionText').textContent='Reach a parked car and press ACTION to enter.';$('missionProgress').style.width='33%'}else if(mission===2){$('missionTitle').textContent='Drive to GHALI INTERNATIONAL AIRPORT';$('missionText').textContent='Follow your GPS waypoint to the airport.';$('missionProgress').style.width='66%'}else{$('missionTitle').textContent='LX City tour completed';$('missionText').textContent='Explore freely and discover the city.';$('missionProgress').style.width='100%'}resize();player.x=player.x||0;player.y=player.y||0;updateHud();last=performance.now();requestAnimationFrame(loop);toast('Welcome to LX City. Explore your surroundings!')}
function updateHud(){ $('hudName').textContent=player.name.toUpperCase();$('hudAvatar').textContent=player.name.slice(0,1).toUpperCase();$('wallet').textContent=player.wallet;$('speedReadout').textContent=inVehicle?Math.round(Math.abs(vehicleSpeed)*0.42)+' KM/H':'ON FOOT';$('vehicleCondition').textContent=inVehicle?(vehicleType+' · '+(nearestRoadDistance(player.x,player.y)<62?'ROAD':'OFF-ROAD')+' · '+Math.round(vehicleCondition)+'%'):'CITY EXPLORER';$('locationName').textContent=locationAt(player.x,player.y).toUpperCase();const phase=(worldTime%240)/240;$('locationSub').textContent=waypoint?'GPS → '+waypoint.n:'LX CITY · '+(phase<.22?'NIGHT':phase<.3?'SUNRISE':phase<.72?'DAYTIME':phase<.82?'SUNSET':'EVENING');}
function locationAt(x,y){let best='Central District',dist=Infinity;blocks.forEach(b=>{let cx=b.x+b.w/2,cy=b.y+b.h/2,d=Math.hypot(x-cx,y-cy);if(d<dist){dist=d;best=b.n}});return Math.abs(x)<210&&Math.abs(y)<170?'CENTRAL DISTRICT':best}
function beginCreator(){show('creator');$('playerName').focus()}
function enter(){player.name=$('playerName').value.trim()||'LX Explorer';player.avatar=document.querySelector('.avatar-choice.selected').dataset.avatar;try{localStorage.setItem('lxgame-save',JSON.stringify(player))}catch(e){}start()}
function save(silent=false){try{localStorage.setItem('lxgame-save',JSON.stringify({...player,mission,waypoint,vehicleCondition,discovered}));if(!silent)toast('Progress saved on this device.')}catch(e){toast('Save unavailable in this browser.')}}
function load(){try{let p=JSON.parse(localStorage.getItem('lxgame-save'));if(p&&p.name){player={...player,...p};mission=p.mission||0;waypoint=p.waypoint||null;vehicleCondition=p.vehicleCondition||100;discovered=Array.isArray(p.discovered)?p.discovered:[];$('playerName').value=player.name;start()}else beginCreator()}catch(e){beginCreator()}}
function pause(){if(!active)return;paused=true;$('pauseMenu').classList.remove('hidden')}
function resume(){paused=false;$('pauseMenu').classList.add('hidden');last=performance.now();requestAnimationFrame(loop)}
function quit(){save();active=false;paused=false;show('welcome')}
function drawWorld(){ctx.clearRect(0,0,W,H);const camX=player.x-W/(2*scale),camY=player.y-H/(2*scale);ctx.save();ctx.scale(scale,scale);ctx.translate(-camX,-camY);
ctx.fillStyle='#78927d';ctx.fillRect(camX,camY,W/scale,H/scale);if(waypoint){ctx.save();ctx.strokeStyle='#ffd45c';ctx.lineWidth=5;ctx.setLineDash([14,10]);ctx.beginPath();ctx.moveTo(player.x,player.y);ctx.lineTo(waypoint.x,waypoint.y);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#ffd45c';ctx.font='bold 18px Arial';ctx.fillText('GPS: '+waypoint.n,player.x+24,player.y-28);ctx.restore()}
// city grid roads
for(let x=-1000;x<=1100;x+=410){ctx.fillStyle='#303e49';ctx.fillRect(x-34,-1000,68,2200);ctx.fillStyle='#d8c88b';for(let y=-1000;y<1200;y+=44)ctx.fillRect(x-2,y,4,20)}
for(let y=-900;y<=1000;y+=340){ctx.fillStyle='#303e49';ctx.fillRect(-1100,y-32,2200,64);ctx.fillStyle='#d8c88b';for(let x=-1100;x<1100;x+=44)ctx.fillRect(x,y-2,20,4)}
// parks and blocks
blocks.forEach(b=>{ctx.fillStyle='#536e5d';ctx.fillRect(b.x-8,b.y-8,b.w+16,b.h+16);ctx.fillStyle=b.c;ctx.fillRect(b.x,b.y,b.w,b.h);ctx.fillStyle='#ffffff22';for(let xx=b.x+15;xx<b.x+b.w-12;xx+=36)for(let yy=b.y+18;yy<b.y+b.h-12;yy+=32){ctx.fillRect(xx,yy,18,11)}ctx.fillStyle='#f4f7ed';ctx.font='bold 12px Arial';ctx.textAlign='center';ctx.fillText(b.n,b.x+b.w/2,b.y+b.h/2);ctx.fillStyle='#ffffff22';ctx.fillRect(b.x+8,b.y+8,b.w-16,3);ctx.fillStyle='#d9edff55';for(let wx=b.x+18;wx<b.x+b.w-18;wx+=34){ctx.fillRect(wx,b.y+24,13,10);ctx.fillRect(wx,b.y+b.h-36,13,10)}ctx.fillStyle='#263a4b';ctx.fillRect(b.x+b.w*.43,b.y+b.h-27,b.w*.14,27);ctx.fillStyle='#ffffff18';ctx.fillRect(b.x+b.w*.12,b.y+b.h*.16,b.w*.76,3)});
// airport runway
ctx.fillStyle='#283744';ctx.fillRect(500,770,390,90);ctx.strokeStyle='#d8e3e8';ctx.setLineDash([20,15]);ctx.beginPath();ctx.moveTo(520,815);ctx.lineTo(870,815);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#dce9f4';ctx.font='bold 13px Arial';ctx.fillText('GHALI INTERNATIONAL AIRPORT',695,790);
// trees
for(let x=-900;x<1000;x+=105)for(let y=-850;y<1000;y+=95){if((Math.floor(x/105)+Math.floor(y/95))%3===0){ctx.fillStyle='#315a45';ctx.beginPath();ctx.arc(x,y,13,0,Math.PI*2);ctx.fill();ctx.fillStyle='#4d8060';ctx.beginPath();ctx.arc(x-3,y-4,9,0,Math.PI*2);ctx.fill()}}
// moving traffic and pedestrians
traffic.forEach(v=>{ctx.save();ctx.translate(v.x,v.y);if(v.axis==='v')ctx.rotate(Math.PI/2);ctx.fillStyle='#101c28';ctx.fillRect(-17,-10,34,20);ctx.fillStyle=v.c;ctx.fillRect(-15,-8,30,16);ctx.fillStyle='#b9d8e8';ctx.fillRect(-7,-6,13,12);ctx.fillStyle='#fff2a8';ctx.fillRect(12,-6,3,4);ctx.fillRect(12,2,3,4);ctx.restore()});
 // Update 43: emergency response vehicles
 emergencyUnits.forEach(v=>{ctx.save();ctx.translate(v.x,v.y);if(v.axis==='v')ctx.rotate(Math.PI/2);ctx.fillStyle='#101c28';ctx.fillRect(-22,-12,44,24);ctx.fillStyle=v.c;ctx.fillRect(-20,-10,40,20);ctx.fillStyle='#c8e5f5';ctx.fillRect(-8,-8,16,16);ctx.fillStyle='#fff';ctx.font='bold 6px Arial';ctx.textAlign='center';ctx.fillText(v.type==='POLICE'?'POLICE':'MED',0,3);ctx.fillStyle=(Math.floor(worldTime*8)%2===0)?'#ff334e':'#328cff';ctx.fillRect(-5,-15,10,4);ctx.restore()});
 // Signal lights at major intersections
 for(const ix of [-590,-180,230,640])for(const iy of [-560,-220,120,460,800]){ctx.fillStyle='#17232d';ctx.fillRect(ix+39,iy+35,7,25);ctx.fillStyle=(Math.floor(worldTime*1.5+ix+iy)%2===0)?'#47d98a':'#e94c57';ctx.beginPath();ctx.arc(ix+42,iy+38,3,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f4c75a';ctx.beginPath();ctx.arc(ix+42,iy+47,2.5,0,Math.PI*2);ctx.fill()}
 // Airport aircraft taxiing along the runway
 ctx.save();ctx.translate(aircraftX,815);ctx.fillStyle='#dce9f4';ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(7,7);ctx.lineTo(34,13);ctx.lineTo(34,18);ctx.lineTo(6,14);ctx.lineTo(2,27);ctx.lineTo(-4,27);ctx.lineTo(-2,13);ctx.lineTo(-30,18);ctx.lineTo(-30,13);ctx.lineTo(-5,6);ctx.closePath();ctx.fill();ctx.fillStyle='#4b9ce8';ctx.fillRect(-3,0,7,12);ctx.restore();
pedestrians.forEach(p=>{ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='#0005';ctx.beginPath();ctx.ellipse(0,7,6,3,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(0,0,5,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f0c5a2';ctx.beginPath();ctx.arc(0,-6,3.5,0,Math.PI*2);ctx.fill();ctx.restore()});
// parked cars
vehicles.forEach(v=>{ctx.fillStyle='#101c28';ctx.fillRect(v.x-2,v.y-2,v.w+4,v.h+4);ctx.fillStyle=v.c;ctx.fillRect(v.x,v.y,v.w,v.h);ctx.fillStyle='#b9d8e8';ctx.fillRect(v.x+7,v.y+3,13,14);ctx.fillStyle='#111';ctx.fillRect(v.x+5,v.y-3,7,4);ctx.fillRect(v.x+26,v.y-3,7,4);ctx.fillRect(v.x+5,v.y+19,7,4);ctx.fillRect(v.x+26,v.y+19,7,4)});
if(inVehicle){ctx.save();ctx.translate(player.x,player.y);ctx.rotate(vehicleHeading);const vw=vehicleType.includes('VAN')?54:vehicleType.includes('SUV')||vehicleType.includes('CROSSOVER')?48:42;const vh=vehicleType.includes('VAN')?27:vehicleType.includes('SUV')?25:22;ctx.fillStyle='#101c28';ctx.fillRect(-vw/2-3,-vh/2-3,vw+6,vh+6);ctx.fillStyle=vehicleType==='CITY TAXI'?'#e6b94d':vehicleType.includes('SUV')?'#4c9ce6':vehicleType.includes('VAN')?'#e6e6e6':'#3f9aff';ctx.fillRect(-vw/2,-vh/2,vw,vh);ctx.fillStyle='#b9d8e8';ctx.fillRect(-vw*.22,-vh*.34,vw*.44,vh*.68);ctx.fillStyle='#111';ctx.fillRect(-16,-16,8,4);ctx.fillRect(8,-16,8,4);ctx.fillRect(-16,12,8,4);ctx.fillRect(8,12,8,4);ctx.fillStyle='#fff0a0';ctx.fillRect(18,-8,4,5);ctx.fillRect(18,3,4,5);ctx.restore()}else drawPlayer();const dayPhase=(worldTime%240)/240;const sun=Math.sin(dayPhase*Math.PI*2-Math.PI/2);const nightAlpha=Math.max(0,Math.min(.58,(.2-sun)*.72));if(nightAlpha>.01){ctx.fillStyle='rgba(7,15,42,'+nightAlpha+')';ctx.fillRect(camX,camY,W/scale,H/scale);for(let lx=-900;lx<1000;lx+=410)for(let ly=-900;ly<1000;ly+=340){ctx.fillStyle='rgba(255,210,105,'+(nightAlpha*.42)+')';ctx.beginPath();ctx.arc(lx,ly,24,0,Math.PI*2);ctx.fill()}}ctx.restore();drawMap();renderThree()}
function drawPlayer(){ctx.save();ctx.translate(player.x,player.y);ctx.rotate(playerHeading);ctx.fillStyle='#0006';ctx.beginPath();ctx.ellipse(0,9,12,6,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=player.avatar==='gold'?'#e9ad43':player.avatar==='red'?'#e45c61':'#338cff';ctx.beginPath();ctx.arc(0,0,10,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f0c5a2';ctx.beginPath();ctx.arc(0,-5,5,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.stroke();ctx.restore()}
function drawMap(){mini.clearRect(0,0,150,150);mini.fillStyle='#213a34';mini.fillRect(0,0,150,150);mini.fillStyle='#52616b';roads.forEach(x=>mini.fillRect((x+850)/170*150-3,0,6,150));[-730,-390,-50,290,630].forEach(y=>mini.fillRect(0,(y+850)/170*150-3,150,6));mini.fillStyle='#879a9c';blocks.forEach(b=>mini.fillRect((b.x+850)/170*150,(b.y+850)/170*150,b.w/170*150,b.h/170*150));mini.fillStyle='#58b4ff';mini.beginPath();mini.arc((player.x+850)/170*150,(player.y+850)/170*150,4,0,Math.PI*2);mini.fill();mini.strokeStyle='#fff';mini.stroke()}
function drawLargeMap(){const c=$('largeMap'),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.fillStyle='#78927d';g.fillRect(0,0,c.width,c.height);const sx=c.width/2200,sy=c.height/2000;g.fillStyle='#303e49';for(let x=-1000;x<=1100;x+=410)g.fillRect((x+1100)*sx-12,0,24,c.height);for(let y=-900;y<=1000;y+=340)g.fillRect(0,(y+1000)*sy-10,c.width,20);blocks.forEach(b=>{let x=(b.x+1100)*sx,y=(b.y+1000)*sy,w=b.w*sx,h=b.h*sy;g.fillStyle=b.c;g.fillRect(x,y,w,h);g.fillStyle='#fff';g.font='bold 10px Arial';g.textAlign='center';g.fillText(b.n,x+w/2,y+h/2)});g.fillStyle='#55c2ff';g.beginPath();g.arc((player.x+1100)*sx,(player.y+1000)*sy,7,0,Math.PI*2);g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();if(waypoint){g.fillStyle='#ffcf58';g.beginPath();g.arc((waypoint.x+1100)*sx,(waypoint.y+1000)*sy,8,0,Math.PI*2);g.fill();g.strokeStyle='#fff';g.stroke()}}
function openMap(){if(!active)return;$('worldMap').classList.remove('hidden');const list=$('destinationList');list.innerHTML='';[{x:garage.x,y:garage.y,w:0,h:0,n:garage.n},...blocks].forEach(b=>{const btn=document.createElement('button');btn.className='destination-btn'+(waypoint&&waypoint.n===b.n?' active':'');btn.innerHTML='<b>'+b.n+'</b><small>SET GPS WAYPOINT →</small>';btn.onclick=()=>{waypoint={x:b.x+b.w/2,y:b.y+b.h/2,n:b.n};$('worldMap').classList.add('hidden');toast('GPS waypoint set: '+b.n);updateHud()};list.appendChild(btn)});drawLargeMap()}
function closeMap(){$('worldMap').classList.add('hidden')}
function updateTraffic(dt){emergencyUnits.forEach(v=>{const coord=v.axis==='v'?'y':'x';v[coord]+=v.dir*(v.type==='POLICE'?118:102)*dt;if(v.axis==='v'&&Math.abs(v.y)>1050)v.y=-v.y;if(v.axis==='h'&&Math.abs(v.x)>1150)v.x=-v.x});aircraftX+=aircraftDir*24*dt;if(aircraftX>820||aircraftX<540)aircraftDir*=-1;traffic.forEach(v=>{const coord=v.axis==='v'?'y':'x';let speed=v.axis==='v'?95:105;const gapToPlayer=Math.hypot(v.x-player.x,v.y-player.y);if(inVehicle&&gapToPlayer<145)speed*=.38;traffic.forEach(o=>{if(o===v||o.axis!==v.axis)return;const sameLane=v.axis==='v'?Math.abs(o.x-v.x)<8:Math.abs(o.y-v.y)<8;const gap=(o[coord]-v[coord])*v.dir;if(sameLane&&o.dir===v.dir&&gap>0&&gap<85)speed=Math.min(speed,Math.max(18,gap*1.05))});v[coord]+=v.dir*speed*dt;if(v.axis==='v'){if(v.y>1100)v.y=-1100;if(v.y< -1100)v.y=1100}else{if(v.x>1200)v.x=-1200;if(v.x< -1200)v.x=1200}});pedestrians.forEach(p=>{let avoidX=0,avoidY=0;const danger=[...traffic,...(inVehicle?[{x:player.x,y:player.y}]:[])];danger.forEach(v=>{const dx=p.x-v.x,dy=p.y-v.y,d=Math.hypot(dx,dy);if(d>0&&d<95){avoidX+=dx/d*(95-d)*1.8;avoidY+=dy/d*(95-d)*1.8}});p.x+=(Math.sin(worldTime+p.phase)*p.pace+avoidX)*dt;p.y+=(Math.cos(worldTime*.8+p.phase)*p.pace*.45+avoidY)*dt;if(p.x>1000)p.x=-1000;if(p.x< -1000)p.x=1000;if(p.y>1000)p.y=-1000;if(p.y< -1000)p.y=1000})}
function nearestRoadDistance(x,y){const vertical=[-1000,-590,-180,230,640,1050],horizontal=[-900,-560,-220,120,460,800];let d=Infinity;vertical.forEach(v=>d=Math.min(d,Math.abs(x-v)));horizontal.forEach(v=>d=Math.min(d,Math.abs(y-v)));return d}function move(dt){updateTraffic(dt);let dx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0)+joy.x,dy=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0)+joy.y;const len=Math.hypot(dx,dy);if(inVehicle){const steer=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0)+joy.x;const throttle=(keys.ArrowUp||keys.w?1:0)-(keys.ArrowDown||keys.s?1:0)-joy.y;const onRoad=nearestRoadDistance(player.x,player.y)<62;vehicleHeading+=steer*(onRoad?2.15:1.55)*dt*Math.max(.35,Math.abs(vehicleSpeed)/170);vehicleSpeed+=throttle*vehicleAcceleration*(vehicleCondition/100)*(onRoad?1:.48)*dt;if(keys[' ']){vehicleSpeed*=Math.pow(.68,dt*60)}else{vehicleSpeed*=Math.pow(onRoad?.992:.94,dt*60)};vehicleSpeed=Math.abs(vehicleSpeed)<.65?0:vehicleSpeed;const speedLimit=onRoad?vehicleMaxSpeed:Math.min(105,vehicleMaxSpeed*.34);vehicleSpeed=Math.max(onRoad?-105:-42,Math.min(speedLimit,vehicleSpeed));const vx=Math.sin(vehicleHeading)*vehicleSpeed,vy=-Math.cos(vehicleHeading)*vehicleSpeed;player.x=Math.max(-1000,Math.min(1000,player.x+vx*dt));player.y=Math.max(-950,Math.min(1000,player.y+vy*dt));if(Math.abs(vehicleSpeed)>8)worldTime+=dt*.1;}else{if(len>1){dx/=len;dy/=len;}const moving=len>.12;const speed=running?205:122;player.x=Math.max(-1000,Math.min(1000,player.x+dx*speed*dt));player.y=Math.max(-950,Math.min(1000,player.y+dy*speed*dt));if(moving){const targetHeading=Math.atan2(dy,dx)+Math.PI/2;let delta=((targetHeading-playerHeading+Math.PI*3)%(Math.PI*2))-Math.PI;playerHeading+=delta*Math.min(1,dt*12);worldTime+=dt*(running?.24:.1);}}handleCollisions();checkMission();}
function handleCollisions(){const now=performance.now();if(now-lastImpact<900)return;if(inVehicle){const hit=traffic.find(v=>Math.hypot(v.x-player.x,v.y-player.y)<29);if(hit){vehicleSpeed*=-.22;vehicleCondition=Math.max(15,vehicleCondition-8);lastImpact=now;toast('Traffic impact · vehicle condition '+Math.round(vehicleCondition)+'%');save();return}}else{const hit=pedestrians.find(p=>Math.hypot(p.x-player.x,p.y-player.y)<15);if(hit){const a=Math.atan2(player.y-hit.y,player.x-hit.x);player.x+=Math.cos(a)*22;player.y+=Math.sin(a)*22;lastImpact=now;toast('Watch out for pedestrians!')}}}
function checkMission(){const nearby=blocks.find(b=>Math.hypot(player.x-(b.x+b.w/2),player.y-(b.y+b.h/2))<82);if(nearby&&!discovered.includes(nearby.n)){discovered.push(nearby.n);player.wallet+=25;toast('Location discovered: '+nearby.n+' · Ł25');save(true)}const targets=[{x:-230,y:-165,n:'LX UNIVERSITY'},{x:130,y:80,n:'CITY VEHICLE'},{x:650,y:800,n:'GHALI INTERNATIONAL AIRPORT'}];if(mission===0&&Math.hypot(player.x-targets[0].x,player.y-targets[0].y)<105){mission=1;$('missionTitle').textContent='Find a vehicle';$('missionText').textContent='Reach a parked car and press ACTION to enter.';$('missionProgress').style.width='33%';player.wallet+=100;toast('Mission complete: University visit · Ł100 earned');save()}else if(mission===1&&inVehicle){mission=2;$('missionTitle').textContent='Drive to GHALI INTERNATIONAL AIRPORT';$('missionText').textContent='Use the map to set the airport as your GPS destination.';$('missionProgress').style.width='66%';waypoint={x:650,y:800,n:'GHALI INTERNATIONAL AIRPORT'};toast('New mission: Airport transfer');save()}else if(mission===2&&Math.hypot(player.x-650,player.y-800)<140){mission=3;$('missionTitle').textContent='LX City tour completed';$('missionText').textContent='You completed the first LX GAME journey. Explore freely!';$('missionProgress').style.width='100%';player.wallet+=500;waypoint=null;toast('MISSION COMPLETE · Ł500 REWARD');save()}}
function updateInteractionHint(){const el=$('hint');if(Math.hypot(player.x-garage.x,player.y-garage.y)<95){el.textContent=inVehicle?'E / ACTION · REPAIR VEHICLE HERE':'LX AUTO GARAGE · ENTER A VEHICLE TO REPAIR';el.classList.add('show');return}const activity=activityNear();if(activity&&!inVehicle){el.textContent='E / ACTION · '+activity.label;el.classList.add('show');return}if(inVehicle){el.textContent='E / ACTION · EXIT VEHICLE';el.classList.add('show');return}const near=vehicles.some(v=>Math.hypot(v.x-player.x,v.y-player.y)<75);if(near){const v=vehicles.find(v=>Math.hypot(v.x-player.x,v.y-player.y)<75);el.textContent='E / ACTION · ENTER '+(v?.type||'VEHICLE');el.classList.add('show');return}if(waypoint){const d=Math.round(Math.hypot(waypoint.x-player.x,waypoint.y-player.y));el.textContent='GPS · '+waypoint.n+' · '+d+' m';el.classList.add('show');return}el.classList.remove('show')}
function loop(t){if(!active||paused||interiorOpen)return;let dt=Math.min((t-last)/1000,.04);last=t;worldTime+=dt*2.4;move(dt);drawWorld();updateHud();updateInteractionHint();requestAnimationFrame(loop)}
function buildingNear(){return blocks.find(b=>Math.hypot(player.x-(b.x+b.w/2),player.y-(b.y+b.h-18))<88)||null}function openInterior(b){interiorOpen=true;$('interiorTitle').textContent=b.n;$('interiorDescription').textContent=interiorDescription(b.n);$('buildingInterior').classList.remove('hidden');toast('Entered '+b.n)}function closeInterior(){interiorOpen=false;$('buildingInterior').classList.add('hidden');last=performance.now();requestAnimationFrame(loop)}function interiorDescription(n){if(n.includes('POLICE'))return 'Police reception · report an incident, view city notices and learn about public safety.';if(n.includes('HOSPITAL'))return 'Hospital lobby · visit the reception desk and find the emergency care unit.';if(n.includes('MALL')||n.includes('MARKET'))return 'Shopping area · browse stores, meet residents and explore the public concourse.';if(n.includes('UNIVERSITY'))return 'Campus hall · explore the learning centre and student commons.';if(n.includes('AIRPORT'))return 'Airport terminal · check the departure hall and passenger services.';if(n.includes('STADIUM'))return 'Sports arena · visit the entrance concourse and fan zone.';if(n.includes('LIBRARY'))return 'Public library · explore the reading room and information desk.';return 'Public building interior · explore the reception, corridors and visitor area.'}const completedActivities=new Set();function activityNear(){const spots=[{x:-575,y:250,label:'VISIT LX STADIUM',reward:75},{x:-230,y:250,label:'SHOP AT MARKET SQUARE',reward:50},{x:215,y:250,label:'VISIT RAILWAY STATION',reward:60},{x:215,y:610,label:'EXPLORE TECH DISTRICT',reward:100}];return spots.find(a=>Math.hypot(player.x-a.x,player.y-a.y)<85&&!completedActivities.has(a.label))||null}
function action(){if(interiorOpen){closeInterior();return}const building=buildingNear();if(building&&!inVehicle){openInterior(building);return}const activity=activityNear();if(activity&&!inVehicle){completedActivities.add(activity.label);player.wallet+=activity.reward;toast(activity.label+' · Ł'+activity.reward+' earned');save();return}if(Math.hypot(player.x-garage.x,player.y-garage.y)<95){if(inVehicle){vehicleCondition=100;vehicleSpeed=0;save();toast('Vehicle fully repaired · condition 100%')}else toast('Enter your vehicle at LX AUTO GARAGE, then press ACTION to repair.');return}if(inVehicle){const side=vehicleHeading+Math.PI/2;player.x=Math.max(-1000,Math.min(1000,player.x+Math.cos(side)*34));player.y=Math.max(-950,Math.min(1000,player.y+Math.sin(side)*34));inVehicle=false;vehicleSpeed=0;playerHeading=vehicleHeading;toast('You stepped out beside the vehicle.');save(true);return}let near=vehicles.find(v=>Math.hypot(v.x-player.x,v.y-player.y)<65);if(near){player.x=near.x;player.y=near.y;inVehicle=true;vehicleHeading=near.axis==='v'?Math.PI/2:0;vehicleSpeed=0;toast('Vehicle entered. UP/W accelerate · DOWN/S brake · LEFT/RIGHT steer.');checkMission();return}const airport=Math.hypot(player.x-650,player.y-800);if(airport<170){if(mission<1){mission=1;$('missionTitle').textContent='Visit GHALI INTERNATIONAL AIRPORT';$('missionText').textContent='You discovered the international airport.';$('missionProgress').style.width='100%';toast('Location discovered: GHALI INTERNATIONAL AIRPORT')}else toast('Welcome to GHALI INTERNATIONAL AIRPORT.')}else if(Math.hypot(player.x,player.y)<150){toast('Central District discovered. Keep exploring!')}else toast('Keep exploring — discover the city landmarks.')}
$('mapBtn').onclick=openMap;$('closeMapBtn').onclick=closeMap;$('viewBtn').onclick=toggleCameraMode;$('beginBtn').onclick=beginCreator;$('continueBtn').onclick=load;$('backWelcome').onclick=()=>show('welcome');
/* LX GAME Update 54 — smoother character movement and vehicle entry/exit */
let threeRenderer=null,threeScene=null,threeCamera=null,threePlayer=null,threeCar=null,threeTrafficMeshes=[],threePedMeshes=[],threeTrafficSignals=[],threeBuildingMeshes=[],threeEmergencyMeshes=[],threeAircraft=null,threeReady=false,cameraYaw=0,cameraPitch=.48,cameraDrag=null,cameraPos=null,cameraMode='third';
function box3(w,h,d,color,x,y,z,scene=threeScene){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.82}));m.position.set(x,y,z);scene.add(m);return m}
function initThree(){
 const target=$('world3d');if(!target)return;if(!window.THREE){$('world').style.opacity='1';target.style.display='none';return;}
 try{
  threeScene=new THREE.Scene();threeScene.background=new THREE.Color(0x91b8d0);threeScene.fog=new THREE.Fog(0x91b8d0,650,1900);
  threeCamera=new THREE.PerspectiveCamera(58,1,.1,3000);cameraPos=new THREE.Vector3();
  threeRenderer=new THREE.WebGLRenderer({canvas:target,antialias:true,alpha:false,powerPreference:'high-performance'});threeRenderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));threeRenderer.shadowMap.enabled=false;threeRenderer.outputEncoding=THREE.sRGBEncoding;
  threeScene.add(new THREE.HemisphereLight(0xd8edff,0x526447,1.45));const sun=new THREE.DirectionalLight(0xfff0d0,2.1);sun.position.set(-300,550,-250);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);threeScene.add(sun);
  box3(2400,2,2400,0x78927d,0,-1,0);
  // Procedural asphalt and concrete textures: lightweight, generated locally, no external assets.
  const asphaltCanvas=document.createElement('canvas');asphaltCanvas.width=asphaltCanvas.height=256;
  const ac=asphaltCanvas.getContext('2d');ac.fillStyle='#343b40';ac.fillRect(0,0,256,256);
  for(let n=0;n<5200;n++){const v=35+Math.random()*48;ac.fillStyle='rgba('+v+','+v+','+v+',.22)';ac.fillRect(Math.random()*256,Math.random()*256,1+Math.random()*2,1+Math.random()*2)}
  for(let n=0;n<13;n++){ac.strokeStyle='rgba(15,18,20,.35)';ac.lineWidth=1+Math.random()*1.5;ac.beginPath();let x=Math.random()*256,y=Math.random()*256;ac.moveTo(x,y);for(let k=0;k<4;k++){x+=(Math.random()-.5)*28;y+=Math.random()*22;ac.lineTo(x,y)}ac.stroke()}
  const asphaltTex=new THREE.CanvasTexture(asphaltCanvas);asphaltTex.wrapS=asphaltTex.wrapT=THREE.RepeatWrapping;asphaltTex.repeat.set(2,24);asphaltTex.anisotropy=4;
  const asphaltMat=new THREE.MeshStandardMaterial({map:asphaltTex,color:0xffffff,roughness:.96});
  const concreteMat=new THREE.MeshStandardMaterial({color:0x9b9b91,roughness:1});
  function roadSurface(w,d,x,z){const p=new THREE.Mesh(new THREE.PlaneGeometry(w,d),asphaltMat);p.rotation.x=-Math.PI/2;p.position.set(x,.205,z);threeScene.add(p)}
  for(let x=-1000;x<=1100;x+=410){box3(68,.15,2200,0x303e49,x,.1,0);roadSurface(68,2200,x,0);for(let z=-1050;z<1100;z+=44)box3(4,.18,20,0xd8c88b,x,.2,z);
   for(const side of [-1,1]){box3(12,.32,2200,0x99998e,x+side*40,.18,0);box3(12,.22,2200,0x6b756a,x+side*52,.16,0)}
  }
  for(let z=-900;z<=1000;z+=340){box3(2200,.15,64,0x303e49,0,.12,z);roadSurface(2200,64,0,z);for(let x=-1100;x<1100;x+=44)box3(20,.18,4,0xd8c88b,x,.2,z);
   for(const side of [-1,1]){box3(2200,.32,12,0x99998e,0,.18,z+side*38);box3(2200,.22,12,0x6b756a,0,.16,z+side*50)}
  }
  // Update 48: build a lived-in neighbourhood instead of oversized placeholder blocks.
  function addHouse(x,z,w,d,h,wall,roof){
   box3(w+12,1.2,d+12,0x71806b,x,.15,z);
   box3(w,h,d,wall,x,h/2+1,z);
   box3(w+5,3,d+5,roof,x,h+2,z);
   box3(w*.34,Math.max(7,h*.34),1.2,0x263e50,x,h*.57,z+d/2+.7);
   box3(w*.22,Math.max(7,h*.32),1.2,0x263e50,x-w*.29,h*.57,z+d/2+.7);
   box3(w*.22,Math.max(7,h*.32),1.2,0x263e50,x+w*.29,h*.57,z+d/2+.7);
   box3(w*.2,12,1.5,0x4a3428,x,h*.34,z+d/2+1.1);
   box3(w*.42,1.2,8,0xb9a68b,x,1.2,z+d/2+5);
  }
  blocks.forEach((b,i)=>{
   box3(b.w+24,1.5,b.h+24,0x617b62,b.x+b.w/2,.12,b.y+b.h/2);
   const residential=/HOMES|RESIDENCES|RIVER VIEW/.test(b.n);
   if(residential){
    const wallColors=[0xd4c4a5,0xb9c3b8,0xd9d0bd,0xc4b49d],roofColors=[0x604b3e,0x454b52,0x765747,0x55504a];
    const houseW=Math.min(76,(b.w-55)/2),houseD=Math.min(55,(b.h-42)/2);
    [[-.27,-.25],[.27,-.25],[-.27,.25],[.27,.25]].forEach((p,j)=>addHouse(b.x+b.w/2+p[0]*b.w,b.y+b.h/2+p[1]*b.h,houseW,houseD,22+(j%2)*4,wallColors[(i+j)%4],roofColors[(i+j)%4]));
   }else{
    const height=/AIRPORT|HOSPITAL|UNIVERSITY|POLICE|MALL|PLAZA|STATION|STADIUM/.test(b.n)?25+(i%3)*7:18+(i%3)*5;
    const body=box3(b.w*.72,height,b.h*.68,parseInt(b.c.slice(1),16),b.x+b.w/2,height/2+1,b.y+b.h/2);body.castShadow=true;
    box3(b.w*.76,3,b.h*.72,0x596b79,b.x+b.w/2,height+2,b.y+b.h/2);
    for(let wx=b.x+b.w*.2;wx<b.x+b.w*.8;wx+=34){box3(12,8,1.2,0x9edcf0,wx,height*.58,b.y+b.h*.16);box3(12,8,1.2,0x9edcf0,wx,height*.58,b.y+b.h*.84)}
    box3(18,13,2,0x263d50,b.x+b.w/2,7,b.y+b.h*.84);
    // Repeated glass panels, dark frames and lit entrance details on all four elevations.
    const facadeMat=new THREE.MeshStandardMaterial({color:0x172b3b,metalness:.18,roughness:.28});
    const glassMat=new THREE.MeshStandardMaterial({color:0x8fc5d8,metalness:.12,roughness:.2,emissive:0x142c36});
    for(let yy=9;yy<height-3;yy+=11){
     for(let xx=b.x+b.w*.19;xx<b.x+b.w*.82;xx+=22){
      for(const side of [-1,1]){
       const win=new THREE.Mesh(new THREE.BoxGeometry(10,6,.7),glassMat);win.position.set(xx,yy,b.y+b.h/2+side*(b.h*.36));threeScene.add(win);
      }
     }
     for(let zz=b.y+b.h*.18;zz<b.y+b.h*.82;zz+=22){
      for(const side of [-1,1]){
       const win=new THREE.Mesh(new THREE.BoxGeometry(.7,6,10),glassMat);win.position.set(b.x+b.w/2+side*(b.w*.36),yy,zz);threeScene.add(win);
      }
     }
    }
    const entryGlow=new THREE.Mesh(new THREE.BoxGeometry(22,15,2),new THREE.MeshStandardMaterial({color:0x253b4c,emissive:0x17232b}));
    entryGlow.position.set(b.x+b.w/2,8,b.y+b.h*.84);threeScene.add(entryGlow);
   }
  });
  // Update 51: lane guides, dashed centre lines, junction stop bars and pedestrian crossings.
  const roadPaint=new THREE.MeshStandardMaterial({color:0xe7e8df,roughness:.9});
  const yellowPaint=new THREE.MeshStandardMaterial({color:0xe2c66f,roughness:.9});
  // Dashed lane dividers on every main avenue.
  for(let x=-1000;x<=1100;x+=410){
   for(let z=-1020;z<1080;z+=58)box3(1.1,.22,27,roadPaint,x,.27,z);
   box3(1.4,.22,2200,yellowPaint,x-5,.28,0);
  }
  for(let z=-900;z<=1000;z+=340){
   for(let x=-1080;x<1080;x+=58)box3(27,.22,1.1,roadPaint,x,.27,z);
   box3(2200,.22,1.4,yellowPaint,0,.28,z-5);
  }
  // High-contrast zebra crossings at the principal intersections.
  for(const ix of [-590,-180,230,640])for(const iz of [-560,-220,120,460,800]){
   for(let k=-4;k<=4;k++){
    box3(5,.24,25,roadPaint,ix+k*9,.31,iz-48);
    box3(25,.24,5,roadPaint,ix-48,.31,iz+k*9);
   }
   box3(72,.3,2,0x26313a,ix,.32,iz+40);
  }
  // Raised corner kerbs and compact traffic-island markers.
  for(const ix of [-590,-180,230,640])for(const iz of [-560,-220,120,460,800]){
   for(const sx of [-1,1])for(const sz of [-1,1]){
    const bollard=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.5,5,7),new THREE.MeshStandardMaterial({color:0xf1f2ed}));
    bollard.position.set(ix+sx*43,2.5,iz+sz*43);threeScene.add(bollard);
   }
  }
  // Update 52: working 3D traffic signals with timed red, amber and green phases.
  for(const ix of [-590,-180,230,640])for(const iz of [-560,-220,120,460,800]){
   const signal=new THREE.Group();
   const pole=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.7,20,7),new THREE.MeshStandardMaterial({color:0x34414b}));pole.position.y=10;signal.add(pole);
   const housing=new THREE.Mesh(new THREE.BoxGeometry(7,19,5),new THREE.MeshStandardMaterial({color:0x17232c,roughness:.65}));housing.position.set(0,21,0);signal.add(housing);
   const lamps=[0,1,2].map((n)=>{const mat=new THREE.MeshStandardMaterial({color:0x252b30,emissive:0x000000,roughness:.4});const lamp=new THREE.Mesh(new THREE.SphereGeometry(2.05,10,8),mat);lamp.position.set(0,27-n*6,2.8);signal.add(lamp);return mat});
   signal.position.set(ix+43,0,iz+43);threeScene.add(signal);threeTrafficSignals.push({lamps,offset:(Math.abs(ix+iz)/100)%18});
  }
  // Sidewalks and concrete kerbs along the residential streets.
  for(let x=-1000;x<=1100;x+=410){box3(13,.8,2200,0xb9b6a5,x-42,.45,0);box3(13,.8,2200,0xb9b6a5,x+42,.45,0)}
  for(let z=-900;z<=1000;z+=340){box3(2200,.8,12,0xb9b6a5,0,.45,z-40);box3(2200,.8,12,0xb9b6a5,0,.45,z+40)}
  // Utility poles and overhead cables give the streets a lived-in neighbourhood feel.
  const poleMat=new THREE.MeshStandardMaterial({color:0x594a3a}),wireMat=new THREE.LineBasicMaterial({color:0x26313a});
  function addPole(x,z){
   const pole=new THREE.Mesh(new THREE.CylinderGeometry(1.8,2.5,58,7),poleMat);pole.position.set(x,29,z);threeScene.add(pole);
   box3(22,2,2,0x554638,x,52,z);box3(2,3,2,0x554638,x-8,54,z);box3(2,3,2,0x554638,x+8,54,z);
  }
  for(let z=-850;z<=900;z+=230){addPole(-470,z);addPole(360,z)}
  for(let x=-900;x<=900;x+=230){addPole(x,-390);addPole(x,300)}
  function cable(points){const g=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(p[0],p[1],p[2])));threeScene.add(new THREE.Line(g,wireMat))}
  for(let z=-850;z<900;z+=230){cable([[-470,52,z],[-470,48,z+115],[-470,52,z+230]]);cable([[360,52,z],[360,48,z+115],[360,52,z+230]])}
  // Update 50: distant skyline, a proper central business district and airport terminal.
  const towerPal=[0x607b91,0x778b9a,0x526a7d,0x8b9ba5,0x4f6274];
  const towerSpots=[[-120,-520],[180,-500],[265,-480],[-80,-460],[600,-490],[710,-450],[-610,-100],[610,-100],[-80,430],[170,430]];
  towerSpots.forEach((p,i)=>{
   const w=48+(i%3)*12,d=45+(i%2)*15,h=58+(i%4)*19,x=p[0],z=p[1];
   const tower=box3(w,h,d,towerPal[i%towerPal.length],x,h/2+2,z);tower.material.metalness=.18;tower.material.roughness=.58;
   box3(w+4,3,d+4,0x394b5b,x,h+3,z);
   for(let y=18;y<h-8;y+=13)for(let side of [-1,1]){
    box3(8,6,1,0xa7dff4,x-w*.25,y,z+side*(d/2+.6));
    box3(8,6,1,0xa7dff4,x+w*.25,y,z+side*(d/2+.6));
   }
   const crown=new THREE.Mesh(new THREE.BoxGeometry(w*.35,8,d*.35),new THREE.MeshStandardMaterial({color:0x344b60,metalness:.25}));crown.position.set(x,h+8,z);threeScene.add(crown);
  });
  // Distant skyline silhouettes create a larger city beyond the playable streets.
  const distantMat=new THREE.MeshStandardMaterial({color:0x718694,roughness:1});
  for(let i=0;i<28;i++){
   const side=i%4,x=side===0?-1180:side===1?1180:-1050+(i*83)%2100,z=side===2?-1160:side===3?1160:-1080+(i*127)%2160;
   const w=38+(i%5)*13,d=35+(i%4)*12,h=55+(i%7)*23;
   const silhouette=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),distantMat);silhouette.position.set(x,h/2,z);threeScene.add(silhouette);
  }
  // Airport terminal frontage, control tower and hangar beside GHALI INTERNATIONAL AIRPORT.
  const terminal=box3(170,22,62,0xb7c4c8,695,12,900);terminal.material.roughness=.65;
  box3(178,3,68,0x42566a,695,24,900);
  for(let x=625;x<=765;x+=20)box3(12,12,1.5,0x6fb6d4,x,12,868);
  box3(8,42,8,0xd5dce0,790,22,865);box3(20,3,20,0x3b566c,790,44,865);
  box3(115,18,45,0x8d9da5,850,10,940);box3(120,3,50,0x536575,850,20,940);
  // Airport apron lights and runway approach markers.
  for(let x=520;x<=880;x+=45){const post=new THREE.Mesh(new THREE.CylinderGeometry(.6,.8,8,6),new THREE.MeshStandardMaterial({color:0x344451}));post.position.set(x,4,755);threeScene.add(post);const lamp=new THREE.Mesh(new THREE.SphereGeometry(1.5,6,6),new THREE.MeshBasicMaterial({color:0xe8f4ff}));lamp.position.set(x,8.5,755);threeScene.add(lamp)}
  // Road signs and destination boards at key entrances.
  function roadSign(x,z,label){
   const pole=new THREE.Mesh(new THREE.CylinderGeometry(.7,.9,13,6),new THREE.MeshStandardMaterial({color:0x4b5156}));pole.position.set(x,6.5,z);threeScene.add(pole);
   const board=box3(34,10,1.5,0x176c58,x,13,z);board.material.roughness=.7;
   const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;const c=canvas.getContext('2d');c.fillStyle='#ffffff';c.font='bold 23px Arial';c.textAlign='center';c.fillText(label,128,42);
   const tex=new THREE.CanvasTexture(canvas);const sign=new THREE.Mesh(new THREE.PlaneGeometry(32,8),new THREE.MeshBasicMaterial({map:tex,transparent:true}));sign.position.set(x,13,z+.9);threeScene.add(sign);
  }
  roadSign(-425,-185,'CITY CENTRE');roadSign(395,465,'AIRPORT');roadSign(-725,125,'STADIUM');
  // Street lamps at the main junctions.
  for(const x of [-725,-425,-15,395,805])for(const z of [-900,-560,-220,120,460,800]){
   const post=new THREE.Mesh(new THREE.CylinderGeometry(.8,1.2,23,6),new THREE.MeshStandardMaterial({color:0x394653}));post.position.set(x+48,11.5,z+48);threeScene.add(post);
   box3(10,1,2,0x394653,x+52,23,z+48);
   const bulb=new THREE.Mesh(new THREE.SphereGeometry(2.2,7,7),new THREE.MeshBasicMaterial({color:0xffe4a0}));bulb.position.set(x+57,22,z+48);threeScene.add(bulb);
  }
  box3(390,1,90,0x283744,695,.2,815);for(let x=530;x<870;x+=42)box3(20,.2,2,0xe5edf2,x,.8,815);
  // More natural roadside trees: tapered trunks, branching limbs and layered leafy crowns.
  const barkMat=new THREE.MeshStandardMaterial({color:0x59402d,roughness:1});
  const leafMats=[0x315d3d,0x3d7047,0x47794b,0x294f37].map(color=>new THREE.MeshStandardMaterial({color,roughness:1}));
  const branchMat=new THREE.MeshStandardMaterial({color:0x604832,roughness:1});
  for(let x=-900;x<1000;x+=105)for(let z=-850;z<1000;z+=95)if((Math.floor(x/105)+Math.floor(z/95))%3===0){
   const trunk=new THREE.Mesh(new THREE.CylinderGeometry(1.8,3.1,15,7),barkMat);trunk.position.set(x,7.5,z);threeScene.add(trunk);
   for(const side of [-1,1]){const branch=new THREE.Mesh(new THREE.CylinderGeometry(.7,1.2,10,6),branchMat);branch.position.set(x+side*3,14,z);branch.rotation.z=side*.55;threeScene.add(branch)}
   for(let n=0;n<4;n++){const crown=new THREE.Mesh(new THREE.SphereGeometry(9+(n%2)*2,8,7),leafMats[(Math.floor(x/105)+Math.floor(z/95)+n+8)%leafMats.length]);crown.position.set(x+((n%2)*9-4),20+(n%3)*5,z+(n>1?5:-4));crown.scale.y=.88;threeScene.add(crown)}
  }
  // Update 49: more detailed street vehicles with cabin, bumpers, lights and wheels.
  vehicles.forEach(v=>{
   const group=new THREE.Group(),paint=new THREE.MeshStandardMaterial({color:parseInt(v.c.slice(1),16),metalness:.28,roughness:.38}),glassMat=new THREE.MeshStandardMaterial({color:0x8fc8df,metalness:.12,roughness:.18}),rubber=new THREE.MeshStandardMaterial({color:0x111820,roughness:.92}),rim=new THREE.MeshStandardMaterial({color:0x9daab4,metalness:.72,roughness:.28});
   const van=v.type.includes('VAN'),suv=v.type.includes('SUV')||v.type.includes('CROSSOVER'),length=van?54:suv?49:44,width=van?25:suv?25:23;
   const lower=new THREE.Mesh(new THREE.BoxGeometry(length,9,width),paint);lower.position.y=8;group.add(lower);
   const cabin=new THREE.Mesh(new THREE.BoxGeometry(length*.52,9,width*.82),glassMat);cabin.position.set(-length*.04,16,0);group.add(cabin);
   const roof=new THREE.Mesh(new THREE.BoxGeometry(length*.48,1.5,width*.86),paint);roof.position.set(-length*.04,20.7,0);group.add(roof);
   const hood=new THREE.Mesh(new THREE.BoxGeometry(length*.29,3,width*.94),paint);hood.position.set(length*.34,12,0);group.add(hood);
   const bumper=new THREE.Mesh(new THREE.BoxGeometry(3,3,width+3),new THREE.MeshStandardMaterial({color:0x343d45,metalness:.35}));bumper.position.set(length*.51,5.5,0);group.add(bumper);
   const rearBumper=bumper.clone();rearBumper.position.x=-length*.51;group.add(rearBumper);
   for(const side of [-1,1]){
    const windowMesh=new THREE.Mesh(new THREE.BoxGeometry(length*.18,5,.7),new THREE.MeshStandardMaterial({color:0x182b3b,metalness:.2,roughness:.22}));windowMesh.position.set(-length*.04,16,side*(width*.42));group.add(windowMesh);
    for(const wx of [-length*.32,length*.32]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(5.2,5.2,4.5,12),rubber);wheel.rotation.x=Math.PI/2;wheel.position.set(wx,5.5,side*(width*.49));group.add(wheel);const hub=new THREE.Mesh(new THREE.CylinderGeometry(2.5,2.5,4.8,10),rim);hub.rotation.x=Math.PI/2;hub.position.set(wx,5.5,side*(width*.49));group.add(hub)}
   }
   const headMat=new THREE.MeshStandardMaterial({color:0xfff0c4,emissive:0x4c3510}),tailMat=new THREE.MeshStandardMaterial({color:0xe84d43,emissive:0x3b0906});
   for(const side of [-1,1]){const head=new THREE.Mesh(new THREE.BoxGeometry(2,2.5,5),headMat);head.position.set(length*.5,9,side*width*.32);group.add(head);const tail=new THREE.Mesh(new THREE.BoxGeometry(2,2.5,5),tailMat);tail.position.set(-length*.5,9,side*width*.32);group.add(tail)}
   group.position.set(v.x,0,v.y);threeScene.add(group);v._mesh=group;
  });
  traffic.forEach(v=>{const g=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(34,12,18),new THREE.MeshStandardMaterial({color:parseInt(v.c.slice(1),16)}));body.position.y=8;g.add(body);const glass=new THREE.Mesh(new THREE.BoxGeometry(13,7,14),new THREE.MeshStandardMaterial({color:0xaadcf0}));glass.position.set(0,16,0);g.add(glass);threeScene.add(g);v._mesh=g;threeTrafficMeshes.push(g)});
  pedestrians.forEach(p=>{
   const g=new THREE.Group(),cloth=new THREE.MeshStandardMaterial({color:parseInt(p.c.slice(1),16),roughness:.9}),skinMat=new THREE.MeshStandardMaterial({color:0xb98262,roughness:.95}),dark=new THREE.MeshStandardMaterial({color:0x27313b,roughness:.95});
   const torso=new THREE.Mesh(new THREE.CylinderGeometry(3.5,4.5,13,7),cloth);torso.position.y=12;g.add(torso);
   const neck=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.7,2.4,7),skinMat);neck.position.y=19;g.add(neck);
   const head=new THREE.Mesh(new THREE.SphereGeometry(3.5,12,10),skinMat);head.position.y=22;g.add(head);
   const hair=new THREE.Mesh(new THREE.SphereGeometry(3.65,10,8,0,Math.PI*2,0,Math.PI*.48),new THREE.MeshStandardMaterial({color:0x211d1a,roughness:1}));hair.position.y=23.2;g.add(hair);
   const nose=new THREE.Mesh(new THREE.SphereGeometry(.7,6,5),skinMat);nose.position.set(0,21.7,3.35);g.add(nose);
   const shoulder=new THREE.Mesh(new THREE.SphereGeometry(5.1,8,7),cloth);shoulder.scale.set(1,.55,.8);shoulder.position.y=16.8;g.add(shoulder);
   const limbs=[];
   for(const side of [-1,1]){
    const arm=new THREE.Group();arm.position.set(side*5.5,16,0);const armMesh=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.8,10,6),cloth);armMesh.position.y=-5;arm.add(armMesh);g.add(arm);limbs.push(arm);
    const leg=new THREE.Group();leg.position.set(side*2.3,7,0);const legMesh=new THREE.Mesh(new THREE.CylinderGeometry(1.7,2,9,8),dark);legMesh.position.y=-4.5;leg.add(legMesh);g.add(leg);limbs.push(leg);
    const shoe=new THREE.Mesh(new THREE.BoxGeometry(3.8,2.1,6),new THREE.MeshStandardMaterial({color:0x171b20,roughness:1}));shoe.position.set(side*2.3,1.2,1.4);g.add(shoe);
   }
   g.position.set(p.x,0,p.y);threeScene.add(g);p._mesh=g;p._limbs=limbs;threePedMeshes.push(g)
  });
  emergencyUnits.forEach(v=>{const g=new THREE.Group();const b=new THREE.Mesh(new THREE.BoxGeometry(42,13,22),new THREE.MeshStandardMaterial({color:parseInt(v.c.slice(1),16)}));b.position.y=9;g.add(b);const lamp=new THREE.Mesh(new THREE.BoxGeometry(12,4,6),new THREE.MeshStandardMaterial({color:0xff354e,emissive:0x8c0012}));lamp.position.y=18;g.add(lamp);threeScene.add(g);v._mesh=g;threeEmergencyMeshes.push(g)});
  threeAircraft=new THREE.Group();const fuselage=new THREE.Mesh(new THREE.CylinderGeometry(4,4,55,10),new THREE.MeshStandardMaterial({color:0xe9f2fa}));fuselage.rotation.x=Math.PI/2;threeAircraft.add(fuselage);const wings=box3(4,1,75,0x4b9ce8,0,0,0,threeAircraft);wings.position.y=0;threeAircraft.position.set(560,12,815);threeScene.add(threeAircraft);
  // More recognisable third-person avatar: torso, neck, head, arms, legs and shoes.
  threePlayer=new THREE.Group();
  const skin=new THREE.MeshStandardMaterial({color:0x9b684b,roughness:.9}),shirt=new THREE.MeshStandardMaterial({color:0x2472c9,roughness:.82}),trousers=new THREE.MeshStandardMaterial({color:0x303b49,roughness:.95}),shoeMat=new THREE.MeshStandardMaterial({color:0x171c22,roughness:.95});
  const torso=new THREE.Mesh(new THREE.CylinderGeometry(5.5,7,17,9),shirt);torso.position.y=18;threePlayer.add(torso);
  const neck=new THREE.Mesh(new THREE.CylinderGeometry(2,2,3,8),skin);neck.position.y=28;threePlayer.add(neck);
  const shoulderPads=new THREE.Mesh(new THREE.SphereGeometry(8,10,8),shirt);shoulderPads.scale.set(1,.55,.72);shoulderPads.position.y=24;threePlayer.add(shoulderPads);
  const faceNose=new THREE.Mesh(new THREE.SphereGeometry(.9,7,6),skin);faceNose.position.set(0,33,4.3);threePlayer.add(faceNose);
  const eyeMat=new THREE.MeshStandardMaterial({color:0x171717,roughness:1});
  for(const side of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.48,6,5),eyeMat);eye.position.set(side*1.65,35.1,3.65);threePlayer.add(eye);
   const hand=new THREE.Mesh(new THREE.SphereGeometry(2.1,7,6),skin);hand.position.set(side*7.2,10.5,0);threePlayer.add(hand)}
  const belt=new THREE.Mesh(new THREE.CylinderGeometry(6.4,6.4,1.8,9),new THREE.MeshStandardMaterial({color:0x171d25,roughness:.9}));belt.position.y=10;threePlayer.add(belt);
  const head=new THREE.Mesh(new THREE.SphereGeometry(4.5,12,10),skin);head.position.y=34;threePlayer.add(head);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(4.55,10,7,0,Math.PI*2,0,Math.PI*.48),new THREE.MeshStandardMaterial({color:0x211c19}));hair.position.y=36;threePlayer.add(hair);
  function limb(name,x,y,length,radius,material){const pivot=new THREE.Group();pivot.position.set(x,y,0);const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius*.78,radius,length,8),material);mesh.position.y=-length/2;pivot.add(mesh);pivot.name=name;threePlayer.add(pivot);return pivot}
  limb('armL',-7,25,14,2.2,shirt);limb('armR',7,25,14,2.2,shirt);
  const legL=limb('legL',-3.1,10,15,2.6,trousers),legR=limb('legR',3.1,10,15,2.6,trousers);
  for(const x of [-3.1,3.1]){const shoe=new THREE.Mesh(new THREE.BoxGeometry(5,3,8),shoeMat);shoe.position.set(x,1.8,2);threePlayer.add(shoe)}
  threeScene.add(threePlayer);
  threeCar=new THREE.Group();
  const carBody=new THREE.Mesh(new THREE.BoxGeometry(44,13,24),new THREE.MeshStandardMaterial({color:0x267bd1,roughness:.38,metalness:.22}));carBody.position.y=9;threeCar.add(carBody);
  const carGlass=new THREE.Mesh(new THREE.BoxGeometry(20,8,18),new THREE.MeshStandardMaterial({color:0x8fc9df,roughness:.18,metalness:.12}));carGlass.position.y=18;threeCar.add(carGlass);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(18,1.5,18),new THREE.MeshStandardMaterial({color:0x1e5e9d,roughness:.4}));roof.position.set(-1,22,0);threeCar.add(roof);
  const hood=new THREE.Mesh(new THREE.BoxGeometry(13,2.2,22),new THREE.MeshStandardMaterial({color:0x267bd1,metalness:.2,roughness:.38}));hood.position.set(17,15,0);threeCar.add(hood);
  const trunk=new THREE.Mesh(new THREE.BoxGeometry(10,2,22),new THREE.MeshStandardMaterial({color:0x205f9e,metalness:.2,roughness:.4}));trunk.position.set(-17,14,0);threeCar.add(trunk);
  const windshieldMat=new THREE.MeshStandardMaterial({color:0x9bcbdc,transparent:true,opacity:.78,metalness:.08,roughness:.18});
  const frontGlass=new THREE.Mesh(new THREE.BoxGeometry(1.4,8,18),windshieldMat);frontGlass.position.set(10,18,0);frontGlass.rotation.z=-.18;threeCar.add(frontGlass);
  const rearGlass=new THREE.Mesh(new THREE.BoxGeometry(1.4,7,17),windshieldMat);rearGlass.position.set(-10,18,0);rearGlass.rotation.z=.18;threeCar.add(rearGlass);
  const doorMat=new THREE.MeshStandardMaterial({color:0x1d65a9,metalness:.25,roughness:.42});
  for(const side of [-1,1]){const door=new THREE.Mesh(new THREE.BoxGeometry(16,8,1.1),doorMat);door.position.set(-1,12,side*12.2);threeCar.add(door);
   const window=new THREE.Mesh(new THREE.BoxGeometry(15,5,.8),windshieldMat);window.position.set(-1,19,side*11.8);threeCar.add(window);
   const handle=new THREE.Mesh(new THREE.BoxGeometry(3,.7,.7),mirrorMat);handle.position.set(3,13,side*12.9);threeCar.add(handle)}
  const bumperMat=new THREE.MeshStandardMaterial({color:0x151c23,metalness:.25,roughness:.5});
  for(const x of [-22,22]){const bumper=new THREE.Mesh(new THREE.BoxGeometry(3,3,23),bumperMat);bumper.position.set(x,5,0);threeCar.add(bumper)}
  const underbody=new THREE.Mesh(new THREE.BoxGeometry(34,3,18),new THREE.MeshStandardMaterial({color:0x20252b,roughness:.9}));underbody.position.y=3;threeCar.add(underbody);
  const wheelMeshes=[];for(const wx of [-15,15])for(const wz of [-13,13]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(5,5,4,12),new THREE.MeshStandardMaterial({color:0x111820,roughness:.95}));wheel.rotation.z=Math.PI/2;wheel.position.set(wx,5,wz);threeCar.add(wheel);wheelMeshes.push(wheel)}
  const lampMat=new THREE.MeshStandardMaterial({color:0xfff2c2,emissive:0x000000,roughness:.25});
  const tailMat=new THREE.MeshStandardMaterial({color:0xc51e2c,emissive:0x000000,roughness:.3});
  const headlamps=[],taillamps=[];
  for(const z of [-8,8]){const head=new THREE.Mesh(new THREE.BoxGeometry(2,3,5),lampMat);head.position.set(22,10,z);threeCar.add(head);headlamps.push(head);const tail=new THREE.Mesh(new THREE.BoxGeometry(2,3,5),tailMat);tail.position.set(-22,10,z);threeCar.add(tail);taillamps.push(tail)}
  const grille=new THREE.Mesh(new THREE.BoxGeometry(1,5,10),new THREE.MeshStandardMaterial({color:0x17232e,metalness:.35}));grille.position.set(22.2,8,0);threeCar.add(grille);
  const mirrorMat=new THREE.MeshStandardMaterial({color:0x17232e,metalness:.25});
  for(const z of [-13,13]){const mirror=new THREE.Mesh(new THREE.BoxGeometry(5,3,3),mirrorMat);mirror.position.set(7,17,z);threeCar.add(mirror)}
  threeCar.userData={wheelMeshes,headlamps,taillamps};threeScene.add(threeCar);
  threeReady=true;target.style.display='block';$('world').style.opacity='0';resizeThree();renderThree();toast('LX 3D WORLD READY · DRAG TO ROTATE CAMERA');
 }catch(err){console.error('LX 3D renderer failed:',err);threeReady=false;threeRenderer=null;$('world').style.opacity='1';$('world3d').style.display='none';toast('3D unavailable — playable 2D mode enabled. Check WebGL or network access.')}
}
function toggleCameraMode(){
 cameraMode=cameraMode==='third'?'first':'third';
 const b=$('viewBtn');
 if(b){b.textContent=cameraMode==='first'?'3RD':'1ST';b.setAttribute('aria-label',cameraMode==='first'?'Switch to third-person view':'Switch to first-person view')}
 cameraPos?.set(player.x,cameraMode==='first'?(inVehicle?17:29):100,player.y+100);
 toast(cameraMode==='first'?'FIRST-PERSON VIEW':'THIRD-PERSON VIEW');
 renderThree()
}
function resizeThree(){if(!threeRenderer||!threeCamera)return;const r=$('world3d').getBoundingClientRect();if(r.width<2||r.height<2)return;threeRenderer.setSize(r.width,r.height,false);threeCamera.aspect=r.width/r.height;threeCamera.updateProjectionMatrix()}
function setupCameraControls(){const el=$('world3d');let lastX=0,lastY=0;el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;cameraDrag=e.pointerId;lastX=e.clientX;lastY=e.clientY;el.setPointerCapture(e.pointerId)});el.addEventListener('pointermove',e=>{if(cameraDrag!==e.pointerId)return;cameraYaw-=(e.clientX-lastX)*.006;cameraPitch=Math.max(.18,Math.min(1.15,cameraPitch+(e.clientY-lastY)*.004));lastX=e.clientX;lastY=e.clientY});const end=e=>{if(cameraDrag===e.pointerId)cameraDrag=null};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end)}
function renderThree(){if(!threeReady||!threeRenderer)return;
 const phase=(worldTime%240)/240;const sun=Math.sin(phase*Math.PI*2-Math.PI/2);const daylight=Math.max(.18,Math.min(1.2,.7+sun*.5));threeScene.background.setHSL(.56,.34,.28+daylight*.22);threeScene.fog.color.copy(threeScene.background);
 threePlayer.position.set(player.x,0,player.y);threePlayer.rotation.y=-playerHeading;const movingNow=Math.abs(joy.x)+Math.abs(joy.y)+(keys.w||keys.ArrowUp?1:0)+(keys.s||keys.ArrowDown?1:0)>.1;const gait=Math.sin(performance.now()*(running?.019:.013))*(movingNow?1:0);threePlayer.position.y=movingNow?Math.abs(Math.sin(performance.now()*(running?.019:.013)))*(running?1.5:.7):0;threePlayer.children.forEach(o=>{if(o.name==='armL'||o.name==='legR')o.rotation.x=gait*(running?.82:.55);else if(o.name==='armR'||o.name==='legL')o.rotation.x=-gait*(running?.82:.55)});
 if(inVehicle){threePlayer.visible=false;threeCar.visible=true;threeCar.position.set(player.x,0,player.y);threeCar.rotation.y=-vehicleHeading;threeCar.rotation.z=Math.max(-.07,Math.min(.07,((keys.ArrowLeft||keys.a?1:0)-(keys.ArrowRight||keys.d?1:0))*.045));threeCar.position.y=Math.abs(vehicleSpeed)>.5?Math.sin(performance.now()*.018)*.35:0;
  threeCar.userData.wheelMeshes.forEach(w=>w.rotation.x+=vehicleSpeed*.0008);
  const night=daylight<.48;threeCar.userData.headlamps.forEach(l=>l.material.emissive.setHex(night?0xffd36a:0x000000));
  threeCar.userData.taillamps.forEach(l=>l.material.emissive.setHex(Math.abs(vehicleSpeed)<.2?0x260000:0x8a0710));
 }else{threePlayer.visible=true;threeCar.visible=false}
 vehicles.forEach(v=>{if(v._mesh){v._mesh.position.set(v.x,0,v.y);v._mesh.rotation.y=0}});
 traffic.forEach(v=>{if(v._mesh){v._mesh.position.set(v.x,0,v.y);v._mesh.rotation.y=v.axis==='v'?Math.PI/2:0}});
 pedestrians.forEach(p=>{if(p._mesh){p._mesh.position.set(p.x,0,p.y);const walk=Math.sin(worldTime*5+p.phase);p._mesh.rotation.y=Math.atan2(Math.cos(worldTime+p.phase),Math.sin(worldTime+p.phase));p._limbs?.forEach((limb,i)=>limb.rotation.x=walk*(i%2===0?1:-1)*.48)}});
 threeTrafficSignals.forEach(s=>{const t=(worldTime+s.offset)%18,active=t<8?0:t<15?2:1;s.lamps.forEach((mat,i)=>{const on=i===active;mat.emissive.setHex(on?[0xff1824,0xffb51b,0x19e66b][i]:0x000000);mat.color.setHex(on?[0xff3b43,0xffc13b,0x35ee80][i]:0x252b30);mat.emissiveIntensity=on?1.8:0})});
 emergencyUnits.forEach(v=>{if(v._mesh){v._mesh.position.set(v.x,0,v.y);v._mesh.rotation.y=v.axis==='v'?Math.PI/2:0}});
 if(threeAircraft){threeAircraft.position.x=aircraftX;threeAircraft.rotation.y=aircraftDir>0?0:Math.PI}
 if(cameraMode==='first'){
  const heading=inVehicle?vehicleHeading:playerHeading;
  const forward=new THREE.Vector3(Math.sin(heading),0,-Math.cos(heading));
  const eyeHeight=inVehicle?17:29;
  const eye=new THREE.Vector3(player.x,eyeHeight,player.y).add(forward.clone().multiplyScalar(inVehicle?8:0));
  const look=eye.clone().add(forward.multiplyScalar(120));look.y=eyeHeight+(inVehicle?1:-5);
  cameraPos.lerp(eye,.28);threeCamera.position.copy(cameraPos);threeCamera.lookAt(look);
  threePlayer.visible=false;threeCar.visible=false;
 }else{
  const focus=new THREE.Vector3(player.x,inVehicle?10:13,player.y);
  const distance=inVehicle?132:105;
  const offset=new THREE.Vector3(Math.sin(cameraYaw)*distance,Math.max(38,Math.cos(cameraPitch)*distance),Math.cos(cameraYaw)*distance);
  const desired=focus.clone().add(new THREE.Vector3(offset.x,Math.max(48,offset.y),offset.z));
  cameraPos.lerp(desired,.16);threeCamera.position.copy(cameraPos);threeCamera.lookAt(focus);
 }
 threeRenderer.render(threeScene,threeCamera)
}

initThree();setupCameraControls();
show('welcome');$('enterCityBtn').onclick=enter;$('pauseBtn').onclick=pause;$('resumeBtn').onclick=resume;$('saveBtn').onclick=save;$('quitBtn').onclick=quit;$('actionBtn').onclick=action;$('exitInteriorBtn').onclick=closeInterior;$('runBtn').onpointerdown=()=>running=true;$('runBtn').onpointerup=$('runBtn').onpointercancel=$('runBtn').onpointerleave=()=>running=false;$('soundBtn').onclick=()=>toast('Sound effects are not enabled in this build yet.');const brakeBtn=$('brakeBtn');brakeBtn.addEventListener('pointerdown',()=>keys[' ']=true);['pointerup','pointercancel','pointerleave'].forEach(ev=>brakeBtn.addEventListener(ev,()=>keys[' ']=false));
document.querySelectorAll('.avatar-choice').forEach(b=>b.onclick=()=>{document.querySelectorAll('.avatar-choice').forEach(x=>x.classList.remove('selected'));b.classList.add('selected')});
window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();keys[e.key]=true;if(e.key==='Shift')running=true;if(e.key.toLowerCase()==='h'&&inVehicle)toast('HORN! Nearby traffic and pedestrians take notice.');if(e.key.toLowerCase()==='r')toast('Emergency services are active: police patrol and ambulance are moving through LX City.');if(e.key.toLowerCase()==='e')action();if(e.key.toLowerCase()==='v')toggleCameraMode();if(e.key.toLowerCase()==='m'){ $('worldMap').classList.contains('hidden')?openMap():closeMap()}if(e.key==='Escape'){if(interiorOpen)closeInterior();else if(!$('worldMap').classList.contains('hidden'))closeMap();else paused?resume():pause()}});
window.addEventListener('keyup',e=>{keys[e.key]=false;if(e.key==='Shift')running=false});
const joyEl=$('joystick'),knob=$('joyKnob');let pointer=null;joyEl.addEventListener('pointerdown',e=>{pointer=e.pointerId;joyEl.setPointerCapture(pointer);joyMove(e)});joyEl.addEventListener('pointermove',e=>{if(pointer===e.pointerId)joyMove(e)});function joyMove(e){let r=joyEl.getBoundingClientRect(),x=e.clientX-(r.left+r.width/2),y=e.clientY-(r.top+r.height/2),m=Math.hypot(x,y),max=34;if(m>max){x=x/m*max;y=y/m*max}joy.x=x/max;joy.y=y/max;knob.style.transform='translate('+x+'px,'+y+'px)'}function joyEnd(){pointer=null;joy.x=joy.y=0;knob.style.transform=''}joyEl.addEventListener('pointerup',joyEnd);joyEl.addEventListener('pointercancel',joyEnd);
window.addEventListener('resize',()=>{if(active){resize();drawWorld()}});
show('welcome');
})();