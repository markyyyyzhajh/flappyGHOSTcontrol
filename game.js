// ===== Tuning =====
const CFG={gravity:900,flap:-295,speed:125,gap:175,spawn:1.75,slowSeconds:8,bonusPasses:5,ground:62};
// Optional: add your own sound files (e.g. 'sounds/hohoho.mp3'). Leave empty to use built-in sounds.
const SOUND_FILES={christmas:'',halloween:'',ocean:'',candy:'',forest:''}; // e.g. '/sounds/hohoho.mp3'
const W=420,H=650,G=H-CFG.ground;
const el=id=>document.getElementById(id),canvas=el('game'),ctx=canvas.getContext('2d');
let DPR=1;function fit(){DPR=Math.min(window.devicePixelRatio||1,2.5);canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR)}fit();addEventListener('resize',fit);
const GHOST_SRC='./ghost.png';
const ghostImg=new Image();
const themes=[
{key:'christmas',name:'🎄 Christmas',icon:'🎄',title:'Christmas Village',outfit:'Santa hat & cozy scarf',sky:['#0b1f4d','#2a5a9e','#86b9e3'],glow:'#cdeaff',confetti:['#ff4d5e','#ffffff','#6fe0a0','#ffd56b']},
{key:'halloween',name:'🎃 Halloween',icon:'🎃',title:'Haunted Hollow',outfit:'Witch hat & purple cape',sky:['#0e0a2a','#3a1d63','#b0567e'],glow:'#e2c6ff',confetti:['#ff9a3c','#b78cff','#7dff9a','#ffd56b']},
{key:'ocean',name:'🪸 Ocean',icon:'🪸',title:'Coral Reef',outfit:'Diving goggles & pearls',sky:['#022f4f','#08779a','#4fd0cf'],glow:'#b4f6ff',confetti:['#ff8aa0','#ffd56b','#8ef0ff','#ffffff']},
{key:'candy',name:'🍭 Candy World',icon:'🍭',title:'Candy Kingdom',outfit:'Sprinkle bow & lollipop',sky:['#5d45b0','#c27ad0','#ffc7dc'],glow:'#ffe0f5',confetti:['#ff6fa8','#7fd8ff','#ffe066','#b5f58c']},
{key:'forest',name:'🌲 Forest',icon:'🌲',title:'Whispering Woods',outfit:'Leaf cap & acorn satchel',sky:['#16514f','#4f9e7a','#f0e6a6'],glow:'#eaffc8',confetti:['#9be36b','#ffd56b','#ff9e6b','#ffffff']}];
const EMOTES=['😄','🥳','🤩','😆','😎','🎉','💖','✨'];
let state='start',ghost,obstacles,score,passes,themeIndex,prevTheme,fade,slowLeft,bonusLeft,shield,invuln,spawnLeft,emote,emoji,last,elapsed=0,scroll=0,muted=false,audio,flapT,blinkT,banner,shake,trail,bursts,floats,ambient,sprites=[],X=ctx,best=0;
try{best=Number(localStorage.getItem('flappyGhostBest')||0)}catch(e){}
const rnd=i=>{let s=Math.sin(i*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function reset(){ghost={x:110,y:300,vy:0,r:19};obstacles=[];score=0;passes=0;themeIndex=0;prevTheme=0;fade=0;slowLeft=0;bonusLeft=0;shield=false;invuln=0;spawnLeft=1.45;emote=0;emoji='😄';flapT=0;blinkT=3;banner=null;shake=0;trail=[];bursts=[];floats=[];last=0;initAmbient();updateHud()}
const dots=el('dots');for(let i=0;i<10;i++)dots.appendChild(document.createElement('i'));
function updateHud(){el('score').textContent=score;el('theme').textContent=themes[themeIndex].name;[...dots.children].forEach((d,i)=>d.classList.toggle('on',i<passes%10));let text=shield?'🛡️ Shield ready':slowLeft>0?'⏳ Slow time · '+Math.ceil(slowLeft)+'s':bonusLeft>0?'⭐ 2× points · '+bonusLeft+' left':'';el('powerStatus').textContent=text;el('powerStatus').style.display=text?'block':'none'}
function popScore(){let s=el('score');s.classList.remove('pop');void s.offsetWidth;s.classList.add('pop')}
function setOverlay(which){for(const id of ['start','choose','over'])el(id).hidden=id!==which}

// ===== Audio (original synthesized sounds; swap in files via SOUND_FILES) =====
function unlockAudio(){try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume()}catch(e){}}
function tone(f0,f1,start,dur,type='sine',vol=.04,lp=0){if(!audio||muted)return;try{let t=audio.currentTime+start,o=audio.createOscillator(),g=audio.createGain(),out=g;o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(f1,20),t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);if(lp){let f=audio.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;g.connect(f);out=f}out.connect(audio.destination);o.start(t);o.stop(t+dur+.02)}catch(e){}}
const SYNTH=[
()=>{[0,.2,.42].forEach(s=>{tone(160,118,s,.17,'sawtooth',.06,750);tone(320,240,s,.17,'sine',.025)})},
()=>{for(let i=0;i<7;i++)tone(980-i*60,840-i*60,i*.07,.065,'square',.022,2400)},
()=>{tone(1300,2700,0,.09,'sine',.045);tone(1600,3100,.11,.09,'sine',.04);[.24,.27,.30].forEach(s=>tone(3200,2600,s,.02,'square',.015))},
()=>{[784,988,1175,1568].forEach((f,i)=>tone(f,f*1.01,i*.055,.14,'triangle',.045));tone(2349,2400,.24,.25,'sine',.02)},
()=>{tone(340,620,0,.12,'square',.03,1300);tone(340,640,.15,.12,'square',.03,1300);tone(480,950,.31,.24,'square',.035,1500)}];
function celebrate(){if(muted)return;unlockAudio();let f=SOUND_FILES[themes[themeIndex].key];if(f){try{let a=new Audio(f);a.volume=.7;a.play().catch(()=>SYNTH[themeIndex]())}catch(e){SYNTH[themeIndex]()}}else SYNTH[themeIndex]()}
function flap(){if(state!=='playing')return;unlockAudio();ghost.vy=CFG.flap;flapT=.18;tone(520,760,0,.08,'sine',.02);for(let i=0;i<4;i++)trail.push({x:ghost.x-14,y:ghost.y+20,vx:-60-Math.random()*40,vy:30+Math.random()*40,t:.5,s:3+Math.random()*3})}
function startGame(){reset();state='playing';setOverlay(null);unlockAudio();last=0;banner={t:2.2};el('announce').textContent='Game started. Christmas world.';canvas.focus()}
el('play').onclick=startGame;el('restart').onclick=startGame;
el('mute').onclick=e=>{e.stopPropagation();muted=!muted;el('mute').textContent=muted?'🔇':'🔊';el('mute').setAttribute('aria-label',muted?'Unmute sound':'Mute sound');if(!muted)unlockAudio()};
canvas.addEventListener('pointerdown',e=>{e.preventDefault();flap()});
document.addEventListener('keydown',e=>{if((e.code==='Space'||e.code==='ArrowUp')&&!e.repeat){if(e.target.tagName==='BUTTON')return;e.preventDefault();if(state==='start'){startGame();return}flap()}});
document.querySelectorAll('[data-power]').forEach(btn=>btn.addEventListener('click',()=>{shield=false;slowLeft=0;bonusLeft=0;let p=btn.dataset.power;if(p==='shield')shield=true;if(p==='slow')slowLeft=CFG.slowSeconds;if(p==='bonus')bonusLeft=CFG.bonusPasses;state='playing';setOverlay(null);last=0;banner={t:2.4};burst(ghost.x,ghost.y,26,themes[themeIndex].confetti);updateHud();el('announce').textContent=themes[themeIndex].name+' world. '+btn.querySelector('b').textContent+' selected.';canvas.focus()}));
function gameOver(){state='over';shake=.35;let isBest=score>best&&score>0;best=Math.max(best,score);try{localStorage.setItem('flappyGhostBest',best)}catch(e){}el('fScore').textContent=score;el('fBest').textContent=best;el('fWorld').textContent=themes[themeIndex].icon;el('newBest').style.display=isBest?'inline-block':'none';el('result').textContent=`Score: ${score}  ·  Best: ${best}  ·  Passes: ${passes}`;if(thumbs[themeIndex])el('overGhost').src=thumbs[themeIndex];setOverlay('over');el('announce').textContent='Game over. Score '+score;tone(300,120,0,.35,'triangle',.05)}
function pickTheme(){prevTheme=themeIndex;themeIndex=Math.floor(passes/10)%themes.length;fade=1;initAmbient();state='choose';ghost.vy=0;el('nextWorld').textContent='Next stop: '+themes[themeIndex].title+' '+themes[themeIndex].icon;setOverlay('choose');el('announce').textContent='New world: '+themes[themeIndex].name+'. Choose a power-up.';updateHud()}
function burst(x,y,n,cols){for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,v=80+Math.random()*180;bursts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-80,t:.9+Math.random()*.4,c:cols[i%cols.length],r:Math.random()*6,s:3+Math.random()*4})}}

