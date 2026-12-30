// A perspective desk scene. Scroll controls the opening, flight and sorting of the pages.
const unit=x=>Math.min(1,Math.max(0,x));
const ease=x=>unit(x)**2*(3-2*unit(x));
const mix=(a,b,t)=>a+(b-a)*t;
const tau=Math.PI*2;
export function mountFilm(root,signal,enabled){
 const stage=root.querySelector('.film-track'),canvas=stage.querySelector('canvas'),c=canvas.getContext('2d');
 if(!c)return;
 const random=i=>Math.abs(Math.sin(i*137.71)*43987.5)%1;
 let raf=0,w,h,visible=true,last=-1;
 const snow=Array.from({length:92},(_,i)=>[random(i+1),random(i+99),random(i+212)]);
 function draw(now){
  raf=0;clearTimeout(timer);
  if(!visible||document.hidden)return;
  const moving=enabled(),box=stage.getBoundingClientRect();
  const t=moving?unit(-box.top/Math.max(1,box.height-h)):0;
  const fly=ease((t-.08)/.48);
  const mobile=w<760;
  const size=Math.min(w/(mobile?750:1200),h/(mobile?1150:705));
  const width=w/size,height=h/size;
  const x=width*(mobile?.55:.63),y=height*(mobile?.36:.72);
  const scale=mix(1,.46,fly);
  if(cached===t){
   c.setTransform(1,0,0,1,0,0);
   c.drawImage(buffer,0,0);
   c.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
  }else{
  const dark=c.createRadialGradient(x,y,20,x,y,width*.72);
  dark.addColorStop(0,'#683719');dark.addColorStop(.43,'#2d120b');dark.addColorStop(1,'#060505');
  c.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
  c.fillStyle=dark;c.fillRect(0,0,width,height);
  c.fillStyle='#080503';c.fillRect(0,0,width,Math.max(0,y-420));
  const horizon=c.createLinearGradient(0,y-426,0,y-230);
  horizon.addColorStop(0,'#080503');horizon.addColorStop(1,'#08050300');
  c.fillStyle=horizon;c.fillRect(0,y-427,width,197);
  for(let i=0;i<270;i++){
   const row=y-280+random(i)*590;
   c.fillStyle='rgba(232,159,88,'+(random(i+33)*.035)+')';
   c.fillRect(random(i+76)*width-160,row,80+random(i+4)*560,random(i+11)*1.7);
  }
  c.save();c.translate(x,y+fly*(mobile?45:28));c.scale(scale,scale);
  function point(u,v,z){
   const X=u*.81+v*.586,D=v*.81-u*.586;
   const k=1100/(1100-D*.88-z*.47);
   return [X*k,(D*.47-z*.88)*k];
  }
  function quad(points,colour){
   c.beginPath();for(const p of points)c.lineTo(...p);c.closePath();c.fillStyle=colour;c.fill();
  }
  c.shadowColor='#000';c.shadowBlur=35;c.fillStyle='#0b0502aa';c.beginPath();c.ellipse(0,55,406,152,0,0,tau);c.fill();c.shadowBlur=0;
  const surface=(s,r,z=0)=>z+Math.sin(Math.PI*r)*27+Math.sin(Math.PI*Math.sqrt(r))*18+r*7;
  for(const s of [-1,1]){
   for(let level=-32;level<=0;level+=2){
    const cover=level<-24,L=cover?350:338,H=cover?238:226;
    const value=level%6?1:.84;
    const edge=cover?'#173528':'rgb('+[137,105,72].map(n=>n*value).join(',')+')';
    quad([point(0,-H,level),point(s*L,-H,level+7),point(s*L,H,level+7),point(0,H,level)],edge);
   }
   for(let i=0;i<96;i++){
    const r=i/96,b=(i+1)/96;
    const p=(a,v)=>point(s*338*a,v,surface(s,a));
    const light=.58+.32*Math.sin(Math.pow(r,.6)*3)+.08*r;
    const g=c.createLinearGradient(...p(r,-226),...p(r,226));
    const tint=f=>'rgb('+[255,228,191].map(a=>a*f).join(',')+')';
    g.addColorStop(0,tint(light*1.1));g.addColorStop(1,tint(light*.82));
    quad([p(r,-226),p(b+.002,-226),p(b+.002,226),p(r,226)],g);
    if(i>12&&i<85)for(let line=0;line<21;line++){
     if(line%6===5||i>65+random(line)*20)continue;
     const v=-163+line*16;
     quad([p(r,v),p(b,v),p(b,v+(line%6?1.1:3)),p(r,v+(line%6?1.1:3))],'#593e2724');
    }
   }
  }
  // The top leaf bends along the spine before lifting into the loose sheets.
  const angle=Math.PI*ease(t/.24);
  if(angle>0&&angle<Math.PI){
   for(let j=0;j<50;j++){
    const p=(r,v)=>point(r*330*Math.cos(angle),v,surface(1,r)+330*r*Math.sin(angle)+Math.sin(angle)*Math.sin(Math.PI*r)*46);
    quad([p(j/50,-222),p((j+1.1)/50,-222),p((j+1.1)/50,222),p(j/50,222)],'#e9d1ae');
   }
  }
  c.restore();
  if(t>.08){
   for(let i=0;i<96;i++){
    const a=ease((t-.08-random(i)*.27)/.22),b=ease((t-.47-random(i+7)*.25)/.27);
    if(a===0)continue;
    const reach=(random(i+5)-.5)*width*1.3,dx=(i%3-1)*184;
    const px=mix(x+reach*a,x+dx,b),py=mix(y-(150+random(i+3)*height*.91)*a,y-135-Math.floor(i/3)*3.6,b);
    c.save();c.translate(px,py);c.rotate(mix(reach*.016*a,-.08,b));c.scale(a*(1-b*.26),a*mix(Math.cos(i+7*a),.48,b));
    c.fillStyle='#120a0566';c.fillRect(-102,-132,208,280);
    c.fillStyle='hsl(35 39% '+(53+random(i+16)*29)+'%)';c.fillRect(-100,-135,200,270);
    c.fillStyle='#69462242';c.fillRect(-80,-114,95,9);
    for(let k=0;k<14;k++)c.fillRect(-80,-86+k*14,k%4===3?89:153,2);
    c.restore();
   }
  }
  const shade=c.createLinearGradient(0,0,mobile?0:width,mobile?height:0);
  shade.addColorStop(0,mobile?'#05050522':'#060404ed');shade.addColorStop(.46,mobile?'#08050355':'#08050398');shade.addColorStop(1,mobile?'#080503ff':'#0805030a');
  c.fillStyle=shade;c.fillRect(0,0,width,height);
  buffer.getContext('2d').drawImage(canvas,0,0);
  cached=t;
  }
  for(const [u,v,r] of snow){
   const seconds=moving?now/1000:0;
   const sx=u*width+Math.sin(seconds*.5+v*62)*16,sy=(v*height+seconds*(10+26*r))%height;
   c.fillStyle='rgba(255,246,231,'+(.25+.52*r)+')';c.beginPath();c.arc(sx,sy,.45+1.8*r,0,tau);c.fill();
   if(r>.94){c.save();c.translate(sx,sy);c.rotate(seconds*.13);c.strokeStyle='#fff9';c.lineWidth=.9;
    for(let j=0;j<6;j++){c.rotate(tau/6);c.beginPath();c.moveTo(0,0);c.lineTo(0,9);c.moveTo(-3,4);c.lineTo(0,6);c.lineTo(3,4);c.stroke()}c.restore()}
  }
  const scene=t<.33?0:t<.73?1:2;
  if(scene!==last){
   stage.dataset.scene=String(scene);
   const link=stage.querySelector('.film-links a');
   link.textContent=['Open the library ↓','Browse topics →','Build a paper →'][scene];
   link.href='/workspace#'+['papers','bank','builder'][scene];
   last=scene;
  }
  if(moving)timer=setTimeout(request,24);
 }
 let timer,cached=-1;
 const buffer=document.createElement('canvas');
 function request(){if(!raf&&!signal.aborted)raf=requestAnimationFrame(draw)}
 function resize(){
  w=canvas.clientWidth;h=canvas.clientHeight;
  const ratio=Math.min(devicePixelRatio,1.5,2100/w);
  cached=-1;buffer.width=canvas.width=Math.round(w*ratio);buffer.height=canvas.height=Math.round(h*ratio);request();
 }
 const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)request()});
 io.observe(stage);
 window.addEventListener('resize',resize,{signal});
 document.addEventListener('visibilitychange',request,{signal});
 signal.addEventListener('abort',()=>{cancelAnimationFrame(raf);clearTimeout(timer);io.disconnect()});
 resize();
 return request;
}