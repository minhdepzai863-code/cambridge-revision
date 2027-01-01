import test from 'node:test';
import assert from 'node:assert/strict';
import {a2Practice} from '../a2-practice.mjs';
import {catalogQuestions} from '../revision-tools.mjs';
import {TOPICS} from '../syllabus.mjs';
test('Paperward A2 exercises have unique IDs, valid keys and A2 syllabus codes',()=>{
 const ids=new Set(catalogQuestions.map(q=>q.id));
 assert.equal(new Set(a2Practice.map(q=>q.subject)).size,6);
 for(const q of a2Practice){
  assert.ok(!ids.has(q.id));ids.add(q.id);
  assert.ok(TOPICS.some(t=>t.id===q.topic&&t.subject===q.subject&&t.level==='A2'));
  assert.equal(q.source,'paperward');
  assert.equal(q.paper,undefined);
  assert.match(q.correctOption,/^[ABCD]$/);
  assert.ok(q.answer&&q.prompt.includes(q.correctOption+'. '));
 }
});
