import {paperIndex} from '../paper-index.mjs';

const files=new Set();
for(const [subject,year,series,parts] of paperIndex){
 for(const part of parts.split(' ')){
  for(const role of ['qp','ms'])files.add(subject+'_'+series+String(year).slice(-2)+'_'+role+'_'+part+'.pdf');
 }
}
const archive='https://pastpapers.papacambridge.com/directories/CAIE/CAIE-pastpapers/upload/';
export default async function paper(req,res){
 if(req.method!=='GET')return res.status(405).end();
 const file=req.query.file;
 if(!files.has(file))return res.status(404).end();
 try{
  const response=await fetch(archive+file,{signal:AbortSignal.timeout(12000),redirect:'error'});
  if(!response.ok)throw Error('Archive unavailable');
  const chunks=[];
  let size=0;
  for await(const chunk of response.body){
   size+=chunk.length;
   if(size>4200000)return res.status(413).end();
   chunks.push(chunk);
  }
  const bytes=Buffer.concat(chunks);
  if(bytes.toString('ascii',0,5)!=='%PDF-')return res.status(502).end();
  res.setHeader('Content-Type','application/pdf');
  res.setHeader('Cache-Control','public, max-age=3600, s-maxage=86400');
  res.setHeader('Content-Disposition','inline; filename="'+file+'"');
  return res.status(200).end(bytes);
 }catch{return res.status(502).end();}
}
