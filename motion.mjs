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
  if(t.before && t.bar){
   const bar=t.bar.getBoundingClientRect();
   t.before={...t.before.toJSON(),left:t.before.left-bar.left,top:t.before.top-bar.top};
  }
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
  if(nav)t.bar=bar;
  bar.append(line);
  const active=()=>bar.querySelector('[aria-current], [aria-pressed="true"],label:has(input:checked)');
  
  let preview=null;
  const selected=()=>preview||active();
  function move(target,initial=false,animate=true){
   if(!bar.isConnected)return;
   if(!target){line.getAnimations().forEach(a=>a.cancel());line.hidden=true;return}
   line.hidden=false;
   const rect=target.getBoundingClientRect(),parent=bar.getBoundingClientRect();
   const left=parent.left+bar.clientLeft-bar.scrollLeft;
   if(nav){
    const x=rect.left-left,y=rect.top-parent.top-bar.clientTop,old=initial?t.before:line.getBoundingClientRect();
    if(!initial&&line.style.top===y+'px'&&line.style.left===x+'px'&&line.style.width===rect.width+'px')return;
    line.getAnimations().forEach(a=>a.cancel());
    line.style.top=y+'px';line.style.left=x+'px';line.style.width=rect.width+'px';
    if(animate&&old?.width&&!reduced.matches&&Math.abs(old.height-rect.height)<1){
     // Start at the currently painted position, including interrupted slides.
     const dx=old.left-(initial?x:rect.left),dy=old.top-(initial?y:rect.top);
     if(Math.abs(dx)+Math.abs(dy)+Math.abs(old.width-rect.width)>.5){
      line.animate([
       {transform:'translate('+dx+'px,'+dy+'px)',width:old.width+'px'},
       {transform:'translate(0,0)',width:rect.width+'px'}
      ],{duration:280,easing:'cubic-bezier(.22,1,.36,1)'});
     }
    }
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
   const setPreview=button=>{
    if(preview===button)return;
    preview=button;
    move(selected());
   };
   const hover=event=>{
    if(event.pointerType!=='touch')setPreview(event.target.closest('button'));
   };
   bar.onpointerover=bar.onpointermove=hover;
   bar.onpointerleave=bar.onpointercancel=()=>setPreview(bar.querySelector('button:focus-visible'));
   bar.addEventListener('focusin',event=>{if(event.target.matches(':focus-visible'))setPreview(event.target)});
   bar.addEventListener('focusout',event=>{if(!bar.contains(event.relatedTarget))setPreview(null)});
  }
  move(active(),true);
  t.observer=new ResizeObserver(()=>move(selected(),false,false));
  t.observer.observe(bar);
  for(const el of bar.querySelectorAll(':scope>button,:scope>label'))t.observer.observe(el);
 }
}
