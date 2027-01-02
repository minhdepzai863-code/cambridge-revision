// Load only visible pages. Reuse the paper while stepping through consecutive questions.
const documents=new Map();
export async function pdfEngine(){
 const pdf=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.296/build/pdf.min.mjs');
 pdf.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.296/build/pdf.worker.min.mjs';
 return pdf;
}
export async function getPaper(file){
 if(!documents.has(file)){
  if(documents.size>=3)documents.delete(documents.keys().next().value);
  const pending=pdfEngine().then(pdf=>pdf.getDocument({url:'/api/paper?file='+encodeURIComponent(file),isEvalSupported:false}).promise);
  documents.set(file,pending);
  pending.catch(()=>{if(documents.get(file)===pending)documents.delete(file);});
 }
 return documents.get(file);
}
export async function paperCanvas(doc,page,top=0,bottom=1000,scale=1.75){
 const pdfPage=await doc.getPage(page);
 const viewport=pdfPage.getViewport({scale});
 const canvas=document.createElement('canvas');
 canvas.width=Math.ceil(viewport.width);
 canvas.height=Math.ceil(viewport.height*(bottom-top)/1000);
 await pdfPage.render({canvas,viewport,transform:[1,0,0,1,0,-viewport.height*top/1000]}).promise;
 return canvas;
}
// Resolve the vertical slice from the printed numbers in the left margin.
export async function questionBounds(doc,page,number){
 const pdf=await doc.getPage(page);
 const view=pdf.getViewport({scale:1});
 const {items}=await pdf.getTextContent();
 const markers=[];
 for(const item of items){
  const match=item.str?.trim().match(/^(\d{1,2})(?:\s|$)/);
  if(!match)continue;
  const [x,y]=view.convertToViewportPoint(item.transform[4],item.transform[5]);
  if(x<view.width*.04||x>view.width*.13||y<view.height*.04||y>view.height*.94)continue;
  markers.push({n:Number(match[1]),x,y,top:Math.max(0,Math.floor(1000*(y-1.4*item.height)/view.height))});
 }
 const first=markers.filter(m=>m.n===number).sort((a,b)=>a.x-b.x||a.y-b.y)[0];
 if(!first)return [0,1000];
 const next=markers.find(m=>m.n===number+1&&m.y>first.y+30&&Math.abs(m.x-first.x)<7);
 return [first.top,next?.top??1000];
}
// Mark schemes can span many pages or share a page with the next question.
// Use indexed start pages whenever available. Search the printed question column when
// a boundary is unknown; never assume a one-page solution.
const schemeMarkersCache=new WeakMap();
async function schemeMarkers(doc,page){
 let cache=schemeMarkersCache.get(doc);
 if(!cache){cache=new Map();schemeMarkersCache.set(doc,cache);}
 if(!cache.has(page))cache.set(page,(async()=>{
  const pdf=await doc.getPage(page),view=pdf.getViewport({scale:1});
  const {items}=await pdf.getTextContent();
  return items.flatMap(item=>{
   const match=item.str?.trim().match(/^(\d{1,2})(?=\s*(?:\([a-zivx0-9]+\)|$))/i);
   if(!match||!item.transform)return [];
   const [x,y]=view.convertToViewportPoint(item.transform[4],item.transform[5]);
   if(x<view.width*.035||x>view.width*.21||y<view.height*.07||y>view.height*.94)return [];
   return [{n:Number(match[1]),x,y,top:Math.max(0,Math.floor(1000*(y-1.3*(item.height||10))/view.height))}];
  }).sort((a,b)=>a.y-b.y);
 })());
 return cache.get(page);
}
export async function schemePageRange(doc,{start,question,next,nextPage}){
 const total=doc.numPages;
 const valid=p=>Number.isInteger(p)&&p>1&&p<=total;
 let first=valid(start)?start:0,begin=0,end=total,bottom=1000,uncertain=false;
 const find=async(page,n,after=-1,referenceX=null)=>{
  const rows=await schemeMarkers(doc,page);
  return rows.find(r=>r.n===n&&r.y>after&&(referenceX===null||Math.abs(r.x-referenceX)<24));
 };
 try{
  if(!first){
   for(let p=2;p<=total;p++){
    const row=await find(p,question);
    if(row){first=p;begin=row.top;break;}
   }
   if(!first){return {first:1,end:total,begin:0,bottom:1000,uncertain:true};}
  }
  let current=await find(first,question);
  if(current&&begin===0){
   const rows=await schemeMarkers(doc,first);
   // A shared start page can include an earlier question. Leave the first page
   // intact when we cannot confidently find an earlier question's printed label.
   if(rows.some(r=>r.n<question&&r.y<current.y&&Math.abs(r.x-current.x)<24))begin=current.top;
  }
  if(next>0){
   if(valid(nextPage)&&nextPage>first){
    let found=false;
    for(let p=nextPage;p<=total;p++){
     const boundary=await find(p,next,-1,current?.x??null);
     if(boundary){end=p;bottom=boundary.top;found=true;break;}
    }
    // If the indexed hint cannot be confirmed, retain all remaining pages.
    // This avoids silently losing a continuation on an unexpected layout.
    if(!found)uncertain=true;
   }else{
    let found=false;
    for(let p=first;p<=total;p++){
     const boundary=await find(p,next,p===first?(current?.y??-1):-1,current?.x??null);
     if(boundary&&(p!==first||boundary.top>begin)){
      end=p;bottom=boundary.top;found=true;break;
     }
    }
    if(!found)uncertain=true;
   }
  }
 }catch{
  first=first||1;end=total;bottom=1000;uncertain=true;
 }
 if(end===first&&bottom<=begin){bottom=1000;uncertain=true;}
 return {first,end,begin,bottom,uncertain};
}
async function paintSchemePage(el){
 if(!el.isConnected||el.dataset.started)return;
 el.dataset.started='true';
 const {file,page,top,bottom,schemeReference}=el.dataset;
 try{
  const doc=await getPaper(file);
  const canvas=await paperCanvas(doc,Number(page),Number(top),Number(bottom),el.closest('.bank-card')?1.15:1.5);
  if(!el.isConnected)return;
  canvas.style.cssText='width:100%;display:block;background:white;break-inside:avoid';
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','Mark scheme for '+schemeReference+' — page '+page);
  el.style.aspectRatio='';
  el.replaceChildren(canvas);
 }catch{
  documents.delete(file);
  el.style.aspectRatio='';
  const button=el.ownerDocument.createElement('button');
  button.type='button';button.className='btn quiet';button.textContent='Retry mark scheme page '+page;
  button.onclick=()=>{delete el.dataset.started;paintSchemePage(el);};
  el.replaceChildren(button);
 }
}
async function paintScheme(el,doc,status,eager){
 const {file,page,schemeQuestion,schemeNext,schemeNextPage,schemeReference}=el.dataset;
 const range=await schemePageRange(doc,{start:Number(page),question:Number(schemeQuestion),next:Number(schemeNext),nextPage:Number(schemeNextPage)});
 if(!el.isConnected)return;
 const view=(await doc.getPage(range.first)).getViewport({scale:1});
 status.textContent='Mark scheme · '+(range.first===range.end?'Page '+range.first:'Pages '+range.first+'–'+range.end)+(range.uncertain?' · Includes surrounding material where the boundary is uncertain.':'');
 for(let p=range.first;p<=range.end;p++){
  const top=p===range.first?range.begin:0,bottom=p===range.end?range.bottom:1000;
  if(bottom<=top)continue;
  const holder=el.ownerDocument.createElement('div');
  holder.className='source-scheme-page';
  Object.assign(holder.dataset,{file,page:String(p),top:String(top),bottom:String(bottom),schemeReference});
  holder.style.aspectRatio=String(view.width/(view.height*(bottom-top)/1000));
  const loading=el.ownerDocument.createElement('small');loading.textContent='Mark scheme page '+p;
  holder.append(loading);el.append(holder);
  if(eager)await paintSchemePage(holder);
 }
}
async function paint(el,eager=false){
 if(el.matches('.source-scheme-page'))return paintSchemePage(el);
 if(!el.isConnected||el.dataset.started)return;
 el.dataset.started='true';
 const {file,page,count,crop,pageCrops}=el.dataset;
 const status=el.ownerDocument.createElement('small');
 el.append(status);
 status.textContent=' · Loading preview…';
 try{
  const doc=await getPaper(file);
  if(el.dataset.schemeQuestion){await paintScheme(el,doc,status,eager);return;}
  const bounds=pageCrops?JSON.parse(pageCrops):[];
  for(let i=0;i<Number(count);i++){
   if(!el.isConnected){el.querySelectorAll('canvas').forEach(node=>node.remove());delete el.dataset.started;status.remove();return;}
   const [top,bottom]=el.dataset.number?await questionBounds(doc,Number(page)+i,Number(el.dataset.number)):bounds[i]||(crop?crop.split(',').map(Number):[0,1000]);
   const canvas=await paperCanvas(doc,Number(page)+i,top,bottom,el.closest('.bank-card')?1.15:1.75);
   canvas.style.cssText='width:100%;display:block;background:white;break-inside:avoid';
   canvas.setAttribute('role','img');
   canvas.setAttribute('aria-label',file+' · page '+(Number(page)+i));
   if(!el.isConnected)return;
   el.append(canvas);
  }
  status.remove();
 }catch{
  documents.delete(file);
  status.textContent=' · Preview unavailable. Retry or find this paper in Past papers.';
  const fallback=el.querySelector('.scheme-fallback');if(fallback)fallback.hidden=false;
  const retry=el.ownerDocument.createElement('button');
  retry.type='button';
  retry.className='btn quiet';
  retry.textContent='Retry preview';
  retry.onclick=()=>{
   el.querySelectorAll('canvas,.source-scheme-page').forEach(node=>node.remove());
   const fallback=el.querySelector('.scheme-fallback');if(fallback)fallback.hidden=true;
   delete el.dataset.started;
   status.remove();
   paint(el);
  };
  status.append(retry);
 }
}
export async function renderSources(doc){
 for(const el of doc.querySelectorAll('.source-pdf'))await paint(el,true);
}
export function watchSources(){
 const queue=[];
 let running=0;
 function drain(){
  while(running<3&&queue.length){
   const node=queue.shift();
   if(!node.isConnected)continue;
   running++;
   paint(node).finally(()=>{running--;drain();});
  }
 }
 const visible=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)if(isIntersecting){
   visible.unobserve(target);
   queue.push(target);
   drain();
  }
 });
 const observe=(element,added)=>{
  if(element.nodeType!==1)return;
  const update=node=>added?visible.observe(node):visible.unobserve(node);
  if(element.matches('.source-pdf,.source-scheme-page'))update(element);
  element.querySelectorAll('.source-pdf,.source-scheme-page').forEach(update);
 };
 new MutationObserver(records=>{
  for(const record of records){
   record.removedNodes.forEach(node=>observe(node,false));
   record.addedNodes.forEach(node=>observe(node,true));
  }
 }).observe(document.documentElement,{childList:true,subtree:true});
}