// ===== Update =====
function update(dt){invuln=Math.max(0,invuln-dt);emote=Math.max(0,emote-dt);if(slowLeft>0)slowLeft=Math.max(0,slowLeft-dt);if(fade>0)fade=Math.max(0,fade-dt*1.2);if(banner){banner.t-=dt;if(banner.t<=0)banner=null}
ghost.vy+=CFG.gravity*dt;ghost.y+=ghost.vy*dt;if(ghost.y<ghost.r+6){ghost.y=ghost.r+6;ghost.vy=0}
let speed=CFG.speed*(slowLeft>0?.6:1);scroll+=speed*dt;spawnLeft-=dt*(slowLeft>0?.6:1);
if(spawnLeft<=0){let top=95+Math.random()*(G-CFG.gap-190);obstacles.push({x:W+15,top,w:62,passed:false,seed:Math.random()*1000});spawnLeft=CFG.spawn}
for(let o of obstacles){o.x-=speed*dt;if(!o.passed&&o.x+o.w<ghost.x-ghost.r){o.passed=true;passes++;let pts=bonusLeft>0?2:1;score+=pts;if(bonusLeft>0)bonusLeft--;emote=1;emoji=EMOTES[Math.floor(Math.random()*EMOTES.length)];floats.push({x:ghost.x+6,y:ghost.y-36,t:1,text:'+'+pts});burst(ghost.x,ghost.y,10,themes[themeIndex].confetti);popScore();celebrate();if(passes%10===0){pickTheme();break}}
let hitX=ghost.x+ghost.r-4>o.x&&ghost.x-ghost.r+4<o.x+o.w;let hitY=ghost.y-ghost.r+4<o.top||ghost.y+ghost.r-4>o.top+CFG.gap;
if(hitX&&hitY&&invuln<=0){if(shield){shield=false;invuln=1.6;shake=.25;ghost.vy=CFG.flap*.65;burst(ghost.x,ghost.y,18,['#a6e9ff','#fff']);tone(380,700,0,.18)}else{gameOver();return}}}
obstacles=obstacles.filter(o=>o.x+o.w>-20);if(state!=='playing')return;
if(ghost.y+ghost.r>=G){if(shield&&invuln<=0){shield=false;invuln=1.6;shake=.25;ghost.y=G-ghost.r-4;ghost.vy=CFG.flap}else if(invuln>0){ghost.y=G-ghost.r-4;ghost.vy=CFG.flap*.65}else{gameOver();return}}
if(Math.random()<dt*14)trail.push({x:ghost.x-18,y:ghost.y+14+Math.random()*10,vx:-speed*.6,vy:-6+Math.random()*12,t:.6,s:2+Math.random()*4});updateHud()}
function tickFx(dt){elapsed+=dt;flapT=Math.max(0,flapT-dt);shake=Math.max(0,shake-dt);blinkT-=dt;if(blinkT<-.13)blinkT=2.5+Math.random()*3;
for(let p of trail){p.x+=p.vx*dt;p.y+=p.vy*dt;p.t-=dt}trail=trail.filter(p=>p.t>0);
for(let p of bursts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=420*dt;p.vx*=.98;p.r+=dt*8;p.t-=dt}bursts=bursts.filter(p=>p.t>0);
for(let f of floats){f.y-=40*dt;f.t-=dt}floats=floats.filter(f=>f.t>0);
for(let a of ambient)stepAmbient(a,dt)}

