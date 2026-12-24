'use strict';
const $=id=>document.getElementById(id);
const exp=$('experience'),world=$('world'),wrap=$('worldWrap'),image=$('sceneImage'),canvas=$('atmosphere'),ctx=canvas.getContext('2d'),dialog=$('detail'),body=$('detailBody');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const imgRatio=1672/941;
let scene='garden', busy=false, walking=false, atDoor=false, width=innerWidth,height=innerHeight,cam={x:.56,y:.5,z:1},baseW=1,baseH=1,sceneStart=performance.now(),last=0,walkToken=0,lastFocus=null,globeLoop=0,shakeUntil=0,starChosen=-1;
let seen=new Set(),starsSeen=new Set();
const images={garden:'garden.webp',home:'home.webp',stars:'stars.webp'};
Object.values(images).forEach(src=>{const i=new Image();i.src=src});
const memories=[
 {icon:'✧',title:'The little things',text:"I love the little things that make you, you. The way you smile, the way your cheeks shaped eyes changes when you’re smiling, all the silly things that you’re doing, and all the small moments that make an my ordinary day feel special."},
 {icon:'♡',title:'Your beautiful heart',text:"I hope you always know how precious you are, even on the days when you forget. You deserve same kindness, peace and happiness that you give to others. Your heart is beautifulest one i ever seen. And I’ll protect it with all my life. You deserve everything Wimu."},
 {icon:'✦',title:'Your dreams',text:"I am so proud of every step you take towards your dreams Wimu. I know it’s hard to fight those battles everyday but you’re doing it and I’m proud of that. There’s so many things to do in your life Wimu this is just a beginning keep believing in yourself because I believe in you Wimu i know you gonna do it. No matter where I am I will always be here cheering for you."},
 {icon:'☾',title:'Across the ocean',text:"Even when we are far apart, you are still so close to my heart. Distance cannot stop me from thinking of you and wishing I could be there. I’ll always be closer to you no matter what. I know we fight but I don’t want to leave you never Wimu. Everyday I can’t wait to here your voice and to see your face distance can’t change me I’ll always wants you."},
 {icon:'❋',title:'Your smile',text:"If I could keep one little thing forever, it would be the your smile you have no idea how much I love your smile i love your smile a lot I want to see you happy Wimu i hate when you’re sad when I get to see you happy my heart feels so full. I hope this tiny world brings you a smile today Wimu."},
 {icon:'♧',title:'My Christmas wish',text:"For this Christmas and every beautiful day ahead, I wish you the softest days hugs and the happiest memories and all the wonderful things your heart deserves. In this Christmas i only wants you I never wanted anything this bad in my life. This Christmas maybe not your happiest but I hope I made it at least a little happiest one Wimu."}
];
const starMessages=[
 ['Your smile','I wish I could see your smile right now, Wimu.'],
 ['Your courage','I know some days are hard. I see how much you keep trying, and I’m proud of you.'],
 ['Your kindness','I love how much you care about people. I hope you give yourself that same kindness too.'],
 ['Your dreams','I know how much your dreams mean to you. I’m always cheering for you, Wimu.'],
 ['Your peace','I hope you get a little time to yourself today to rest and do something that makes you happy.'],
 ['Across the distance','I wish we could look at the stars together tonight. Until then, here’s a little sky for us.'],
 ['A brighter tomorrow','If today was hard, I hope tomorrow feels a bit easier. I’m here for you.'],
 ['Just as you are','You don’t have to be anyone else, Wimu. I love you the way you are.'],
 ['A little hug','I really wish I could give you a hug right now. Keep this one for me until I see you.'],
 ['Christmas wish','Merry Christmas, Wimu. Here’s to our first Christmas together and all the ones still to come. ♡']
];
const hotspots=[
 {id:'tree',label:'Memory tree',symbol:'✧',x:.13,y:.43,mirror:false},
 {id:'gift',label:'Open your gift',symbol:'♡',x:.57,y:.73,mirror:true},
 {id:'globe',label:'Snow globe',symbol:'❄',x:.79,y:.73,mirror:false},
 {id:'stars',label:'Secret room',symbol:'✦',x:.91,y:.48,mirror:true}
];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const smooth=t=>t*t*(3-2*t);
const mobile=()=>width<721;
function fit(){
 width=exp.clientWidth;height=exp.clientHeight;
 baseW=Math.max(width,height*imgRatio);baseH=baseW/imgRatio;
 if(scene==='home'&&width/height>1.25&&width/height<imgRatio&&!mobile()){baseW=width;baseH=height}
 world.style.width=baseW+'px';world.style.height=baseH+'px';
 const dpr=Math.min(devicePixelRatio||1,1.65);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 buildStarField();setCamera(cam.x,cam.y,cam.z,true);placeTargets();if(scene==='stars')placeStars();
}
function setCamera(x,y,z,instant=false){
 const maxDX=Math.max(0,(baseW*z-width)/2),maxDY=Math.max(0,(baseH*z-height)/2);
 const dx=clamp((.5-x)*baseW*z,-maxDX,maxDX),dy=clamp((.5-y)*baseH*z,-maxDY,maxDY);
 cam={x,y,z,dx,dy};world.style.transition=instant?'none':'';world.style.transform='translate(-50%,-50%) translate('+dx+'px,'+dy+'px) scale('+z+')';placeTargets();
}
function project(x,y){return {x:width/2+(x-.5)*baseW*cam.z+(cam.dx||0),y:height/2+(y-.5)*baseH*cam.z+(cam.dy||0)}}
function placeTargets(){
 $('sceneTargets').querySelectorAll('.hotspot').forEach(el=>{
  const p=project(+el.dataset.x,+el.dataset.y);
  el.style.left=p.x+'px';el.style.top=p.y+'px';
  el.style.visibility=p.x<25||p.x>width-25||p.y<95||p.y>height-110?'hidden':'visible';
 });
}
function renderTargets(){
 const target=$('sceneTargets');target.replaceChildren();
 if(scene==='home'){
  hotspots.forEach(h=>{
   const b=document.createElement('button');b.className='hotspot'+(h.mirror?' mirrored':'');b.dataset.x=h.x;b.dataset.y=h.y;b.setAttribute('aria-label',h.label);b.innerHTML='<span class="hotspot-dot">'+h.symbol+'</span><span class="hotspot-label">'+h.label+'</span>';b.addEventListener('click',()=>choose(h.id));target.append(b);
  });
 }else if(scene==='garden'&&atDoor){
  const b=document.createElement('button');b.className='hotspot';b.dataset.x=.608;b.dataset.y=.49;b.setAttribute('aria-label','Enter our little Christmas home');b.innerHTML='<span class="hotspot-dot">⌂</span><span class="hotspot-label">Our little home</span>';b.addEventListener('click',()=>go('home'));target.append(b);
 }
 placeTargets();
}
function renderActions(){
 const actions=$('sceneActions');
 const atGardenStart=scene==='garden'&&!atDoor;
 actions.parentElement.hidden=!atGardenStart;
 $('restart').hidden=atGardenStart;
 if(atGardenStart){
  actions.innerHTML='<button class="primary" id="walkBtn"><span class="button-spark">✧</span> Walk through the garden</button>';
  $('walkBtn').addEventListener('click',walk);
 }else{
  actions.replaceChildren();
 }
}
const sceneCopy={
 garden:['Made for you, Wimu','A Christmas<br><em>dream for Wimu.</em>','Come walk through the lilies, Wimu. I left a few surprises for you inside.'],
 home:['A little place for the two of us','Our little <em>Christmas home.</em>',"Even though I'm thousands of kilometres away, I wanted to create a little world where we could spend Christmas together."],
 stars:['Our little secret','A thousand stars <em>for Wimu.</em>','Look up, Wimu.']
};
async function go(next){
 if(busy)return;busy=true;walkToken++;walking=false;exp.classList.remove('walking');$('transition').classList.add('cover');
 await sleep(reduced?40:650);
 scene=next;sceneStart=performance.now();exp.dataset.scene=next;image.style.backgroundImage='url("'+images[next]+'")';
 fit();const copy=sceneCopy[next];$('eyebrow').innerHTML='<span></span>'+copy[0];$('heading').innerHTML=copy[1];$('description').textContent=copy[2];
 if(next==='garden'){atDoor=false;setCamera(mobile()?.57:.5,.5,1,true)}
 if(next==='home'){setCamera(mobile()?.59:.5,.5,1,true);seen.add('home')}
 if(next==='stars'){setCamera(.5,.5,1,true);seen.add('stars');if(starChosen!==-1)selectStar(starChosen);else resetStarNote()}
 $('starTargets').hidden=next!=='stars';$('starNote').hidden=next!=='stars';
 if(next==='stars'){makeStars();placeStars()}
 renderTargets();renderActions();await sleep(60);$('transition').classList.remove('cover');busy=false;
}
async function walk(){
 if(busy||walking)return;walking=true;exp.classList.add('walking');const token=++walkToken;const start=performance.now(),duration=reduced?50:5700,from={...cam};
 const a=$('sceneActions');a.innerHTML='<button class="primary" disabled><span class="button-spark">✧</span> Walking through the lilies…</button><div class="walk-progress" role="progressbar" aria-label="Walking through the garden" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div id="walkFill"></div></div>';
 await new Promise(resolve=>{function step(now){
 if(token!==walkToken)return resolve();
 const t=clamp((now-start)/duration,0,1),e=smooth(t);
 const x=from.x+(.608-from.x)*e,y=from.y+(.51-from.y)*e,z=from.z+((mobile()?1.35:1.8)-from.z)*e;
 setCamera(x,y,z,true);const fill=$('walkFill');if(fill){fill.style.width=t*100+'%';fill.parentElement.setAttribute('aria-valuenow',Math.round(t*100));}
 if(t<1)requestAnimationFrame(step);else resolve();
 }requestAnimationFrame(step)});
 if(token!==walkToken)return;atDoor=true;walking=false;renderTargets();renderActions();
}
function choose(id){
 if(busy||scene!=='home')return;
 if(id==='stars'){go('stars');return}
 lastFocus=document.activeElement;seen.add(id);renderActions();showDetail(id);
}
function openDialog(){
 if(!dialog.open){if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','')}
 dialog.scrollTop=0;$('closeDetail').focus();
}
function closeDetail(){
 cancelAnimationFrame(globeLoop);globeLoop=0;
 if(dialog.open)dialog.close();else dialog.removeAttribute('open');
 if(lastFocus&&document.contains(lastFocus))lastFocus.focus();else if(scene==='home')$('sceneTargets').querySelector('button')?.focus();
}
$('closeDetail').addEventListener('click',closeDetail);dialog.addEventListener('cancel',e=>{e.preventDefault();closeDetail()});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDetail()}});
function heading(title,subtitle){return '<div class="modal-heading"><h2 id="detailTitle">'+title+'</h2><p>'+subtitle+'</p></div>'}
function showDetail(type){
 cancelAnimationFrame(globeLoop);
 if(type==='tree'){
  const positions=[[42,22],[64,32],[30,44],[67,53],[26,67],[58,72]];
  body.innerHTML=heading('Our Christmas memory tree','Tap an ornament to see what I wrote for you.')+'<div class="tree-layout"><div class="tree-picture" aria-label="Christmas tree with ornaments">'+memories.map((m,i)=>'<button class="ornament" data-index="'+i+'" style="left:'+positions[i][0]+'%;top:'+positions[i][1]+'%" aria-label="'+m.title+'">'+m.icon+'</button>').join('')+'</div><div class="memory-card"><span class="eyebrow" id="memoryCount">A LITTLE MEMORY</span><div id="memoryIcon" class="memory-icon">✧</div><h3 id="memoryTitle">Pick an ornament.</h3><p id="memoryText" hidden></p><div class="memory-nav">'+memories.map((m,i)=>'<button data-index="'+i+'" aria-label="'+m.title+'">'+(i+1)+'</button>').join('')+'</div></div></div>';
  body.querySelectorAll('[data-index]').forEach(b=>b.addEventListener('click',()=>selectMemory(+b.dataset.index)));
 }else{
 const isGlobe=type==='globe';
 body.innerHTML=heading(isGlobe?'A little Christmas surprise':'A gift for Wimu',isGlobe?'A tiny peace of us in when we’re together':'I wrote something for you.')+'<div class="gift-stage" id="giftStage"><button class="present" id="present" aria-label="Unwrap your Christmas gift"><span class="present-box"></span><span class="present-lid"><span class="bow"></span></span></button><div class="tiny-info">Tap the ribbon to open it.</div></div>';
 const reveal=async()=>{
  if($('present').classList.contains('open'))return;$('present').classList.add('open');
  await sleep(reduced?30:850);
  if(!dialog.open||!$('giftStage'))return;
  if(isGlobe)renderGlobe();else renderLetter();
 };
 $('present').addEventListener('click',reveal);
 }
 openDialog();
}
function selectMemory(i){
 const m=memories[i];$('memoryCount').textContent='ORNAMENT '+(i+1)+' OF '+memories.length;$('memoryIcon').textContent=m.icon;$('memoryTitle').textContent=m.title;$('memoryText').textContent=m.text;$('memoryText').hidden=false;
 body.querySelectorAll('[data-index]').forEach(b=>{b.classList.toggle('selected',+b.dataset.index===i);b.setAttribute('aria-pressed',String(+b.dataset.index===i))});
}
function renderLetter(){
 $('giftStage').innerHTML=`<article class="gift-message">
 <h3>Merry Christmas, Wimu.</h3>
 <div class="letter-body">
  <p>Hi wimuuu so time flew away and this year goings to end but look at you now you doing a job like a big boss madam Apith Ekka chuttak randu unath he he.</p>
  <p>This year was the best year in my life first it’s because I met you nothing can replace that we share so many memories together we talked about our problems and everything and past few days i acted like I don’t want you I got slept and everything and I’m really sorry for all of that I didn’t mean anything of that i want you I want you every second of my life and I care about you i want you to be happy.</p>
  <p>Sorry for the times I hurt you Wimu I won’t do it again i want nothing but you if I had to chose everything in this world and you I chose you without a glance. Maybe I’m not good at expressing things with comfort words sometimes I feel helpless I don’t know how to support you I really don’t I want to be there for you but I don’t know how Wimu sorry for that but I’ll learn how no matter what I want be there for you every step in your life.</p>
  <p>This is our first Christmas together yayyyyyy i know we can’t be together but let’s celebrate like this if I have you that’s all I need. I hope even though we fight never lose each other I don’t want to say I don’t want to fight i want it we fight because I did something you don’t like without a fight I can’t fix that i don’t know that so let’s fight but not lose each other Wimu i don’t want to lose you.</p>
  <p>Okay okay that’s enough today is our happy day let’s celebrate it okay. First Christmas to our 60th Christmas let’s promise we gonna celebrate it together. I promise to be there every Christmas. Merry Christmas my silly little wimu 🙊💗</p>
 </div>
 <p class="signature">With all my love,<br>Kaveesh ♡</p>
 </article>`;
}
function renderGlobe(){
 $('giftStage').innerHTML='<div class="globe-wrap" id="globeWrap"><div class="globe" role="img" aria-label="A glass snow globe with a mirror photo of Wimu and Kaveesh together"><canvas id="globeCanvas"></canvas></div><div class="globe-base">Happiest days in my life</div><div class="globe-actions"><button class="primary" id="shakeGlobe"><span class="button-spark">❄</span> Shake the snow globe</button></div></div>';
 const gc=$('globeCanvas'),g=gc.getContext('2d'),size=360;gc.width=gc.height=size;
 let flakes=Array.from({length:130},()=>({x:Math.random()*size,y:Math.random()*size,r:Math.random()*2+0.8,s:.2+Math.random()*.8,p:Math.random()*6.28}));
 shakeUntil=performance.now()+2200;
 function animate(t){
 if(!dialog.open||!$('globeCanvas'))return;
 const gust=t<shakeUntil;g.clearRect(0,0,size,size);
 for(const f of flakes){if(!reduced){f.x+=Math.sin(t*.003+f.p)*(gust?2.8:.38);f.y+=f.s*(gust?3:.45);if(gust)f.y-=Math.cos(t*.006+f.p)*2;if(f.y>size)f.y=0;if(f.y<0)f.y=size;if(f.x<0)f.x=size;if(f.x>size)f.x=0}g.globalAlpha=.45+f.r*.15;g.fillStyle='#fff7e8';g.beginPath();g.arc(f.x,f.y,f.r,0,Math.PI*2);g.fill()}
 globeLoop=requestAnimationFrame(animate);
 }
 globeLoop=requestAnimationFrame(animate);
 function shake(){shakeUntil=performance.now()+4200;const gw=$('globeWrap');if(!gw)return;gw.classList.remove('shaken');void gw.offsetWidth;gw.classList.add('shaken')}
 $('shakeGlobe').addEventListener('click',shake);

}
let starPositions=[];
function makeStars(){
 starPositions=[];
 $('starTargets').replaceChildren();starMessages.forEach((m,i)=>{const b=document.createElement('button');b.className='star-btn';b.dataset.index=i;b.style.animationDelay=(-i*.3)+'s';b.setAttribute('aria-label','Star '+(i+1)+': '+m[0]);b.textContent='✦';b.addEventListener('click',()=>selectStar(i));$('starTargets').append(b)});markStarButtons();
}
function placeStars(){
 const buttons=$('starTargets').querySelectorAll('.star-btn');
 if(!buttons.length||$('starNote').hidden)return;

 const top=$('intro').getBoundingClientRect().bottom+34;
 const bottom=$('starNote').getBoundingClientRect().top-34;
 const skyHeight=Math.max(0,bottom-top);
 const skyWidth=Math.min(width-72,1100);
 const left=(width-skyWidth)/2;

 // Pick random points with room around each star, then keep their order while reading.
 while(starPositions.length<buttons.length){
  let bestPoint;
  let bestClearance=-1;
  for(let attempt=0;attempt<24;attempt++){
   const point={x:Math.random(),y:Math.random()};
   const clearance=Math.min(...starPositions.map(other=>
    Math.hypot((point.x-other.x)*skyWidth,(point.y-other.y)*skyHeight)
   ));
   if(clearance>bestClearance){
    bestPoint=point;
    bestClearance=clearance;
   }
  }
  starPositions.push(bestPoint);
 }
 buttons.forEach((button,index)=>{
  const point=starPositions[index];
  button.style.left=(left+point.x*skyWidth)+'px';
  button.style.top=(top+point.y*skyHeight)+'px';
 });
}
function markStarButtons(){
 $('starTargets').querySelectorAll('.star-btn').forEach((b,i)=>{b.classList.toggle('selected',i===starChosen);b.classList.toggle('seen',starsSeen.has(i));b.setAttribute('aria-pressed',String(i===starChosen))});
}
function resetStarNote(){$('starCounter').textContent='A THOUSAND STARS FOR WIMU';$('starTitle').textContent='Pick any star.';$('starMessage').textContent='I left you a note in each one.'}
function selectStar(i){
 starChosen=i;starsSeen.add(i);$('starCounter').textContent=starsSeen.size+' OF '+starMessages.length+' SPECIAL WISHES FOUND';$('starTitle').textContent=starMessages[i][0];$('starMessage').textContent=starMessages[i][1];markStarButtons();placeStars();
}
$('restart').addEventListener('click',()=>go('garden'));
// Drag the perspective camera horizontally to explore the cottage on smaller screens.
let drag=null;
wrap.addEventListener('pointerdown',e=>{if(scene!=='home'||busy||e.button>0)return;drag={x:e.clientX,origin:cam.x};wrap.setPointerCapture?.(e.pointerId)});
wrap.addEventListener('pointermove',e=>{if(!drag)return;setCamera(clamp(drag.origin-(e.clientX-drag.x)/(baseW*cam.z),.05,.95),cam.y,cam.z,true)});
['pointerup','pointercancel'].forEach(event=>wrap.addEventListener(event,()=>{drag=null}));
document.addEventListener('keydown',e=>{if(scene==='home'&&!dialog.open&&!busy&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){setCamera(clamp(cam.x+(e.key==='ArrowLeft'?-.1:.1),.05,.95),cam.y,cam.z);e.preventDefault()}});
// Procedurally animated petals: each one has its own bend, opening angle, delay and color.
const bloomSpecs=[
 [.018,.47,.024,0],[.20,.54,.016,3],[.866,.55,.021,1],[.951,.48,.018,2],
 [.285,.55,.012,4],[.316,.62,.012,2],[.071,.57,.022,6],[.79,.56,.014,4],
 [.905,.64,.020,5],[.29,.69,.018,7],[.108,.71,.022,3],[.72,.58,.013,5]
].map(([x,y,s,d],i)=>({x,y,s,d:d*.43,i,kind:i%3,rotation:i*1.77,freckles:Array.from({length:6},()=>[Math.random(),Math.random()])}));
const snow=Array.from({length:135},()=>({x:Math.random(),y:Math.random(),r:.4+Math.random()*1.7,s:.035+Math.random()*.085,p:Math.random()*6.28}));
let starField=document.createElement('canvas');
function buildStarField(){
 starField.width=Math.round(width);starField.height=Math.round(height);const c=starField.getContext('2d');
 let seed=29;const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 for(let i=0;i<1000;i++){let x=rand()*width,y=rand()*height,r=.25+Math.pow(rand(),4)*1.3;c.globalAlpha=.09+rand()*.42;c.fillStyle=i%4?'#f3e9ff':'#ffc99a';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
}
function drawBloom(f,t){
 const p=project(f.x,f.y),r=f.s*baseW*cam.z;
 if(p.x<-r*2||p.x>width+r*2||p.y<0||p.y>height)return;
 const growth=reduced?1:smooth(clamp((t-f.d)/4.5,0,1));
 const sway=reduced?0:Math.sin(t*.9+f.i)*r*.035;
 ctx.save();ctx.translate(p.x+sway,p.y-r*.32);ctx.rotate(Math.sin(f.i*1.6)*.32);ctx.globalAlpha=.94;
 const [light,pink,dark]=f.kind===0?['#fff6ec','#e4a4b3','#952c58']:f.kind===1?['#fff6eb','#eadad2','#bc8592']:['#fff3e7','#f09cb4','#a73c61'];
 // The petals begin tightly folded toward the tip. Each curves away independently.
 if(growth<.23){
  ctx.save();ctx.globalAlpha=.9*(1-growth/.23);let g=ctx.createLinearGradient(-r*.25,0,r*.25,0);g.addColorStop(0,'#505c30');g.addColorStop(.45,'#d3c7aa');g.addColorStop(.7,pink);g.addColorStop(1,'#70434f');ctx.fillStyle=g;
  ctx.beginPath();ctx.moveTo(0,r*.4);ctx.bezierCurveTo(-r*.34,-r*.1,-r*.27,-r*.67,0,-r*.98);ctx.bezierCurveTo(r*.27,-r*.67,r*.34,-r*.1,0,r*.4);ctx.fill();ctx.restore()
 }
 for(let k=0;k<6;k++){
  const u=smooth(clamp((growth-.055*k)/(1-.055*k),0,1));
  const angle=f.rotation+k*Math.PI/3,dx=Math.cos(angle),dy=Math.sin(angle);
  const tipX=dx*r*(.05+.95*u),tipY=-r*(.96*(1-u)) + dy*r*.66*u;
  const len=Math.hypot(tipX,tipY)||1,px=-tipY/len,py=tipX/len,bend=r*(.11+.21*u);
  const g=ctx.createLinearGradient(0,0,tipX,tipY);g.addColorStop(0,dark);g.addColorStop(.36,pink);g.addColorStop(.82,light);g.addColorStop(1,'#eee4d9');
  ctx.fillStyle=g;ctx.strokeStyle='rgba(255,247,237,.55)';ctx.lineWidth=Math.max(.35,r*.018);
  ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(tipX*.22+px*bend,tipY*.2+py*bend,tipX*.76+px*bend,tipY*.77+py*bend,tipX,tipY);ctx.bezierCurveTo(tipX*.88-px*bend*.68,tipY*.83-py*bend*.68,tipX*.31-px*bend*.95,tipY*.24-py*bend*.95,0,0);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(tipX*.5+px*bend*.12,tipY*.5+py*bend*.1,tipX,tipY);ctx.strokeStyle='#8e4e5945';ctx.lineWidth=Math.max(.2,r*.012);ctx.stroke();
  if(u>.25){ctx.fillStyle=f.kind===1?'#cc8a9f88':'#8e285b99';for(let j=0;j<6;j++){const q=f.freckles[j],l=.2+q[0]*.48,sw=(q[1]-.5)*bend*.85;ctx.beginPath();ctx.ellipse(tipX*l+px*sw,tipY*l+py*sw,Math.max(.32,r*.025),Math.max(.27,r*.015),angle,0,Math.PI*2);ctx.fill()}}
 }
 if(growth>.32){
  ctx.save();ctx.globalAlpha=growth;ctx.strokeStyle='#f3d7a2';ctx.lineWidth=Math.max(.4,r*.022);
  for(let k=0;k<6;k++){const angle=f.rotation+k*Math.PI/3+.3,tx=Math.cos(angle)*r*.35,ty=Math.sin(angle)*r*.3-r*.14;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(tx,ty);ctx.stroke();ctx.fillStyle='#bd782d';ctx.beginPath();ctx.ellipse(tx,ty,r*.065,r*.03,angle,0,Math.PI*2);ctx.fill()}
  ctx.restore()
 }
 ctx.restore();
}
function animate(now){
 requestAnimationFrame(animate);
 const dt=Math.min(.06,(now-last)/1000||.016);if(!reduced&&now-last<28)return;last=now;
 const t=(now-sceneStart)/1000;ctx.clearRect(0,0,width,height);
 if(scene==='garden'){
  for(const f of bloomSpecs)drawBloom(f,t);
  for(const s of snow){if(!reduced){s.y+=s.s*dt;s.x+=Math.sin(now*.00065+s.p)*dt*.018;if(s.y>1.02)s.y=-.02;if(s.x<-.02)s.x=1.02;if(s.x>1.02)s.x=-.02}ctx.globalAlpha=.25+s.r*.25;ctx.fillStyle='#fff4ed';ctx.beginPath();ctx.arc(s.x*width,s.y*height,s.r,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
 }else if(scene==='stars'){
  ctx.drawImage(starField,0,0,width,height);
  for(let i=0;i<45;i++){const x=((i*37.73)%100)/100*width,y=((i*17.93+14)%100)/100*height;ctx.fillStyle='#fff5e7';ctx.globalAlpha=.16+(Math.sin(now*.001+i*1.77)+1)*.18;ctx.beginPath();ctx.arc(x,y,.6+(i%4)*.2,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
 }else if(scene==='home'){
  const fire=project(.606,.54);ctx.save();ctx.globalCompositeOperation='screen';ctx.fillStyle='#ffbb62';
  for(let i=0;i<13;i++){const phase=(t*.13+i/13)%1;ctx.globalAlpha=(1-phase)*.38;ctx.beginPath();ctx.arc(fire.x+Math.sin(i*2+t)*baseW*.012,fire.y-phase*baseH*.09,1+Math.sin(i)*.5,0,Math.PI*2);ctx.fill()}ctx.restore()
 }
}
window.addEventListener('resize',fit);fit();setCamera(mobile()?.57:.5,.5,1,true);renderActions();requestAnimationFrame(animate);
