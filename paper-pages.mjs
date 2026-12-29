// Load only visible pages. Reuse the paper while stepping through consecutive questions.
const documents=new Map();
async function load(file){
 const pdf=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.296/build/pdf.min.mjs');
 pdf.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.296/build/pdf.worker.min.mjs';
 return pdf.getDocument({url:'/api/paper?file='+encodeURIComponent(file),isEvalSupported:false}).promise;
}
async function paint(el){
 if(!el.isConnected||el.dataset.started)return;
 el.dataset.started='true';
 const {file,page,count,crop}=el.dataset;
 const status=el.ownerDocument.createElement('small');
 el.append(status);
 status.textContent=' · Loading preview…';
 try{
  if(!documents.has(file)){
   if(documents.size>=3)documents.delete(documents.keys().next().value);
   documents.set(file,load(file));
  }
  const doc=await documents.get(file);
  for(let i=0;i<Number(count);i++){
   if(!el.isConnected)return;
   const pdfPage=await doc.getPage(Number(page)+i);
   const viewport=pdfPage.getViewport({scale:1.75});
   const [top,bottom]=crop?crop.split(',').map(Number):[0,1000];
   const canvas=el.ownerDocument.createElement('canvas');
   canvas.width=Math.ceil(viewport.width);
   canvas.height=Math.ceil(viewport.height*(bottom-top)/1000);
   canvas.style.cssText='width:100%;display:block;background:white;break-inside:avoid';
   canvas.setAttribute('role','img');
   canvas.setAttribute('aria-label',file+' · page '+(Number(page)+i));
   await pdfPage.render({canvas,viewport,transform:[1,0,0,1,0,-viewport.height*top/1000]}).promise;
   el.append(canvas);
  }
  status.remove();
 }catch{
  documents.delete(file);
  status.textContent=' · Preview unavailable. Use the PDF link above.';
 }
}
export async function renderSources(doc){
 for(const el of doc.querySelectorAll('.source-pdf'))await paint(el);
}
export function watchSources(){
 const visible=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)if(isIntersecting){
   visible.unobserve(target);
   paint(target);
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