// ===== Drawing helpers (draw to X) =====
function fill(c){X.fillStyle=c}
function circle(x,y,r,c){fill(c);X.beginPath();X.arc(x,y,r,0,Math.PI*2);X.fill()}
function ell(x,y,rx,ry,rot,c){fill(c);X.beginPath();X.ellipse(x,y,rx,ry,rot,0,Math.PI*2);X.fill()}
function rr(x,y,w,h,r,c){fill(c);X.beginPath();X.roundRect(x,y,w,h,r);X.fill()}
function poly(pts,c){fill(c);X.beginPath();X.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)X.lineTo(...pts[i]);X.closePath();X.fill()}
function line(x1,y1,x2,y2,c,w){X.strokeStyle=c;X.lineWidth=w;X.lineCap='round';X.beginPath();X.moveTo(x1,y1);X.lineTo(x2,y2);X.stroke()}
function star(x,y,r,c){X.beginPath();for(let i=0;i<10;i++){let a=-Math.PI/2+i*Math.PI/5,d=i%2?r*.45:r;X.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)}X.closePath();fill(c);X.fill()}
function lg(x0,y0,x1,y1,stops){let g=X.createLinearGradient(x0,y0,x1,y1);stops.forEach((c,i)=>g.addColorStop(i/(stops.length-1),c));return g}
function glow(x,y,r,c){let g=X.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'rgba(0,0,0,0)');fill(g);X.fillRect(x-r,y-r,r*2,r*2)}
function tile(f,tw,cb){let s=scroll*f,off=((s%tw)+tw)%tw,i0=Math.floor(s/tw);for(let k=-1;k*tw-off<W+tw;k++)cb(k*tw-off,i0+k)}
function hills(f,base,amp,len,c){let s=scroll*f;fill(c);X.beginPath();X.moveTo(0,H);for(let x=0;x<=W+10;x+=10){let u=x+s;X.lineTo(x,base+Math.sin(u/len)*amp+Math.sin(u/(len*.43)+1.7)*amp*.45)}X.lineTo(W,H);X.closePath();X.fill()}
function sky(t){fill(lg(0,0,0,G,t.sky));X.fillRect(0,0,W,H)}
function stars(n,a){for(let i=0;i<n;i++){let x=rnd(i)*W,y=rnd(i+50)*330,tw=.5+.5*Math.sin(elapsed*2+i);circle(x,y,rnd(i+9)<.15?1.8:1,`rgba(255,255,255,${a*(.35+.65*tw)})`)}}
function clouds(f,c,y0){tile(f,190,(x,i)=>{let y=y0+rnd(i)*70,s=.7+rnd(i+3)*.6;X.globalAlpha=.85;circle(x+30*s,y,18*s,c);circle(x+55*s,y-10*s,24*s,c);circle(x+82*s,y,17*s,c);rr(x+12*s,y,88*s,18*s,9*s,c);X.globalAlpha=1})}

