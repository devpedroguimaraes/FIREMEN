(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 1025px) and (pointer: fine)');
  if (motion.matches || !desktop.matches) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'page-sparks global-sparks';
  canvas.setAttribute('aria-hidden','true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) { canvas.remove(); return; }
  let particles = [], frameId = 0, last=0;
  const create = () => ({x:Math.random()*innerWidth,y:innerHeight+10,vx:(Math.random()-.5)*.7,vy:-Math.random()*1.6-.5,life:0,max:70+Math.random()*80,size:.7+Math.random()*1.2,gold:Math.random()>.5});
  function resize() {
    const dpr=Math.min(devicePixelRatio||1,1.5);
    canvas.width=Math.floor(innerWidth*dpr); canvas.height=Math.floor(innerHeight*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    particles=Array.from({length:30},()=>{const s=create();s.y=Math.random()*innerHeight;return s;});
  }
  function draw(now) {
    if(document.hidden || motion.matches || !desktop.matches) { ctx.clearRect(0,0,innerWidth,innerHeight); frameId=0; return; }
    frameId=requestAnimationFrame(draw);
    if(now-last<33)return;
    last=now;
    ctx.clearRect(0,0,innerWidth,innerHeight);
    for(const s of particles) {
      s.life++; s.x+=s.vx; s.y+=s.vy;
      const a=Math.max(0,1-s.life/s.max)*.5;
      ctx.strokeStyle=s.gold?`rgba(242,184,75,${a})`:`rgba(215,25,32,${a})`;
      ctx.lineWidth=s.size;ctx.beginPath();ctx.moveTo(s.x-s.vx*4,s.y-s.vy*4);ctx.lineTo(s.x,s.y);ctx.stroke();
      if(s.life>=s.max||s.y<-20)Object.assign(s,create());
    }
  }
  function resume(){ if(!frameId&&!document.hidden&&!motion.matches&&desktop.matches) frameId=requestAnimationFrame(draw); }
  addEventListener('resize',resize);document.addEventListener('visibilitychange',resume);
  motion.addEventListener('change',resume);desktop.addEventListener('change',resume);
  resize();resume();
})();
