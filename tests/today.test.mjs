import test from 'node:test';
import assert from 'node:assert/strict';
import {todayView} from '../today-view.mjs';
const context=(overrides={})=>({
 state:{subject:'all',level:'all'},esc:v=>String(v??''),button:(label,action,cls,extra)=>`<button data-action="${action}" class="${cls}" ${extra||''}>${label}</button>`,link:(label,route)=>`<a data-route="${route}">${label}</a>`,
 localDate:()=> '2027-01-02',date:d=>d,activeSubjects:()=>['9702'],all:()=>[],scoped:()=>[],subjectName:()=> 'Physics 9702',topicLabel:m=>m.topic,
 topicIds:()=>new Set(['topic-1','topic-2']),full:()=>true,due:[],source:'',draft:null,question:null,upcoming:null,bookmarks:0,saved:[],icon:()=>'<svg/>',subjectIcon:()=>'<svg/>',...overrides
});
test('empty personal dashboard shows meaningful next actions rather than a task table',()=>{
 const html=todayView(context());
 assert.match(html,/You're all caught up/);
 assert.match(html,/No bookmarks yet/);
 assert.match(html,/href="\/workspace#calendar"/);
 assert.doesNotMatch(html,/<table|Ready to study|<th/);
});
test('revision tasks retain exact resume and correction IDs and order overdue work first',()=>{
 const html=todayView(context({
  due:[{id:'mistake-1',topic:'Kinematics',subject:'9702',retryDate:'2027-01-01',lost:2}],
  state:{subject:'all',level:'all',practice:{ids:['a','b'],index:0}},
  question:{subject:'9702',title:'Projectile motion'},draft:{subject:'9702',step:1},
  saved:[{id:'saved-1',recordId:'a',title:'Example paper',subject:'9702',kind:'question'}]
 }));
 assert.match(html,/Overdue correction/);
 assert.match(html,/data-action="retry"[^>]*data-id="mistake-1"/);
 assert.match(html,/href="\/workspace#practice"/);
 assert.match(html,/0 of 2 answered/);
 assert.match(html,/data-action="remove-bookmark"[^>]*data-id="saved-1"/);
 assert.ok(html.indexOf('Needs review')<html.indexOf('In progress'));
});