// ===== Worlds =====
function bgChristmas(t){sky(t);stars(40,.9);glow(330,95,110,'rgba(255,240,200,.35)');circle(330,95,30,'#fff6dc');circle(320,88,5,'#efe3c2');circle(338,104,4,'#efe3c2');
hills(.08,430,26,90,'#9fc2e4');hills(.18,470,20,70,'#c8def2');
tile(.3,120,(x,i)=>{if(rnd(i)<.35)return;let y=G-58-rnd(i+1)*14,w=44,h=32;rr(x,y,w,h,3,'#6b3a4a');poly([[x-6,y+2],[x+w/2,y-24],[x+w+6,y+2]],'#f4fbff');rr(x+w-14,y-22,7,14,1,'#6b3a4a');glow(x+14,y+14,22,'rgba(255,210,110,.5)');rr(x+8,y+9,11,10,2,'#ffd877');rr(x+26,y+16,9,16,2,'#3b2030')});
tile(.55,86,(x,i)=>{let y=G+4,s=40+rnd(i)*26;for(let k=0;k<3;k++){let yy=y-k*s*.42,ww=s*(1-k*.22);poly([[x-ww/2+43,yy-6],[x+43,yy-s*.75],[x+ww/2+43,yy-6]],k%2?'#1e5f55':'#17504a');poly([[x-ww/2+49,yy-10],[x+43,yy-s*.75],[x+ww/2+37,yy-10],[x+43,yy-s*.55]],'#e9f6ff')}for(let k=0;k<5;k++)circle(x+28+rnd(i*7+k)*30,y-10-rnd(i*3+k)*s*.9,2,['#ff5b6b','#ffd76b','#7fe3ff','#9cff9a'][k%4]);if(rnd(i+4)<.5)star(x+43,y-s*1.65,5,'#ffe27a')});
fill(lg(0,G,0,H,['#ffffff','#d6eaf8']));X.fillRect(0,G,W,H-G);tile(1,40,(x,i)=>circle(x+rnd(i)*40,G+10+rnd(i+2)*40,1.5,'#9fc8ea'))}
function bgHalloween(t){sky(t);stars(50,.8);glow(300,130,160,'rgba(255,190,120,.35)');circle(300,130,48,'#ffe1a8');circle(285,118,8,'#f2c98a');circle(316,146,6,'#f2c98a');circle(302,108,4,'#f2c98a');
for(let i=0;i<4;i++){let x=((elapsed*(30+i*9)+i*130)%(W+80))-40,y=80+i*38+Math.sin(elapsed*3+i)*10,f=Math.sin(elapsed*14+i)*6;fill('#1a1030');X.beginPath();X.moveTo(x,y);X.quadraticCurveTo(x-8,y-8-f,x-16,y-2);X.quadraticCurveTo(x-8,y-1,x,y+3);X.quadraticCurveTo(x+8,y-1,x+16,y-2);X.quadraticCurveTo(x+8,y-8-f,x,y);X.fill()}
hills(.06,450,22,80,'#3a2459');
tile(.12,420,(x)=>{let b=G-70,c='#22163c';rr(x+170,b-100,120,170,2,c);rr(x+150,b-150,34,220,2,c);rr(x+280,b-130,30,200,2,c);poly([[x+145,b-150],[x+167,b-195],[x+189,b-150]],c);poly([[x+276,b-130],[x+295,b-170],[x+314,b-130]],c);for(let k=0;k<5;k++)rr(x+180+k*20,b-80+(k%2)*30,8,13,4,'#ffc36a');rr(x+162,b-120,10,16,5,'#ffc36a')});
tile(.35,170,(x,i)=>{if(rnd(i)<.4)return;let y=G-10,h=90+rnd(i)*40;X.strokeStyle='#170e2a';X.lineCap='round';X.lineWidth=8;X.beginPath();X.moveTo(x+40,y);X.lineTo(x+44,y-h);X.stroke();X.lineWidth=4;X.beginPath();X.moveTo(x+43,y-h*.6);X.lineTo(x+20,y-h*.85);X.lineTo(x+8,y-h*.8);X.moveTo(x+44,y-h*.75);X.lineTo(x+70,y-h);X.lineTo(x+80,y-h*.92);X.moveTo(x+44,y-h);X.lineTo(x+38,y-h-22);X.stroke()});
fill(lg(0,G,0,H,['#3d2c55','#1e1430']));X.fillRect(0,G,W,H-G);
tile(1,150,(x,i)=>{let y=G+6;if(rnd(i)<.5){rr(x+20,y-28,26,32,[13,13,2,2],'#6e6488');rr(x+29,y-22,8,3,1,'#4b4266');rr(x+31.5,y-25,3,12,1,'#4b4266')}else{glow(x+40,y-8,26,'rgba(255,150,40,.45)');ell(x+40,y-8,15,11,0,'#f08a2c');ell(x+40,y-8,6,11,0,'#ff9f3e');rr(x+38,y-22,4,6,2,'#4f7a2e');poly([[x+32,y-12],[x+36,y-12],[x+34,y-8]],'#ffe37a');poly([[x+44,y-12],[x+48,y-12],[x+46,y-8]],'#ffe37a');rr(x+33,y-5,14,3,2,'#ffe37a')}});
X.globalAlpha=.18;for(let i=0;i<5;i++)ell(((i*120-elapsed*12)%(W+200)+W+200)%(W+200)-100,G-6+Math.sin(i)*6,110,16,0,'#e8dcff');X.globalAlpha=1}
function bgOcean(t){sky(t);X.globalAlpha=.12;for(let i=0;i<5;i++){let x=40+i*95+Math.sin(elapsed*.6+i)*20;poly([[x,0],[x+40,0],[x+110,G],[x+30,G]],'#ffffff')}X.globalAlpha=1;
hills(.1,440,30,80,'#0b5f7c');hills(.2,490,22,60,'#127a8c');
tile(.3,230,(x,i)=>{let y=120+rnd(i)*260,c=['#ffd56b','#ff8aa0','#8ef0ff'][i%3];ell(x+20,y,11,6,0,c);poly([[x+8,y],[x,y-6],[x,y+6]],c);circle(x+25,y-1,1.6,'#043')});
tile(.5,64,(x,i)=>{let h=60+rnd(i)*70,sw=Math.sin(elapsed*1.6+i)*8;X.strokeStyle=i%2?'#2fa36b':'#3fc27f';X.lineWidth=6;X.lineCap='round';X.beginPath();X.moveTo(x+20,G+4);X.quadraticCurveTo(x+20+sw,G-h/2,x+20+sw*1.6,G-h);X.stroke()});
fill(lg(0,G,0,H,['#f6e2ab','#d8b878']));X.fillRect(0,G,W,H-G);
tile(1,120,(x,i)=>{let y=G+2,k=Math.floor(rnd(i)*3);if(k===0){X.strokeStyle='#ff6f91';X.lineWidth=5;X.lineCap='round';X.beginPath();X.moveTo(x+30,y);X.lineTo(x+30,y-28);X.moveTo(x+30,y-12);X.lineTo(x+18,y-26);X.moveTo(x+30,y-16);X.lineTo(x+42,y-30);X.stroke()}else if(k===1){ell(x+40,y-6,16,11,0,'#ff9a76');X.strokeStyle='#e0744f';X.lineWidth=1.5;X.beginPath();X.moveTo(x+28,y-6);X.bezierCurveTo(x+34,y-14,x+44,y,x+52,y-8);X.stroke()}else star(x+40,y+14,9,'#ffb347');circle(x+90,y+22,1.6,'#c8a462')})}
function bgCandy(t){sky(t);clouds(.06,'#ffe3f1',50);clouds(.1,'#ffffff',130);
hills(.14,440,24,70,'#ffb3d1');hills(.22,480,18,55,'#fff0f7');tile(.22,36,(x,i)=>{let y=470+rnd(i)*16;rr(x,y,10,16+rnd(i+2)*14,5,'#fff0f7')});
tile(.42,130,(x,i)=>{let y=G,h=70+rnd(i)*50;if(i%2){line(x+40,y,x+40,y-h,'#ffffff',5);let cx=x+40,cy=y-h-18;circle(cx,cy,20,['#ff6fa8','#7fd8ff','#ffd166'][i%3]);X.strokeStyle='#fff';X.lineWidth=3.5;X.beginPath();for(let a=0;a<12;a+=.2){let r=a*1.5;X.lineTo(cx+Math.cos(a+elapsed)*r,cy+Math.sin(a+elapsed)*r)}X.stroke()}else{X.lineCap='round';X.lineWidth=9;X.strokeStyle='#fff';X.beginPath();X.moveTo(x+40,y);X.lineTo(x+40,y-h);X.arc(x+52,y-h,12,Math.PI,0);X.stroke();X.strokeStyle='#ff4d6d';X.setLineDash([7,7]);X.stroke();X.setLineDash([])}});
fill(lg(0,G,0,H,['#8c4b37','#5e2e22']));X.fillRect(0,G,W,H-G);rr(0,G-4,W,12,6,'#ffd1e6');tile(1,24,(x,i)=>{X.save();X.translate(x+rnd(i)*24,G+18+rnd(i+1)*38);X.rotate(rnd(i+2)*3);rr(-4,-1.5,8,3,1.5,['#ff6fa8','#7fd8ff','#ffe066','#b5f58c'][i&3]);X.restore()})}
function bgForest(t){sky(t);glow(320,110,150,'rgba(255,250,200,.55)');circle(320,110,30,'#fff8d0');X.save();X.translate(320,110);X.rotate(elapsed*.1);X.globalAlpha=.15;for(let i=0;i<10;i++){X.rotate(Math.PI/5);poly([[0,0],[-12,-200],[12,-200]],'#fff')}X.restore();X.globalAlpha=1;
clouds(.04,'#ffffffcc',40);hills(.06,420,34,90,'#6f9f9a');
tile(.22,60,(x,i)=>{let y=G-40-rnd(i)*20;circle(x+30,y,34,i%2?'#2f7a52':'#2a6e4a')});fill('#2a6e4a');X.fillRect(0,G-40,W,40);
tile(.5,140,(x,i)=>{if(rnd(i)<.3)return;let y=G,h=110+rnd(i)*40;rr(x+60,y-h,16,h,4,'#6b4428');circle(x+68,y-h,36,'#3f9a55');circle(x+46,y-h+18,26,'#348a4a');circle(x+92,y-h+16,26,'#4aa95f');circle(x+66,y-h-24,24,'#56b86a')});
fill(lg(0,G,0,H,['#78bf5c','#4a8a3a']));X.fillRect(0,G,W,H-G);
tile(1,90,(x,i)=>{let y=G+4,k=Math.floor(rnd(i)*3);if(k===0){rr(x+30,y-12,6,12,2,'#fff3dc');ell(x+33,y-12,11,7,0,'#e84b4b');circle(x+29,y-14,1.8,'#fff');circle(x+37,y-13,1.5,'#fff')}else if(k===1){line(x+30,y,x+30,y-14,'#3f7a2e',2);for(let a=0;a<5;a++)circle(x+30+Math.cos(a*1.26)*4,y-16+Math.sin(a*1.26)*4,2.6,'#ffd6ef');circle(x+30,y-16,2,'#ffd56b')}else{for(let a=0;a<4;a++)poly([[x+20+a*5,y],[x+23+a*5,y-10-rnd(i+a)*6],[x+26+a*5,y]],'#5aa646')}})}
const BG=[bgChristmas,bgHalloween,bgOcean,bgCandy,bgForest];

