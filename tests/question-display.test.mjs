import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogQuestions} from '../revision-tools.mjs';
import {sourcePreview} from '../topical-view.mjs';

test('each indexed question has a standalone image, MCQ crop or distinct written page range',()=>{
 const pages=new Map();
 for(const q of catalogQuestions){
  const preview=sourcePreview(q,false,String);
  if(preview.includes('class="source-question"')) continue;
  assert.ok(preview.includes('class="source-pdf"'),q.id);
  assert.ok(Number.isInteger(q.page)&&q.page>0&&Number.isInteger(q.pages)&&q.pages>0,q.id);
  if(q.autoCrop){
   assert.match(q.correctOption,/^[ABCD]$/);
   assert.equal(q.autoCrop,Number(q.reference.split(' Q')[1]));
   assert.ok(preview.includes('data-number="'+q.autoCrop+'"'),q.id);
  }else if(q.correctOption){
   const [top,bottom]=q.crop;
   assert.ok(top>=0 && bottom>top && bottom<=1000,q.id);
   assert.ok(preview.includes('data-crop="'+top+','+bottom+'"'),q.id);
  }else{
   for(let p=q.page;p<q.page+q.pages;p++){
    const key=q.paper+'#'+p;
    const [top,bottom]=q.pageCrops?.[p-q.page]||[0,1000];
    assert.ok(top>=0&&bottom<=1000&&bottom>top,q.id);
    if(q.pageCrops)assert.ok(preview.includes('data-page-crops=')&&q.pageCrops.length===q.pages,q.id);
    const previous=pages.get(key)||[];
    assert.ok(previous.every(([a,b])=>bottom<=a||top>=b),q.id+' overlaps '+key);
    pages.set(key,[...previous,[top,bottom]]);
   }
  }
 }
});

import {questionBounds} from '../paper-pages.mjs';
test('Biology crops ignore answer numbers outside the left margin',async()=>{
 const doc={getPage:async()=>({
  getViewport:()=>({width:600,height:800,convertToViewportPoint:(x,y)=>[x,y]}),
  getTextContent:async()=>({items:[[1,52,80],[2,130,145],[2,52,400]].map(([n,x,y])=>({str:String(n),height:10,transform:[1,0,0,1,x,y]}))})
 })};
 assert.deepEqual(await questionBounds(doc,2,1),[82,482]);
 assert.deepEqual(await questionBounds(doc,2,3),[0,1000]);
});
