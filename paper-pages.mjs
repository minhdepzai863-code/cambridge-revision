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
async function paint(el){
 if(!el.isConnected||el.dataset.started)return;
 el.dataset.started='true';
 const {file,page,count,crop,pageCrops}=el.dataset;
 const status=el.ownerDocument.createElement('small');
 el.append(status);
 status.textContent=' · Loading preview…';
 try{
  const doc=await getPaper(file);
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
  const retry=el.ownerDocument.createElement('button');
  retry.type='button';
  retry.className='btn quiet';
  retry.textContent='Retry preview';
  retry.onclick=()=>{
   el.querySelectorAll('canvas').forEach(node=>node.remove());
   delete el.dataset.started;
   status.remove();
   paint(el);
  };
  status.append(retry);
 }
}
export async function renderSources(doc){
 for(const el of doc.querySelectorAll('.source-pdf'))await paint(el);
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
  if(element.matches('.source-pdf'))update(element);
  element.querySelectorAll('.source-pdf').forEach(update);
 };
 new MutationObserver(records=>{
  for(const record of records){
   record.removedNodes.forEach(node=>observe(node,false));
   record.addedNodes.forEach(node=>observe(node,true));
  }
 }).observe(document.documentElement,{childList:true,subtree:true});
}
