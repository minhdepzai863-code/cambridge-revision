import test from 'node:test';
import assert from 'node:assert/strict';
import {paperCatalogue,catalogQuestions,matchingBuilderQuestions} from '../revision-tools.mjs';
import {paperCode} from '../domain.mjs';
import {TOPICS} from '../syllabus.mjs';
import serve from '../api/paper.mjs';

test('catalogue pairs are unique and indexed questions reconcile to published totals',()=>{
 const papers=new Map(paperCatalogue.map(p=>[paperCode(p),p]));
 assert.equal(papers.size,paperCatalogue.length);
 assert.ok(papers.size>=2962);
 const topics=new Set(TOPICS.map(t=>t.id)),groups=new Map();
 for(const p of papers.values())assert.equal(p.questionUrl.replace('_qp_','_ms_'),p.schemeUrl);
 assert.equal(new Set(catalogQuestions.map(q=>q.id)).size,catalogQuestions.length);
 assert.ok(catalogQuestions.length>=8210);
 for(const q of catalogQuestions){
  const code=q.reference.split(' Q')[0],paper=papers.get(code);
  assert.equal(q.questionUrl.split('#')[0],paper.questionUrl);
  assert.equal(q.schemeUrl.split('#')[0],paper.schemeUrl);
  assert.ok(!q.topic||topics.has(q.topic));
  if(!groups.has(code))groups.set(code,[]);
  groups.get(code).push(q);
  if(q.crop){
   assert.ok(q.crop[0]>=0&&q.crop[1]<=1000&&q.crop[1]>q.crop[0]);
   assert.match(q.correctOption,/^[ABCD]$/);
  }
 }
 for(const [code,qs] of groups){
  assert.equal(qs.reduce((n,q)=>n+q.max,0),papers.get(code).max,code);
  assert.deepEqual(qs.map(q=>Number(q.reference.split(' Q')[1])).sort((a,b)=>a-b),qs.map((_,i)=>i+1),code);
  if(qs[0].correctOption)assert.equal(qs.length,40);
 }
});

test('builder combines year, component and unattempted filters',()=>{
 const c={state:{builder:{subject:'9702',year:'2026',part:'1',fresh:'on'}},all:()=>[{questionId:'9702-s26-13-q1'}]};
 const matches=matchingBuilderQuestions(c,catalogQuestions);
 assert.ok(matches.some(q=>q.id==='9702-s26-13-q2'));
 assert.ok(matches.every(q=>q.id!=='9702-s26-13-q1'&&/^9702-[smw]26-1/.test(q.id)));
});

test('PDF endpoint accepts only listed files and rejects archive HTML',async t=>{
 const res={status(value){this.code=value;return this;},end(value){this.body=value;},setHeader(){}};
 const get=file=>serve({method:'GET',query:{file}},res);
 const request=t.mock.method(globalThis,'fetch',async()=>new Response('error'));
 await get('../private.pdf');
 assert.equal(res.code,404);
 assert.equal(request.mock.callCount(),0);
 await get('9702_s26_qp_13.pdf');
 assert.equal(res.code,502);
 request.mock.mockImplementation(async()=>new Response('%PDF-1.5'));
 await get('9702_s26_ms_13.pdf');
 assert.equal(res.code,200);
 assert.equal(res.body.toString(),'%PDF-1.5');
});

test('every catalogue item has a difficulty band and random draws use the filtered pool',()=>{
 const bands=new Set(catalogQuestions.map(q=>q.difficulty));
 assert.deepEqual([...bands].sort(),[1,2,3,4,5]);
 for(const level of bands){
  const items=matchingBuilderQuestions({state:{builder:{difficulty:String(level)}}},catalogQuestions);
  assert.ok(items.length>0&&items.every(q=>q.difficulty===level));
 }
});
