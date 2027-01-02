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
import {schemePageRange} from '../paper-pages.mjs';
const schemeDoc=(count,markers={})=>({numPages:count,getPage:async page=>({
 getViewport:()=>({width:800,height:600,convertToViewportPoint:(x,y)=>[x,y]}),
 getTextContent:async()=>({items:(markers[page]||[]).map(([str,x,y])=>({str,transform:[1,0,0,1,x,y],height:10}))})
})});
test('long written solutions include every remaining page of the last question',async()=>{
 const q=catalogQuestions.find(q=>q.id==='9618-s21-41-q3');
 const preview=sourcePreview(q,true,String);
 assert.match(preview,/data-page="21"/);
 assert.match(preview,/data-scheme-question="3"/);
 assert.match(preview,/data-scheme-next="0"/);
 assert.match(preview,/Open full mark scheme/);
 assert.deepEqual(await schemePageRange(schemeDoc(30,{21:[['3(a)',100,100]]}),{start:21,question:3,next:0,nextPage:0}),{first:21,end:30,begin:0,bottom:1000,uncertain:false});
});
test('written scheme boundary includes the last subpart and stops before the next question',async()=>{
 const doc=schemeDoc(8,{3:[['1(a)',90,100]],5:[['1(c)',90,100],['2(a)',90,300]]});
 const result=await schemePageRange(doc,{start:3,question:1,next:2,nextPage:5});
 assert.equal(result.first,3);assert.equal(result.end,5);
 assert.ok(result.bottom>450&&result.bottom<500);assert.equal(result.uncertain,false);
});
test('shared-page and unknown mark scheme boundaries are resolved without truncation',async()=>{
 const doc=schemeDoc(6,{3:[['1(a)',90,105],['2(a)',90,300]],4:[['2(b)',90,120]],5:[['3(a)',90,200]]});
 const shared=await schemePageRange(doc,{start:3,question:2,next:3,nextPage:5});
 assert.equal(shared.first,3);assert.equal(shared.end,5);assert.ok(shared.begin>0&&shared.bottom<1000);
 const unknown=await schemePageRange(doc,{start:1,question:2,next:3,nextPage:1});
 assert.equal(unknown.first,3);assert.equal(unknown.end,5);
 const fallback=await schemePageRange(schemeDoc(6),{start:2,question:1,next:2,nextPage:4});
 assert.deepEqual(fallback,{first:2,end:6,begin:0,bottom:1000,uncertain:true});
});
