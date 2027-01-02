import {SUBJECTS} from '../domain.mjs';
import {TOPICS} from '../syllabus.mjs';
import {catalogQuestions,paperCatalogue} from '../revision-tools.mjs';
import {importedPapers} from '../question-imports.mjs';
import {pathToFileURL} from 'node:url';

export const inScope=p=>!['9700','9701','9702'].includes(p.subject)||'124'.includes(p.paper[0]);
const paperKey=p=>p.questionUrl.split('#')[0];
const importKey=p=>p.subject+'_'+p.series+String(p.year).slice(-2)+'_'+p.paper;
export function auditCoverage(papers=paperCatalogue,questions=catalogQuestions,imports=importedPapers){
 const errors=[],seenIds=new Set(),seenReferences=new Set(),groups=new Map(),topics=new Map(TOPICS.map(t=>[t.id,t]));
 const known=new Map(papers.map(p=>[paperKey(p),p]));
 if(known.size!==papers.length)errors.push('Duplicate paper catalogue entries');
 for(const q of questions){
  if(seenIds.has(q.id))errors.push('Duplicate ID '+q.id);
  seenIds.add(q.id);
  if(seenReferences.has(q.reference))errors.push('Duplicate reference '+q.reference);
  seenReferences.add(q.reference);
  const key=paperKey(q),p=known.get(key);
  if(!p){errors.push('Unknown source '+q.id);continue;}
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(q);
  if(q.schemeUrl.split('#')[0]!==p.schemeUrl||q.subject!==p.subject||q.level!==p.level)errors.push('Source or stage mismatch '+q.id);
  if(q.topic&&!topics.has(q.topic))errors.push('Unknown topic '+q.id);
  if(q.topic&&topics.has(q.topic)){const t=topics.get(q.topic);if(t.subject!==q.subject||q.level!=='AS/A2'&&t.level!=='AS/A2'&&q.level!==t.level)errors.push('Topic/stage mismatch '+q.id);}
  if(!Number.isInteger(q.difficulty)||q.difficulty<1||q.difficulty>5)errors.push('Missing difficulty '+q.id);
 }
 const results=[];
 for(const p of papers.filter(inScope)){
  const qs=groups.get(paperKey(p))||[],evidence=imports[importKey(p)];
  let status='missing';
  if(qs.length){
   const numbers=qs.map(q=>Number(q.reference.split(' Q').at(-1))).sort((a,b)=>a-b);
   const mcq=['9700','9701','9702'].includes(p.subject)&&p.paper[0]==='1';
   const valid=numbers.every((number,i)=>number===i+1)&&qs.reduce((n,q)=>n+q.max,0)===p.max&&(!mcq||qs.length===40&&qs.every(q=>/^[ABCD]$/.test(q.correctOption)));
   status=valid?'indexed':'invalid';
   if(!valid)errors.push('Incomplete question numbers or marks '+importKey(p));
  }
  if(evidence){
   if(!/^[a-f0-9]{64}$/.test(evidence.questionSha256)||!/^[a-f0-9]{64}$/.test(evidence.schemeSha256)||evidence.questions.length!==qs.length)errors.push('Invalid import evidence '+importKey(p));
   for(const q of qs){
    if(q.page<1||q.page+q.pages-1>evidence.questionPages||q.schemePage<1||q.schemePage>evidence.schemePages)errors.push('Out-of-range original page '+q.id);
    if(q.pageCrops&&(q.pageCrops.length!==q.pages||q.pageCrops.some(([a,b])=>a<0||b>1000||a>=b)))errors.push('Invalid question crop '+q.id);
   }
  }
  results.push({subject:p.subject,year:p.year,series:p.series,paper:p.paper,status,questions:qs.length,unassigned:qs.filter(q=>!q.topic).length,verifiedImport:Boolean(evidence),textAnalyzed:qs.filter(q=>q.difficultyBasis?.startsWith('Estimated from question text')).length,topicSuggested:qs.filter(q=>q.topicFromAnalysis).length,questionUrl:p.questionUrl,schemeUrl:p.schemeUrl});
 }
 return {errors,papers:results,subjects:Object.keys(SUBJECTS).sort().map(subject=>{
  const ps=results.filter(p=>p.subject===subject);
  return {subject,total:ps.length,indexed:ps.filter(p=>p.status==='indexed').length,missing:ps.filter(p=>p.status==='missing').length,invalid:ps.filter(p=>p.status==='invalid').length,questions:ps.reduce((n,p)=>n+p.questions,0),unassigned:ps.reduce((n,p)=>n+p.unassigned,0),sourceChecked:ps.filter(p=>p.verifiedImport).length,textAnalyzed:ps.reduce((n,p)=>n+p.textAnalyzed,0),topicSuggested:ps.reduce((n,p)=>n+p.topicSuggested,0)};
 })};
}
function report(a){
 const rows=[...a.subjects,{subject:'Total',...Object.fromEntries(['total','indexed','missing','invalid','questions','unassigned','sourceChecked'].map(k=>[k,a.subjects.reduce((n,s)=>n+s[k],0)]))}];
 console.log('# Individual-question coverage\n');
 console.log('Scope: all catalogue components for Mathematics, Further Mathematics and Computer Science. Papers 1, 2 and 4 for Physics, Chemistry and Biology. Practical science Papers 3 and 5 remain available as original papers.\n');
 console.log('| Subject | Catalogue | Indexed | Missing | Invalid | Questions | Untagged | New source-checked imports |\n| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
 for(const s of rows)console.log('| '+[SUBJECTS[s.subject]?.name||s.subject,s.total,s.indexed,s.missing,s.invalid,s.questions,s.unassigned,s.sourceChecked].join(' | ')+' |');
 console.log('\nIndexed means sequential question numbers and total marks reconcile with catalogue metadata; science MCQs need all 40 keys. New source-checked imports also carry SHA-256 fingerprints and checked page ranges from the local paired originals. Existing metadata is not independently re-certified by this audit. Topic suggestions require review. Difficulty is an estimated workload ranking, not an official grade.\n');
 console.log('Run node scripts/question-coverage.mjs --json for the full paper-by-paper missing list, or --strict to fail when any in-scope paper is missing or invalid. Use --missing for a CSV of paper pairs still needing sources, and --strict-topics to fail while syllabus tags remain absent. No actual question text or local paths are included.\n');
 console.log('Source-text difficulty estimates: '+a.subjects.reduce((n,s)=>n+s.textAnalyzed,0)+'; additional suggested topics: '+a.subjects.reduce((n,s)=>n+s.topicSuggested,0)+'.');
 console.log('Integrity errors: '+a.errors.length);
 for(const error of a.errors)console.log('- '+error);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const a=auditCoverage();
 if(process.argv.includes('--json'))console.log(JSON.stringify(a,null,2));
 else if(process.argv.includes('--missing')){
  console.log('subject,year,series,paper,status,question_url,scheme_url');
  for(const p of a.papers.filter(p=>p.status!=='indexed'))console.log([p.subject,p.year,p.series,p.paper,p.status,p.questionUrl,p.schemeUrl].join(','));
 }else report(a);
 if(a.errors.length||process.argv.includes('--strict')&&a.papers.some(p=>p.status!=='indexed')||process.argv.includes('--strict-topics')&&a.papers.some(p=>p.unassigned>0))process.exitCode=1;
}