// ===== Ambient particles =====
function initAmbient(){ambient=[];for(let i=0;i<34;i++)ambient.push({x:Math.random()*W,y:Math.random()*G,s:1+Math.random()*3,ph:Math.random()*7,v:.5+Math.random()})}
function stepAmbient(a,dt){let k=themeIndex;if(k===0){a.y+=(25+a.s*12)*dt;a.x+=Math.sin(elapsed+a.ph)*12*dt}else if(k===1||k===4&&a.s<1.8){a.x+=Math.sin(elapsed*.7+a.ph)*14*dt;a.y+=Math.cos(elapsed*.5+a.ph)*10*dt}else if(k===2){a.y-=(20+a.s*10)*dt;a.x+=Math.sin(elapsed*2+a.ph)*10*dt}else{a.y+=(18+a.s*8)*dt;a.x+=Math.sin(elapsed+a.ph)*16*dt-8*dt}if(a.y>G)a.y=-10;if(a.y<-10)a.y=G;if(a.x<-10)a.x=W+10;if(a.x>W+10)a.x=-10}
function drawAmbient(){let k=themeIndex;for(let a of ambient){if(k===0)circle(a.x,a.y,a.s,'rgba(255,255,255,.85)');else if(k===1){let f=.5+.5*Math.sin(elapsed*3+a.ph);glow(a.x,a.y,8,`rgba(255,180,90,${.35*f})`);circle(a.x,a.y,1.3,`rgba(255,220,150,${f})`)}else if(k===2){X.strokeStyle='rgba(255,255,255,.55)';X.lineWidth=1.3;X.beginPath();X.arc(a.x,a.y,a.s+1.5,0,7);X.stroke();circle(a.x-a.s*.4,a.y-a.s*.4,.8,'#fff')}else if(k===3){X.save();X.translate(a.x,a.y);X.rotate(a.ph+elapsed*a.v);rr(-3,-1.2,6,2.4,1.2,['#ff6fa8','#7fd8ff','#ffe066','#ffffff'][Math.floor(a.ph*2)%4]);X.restore()}else if(a.s<1.8){let f=.5+.5*Math.sin(elapsed*3+a.ph);glow(a.x,a.y,7,`rgba(240,255,150,${.4*f})`)}else{X.save();X.translate(a.x,a.y);X.rotate(Math.sin(elapsed*2+a.ph)*1.2);ell(0,0,a.s+2,(a.s+2)*.5,0,a.ph>3.5?'#e9a23b':'#8bc34a');X.restore()}}}

