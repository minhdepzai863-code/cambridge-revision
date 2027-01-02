import assert from 'node:assert/strict';
import test from 'node:test';
import {subjectProgress,overviewView} from '../workspace-view.mjs';
import {workspaceShell} from '../workspace-ui.mjs';
import {topicsFor} from '../syllabus.mjs';
import {localDate} from '../domain.mjs';

const subjects=['9702','9709','9618'];
const topicRecords=[
 {topicId:'9702:1.1',status:'Complete'},
 {topicId:'9702:12.1',status:'Complete'},
 {topicId:'9702:1.2',status:'In progress'},
 {topicId:'9702:1.1',status:'Complete'},
 {topicId:'9700:1.1',status:'Complete'}
];
function createContext(overrides={}){
 const state={route:'overview',subject:'all',level:'all',tabs:[],menu:false};
 return {state,activeSubjects:()=>subjects,all:k=>k==='topic'?topicRecords:[],scoped:()=>[],schedule:[],localDate,
  esc:String,date:String,button:(label,a,cls='')=>'<button class="'+cls+'" data-action="'+a+'">'+label+'</button>',
  heading:title=>'<h1>'+title+'</h1>',filters:()=>'',icon:()=>'',subjectIcon:()=>'',link:(label,route,cls='')=>'<button class="'+cls+'" data-route="'+route+'">'+label+'</button>',
  pct:String,activity:[],next:{title:'Log a paper',copy:'Record marks',action:'log',label:'Log a paper'},...overrides};
}

test('syllabus progress uses unique Complete topics and real level totals, including zero progress',()=>{
 const c=createContext();
 const progress=subjectProgress(c);
 assert.deepEqual(progress.map(p=>p.s),subjects);
 assert.equal(progress[0].n,2);
 assert.equal(progress[0].total,topicsFor('9702').length);
 assert.equal(progress[1].n,0);
 c.state.level='AS';
 assert.equal(subjectProgress(c)[0].n,1);
 assert.equal(subjectProgress(c)[0].total,topicsFor('9702','AS').length);
 c.state.subject='9709';
 assert.deepEqual(subjectProgress(c).map(p=>p.s),['9709']);
 assert.deepEqual(subjectProgress(createContext({activeSubjects:()=>[]})),[]);
});

test('overview remains visible for a new workspace and uses actual syllabus status and calendar dates',()=>{
 const c=createContext({all:()=>[],localDate:()=> '2027-01-02',schedule:[{date:'2027-01-04'}]});
 const html=overviewView(c);
 assert.match(html,/Study overview/);
 assert.match(html,/Syllabus progress/);
 assert.equal((html.match(/--water-level:0%/g)||[]).length,3);
 assert.match(html,/January 2027/);
 assert.match(html,/data-date="2027-01-02" aria-current="date"/);
 assert.match(html,/data-date="2027-01-04" +class="has-plan /);
 assert.doesNotMatch(html,/The correction trail/);
 const empty=overviewView(createContext({all:()=>[],activeSubjects:()=>[]}));
 assert.match(empty,/Add a subject to see its syllabus/);
});

test('Study overview has a stable navigation item from home and practice',()=>{
 for(const route of ['home','papers','bank','overview']){
  const html=workspaceShell({state:{route,subject:'all',level:'all',tabs:[],menu:false},icon:()=>'',esc:String,button:()=>'',collapsed:new Set(),subjects:[],account:'Local',cloud:false,due:0,title:'Paperward',path:'/workspace',tabs:''},'');
  const nav=html.match(/<nav class="course-links-bar"[^>]*>(.*?)<\/nav>/s)?.[1];
  assert.ok(nav);
  assert.match(nav,/data-route="overview"/);
  if(route==='overview')assert.match(nav,/data-route="overview"\s+aria-current="page"/);
 }
});
