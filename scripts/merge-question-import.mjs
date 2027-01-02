import {readFileSync,writeFileSync} from 'node:fs';
import {catalogQuestions,paperCatalogue} from '../revision-tools.mjs';
import {importedPapers} from '../question-imports.mjs';
import {inScope} from './question-coverage.mjs';
import {TOPICS} from '../syllabus.mjs';
const files=process.argv.slice(2);
if(!files.length)throw Error('Usage: node scripts/merge-question-import.mjs candidates.json [...]');
const result={...importedPapers},indexed=new Set(catalogQuestions.map(q=>q.questionUrl.split('#')[0]));
const papers=new Map(paperCatalogue.filter(inScope).map(p=>[p.subject+'_'+p.series+String(p.year).slice(-2)+'_'+p.paper,p]));
let added=0;
for(const file of files){
 const candidates=JSON.parse(readFileSync(file,'utf8')).papers;
 for(const [key,p] of Object.entries(candidates)){
  const expected=papers.get(key);
  if(!expected||indexed.has(expected.questionUrl)||Object.hasOwn(result,key))throw Error('Unknown or previously indexed paper '+key);
  if(!/^[a-f0-9]{64}$/.test(p.questionSha256)||!/^[a-f0-9]{64}$/.test(p.schemeSha256)||!Array.isArray(p.questions)||!p.questions.length)throw Error('Missing source evidence '+key);
  const mc=['9700','9701','9702'].includes(expected.subject)&&expected.paper[0]==='1';
  const validBounds=a=>Array.isArray(a)&&a.length===2&&a.every(Number.isFinite)&&a[0]>=0&&a[1]<=1000&&a[0]<a[1];
  if(p.questions.reduce((n,q)=>n+q.max,0)!==expected.max||mc&&p.questions.length!==40)throw Error('Incomplete marks or missing questions '+key);
  for(const q of p.questions){
   if(!Number.isInteger(q.max)||q.max<1||!Number.isInteger(q.page)||!Number.isInteger(q.pages)||q.pages<1||q.page<1||q.page+q.pages-1>p.questionPages||!Number.isInteger(q.schemePage)||q.schemePage<1||q.schemePage>p.schemePages)throw Error('Invalid metadata '+key);
   if(mc?(!/^[ABCD]$/.test(q.correctOption)||q.max!==1||!Number.isFinite(q.demand)||!validBounds(q.crop)):(!Array.isArray(q.pageCrops)||q.pageCrops.length!==q.pages||!q.pageCrops.every(validBounds)))throw Error('Invalid crop or key '+key);
   if(q.topic&&!TOPICS.some(t=>t.id===expected.subject+':'+q.topic&&(t.level===expected.level||t.level==='AS/A2'||expected.level==='AS/A2')))throw Error('Invalid topic '+key);
  }
  result[key]=p;added++;
 }
}
writeFileSync(new URL('../question-imports.mjs',import.meta.url),'// Locally extracted metadata only. Source hashes record the paired PDFs checked by the importer.\nexport const importedPapers={\n'+Object.entries(result).map(([k,p])=>'  '+JSON.stringify(k)+':'+JSON.stringify(p)+',').join('\n')+'\n};\n');
console.log('Accepted '+added+' complete paper imports; rejected or missing papers remain excluded.');