// ===== Obstacles =====
function column(x,y,w,h,c){X.save();X.shadowColor='rgba(0,0,0,.28)';X.shadowBlur=14;X.shadowOffsetX=5;rr(x,y,w,h,8,lg(x,0,x+w,0,c));X.restore()}
function shade(x,y,w,h){fill(lg(x,0,x+w,0,['rgba(255,255,255,.35)','rgba(255,255,255,0)','rgba(0,0,0,0)','rgba(0,0,0,.25)']));X.fillRect(x,y,w,h)}
function clipR(x,y,w,h,fn){X.save();X.beginPath();X.roundRect(x,y,w,h,8);X.clip();fn();X.restore()}
function drawObstacle(o){let k=themeIndex,x=o.x,w=o.w,gy=o.top+CFG.gap,sd=o.seed||0;
const segs=[[-10,o.top+10,true],[gy,G-gy+10,false]];
for(const [y,h,top] of segs){let lip=top?o.top-22:gy;
if(k===0){column(x,y,w,h,['#ffffff','#f3f3f3','#cdd6e2']);clipR(x,y,w,h,()=>{X.strokeStyle='#e8384a';X.lineWidth=12;for(let a=-h-60;a<w+60;a+=30){X.beginPath();X.moveTo(x+a,y+h);X.lineTo(x+a+h,y);X.stroke()}shade(x,y,w,h)});rr(x-6,lip,w+12,22,10,lg(x,0,x+w,0,['#ffffff','#e8f4ff','#bcd3ea']));if(top){for(let i=0;i<6;i++)poly([[x+i*12-2,lip+20],[x+i*12+8,lip+20],[x+i*12+3,lip+30+rnd(sd+i)*10]],'#e6f6ff')}else{ell(x+w/2,lip+2,w/2+8,9,0,'#ffffff');ell(x+16,lip+6,7,4,-.5,'#2f8f4e');ell(x+28,lip+6,7,4,.5,'#2f8f4e');circle(x+22,lip+4,3,'#e8384a');circle(x+26,lip+7,3,'#e8384a')}}
if(k===1){column(x,y,w,h,['#8f80aa','#6c5c87','#3c3052']);clipR(x,y,w,h,()=>{X.strokeStyle='rgba(20,10,40,.35)';X.lineWidth=2;for(let yy=y+(top?h%20:0),r=0;yy<y+h;yy+=20,r++){line(x,yy,x+w,yy,'rgba(20,10,40,.35)',2);for(let xx=x+(r%2?10:24);xx<x+w;xx+=28)line(xx,yy,xx,yy+20,'rgba(20,10,40,.35)',2)}for(let i=0;i<3;i++)rr(x+rnd(sd+i)*w,top?y+h-10:y+20+rnd(sd+i+3)*30,8,18+rnd(sd+i)*18,4,'#5d9c4a');shade(x,y,w,h)});rr(x-6,lip,w+12,22,6,lg(x,0,x+w,0,['#a596bf','#7b6b97','#4a3c63']));if(top){X.strokeStyle='rgba(255,255,255,.5)';X.lineWidth=1;X.beginPath();X.moveTo(x+w-4,lip+22);X.lineTo(x+w-4,lip+44+Math.sin(elapsed*2+sd)*4);X.stroke();circle(x+w-4,lip+47+Math.sin(elapsed*2+sd)*4,4,'#1a1030')}else{glow(x+w/2,lip-10,34,'rgba(255,150,40,.5)');ell(x+w/2,lip-9,15,11,0,'#f08a2c');ell(x+w/2,lip-9,6,11,0,'#ff9f3e');rr(x+w/2-2,lip-24,4,6,2,'#4f7a2e');poly([[x+w/2-8,lip-13],[x+w/2-4,lip-13],[x+w/2-6,lip-9]],'#ffe37a');poly([[x+w/2+4,lip-13],[x+w/2+8,lip-13],[x+w/2+6,lip-9]],'#ffe37a');rr(x+w/2-7,lip-6,14,3,2,'#ffe37a')}}
if(k===2){column(x,y,w,h,['#ffb0bf','#ff6f8e','#c3405f']);clipR(x,y,w,h,()=>{for(let i=0;i<Math.ceil(h/16);i++)circle(x+8+rnd(sd+i)*(w-16),y+i*16+8,3+rnd(sd+i*2)*3,'rgba(255,220,230,.55)');shade(x,y,w,h)});for(let i=0;i<6;i++)circle(x+i*12+1,lip+11+(i%2?-3:3),11,i%2?'#ff8aa3':'#ff9fb4');for(let i=0;i<4;i++)circle(x+8+i*15,lip+(top?20:3),3,'#ffd56b');if(!top){X.lineCap='round';for(let i=0;i<5;i++){X.strokeStyle='#b57cff';X.lineWidth=4;X.beginPath();X.moveTo(x+10+i*10,lip);X.quadraticCurveTo(x+10+i*10+Math.sin(elapsed*2+i)*6,lip-10,x+10+i*10+Math.sin(elapsed*2+i+1)*8,lip-18);X.stroke()}}}
if(k===3){column(x,y,w,h,['#ffffff','#fff4fa','#f0cfe0']);clipR(x,y,w,h,()=>{for(let a=-h-60;a<w+60;a+=26){line(x+a,y+h,x+a+h,y,(Math.round(a/26)%2)?'#ff7eb6':'#8ee6c9',10)}shade(x,y,w,h)});rr(x-6,lip,w+12,22,11,lg(x,0,x+w,0,['#fff','#ffd9ec','#f5b5d3']));if(top){for(let i=0;i<5;i++)rr(x+i*14,lip+14,9,10+rnd(sd+i)*14,5,'#ffd9ec')}else{circle(x+w/2,lip-8,9,'#ff3d5a');circle(x+w/2-3,lip-11,2.5,'#fff');line(x+w/2,lip-16,x+w/2+5,lip-26,'#3f8f3a',2)}for(let i=0;i<8;i++){X.save();X.translate(x+rnd(sd+i)*w,lip+5+rnd(sd+i+9)*12);X.rotate(rnd(sd+i)*3);rr(-3,-1,6,2,1,['#ff6fa8','#7fd8ff','#ffe066','#b5f58c'][i&3]);X.restore()}}
if(k===4){column(x,y,w,h,['#b07d52','#8a5a35','#553419']);clipR(x,y,w,h,()=>{X.lineCap='round';for(let i=0;i<5;i++){X.strokeStyle='rgba(40,20,5,.35)';X.lineWidth=2.5;X.beginPath();X.moveTo(x+8+i*11,y);for(let yy=y;yy<y+h;yy+=20)X.lineTo(x+8+i*11+Math.sin(yy*.05+i)*3,yy);X.stroke()}ell(x+w*.6,y+h*.5,6,9,0,'#4a2a12');ell(x+w*.6,y+h*.5,3,5,0,'#6b4428');shade(x,y,w,h)});let ly=top?lip+14:lip+6;for(let i=0;i<5;i++)circle(x-4+i*17,ly+(i%2?-5:3),15,['#3f9a55','#4aa95f','#56b86a'][i%3]);if(top){for(let i=0;i<3;i++){let vx=x+10+i*20,vl=24+rnd(sd+i)*30;line(vx,ly,vx+Math.sin(elapsed+i)*3,ly+vl,'#3a8a40',2.5);ell(vx+4,ly+vl*.6,5,3,.6,'#5ab85f')}}else if(rnd(sd)<.6){rr(x+w/2-2,lip-14,5,10,2,'#fff3dc');ell(x+w/2,lip-14,9,6,0,'#e84b4b');circle(x+w/2-3,lip-16,1.6,'#fff')}}}}

