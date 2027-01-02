import {readFileSync,readdirSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {catalogQuestions} from '../revision-tools.mjs';
const [output,...inputs]=process.argv.slice(2);
if(!output||!inputs.length)throw Error('Usage: node scripts/prepare-question-analysis.mjs outputs/manifest.json PDF_DIRECTORY [PDF_DIRECTORY...] [--sources=local-source-map.json]');
const sources=new Map(),conflicts=new Set();
function add(key,path){
 key=key.toLowerCase();
 if(!/^\d{4}_[msw]\d{2}_qp_\d{1,2}\.pdf$/.test(key)||!existsSync(path))return;
 const old=sources.get(key);
 if(old&&old!==path&&createHash('sha256').update(readFileSync(old)).digest('hex')!==createHash('sha256').update(readFileSync(path)).digest('hex'))conflicts.add(key);
 else sources.set(key,path);
}
function visit(dir){
 for(const item of readdirSync(dir,{withFileTypes:true})){
  const path=join(dir,item.name);
  if(item.isDirectory())visit(path);
  else if(item.isFile())add(item.name,path);
 }
}
for(const input of inputs){
 if(input.startsWith('--sources='))for(const [key,path] of Object.entries(JSON.parse(readFileSync(input.slice(10),'utf8').replace(/^\uFEFF/,''))))add(key,resolve(path));
 else visit(resolve(input));
}
const rows=[];
for(const q of catalogQuestions){
 const key=q.questionUrl?.split('#')[0].split('/').at(-1)?.toLowerCase();
 if(!q.page||!sources.has(key)||conflicts.has(key))continue;
 rows.push({id:q.id,path:sources.get(key),page:q.page,pages:q.pages,crop:q.crop,pageCrops:q.pageCrops,autoCrop:q.autoCrop});
}
writeFileSync(output,JSON.stringify(rows));
console.log(rows.length+' questions with unambiguous local source PDFs; '+conflicts.size+' filename conflicts excluded.');
