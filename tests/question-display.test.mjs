import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogQuestions} from '../revision-tools.mjs';
import {sourcePreview} from '../topical-view.mjs';

test('each indexed question has a standalone image, MCQ crop or distinct written page range',()=>{
 const pages=new Set();
 for(const q of catalogQuestions){
  const preview=sourcePreview(q,false,String);
  if(preview.includes('class="source-question"')) continue;
  assert.ok(preview.includes('class="source-pdf"'),q.id);
  assert.ok(Number.isInteger(q.page)&&q.page>0&&Number.isInteger(q.pages)&&q.pages>0,q.id);
  if(q.correctOption){
   const [top,bottom]=q.crop;
   assert.ok(top>=0 && bottom>top && bottom<=1000,q.id);
   assert.ok(preview.includes('data-crop="'+top+','+bottom+'"'),q.id);
  }else{
   for(let p=q.page;p<q.page+q.pages;p++){
    const key=q.paper+'#'+p;
    assert.ok(!pages.has(key),q.id+' shares '+key);
    pages.add(key);
   }
  }
 }
});
