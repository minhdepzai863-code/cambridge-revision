// Visible scenes own their clocks. Offscreen time never advances a scene.
function clock(el,signal,draw,still){
 let visible=false,frame=0,prev=0,elapsed=0;
 function tick(now){
  if(now-prev>=32){
   elapsed+=prev?Math.min(80,now-prev):0;prev=now;
   if(draw(elapsed)===false)return;
  }
  frame=requestAnimationFrame(tick);
 }
 function sync(time=elapsed){
  cancelAnimationFrame(frame);prev=0;
  if(typeof time==='number')elapsed=time;
  if(signal.aborted)return;
  if(still())draw(Infinity);
  else if(visible&&!document.hidden)frame=requestAnimationFrame(tick);
 }
 const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()});
 observer.observe(el);
 signal.addEventListener('abort',()=>{observer.disconnect();cancelAnimationFrame(frame)});
 document.addEventListener('visibilitychange',sync,{signal});
 sync();return sync;
}

export function startTour({landing,tour,playback,position,signal,preview,feedback}){
 const still=()=>landing.classList.contains('still'),updates=[];
 function scene(node,fn){const sync=clock(node,signal,fn,still);updates.push(sync);return sync}
 const panel=tour.querySelector('.demo-scene'),page=panel.querySelector('svg'),pen=page.querySelector('.nib');
 const tabs=[...tour.querySelectorAll('[role=tab]')],starts=[];
 let end=0,paused=false,last=-1,active=-1;
 const strokes=[...page.querySelectorAll('[data-stage] path')].map(p=>{
  const stage=+p.closest('[data-stage]').dataset.stage;
  if(starts[stage]==null){end+=500;starts.push(end)}
  const length=p.getTotalLength(),start=end;
  end+=Math.min(215,26+length*1.38);
  const step={p,start,end,length,stage,matrix:p.parentNode.transform.baseVal.consolidate()?.matrix};
  end+=p.parentElement.nextElementSibling?.transform?.baseVal?.[0]?.matrix?.e<30?290:12;
  p.style.visibility='hidden';return step;
 });
 function label(){
  const l=paused?(active===3&&last>=strokes.length-1?'Replay':'Play'):'Pause';
  playback.textContent=l;playback.setAttribute('aria-label',l+' walkthrough');
 }
 function show(i){
  if(active===i)return;
  active=i;panel.id='demo-panel-'+i;panel.setAttribute('aria-labelledby',tabs[i].id);
  tabs.forEach((b,j)=>{b.setAttribute('aria-controls',panel.id);b.tabIndex=i===j?0:-1;b.setAttribute('aria-selected',i===j)});
  position.textContent='Step '+(i+1)+' of 4';label();
 }
 function write(t){
  const fixed=!isFinite(t);
  playback.disabled=tour.querySelector('[data-reset]').disabled=fixed;
  if(paused&&!fixed)return false;
  const time=fixed?end:t%(end+5000);
  if(time<starts[0])page.parentElement.scrollTop=0;
  let i=strokes.findIndex(s=>s.end>time);
  if(i<0)i=strokes.length;
  if(last!==i){
   strokes.forEach(({p},j)=>{p.style.visibility=j<i?'visible':'hidden';p.style.strokeDasharray='none'});
   last=i;
  }
  const step=strokes[i],drawing=step&&time>=step.start;
  show(fixed?0:(drawing?step:strokes[i-1])?.stage||0);
  pen.setAttribute('visibility',drawing?'visible':'hidden');
  if(drawing){
   const {p,length,matrix,start,end}=step,d=length*(time-start)/(end-start);
   p.style.visibility='visible';p.style.strokeDasharray=d+' 2000';
   const pt=p.getPointAtLength(d),tip=matrix?pt.matrixTransform(matrix):pt;
   pen.setAttribute('transform','translate('+tip.x+' '+tip.y+')');
   const box=page.parentElement;
   const goal=Math.max(0,tip.y*page.clientHeight/340-box.clientHeight*.78);
   box.scrollTop+=.18*(goal-box.scrollTop);
  }
  tour.style.setProperty('--written',Math.min(100,time/end*100)+'%');
 }
 const run=scene(tour,write);
 function restart(){paused=false;label();run(0);write(0)}
 playback.onclick=()=>{if(paused&&active===3&&last>=strokes.length-1)return restart();paused=!paused;label();run()};
 tour.querySelector('[data-reset]').onclick=restart;
 tabs.forEach((b,i)=>{
  b.onclick=()=>{
   const at=i===3?end:starts[i+1]-1;
   paused=false;run(at);write(at);show(i);paused=true;label();
   pen.setAttribute('visibility','hidden');page.parentElement.scrollTop=page.clientHeight*(i+1)/4-page.parentElement.clientHeight;
  };
  b.onkeydown=e=>{const j={ArrowLeft:(i+3)%4,ArrowRight:(i+1)%4,Home:0,End:3}[e.key];if(j!=null){e.preventDefault();tabs[j].focus();tabs[j].click()}};
 });
 const svg=landing.querySelector('.projectile-diagram'),ball=svg.querySelector('.moving-ball');
 scene(svg,t=>{
  const u=isFinite(t)?Math.min(1,Math.max(0,(t%5200-600)/2900)):1;
  ball.setAttribute('transform','translate('+(112+168*u)+' '+(38+126*u*u)+')');
  ball.firstChild.setAttribute('d','M0 0l32 '+48*u);
  const solved=!!svg.closest('.solved');
  const labels=['t = '+(.6*u).toFixed(2)+' s','h = '+(1.8*(1-u*u)).toFixed(2)+' m',solved?'x = '+(2.4*u).toFixed(2)+' m':'vᵧ = '+(6*u).toFixed(1)+' m/s'];
  svg.querySelectorAll('text:not(.projectile-label)').forEach((v,i)=>v.textContent=labels[i]);
  svg.querySelector('.projectile-landing + text').textContent=solved?'R = 2.4 m':'R = ?';
 });
 for(const box of landing.querySelectorAll('[data-demo]')){
  const key=box.dataset.demo;
  const steps={
   bank:[[0,'select'],[1,'[data-answer="1"]'],[1,'output',true]],
   papers:[[1,'[data-sheet="0"]'],[0,'[data-key="0"]'],[0,'.pw-result',true]],
   builder:[[0,'b',false,1],[0,'b',false,2],[0,'[data-reorder]'],[1,'[data-print]'],[1,'[data-close]',true]],
   calendar:[[0,'.exam'],[0,'[data-schedule]'],[0,'.session',true]]
  }[key];
  let manual=false,previous=-1;
  const pointer=document.createElement('i');pointer.className='tour-pointer';box.after(pointer);
  for(const event of ['pointerdown','focusin','keydown'])box.addEventListener(event,()=>{manual=true;pointer.remove()},{signal});
  scene(box,t=>{
   if(manual)return false;
   const n=isFinite(t)?Math.min(steps.length-1,Math.floor(t/1900)%(steps.length+1)):-1;
   if(n===previous)return;
   previous=n;pointer.hidden=n<0;
   if(n<0){box.innerHTML=preview(key);delete box.dataset.frame;return}
   const [index,target,expanded,count]=steps[n];
   box.innerHTML=preview(key,index,expanded);box.dataset.frame=index;box.dataset.open=String(!!expanded);
   if(key==='bank'&&expanded)feedback(box,index,box.querySelector('[data-answer="1"]'));
   if(count){
    box.querySelectorAll('[data-ref]').forEach((r,i)=>r.hidden=i>=count);
    box.querySelector('b').textContent='Your paper · '+count+(count===1?' mark':' marks');
   }
   if(key==='calendar'&&n===0)box.querySelector('.exam').classList.remove('exam');
   const node=box.querySelector(key==='calendar'&&n===0?'.pw-month i:nth-child(25)':target),r=node.getBoundingClientRect(),base=pointer.parentNode.getBoundingClientRect();
   pointer.style.transform='translate('+(r.left-base.left+r.width*.7)+'px,'+(r.top-base.top+r.height*.65)+'px)';
   const item=box.querySelector('.session,.pw-result,.topic-proof,.pw-print')||box.querySelectorAll('[data-ref]')[count-1];
   item?.animate([{opacity:.25,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:380});
   if(key==='builder'&&n===3)box.querySelectorAll('[data-ref]').forEach((row,j)=>row.animate([{transform:'translateY('+(j===2?-200:100)+'%)'},{transform:'none'}],{duration:470}));
  });
 }
 const water=mountWater(landing);signal.addEventListener('abort',water);updates.push(water.sync);return ()=>updates.forEach(f=>f());
}

export function mountWater(root=document){
 const life=new AbortController(),{signal}=life,mq=matchMedia('(prefers-reduced-motion: reduce)');
 const still=()=>mq.matches||root.classList?.contains('still');
 const refresh=[];
 for(const progress of root.querySelectorAll('progress[value]')){
  const shell=document.createElement('span');
  shell.className='water-meter '+progress.className;
  const marker=document.createElement('i');
  marker.style.width=100*progress.position+'%';
  progress.before(shell);shell.append(progress,marker);
  signal.addEventListener('abort',()=>shell.replaceWith(progress));
 }
 for(const fill of root.querySelectorAll('.water-meter>i,.pw-water-fill,.course-meter>i,.pw-bars i>span,.bar-track>i,.boundary-track>i')){
  const target=Math.min(1,Math.max(0,parseFloat(fill.style.width||fill.style.getPropertyValue('--water-level')||fill.style.getPropertyValue('--amount'))/100));
  if(!Number.isFinite(target))continue;
  const cup=fill.parentElement,chart=cup.closest('.retake-chart'),subject=cup.closest('.pw-water-subject');
  const label=subject?.querySelector('strong')||cup.parentElement.querySelector('b');
  const original=label?.textContent,attempt=chart?[...chart.querySelectorAll('.pw-bars i')].indexOf(cup):0;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  if(!ctx)continue;
  canvas.setAttribute('aria-hidden','true');cup.classList.add('fluid');cup.append(canvas);
  let w,h;
  function resize(){
   w=cup.clientWidth;h=cup.clientHeight;
   canvas.width=w*2;canvas.height=h*2;ctx.scale(2,2);
   if(still())paint(Infinity);else if(resume)resume();
  }
  function paint(ms){
   if(!w||!h)return false;
   const fixed=!isFinite(ms),t=fixed?9:ms/1000;
   const phase=chart?t%10:t,age=Math.max(0,phase-attempt*1.36);
   const rise=age>1.5?1:1-Math.exp(-5*age)*(Math.cos(4*age)+1.25*Math.sin(4*age));
   const level=Math.min(1,target*rise),y=h*(1-level);
   if(subject||chart){
    const value=age>=1.5?original:subject?Math.round(level*100)+'%':Math.round(level*75)+' / 75';
    if(label.textContent!==value)label.textContent=value;
    if(chart&&attempt===3)chart.querySelector('.gain').style.opacity=phase>5.55?'1':'0';
   }
   ctx.clearRect(0,0,w,h);
   if(!level)return target?undefined:false;
   const color=getComputedStyle(cup).getPropertyValue('--liquid').trim()||fill.style.background||getComputedStyle(cup).getPropertyValue('--pw-blue').trim()||'#94aaf6';
   const grad=ctx.createLinearGradient(0,y,0,h);
   grad.addColorStop(0,color);grad.addColorStop(1,'color-mix(in srgb, '+color+' 83%, #21305e)');
   for(let j=0;j<2;j++){
    ctx.beginPath();ctx.moveTo(0,h);
    for(let x=0;x<=w;x+=2){
     const u=x/w,wave=Math.sin(u*6+t*(j?1.9:-1.4)+j*2)+Math.sin(u*10+t)*.3;
     const slosh=Math.exp(-2.6*age)*Math.sin(10*age)*(u-.5)*h*.36;
     ctx.lineTo(x,y+(wave*Math.min(3,h*.09)+slosh)*Math.min(1,y/6,level*h/6));
    }
    ctx.lineTo(w+1,h);ctx.closePath();ctx.globalAlpha=j?.78:.43;ctx.fillStyle=grad;ctx.fill();
    if(j){
     ctx.save();ctx.clip();
     const light=ctx.createLinearGradient(0,0,w,h);
     light.addColorStop(0,'#ffffff66');light.addColorStop(.48,'#ffffff08');light.addColorStop(1,'#14295255');
     ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
     ctx.strokeStyle='#ffffffa0';ctx.stroke();ctx.fillStyle='#ffffff80';
     for(let k=1;k<=6&&h>22;k++){
      ctx.beginPath();ctx.arc(w*((k*.37)%1)+Math.sin(t+k)*2,h*(1-(t*.09+k*.41)%1),.6+k%3*.5,0,7);ctx.fill();
     }
     ctx.restore();
    }
   }
   if(!chart&&(target===1||h<12)&&age>1.6)return false;
  }
  let resume;
  const ro=new ResizeObserver(resize);ro.observe(cup);resize();
  resume=clock(cup,signal,paint,still);refresh.push(resume);
  signal.addEventListener('abort',()=>{ro.disconnect();canvas.remove();cup.classList.remove('fluid');if(subject||chart)label.textContent=original});
 }
 const sync=()=>refresh.forEach(f=>f());
 mq.addEventListener('change',sync,{signal});
 const dispose=()=>life.abort();dispose.sync=sync;return dispose;
}