// ===== Ghost =====
const GW=52,GHH=63;
function buildSprites(){for(let i=0;i<5;i++){let c=document.createElement('canvas'),S=4;c.width=GW*S;c.height=GHH*S;let g=c.getContext('2d');g.drawImage(ghostImg,0,0,c.width,c.height);g.globalCompositeOperation='source-atop';g.scale(S,S);g.translate(26,33);X=g;
let rg=g.createRadialGradient(4,-12,6,2,-2,46);rg.addColorStop(0,'rgba(255,255,255,0)');rg.addColorStop(.6,'rgba(255,255,255,0)');rg.addColorStop(1,'rgba(140,170,230,.5)');fill(rg);g.fillRect(-40,-50,80,100);
circle(-1,-1,3.6,'rgba(255,140,175,.55)');circle(19,-1,3.4,'rgba(255,140,175,.55)');
if(i===0){rr(-30,5,64,8,4,'#e23b4b');for(let s=-24;s<32;s+=10)rr(s,5,4,8,1,'#ffffff');rr(-30,11.5,64,1.5,0,'#b42a3a')}
if(i===2)rr(-30,-14.5,62,4.5,2,'#1f6f8b');
if(i===3)for(let s=0;s<9;s++){g.save();g.translate(-16+rnd(s)*34,8+rnd(s+5)*16);g.rotate(rnd(s+2)*3);rr(-2,-.8,4,1.6,.8,['#ff6fa8','#7fd8ff','#ffe066','#b5f58c'][s&3]);g.restore()}
if(i===4){line(20,-8,-14,18,'#a8703f',2.4)}
sprites[i]=c}X=ctx}
function drawGhostAt(x,y,ti,o={}){if(!sprites[ti])return;let rot=o.rot||0,sx=o.sx||1,sy=o.sy||1;X.save();X.translate(x,y);X.rotate(rot);X.scale(sx,sy);if(o.alpha!=null)X.globalAlpha=o.alpha;
if(ti===1){let wv=Math.sin(elapsed*8)*3;fill(lg(-10,0,-44,20,['#7b46b8','#3a1d63']));X.beginPath();X.moveTo(-6,-6);X.quadraticCurveTo(-30,0,-46,18+wv);X.lineTo(-38,16-wv);X.lineTo(-34,24+wv);X.quadraticCurveTo(-18,22,-4,10);X.closePath();X.fill()}
X.shadowColor=o.glow||'#cdeaff';X.shadowBlur=o.blur==null?18:o.blur;X.drawImage(sprites[ti],-26,-33,GW,GHH);X.shadowBlur=0;
if(o.happy||o.blink){ell(3.2,-11,4.4,6.4,0,'#fff');ell(14,-11,4.4,6.4,0,'#fff');X.strokeStyle='#111';X.lineWidth=2.3;X.lineCap='round';if(o.happy){X.beginPath();X.arc(3.2,-9,3.2,Math.PI*1.1,Math.PI*1.9);X.stroke();X.beginPath();X.arc(14,-9,3.2,Math.PI*1.1,Math.PI*1.9);X.stroke();X.lineWidth=1.8;X.beginPath();X.arc(8.6,-4,2.6,.15*Math.PI,.85*Math.PI);X.stroke()}else{line(0,-11,6.4,-11,'#111',2);line(11,-11,17,-11,'#111',2)}}
if(ti===0){X.save();X.translate(5,-28);X.rotate(-.15);fill(lg(0,0,0,-24,['#e23b4b','#b8263a']));X.beginPath();X.moveTo(-15,1);X.quadraticCurveTo(-1,-30,-23,-21);X.quadraticCurveTo(-4,-17,15,1);X.closePath();X.fill();circle(-23,-21,4.5,'#ffffff');rr(-18,-4,36,8,4,lg(0,-4,0,4,['#ffffff','#dde8f2']));X.restore();X.save();X.translate(-13,9);X.rotate(.18+Math.sin(elapsed*6)*.08);rr(-4,0,9,17,3,'#e23b4b');rr(-4,7,9,3,0,'#ffffff');for(let f=0;f<3;f++)rr(-3.5+f*3,16,2,4,1,'#e23b4b');X.restore()}
if(ti===1){X.save();X.translate(4,-29);X.rotate(-.12);ell(0,0,25,5,0,'#7a4bc0');X.strokeStyle='#e4ccff';X.lineWidth=1.2;X.stroke();fill(lg(0,0,0,-26,['#a06ae6','#7442b8']));X.beginPath();X.moveTo(-11,-1);X.lineTo(11,-1);X.quadraticCurveTo(6,-18,-1,-27);X.quadraticCurveTo(-8,-31,-16,-26);X.quadraticCurveTo(-8,-22,-9,-12);X.closePath();X.fill();X.stroke();rr(-10.5,-7,21,5,1,'#ff9a3c');X.strokeStyle='#ffe27a';X.lineWidth=1.5;X.strokeRect(-3,-7.5,6,6);star(5,-17,2.6,'#ffe27a');X.restore();circle(-14,2,2.6,'#ffd56b')}
if(ti===2){fill('rgba(150,235,255,.35)');X.strokeStyle='#ffcf4d';X.lineWidth=2.2;X.beginPath();X.roundRect(-3,-18,12,14,5);X.fill();X.stroke();X.beginPath();X.roundRect(8.5,-18,12,14,5);X.fill();X.stroke();rr(-1,-16,3,4,1.5,'rgba(255,255,255,.8)');rr(10.5,-16,3,4,1.5,'rgba(255,255,255,.8)');for(let s=0;s<=10;s++){let t=s/10,bx=-20+42*t,by=4+Math.sin(Math.PI*t)*6;circle(bx,by,2.6,'#f8f4ff');circle(bx-.8,by-.8,.9,'#ffffff')}ell(1,12,3.5,3,0,'#ffb3c8')}
if(ti===3){X.save();X.translate(13,-28);X.rotate(.3);ell(-7,0,8,5,-.3,'#ff6fa8');ell(7,0,8,5,.3,'#ff6fa8');circle(0,0,3.4,'#ff3d8f');for(let s=0;s<6;s++)rr(-11+s*4,-2+(s%2)*3,2.2,1.2,.6,['#fff','#7fd8ff','#ffe066'][s%3]);X.restore();line(20,10,30,-4,'#ffffff',2.6);let cx=31,cy=-9;circle(cx,cy,8,'#ff8fc0');X.strokeStyle='#fff';X.lineWidth=1.8;X.beginPath();for(let a=0;a<10;a+=.3){let r=a*.75;X.lineTo(cx+Math.cos(a+elapsed*3)*r,cy+Math.sin(a+elapsed*3)*r)}X.stroke()}
if(ti===4){X.save();X.translate(5,-31);ell(-7,0,10,5,-.5,'#5fae4f');ell(7,-1,10,5,.5,'#86cf62');ell(0,-5,7,4,0,'#4b9a40');line(-14,4,-1,-3,'#3b7d32',1);line(14,3,1,-3,'#5a9e3e',1);rr(-1,-11,2,5,1,'#6e4526');X.restore();X.save();X.translate(-16,17);X.scale(1.35,1.35);ell(0,3,6,7,0,'#b07a45');ell(-2,2,2,3,0,'rgba(255,255,255,.3)');ell(0,-2,7.5,4,0,'#6e4526');rr(-1,-8,2,4,1,'#4a2a12');X.restore()}
X.restore()}
function drawGhost(){let t=themes[themeIndex],g=ghost;
for(let p of trail)circle(p.x,p.y,p.s*(p.t/.6),`rgba(255,255,255,${.5*p.t})`);
let rot=state==='start'?Math.sin(elapsed*2)*.08:clamp(g.vy/650,-.35,.55),sq=flapT>0?flapT/.18:0;
if(invuln>0&&Math.floor(invuln*12)%2===0)X.globalAlpha=.45;
drawGhostAt(g.x,g.y,themeIndex,{rot,sx:1+sq*.12,sy:1-sq*.1,glow:bonusLeft>0?'#ffd34d':t.glow,blur:bonusLeft>0?28:18,happy:emote>.2,blink:blinkT<0&&emote<=.2});X.globalAlpha=1;
if(shield){X.save();X.translate(g.x,g.y-3);let gr=X.createRadialGradient(0,0,22,0,0,38);gr.addColorStop(0,'rgba(160,230,255,0)');gr.addColorStop(1,'rgba(160,230,255,.45)');fill(gr);X.beginPath();X.arc(0,0,38,0,7);X.fill();X.strokeStyle='rgba(200,245,255,.9)';X.lineWidth=2.5;X.beginPath();X.arc(0,0,38,elapsed*2,elapsed*2+4.6);X.stroke();X.restore()}
if(emote>0){let p=1-emote,s=p<.15?p/.15*1.15:p<.25?1.15-(p-.15)/.1*.15:1,a=emote<.2?emote/.2:1;X.save();X.globalAlpha=a;X.translate(g.x+26,g.y-56);X.scale(s,s);rr(-20,-17,40,32,14,'#ffffff');poly([[-8,13],[-14,24],[2,14]],'#ffffff');X.font='20px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';X.textAlign='center';X.textBaseline='middle';X.fillText(emoji,0,0);X.restore()}}
function drawFx(){for(let p of bursts){X.save();X.globalAlpha=Math.min(1,p.t*2);X.translate(p.x,p.y);X.rotate(p.r);rr(-p.s/2,-p.s/4,p.s,p.s/2,1,p.c);X.restore()}
X.textAlign='center';X.textBaseline='middle';X.font='900 24px '+getComputedStyle(document.documentElement).getPropertyValue('--font');for(let f of floats){X.globalAlpha=Math.min(1,f.t*2);X.lineWidth=5;X.strokeStyle='#1a1f45';X.strokeText(f.text,f.x,f.y);fill('#ffe27a');X.fillText(f.text,f.x,f.y)}X.globalAlpha=1;
if(banner){let t=themes[themeIndex],p=banner.t,a=clamp(Math.min(p,2.4-p)*3,0,1),y=200-(1-a)*20;X.globalAlpha=a;rr(60,y-44,300,92,24,'rgba(10,14,45,.62)');X.strokeStyle='rgba(255,255,255,.25)';X.lineWidth=1.5;X.beginPath();X.roundRect(60,y-44,300,92,24);X.stroke();X.font='900 12px sans-serif';fill('#ffe27a');X.fillText('WELCOME TO',210,y-24);X.font='900 28px '+getComputedStyle(document.documentElement).getPropertyValue('--font');fill('#fff');X.fillText(t.icon+' '+t.title,210,y+4);X.font='700 13px sans-serif';fill('#cfdcff');X.fillText('New look: '+t.outfit,210,y+30);X.globalAlpha=1}}
function vignette(){let g=X.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,H*.75);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(5,8,30,.4)');fill(g);X.fillRect(0,0,W,H);if(slowLeft>0){fill(`rgba(120,160,255,${.12+.04*Math.sin(elapsed*5)})`);X.fillRect(0,0,W,H)}}
function render(){X=ctx;ctx.setTransform(DPR,0,0,DPR,0,0);ctx.clearRect(0,0,W,H);if(shake>0)ctx.translate((Math.random()-.5)*shake*24,(Math.random()-.5)*shake*24);
BG[themeIndex](themes[themeIndex]);if(fade>0){X.globalAlpha=fade;BG[prevTheme](themes[prevTheme]);X.globalAlpha=1}
drawAmbient();for(const o of obstacles)drawObstacle(o);drawGhost();drawFx();vignette()}
function frame(ts){if(!last)last=ts;let dt=Math.min((ts-last)/1000,.035);last=ts;if(state==='playing')update(dt);else if(state==='start'){scroll+=40*dt;ghost.y=300+Math.sin(elapsed*2)*12}tickFx(dt);render();requestAnimationFrame(frame)}
let thumbs=[];
function buildThumbs(){for(let i=0;i<5;i++){let c=document.createElement('canvas');c.width=c.height=200;let g=c.getContext('2d');g.scale(2,2);X=g;drawGhostAt(52,62,i,{blur:10});thumbs[i]=c.toDataURL()}X=ctx;document.querySelectorAll('.outfits').forEach(box=>thumbs.forEach((s,i)=>{let im=new Image();im.src=s;im.alt=themes[i].outfit;im.title=themes[i].title+' — '+themes[i].outfit;box.appendChild(im)}))}
document.querySelectorAll('.ghost-img').forEach(i=>i.src=GHOST_SRC);el('overGhost').src=GHOST_SRC;
reset();
ghostImg.onload=()=>{buildSprites();buildThumbs();requestAnimationFrame(frame)};ghostImg.src=GHOST_SRC;
