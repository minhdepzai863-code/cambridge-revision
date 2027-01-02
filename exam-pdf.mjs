import {questionBounds,getPaper,paperCanvas,pdfEngine} from './paper-pages.mjs';
import previews from './question-previews.mjs';
import csPreviews from './cs-question-previews.mjs';

// Encode one compressed image per A4 page. Only the current page needs a live canvas.
const W=1488,H=2105,left=92,right=W-left,end=H-104;
function pdfFile(pages){
 const parts=[],offsets=[0];
 let size=0;
 const put=value=>{
  const part=typeof value==='string'?new Blob([value]):value;
  parts.push(part);size+=part.size;
 };
 const object=(id,body)=>{offsets[id]=size;put(id+' 0 obj\n'+body+'\nendobj\n');};
 put('%PDF-1.4\n%âãÏÓ\n');
 object(1,'<< /Type /Catalog /Pages 2 0 R >>');
 object(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
 pages.forEach((jpeg,i)=>{
  const id=3+i*3;
  object(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Sheet '+(id+2)+' 0 R >> >> /Contents '+(id+1)+' 0 R >>');
  const stream='q 595.28 0 0 841.89 0 0 cm /Sheet Do Q\n';
  object(id+1,'<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');
  offsets[id+2]=size;
  put((id+2)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+W+' /Height '+H+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.size+' >>\nstream\n');
  put(jpeg);put('\nendstream\nendobj\n');
 });
 const xref=size;
 put('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
 for(const offset of offsets.slice(1))put(String(offset).padStart(10,'0')+' 00000 n \n');
 put('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 return new Blob(parts,{type:'application/pdf'});
}

async function image(src){
 const img=new Image();
 img.src=src;await img.decode();return img;
}
async function* originals(q,fileBlob){
 const stored=csPreviews[q.id]?.question||previews[q.id]?.slice(0,1);
 if(stored?.length){
  for(const src of stored)yield await image(src);
 }else if(q.page&&q.questionUrl){
  const file=q.questionUrl.split('#')[0].split('/').pop();
  const doc=await getPaper(file);
  for(let i=0;i<q.pages;i++){
   const [top,bottom]=q.autoCrop?await questionBounds(doc,q.page+i,q.autoCrop):q.pageCrops?.[i]||q.crop||[0,1000];
   yield await paperCanvas(doc,q.page+i,top,bottom,2.4);
  }
 }else{
  if(q.prompt)yield q.prompt;
  for(const file of q.files||[]){
   const blob=await fileBlob(file);
   if(file.type.startsWith('image/')){
    const src=URL.createObjectURL(blob);
    try{yield await image(src);}finally{URL.revokeObjectURL(src);}
   }else if(file.type==='application/pdf'||/\.pdf$/i.test(file.name)){
    const pdf=await pdfEngine();
    const doc=await pdf.getDocument({data:await blob.arrayBuffer(),isEvalSupported:false}).promise;
    try{
     for(let n=1;n<=doc.numPages;n++)yield await paperCanvas(doc,n,0,1000,2.4);
    }finally{await doc.destroy();}
   }else throw Error('Unsupported attachment');
  }
 }
}

// Trim only whitespace after the last visible MCQ ink. Leave written response areas intact.
function choiceHeight(source,width,height){
 const scan=document.createElement('canvas');
 scan.width=width;scan.height=height;
 const ctx=scan.getContext('2d');
 ctx.drawImage(source,0,0);
 const pixels=ctx.getImageData(0,0,width,height).data;
 for(let i=pixels.length-4;i>=0;i-=4){
  if(pixels[i+3]>30&&Math.min(pixels[i],pixels[i+1],pixels[i+2])<230){
   return Math.min(height,Math.floor(i/(4*width))+16);
  }
 }
 throw Error('Blank source image');
}

export async function examPDF(title,questions,fileBlob,onProgress=()=>{}){
 if(!questions.length||questions.some(q=>!q))throw Error('One or more questions are missing. Check your selection before exporting.');
 const canvas=document.createElement('canvas');
 canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d'),pages=[];
 const total=questions.reduce((sum,q)=>sum+Number(q.max),0);
 let y=0;
 function line(pos){
  ctx.fillStyle='#b8c4cb';ctx.fillRect(left,pos,right-left,2);
 }
 function text(value,x,pos,font,width,color='#162d40'){
  ctx.fillStyle=color;ctx.font=font;ctx.fillText(value,x,pos,width);
 }
 function begin(){
  ctx.fillStyle='white';ctx.fillRect(0,0,W,H);
  ctx.save();ctx.translate(left,48);ctx.fillStyle='#354f9d';ctx.fill(new Path2D('M4 31V2H20C33 2 33 22 20 22H13V15H18V18L25 12L18 6V9H10V25Z'));ctx.restore();
  text('paperward.',left+40,73,'bold 26px Arial',360);
  text(questions.length+(questions.length===1?' question':' questions')+'   /   '+total+(total===1?' mark':' marks'),right-310,73,'24px Arial',310);
  text(title||'Practice paper',left,140,'bold 46px Georgia',right-left);
  line(168);y=196;
  line(end+26);
  text('Paperward    /    Practice paper',left,H-34,'22px Arial',820);
  text('Page '+(pages.length+1),right-110,H-34,'22px Arial',110);
 }
 async function save(){
  const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.94));
  if(!jpeg)throw Error('Page encoding failed');
  pages.push(jpeg);
 }
 begin();
 for(const [index,q] of questions.entries()){
  onProgress(index+1,questions.length);
  let started=false;
  function heading(){
   text('Question '+(index+1)+(started?'   (continued)':''),left,y+30,'bold 30px Arial',365);
   text(q.reference||q.title,left+385,y+30,'24px Arial',620,'#42596c');
   text(q.max+(Number(q.max)===1?' mark':' marks'),right-130,y+30,'bold 25px Arial',130);
   y+=58;started=true;
  }
  try{
   for await(const content of originals(q,fileBlob)){
    if(typeof content==='string'){
     if(y+155>end){await save();begin();}
     heading();
     ctx.font='30px Arial';
     for(const paragraph of content.split('\n')){
      let row='';
      for(const ch of paragraph){
       if(ctx.measureText(row+ch).width>right-left){
        const cut=row.lastIndexOf(' ')+1||row.length;
        text(row.slice(0,cut),left,y+32,'30px Arial',right-left);
        y+=44;row=row.slice(cut);
        if(y+44>end){await save();begin();heading();}
       }
       row+=ch;
      }
      if(y+44>end){await save();begin();heading();}
      text(row,left,y+32,'30px Arial',right-left);y+=44;
     }
     continue;
    }
    const width=content.naturalWidth||content.width,fullHeight=content.naturalHeight||content.height;
    const height=q.correctOption&&q.source==='cambridge'?choiceHeight(content,width,fullHeight):fullHeight;
    if(!height||!width)throw Error('Empty question image');
    const scale=Math.min((right-left)/width,(end-196-58)/height);
    const h=Math.round(height*scale),w=Math.round(width*scale);
    if(y+h+(started?0:58)>end){await save();begin();heading();}
    else if(!started)heading();
    ctx.drawImage(content,0,0,width,height,(W-w)/2,y,w,h);
    y+=h+12;
   }
   if(!started)throw Error('No question content');
  }catch(err){
   throw Error('Could not include question '+(index+1)+' ('+(q.reference||q.title)+'). Check its source or attachment and retry. No partial PDF was saved.',{cause:err});
  }
  if(y+10<end)line(y+10);
  y+=42;
 }
 await save();
 return pdfFile(pages);
}
