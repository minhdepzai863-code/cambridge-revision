import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {paperCatalogue,catalogQuestions} from '../revision-tools.mjs';
import {TOPICS} from '../syllabus.mjs';
import {inScope} from './question-coverage.mjs';

const [output,...roots]=process.argv.slice(2);
if(!output||!roots.length)throw Error('Usage: node scripts/prepare-question-import.mjs manifest.json PDF_DIRECTORY [PDF_DIRECTORY...]');
const sources=new Map(),conflicts=new Set();
function visit(dir){
 for(const item of readdirSync(dir,{withFileTypes:true})){
  const path=join(dir,item.name);
  if(item.isDirectory())visit(path);
  else if(item.isFile()&&/^\d{4}_[msw]\d{2}_(qp|ms)_\d{1,2}\.pdf$/i.test(item.name)){
   const key=item.name.toLowerCase(),old=sources.get(key);
   if(old&&createHash('sha256').update(readFileSync(old)).digest('hex')!==createHash('sha256').update(readFileSync(path)).digest('hex'))conflicts.add(key);
   else sources.set(key,path);
  }
 }
}
for(const dir of roots)visit(resolve(dir));
const indexed=new Set(catalogQuestions.map(q=>q.questionUrl.split('#')[0])),rows=[],missing=[];
for(const p of paperCatalogue.filter(inScope)){
 if(indexed.has(p.questionUrl))continue;
 const q=p.questionUrl.split('/').at(-1),m=p.schemeUrl.split('/').at(-1);
 if(!sources.has(q)||!sources.has(m)||conflicts.has(q)||conflicts.has(m)){missing.push(q);continue;}
 rows.push({...p,qp:sources.get(q),ms:sources.get(m),topics:TOPICS.filter(t=>t.subject===p.subject&&(t.level===p.level||t.level==='AS/A2'||p.level==='AS/A2')&&(!t.components||t.components.includes(+p.paper[0]))&&(!t.component||t.component===+p.paper[0])).map(t=>t.id.split(':')[1])});
}
writeFileSync(output,JSON.stringify(rows,null,2));
console.log(rows.length+' missing papers have paired sources; '+missing.length+' still lack unambiguous sources; '+conflicts.size+' filename conflicts.');
