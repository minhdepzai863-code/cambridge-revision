import {mountWater} from './experience.mjs';
let clearWater;
// Reuse each track across shell renders so the next animation starts mid-flight.
const tracks=new Map();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const groups=['.course-links-bar','.pw-types','.bank-tabs','.button-row:has(> [data-action="mcq-mode"])','.subject-tabs:has(> [aria-pressed="true"])'];
export function measureTracks(){
 clearWater?.();clearWater=null;
 for(const t of tracks.values()){
  t.before=t.line.isConnected?t.line.getBoundingClientRect():null;
  t.observer?.disconnect();
 }
}
export function mountTracks(){
 clearWater?.();clearWater=mountWater();
 for(const selector of groups){
  const bar=document.querySelector(selector);
  if(!bar)continue;
  const nav=selector===groups[0];
  const t=tracks.get(selector)||{line:document.createElement('i')};
  tracks.set(selector,t);
  const {line}=t;
  line.className='pw-indicator';line.setAttribute('aria-hidden','true');
  bar.classList.add(nav?'pw-nav':'pw-segments');
  bar.append(line);
  const active=()=>bar.querySelector('[aria-current], [aria-pressed="true"],label:has(input:checked)');
  let over=null;
  function move(target,initial=false){
   if(!bar.isConnected)return;
   if(!target){line.hidden=true;return}
   line.hidden=false;
   const label=target;
   const rect=label.getBoundingClientRect(),parent=bar.getBoundingClientRect();
   const left=parent.left+bar.clientLeft-bar.scrollLeft;
   if(nav){
    const x=rect.left-left,old=initial?t.before:line.getBoundingClientRect();
    if(line.style.left===x+'px'&&line.style.width===rect.width+'px')return;
    line.getAnimations().forEach(a=>a.cancel());
    line.style.left=x+'px';line.style.width=rect.width+'px';
    if(old?.width&&!reduced.matches)line.animate([{left:old.left-left+'px',width:old.width+'px'},{left:x+'px',width:rect.width+'px'}],{duration:230,easing:'ease-out'});
    return;
   }
   const transform=b=>'translateX('+(b.left-left)+'px) scaleX('+b.width+')';
   const previous=initial?t.before:line.getBoundingClientRect();
   const next=transform(rect);
   if(!initial&&line.style.transform===next)return;
   line.getAnimations().forEach(a=>a.cancel());
   line.style.transform=next;
   if(previous?.width&&!reduced.matches&&Math.abs(previous.top-line.getBoundingClientRect().top)<25)
    line.animate([{transform:transform(previous)},{transform:next}],{duration:240,easing:'cubic-bezier(.22,1,.36,1)'});
  }
  if(nav){
   const current=active();
   if(current)bar.scrollLeft=Math.max(0,current.offsetLeft-(bar.clientWidth-current.offsetWidth)/2);
   bar.onpointerover=e=>{if(e.pointerType==='touch')return;const btn=e.target.closest('button');if(btn&&btn!==over){over=btn;move(btn)}};
   bar.onpointerleave=()=>{over=null;move(active())};
   bar.onfocusin=e=>{if(e.target.matches(':focus-visible'))move(e.target)};
   bar.onfocusout=()=>move(over||active());
  }
  move(active(),true);
  t.observer=new ResizeObserver(()=>move(over||active()));
  t.observer.observe(bar);
  for(const el of bar.querySelectorAll(':scope>button,:scope>label'))t.observer.observe(el);
 }
}
