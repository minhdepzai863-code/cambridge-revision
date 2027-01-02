import {additionalQuestions,bioDemand} from './supplement.mjs';
import {SUBJECTS,SERIES,COMPONENTS,paperCode,localDate,weightedTotal} from './domain.mjs';
import {TOPICS,topicsFor} from './syllabus.mjs';

const archive='https://pastpapers.papacambridge.com/directories/CAIE/CAIE-pastpapers/upload/';
const official='https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-international-as-and-a-level-';
const slugs={'9709':'mathematics','9702':'physics','9618':'computer-science','9231':'mathematics-further','9701':'chemistry','9700':'biology'};
export const officialPapers=subject=>official+slugs[subject]+'-'+subject+'/past-papers/';
import {paperIndex} from './paper-index.mjs';
import {mcqDemand} from './mcq-demand.mjs';
import {questionIndex} from './question-index.mjs';
import {importedPapers} from './question-imports.mjs';
import {questionAnalysis} from './question-analysis.mjs';
function componentInfo(subject,year,part){
 if(subject==='9709'&&year<2020){
  const legacy={4:['Mechanics 1',50,75,'AS/A2'],5:['Mechanics 2',50,75,'A2'],6:['Probability & Statistics 1',50,75,'AS/A2'],7:['Probability & Statistics 2',50,75,'A2']};
  if(legacy[part])return legacy[part];
 }
 return COMPONENTS[subject][part];
}
export const paperCatalogue=paperIndex.flatMap(([subject,year,series,components])=>components.split(' ').map(paper=>{
 const id=subject+'_'+series+String(year).slice(-2)+'_',info=componentInfo(subject,year,paper[0]);
 return {subject,paper,series,year,level:info[3],label:info[0],max:year<2016&&['9700','9701','9702'].includes(subject)&&paper[0]==='4'?'—':info[1],
  canLog:paper.length===2&&!(subject==='9709'&&year<2020&&Number(paper[0])>=5)&&!(year<2016&&paper[0]==='4'),
  questionUrl:archive+id+'qp_'+paper+'.pdf',schemeUrl:archive+id+'ms_'+paper+'.pdf'};
}));
const physicsPaper=paperCatalogue.find(paper=>paper.subject==='9702'&&paper.paper==='12'&&paper.year===2024&&paper.series==='s');
// May/June 2024 9702/12. Each entry points to the original question and the published key.
const physicsTopics=[
 '1.4','1.3','2.1','2.1','2.1','2.1','3.3','3.3','3.3','3.3',
 '4.2','4.1','4.3','5.3','5.1','5.2','5.2','6.2','6.1','6.2',
 '7.3','8.2','8.1','7.5','8.1','8.4','8.1','8.3','9.2','10.1',
 '9.3','9.1','9.1','10.2','10.1','10.1','11.1','11.2','11.1','11.1'
];
const physicsPages=[3,3,3,3,4,4,5,5,5,6,6,7,7,7,8,8,8,9,9,10,10,11,11,12,12,12,12,13,13,13,14,14,14,14,15,15,15,16,16,16];
const physicsKey=['CDADBB','CACABC','DCDABC','CDCDBB','CADDAC','DCBADA','BDCC'].join('');
const physicsQuestions=physicsTopics.map((topic,index)=>({
 id:'9702-s24-12-q'+(index+1),kind:'question',subject:'9702',level:'AS',source:'cambridge',
 reference:paperCode(physicsPaper)+' Q'+(index+1),title:'Question '+(index+1),topic:'9702:'+topic,max:1,
 prompt:'Open the question paper at page '+physicsPages[index]+' and work through question '+(index+1)+'.',
 questionUrl:physicsPaper.questionUrl+'#page='+physicsPages[index],
 schemeUrl:physicsPaper.schemeUrl+'#page='+(index<28?2:3),correctOption:physicsKey[index],paper:paperCode(physicsPaper)
}));

// Written questions are linked to the relevant pages of both original documents.
const writtenQuestions=[
 ['9709','11','1','1.1','Completing the square and solving a quartic',5,2,6],
 ['9709','11','2','1.2','Transformations of a sine graph',5,3,7],
 ['9709','11','3','1.6','Binomial coefficients',5,4,7],
 ['9709','11','4','1.7','Estimating a gradient from a table',3,5,8],
 ['9709','11','5','1.5','Trigonometric identity and equation',6,6,9],
 ['9709','11','6','1.2','Inverse function and its graph',8,7,9],
 ['9618','12','1','3.2','Logic gates and circuit design',6,2,3],
 ['9618','12','4','8.1','Relational database design',11,7,7],
 ['9618','12','6','5.1','Operating system management',4,13,9],
 ['9618','12','7','1.1','Binary and hexadecimal representation',6,14,10],
].map(([subject,component,number,topic,title,max,qp,ms])=>{
 const paper=paperCatalogue.find(p=>p.subject===subject&&p.paper===component&&p.year===2024&&p.series==='s');
 return {id:subject+'-s24-'+component+'-q'+number,kind:'question',subject,level:'AS',source:'cambridge',
  reference:paperCode(paper)+' Q'+number,title,topic:subject+':'+topic,max,
  prompt:'Use the linked question paper to complete question '+number+'.',
  answer:'Check your working against the published mark scheme.',
  questionUrl:paper.questionUrl+'#page='+qp,schemeUrl:paper.schemeUrl+'#page='+ms};
});
const curated=new Map([...physicsQuestions,...writtenQuestions].map(q=>[q.id,q]));
const indexed=[];
const questionCounts=new Map();
for(const item of paperCatalogue){
 const {subject,series,year,paper,level}=item;
 const session=series+String(year).slice(-2), ref=paperCode(item);
 const key=subject+'_'+session+'_'+paper;
 const data=questionIndex[key]||additionalQuestions[key];
 if(!data){
  const imported=importedPapers[key];
  if(imported)imported.questions.forEach((q,i)=>{
   const n=i+1,id=[subject,session,paper,'q'+n].join('-');
   const topic=q.topic?subject+':'+q.topic:'';
   indexed.push({...q,id,subject,level,kind:'question',source:'cambridge',reference:ref+' Q'+n,title:'Question '+n,topic,suggested:Boolean(topic),paper:ref,prompt:'Complete question '+n+' on page '+q.page+' of the original paper.',answer:q.correctOption?undefined:'Check question '+n+' against the published mark scheme.',questionUrl:item.questionUrl+'#page='+q.page,schemeUrl:item.schemeUrl+'#page='+q.schemePage});
  });
  continue;
 }
 data.split(';').forEach((line,i)=>{
  const [page,scheme,value,span,bottom,tag]=line.split(',');
  const n=i+1,id=[subject,session,paper,'q'+n].join('-');
  const isChoice=Boolean(Number(bottom));
  const details={page:Number(page),schemePage:Number(scheme),pages:isChoice?1:Number(span),
   autoCrop:isChoice&&subject==='9700'?n:null,crop:isChoice&&subject!=='9700'?[Number(span),Number(bottom)]:null,paper:ref};
  if(curated.has(id)){
   const q=curated.get(id);
   Object.assign(q,details,{max:isChoice?1:Number(value)});
   return;
  }
  indexed.push({...details,id,subject,level,kind:'question',source:'cambridge',reference:ref+' Q'+n,
   title:'Question '+n,topic:tag?subject+':'+tag:'',suggested:Boolean(tag),max:isChoice?1:Number(value),
   prompt:'Complete question '+n+' on page '+page+' of the original paper.',
   answer:isChoice?undefined:'Check question '+n+' against the published mark scheme.',
   correctOption:isChoice?value:undefined,questionUrl:item.questionUrl+'#page='+page,
   schemeUrl:item.schemeUrl+(scheme==='1'?'':'#page='+scheme)});
 });
}
export const catalogQuestions=[...curated.values(),...indexed];
export const difficultyNames=['','Easy','Moderate','Standard','Challenging','Very challenging'];
export function difficultyText(q){
 return difficultyNames[q.difficulty]?q.difficulty+'/5 · '+difficultyNames[q.difficulty]:'Unrated';
}
export function difficultyBadge(q){
 const tone=['','easy','easy','medium','hard','hard'][q.difficulty];
 const title=q.difficultyBasis?' title="'+q.difficultyBasis+'"':'';
 return tone?'<span class="difficulty-band '+tone+'"'+title+'>'+difficultyText(q)+'</span>':'Unrated';
}
// Rank against the same syllabus and component, across variants and sessions.
// Use the middle rank of a tie so identical inputs always get the same band.
function rateCatalogue(){
 const groups=new Map();
 for(const q of catalogQuestions){
  const [subject,session,part,number]=q.id.split('-');
  const cohort=subject+'-'+part[0];
  const analysis=questionAnalysis[q.id];
  if(analysis?.[1]&&!q.topic){q.topic=analysis[1];q.suggested=true;q.topicFromAnalysis=true;}
  q.difficultyBasis=analysis?'Estimated from question text, marks and reasoning demands':q.correctOption?'Estimated from existing MCQ workload metadata':'Estimated from marks and page count';
  const score=q.correctOption?(q.demand??(subject==='9700'?bioDemand:mcqDemand)[[subject,session,part].join('_')][Number(number.slice(1))-1]):
   Number(q.max)+Math.min(4,q.pages-1)*0.5;
  const adjusted=score+(analysis?.[0]||0);
  if(!groups.has(cohort))groups.set(cohort,[]);
  groups.get(cohort).push({q,score:adjusted});
 }
 for(const items of groups.values()){
  items.sort((a,b)=>a.score-b.score);
  for(let i=0;i<items.length;){
   let j=i+1;
   while(j<items.length&&items[j].score===items[i].score)j++;
   const band=1+Math.floor(5*(i+j)/(2*items.length));
   while(i<j)items[i++].q.difficulty=band;
  }
 }
}
rateCatalogue();
for(const q of catalogQuestions){
 const code=q.reference.split(' Q')[0];
 questionCounts.set(code,(questionCounts.get(code)||0)+1);
}

export function topicQuestionIds(questions,mistakes,topic,today=localDate()){
 const due=new Set(mistakes.filter(m=>!m.corrected&&(!m.retryDate||m.retryDate<=today)).map(m=>m.questionId));
 return questions.filter(q=>q.topic===topic).sort((a,b)=>Number(due.has(b.id))-Number(due.has(a.id))).slice(0,5).map(q=>q.id);
}

export function gradeTarget(subject,parts,boundary){
 const maximum=weightedTotal(subject,parts.map(p=>({component:p.component,marks:p.max})));
 const secured=weightedTotal(subject,parts.filter(p=>p.type==='actual'));
 const remaining=weightedTotal(subject,parts.filter(p=>p.type!=='actual').map(p=>({component:p.component,marks:p.max})));
 const required=Math.max(0,boundary-secured);
 return {maximum,secured,remaining,required,reachable:required<=remaining,percentage:remaining?100*required/remaining:null};
}

export function monthDays(month){
 const [year,number]=month.split('-').map(Number);
 const first=new Date(year,number-1,1,12);
 first.setDate(first.getDate()-(first.getDay()+6)%7);
 return Array.from({length:42},(_,index)=>{
  const day=new Date(first);
  day.setDate(first.getDate()+index);
  return {date:localDate(day),number:day.getDate(),current:day.getMonth()===number-1};
 });
}
export function shiftMonth(month,amount){
 const [year,number]=month.split('-').map(Number);
 return localDate(new Date(year,number-1+amount,1,12)).slice(0,7);
}
export function syllabusSchedule(subject,level,start,finish,progress,components=[]){
 const topics=topicsFor(subject,level).filter(topic=>!topic.supplementary&&(!components.length||topic.components.some(p=>components.includes(p))));
 return distributeTopics(topics,start,finish,progress);
}
export function distributeTopics(topics,start,finish,progress){
 const cursor=new Date(start+'T12:00:00');
 const last=new Date(finish+'T12:00:00');
 const days=[];
 while(cursor<=last){
  days.push(localDate(cursor));
  cursor.setDate(cursor.getDate()+1);
 }
 const completed=new Set(progress.filter(p=>p.status==='Complete').map(p=>p.topicId));
 const pending=topics.filter(t=>!completed.has(t.id));
 const milestones=pending.map((topic,index)=>({topic,date:days[Math.floor(index*days.length/pending.length)]}));
 return {total:topics.length,complete:topics.length-pending.length,milestones,days:days.length};
}

export function resourceLinks(q){
 const url=value=>{try{const parsed=new URL(value);return parsed.protocol==='https:'?parsed.href:null;}catch{return null;}};
 return [['Question paper',url(q.questionUrl)],['Mark scheme',url(q.schemeUrl)]].filter(([,href])=>href);
}

export function catalogueView(c){
 const {state,esc,input,select,button,all,pct}=c;
 const filters=state.catalogue||{};
 const compact=globalThis.matchMedia?.('(max-width: 760px)').matches;
 const enrolled=new Set(c.activeSubjects());
 const subjects=Object.keys(SUBJECTS).sort((a,b)=>Number(enrolled.has(b))-Number(enrolled.has(a)));
 const attempts=new Map();
 for(const attempt of all('attempt')){
  const code=paperCode(attempt);
  if(!attempts.has(code))attempts.set(code,[]);
  attempts.get(code).push(attempt);
 }
 const term=(filters.search||'').trim().toLowerCase().replace(/\.pdf$/,'');
 const quick=term.replace(/[\s/_-]/g,'').match(/^(\d{4})(\d{2})(fm|mj|on|m|s|w)(?:20)?(\d{2})$/);
 const season={fm:'f/m',mj:'m/j',on:'o/n',m:'f/m',s:'m/j',w:'o/n'};
 const search=quick?[quick[1],quick[2],season[quick[3]],quick[4]].join('/'):term;
 const papers=paperCatalogue.filter(p=>{
  const code=paperCode(p);
  return (!filters.subject||p.subject===filters.subject)&&(!filters.year||String(p.year)===filters.year)&&
   (!filters.series||p.series===filters.series)&&(!filters.part||p.paper[0]===filters.part)&&
   (!filters.variant||p.paper[1]===filters.variant)&&(!filters.stage||p.level===filters.stage||p.level==='AS/A2')&&
   (!filters.indexed||questionCounts.has(code))&&(!filters.attempted||attempts.has(code))&&
   (!search||[code,p.questionUrl.split("/").pop(),p.schemeUrl.split("/").pop(),p.label,SUBJECTS[p.subject].name,SERIES[p.series],p.year].join(' ').toLowerCase().includes(search));
 }).sort((a,b)=>(filters.sort==='oldest'?1:-1)*(a.year-b.year||a.series.localeCompare(b.series))||subjects.indexOf(a.subject)-subjects.indexOf(b.subject)||a.paper.localeCompare(b.paper));
 const size=compact?8:15, pageCount=Math.max(1,Math.ceil(papers.length/size)),page=Math.min(state.cataloguePage||1,pageCount);
 const options=(label,items)=>[['',label],...items];
 const choices=field=>[...new Set(paperCatalogue.map(field).filter(Boolean))].sort();
 return '<section class="panel resource-panel paper-shelf"><div class="section-heading"><h2>Find a paper</h2><small>'+paperCatalogue.length.toLocaleString('en-US')+' paired papers · '+catalogQuestions.length.toLocaleString('en-US')+' indexed questions</small></div><div class="subject-switch" role="group" aria-label="Browse by subject">'+
  [['','All subjects'],...subjects.map(s=>[s,SUBJECTS[s].name])].map(([s,name])=>button(esc(name),'catalogue-filter','quiet','data-field="subject" data-value="'+s+'" aria-pressed="'+((filters.subject||'')===s)+'"')).join('')+'</div>'+
  (compact?'<details class="filter-fold" '+(Object.keys(filters).some(k=>k!=='subject'&&filters[k]&&filters[k]!=='newest')?'open':'')+'><summary>Search and filter papers</summary>':'')+'<form id="catalogue-filters" class="resource-filters">'+
  '<small class="cr-course">Cambridge International · AS &amp; A Level</small>'+
  input('Search papers','search',filters.search,'search','placeholder="9702 23 ON 22 or file"')+
  '<input type="hidden" name="subject" value="'+esc(filters.subject||'')+'">'+
  select('Year','year',options('All years',choices(p=>String(p.year)).reverse()),filters.year)+
  select('Session','series',options('All sessions',Object.entries(SERIES)),filters.series)+
  select('Paper','part',options('All papers',choices(p=>p.paper[0]).map(n=>[n,'Paper '+n])),filters.part)+
  '<details class="refine" '+(filters.variant||filters.stage||filters.attempted||filters.sort==='oldest'?'open':'')+'><summary>More filters</summary><div class="resource-filters">'+
  select('Stage','stage',options('AS + A2',['AS','A2']),filters.stage)+
  select('Variant','variant',options('All variants',choices(p=>p.paper[1]).map(n=>[n,'Variant '+n])),filters.variant)+
  select('Sort by','sort',[['newest','Newest paper first'],['oldest','Oldest paper first']],filters.sort)+
  '<label class="checkbox"><input type="checkbox" name="attempted" '+(filters.attempted?'checked':'')+'> Attempted only</label></div></details>'+
  '<label class="checkbox"><input type="checkbox" name="indexed" '+(filters.indexed?'checked':'')+'> With practice questions</label>'+
  '<button class="btn primary">Filter papers</button>'+button('Clear filters','catalogue-reset','quiet')+'</form>'+(compact?'</details>':'')+
  '<div class="section-heading paper-results" tabindex="-1"><p>'+(papers.length?'Showing '+((page-1)*size+1)+'–'+Math.min(page*size,papers.length)+' of '+papers.length+' papers':'No papers match these filters.')+'</p>'+
  '<div class="button-row">'+button('Previous','catalogue-page','quiet','data-step="-1" '+(page<=1?'disabled':''))+
  button('Next','catalogue-page','quiet','data-step="1" '+(page>=pageCount?'disabled':''))+'</div></div>'+
  '<div class="table-wrap"><table><thead><tr><th>Paper &amp; session</th><th>Resources</th><th>History</th><th>Practice</th></tr></thead><tbody>'+
  papers.slice((page-1)*size,page*size).map(p=>{
   const code=paperCode(p),logged=attempts.get(code)||[],scores=logged.filter(a=>a.scope!=='partial'&&Number(a.max)>0).map(a=>100*a.marks/a.max);
   const links=resourceLinks(p).map(([label,href])=>'<a class="btn quiet" href="'+esc(href)+'" target="_blank" rel="noopener" aria-label="'+label+' '+code+'">'+label+'</a>').join(' ');
   return '<tr><td><strong>'+esc(SUBJECTS[p.subject].name+' · Paper '+p.paper[0]+' · Variant '+p.paper[1])+'</strong><small>'+esc(p.label)+'</small><strong class="paper-session">'+SERIES[p.series]+' '+p.year+'</strong><small>'+esc(code)+' · '+p.level+' · '+p.max+' marks</small></td>'+
    '<td><div class="catalogue-files">'+links+button('Read','read-paper','quiet','data-paper="'+esc(code)+'" aria-label="Read '+esc(code)+'"')+'</div></td>'+
    '<td>'+(logged.length?logged.length+(logged.length===1?' attempt':' attempts'):'Untried')+(scores.length?'<small>Best '+pct(Math.max(...scores))+'</small>':'')+'</td><td><div class="paper-actions">'+ (questionCounts.has(code)?button(questionCounts.get(code)+' questions','catalogue-questions','quiet','data-paper="'+esc(code)+'" data-syllabus="'+p.subject+'" aria-label="Questions for '+esc(code)+'"'):'')+(p.canLog?button('Log','catalogue-log','quiet','data-paper="'+esc(code)+'" aria-label="Log '+code+'"'):'')+'</div></td></tr>';
  }).join('')+'</tbody></table></div>'+(pageCount>1?'<div class="button-row catalogue-bottom">'+button('Previous page','catalogue-page','quiet','data-step="-1" '+(page<=1?'disabled':''))+'<span>'+page+' / '+pageCount+'</span>'+button('Next page','catalogue-page','quiet','data-step="1" '+(page>=pageCount?'disabled':''))+'</div>':'')+'</section>'+
  '<section class="panel resource-panel"><h2>Official Cambridge paper collections</h2><div class="button-row">'+subjects.map(code=>'<a class="btn quiet" href="'+officialPapers(code)+'" target="_blank" rel="noopener">'+esc(SUBJECTS[code].name)+'</a>').join('')+'</div></section>';
}

export const kindOfQuestion=q=>q.correctOption?'MCQ':'FRQ';
export function formatPicker(pool,current=''){
 const mcq=pool.filter(q=>q.correctOption).length,frq=pool.length-mcq;
 if(!pool.length)return '';
 if(!mcq||!frq)return '<small class="pw-single">'+(mcq?'MCQs · Multiple choice':'FRQs · Written responses')+'</small>';
 return '<div class="pw-types" role="group" aria-label="Question type">'+
 [['','All',pool.length],['MCQ','MCQs',mcq],['FRQ','FRQs',frq]].map(([value,label,n])=>
 `<label><input type="radio" name="format" value="${value}" ${value===current?'checked':''}><span>${label}<small>${n}</small></span></label>`).join('')+'</div>';
}
export function matchingBuilderQuestions(c,questions){
 const {state,topicName}=c,filter=state.builder||{};
 const search=(filter.search||'').trim().toLowerCase();
 const attempted=new Set((c.all?.('session')||[]).map(s=>s.questionId));
 return questions.filter(q=>(!filter.format||kindOfQuestion(q)===filter.format)&&(!filter.year||q.reference?.split('/')[4]?.split(' ')[0]===filter.year.slice(-2))&&
  (!filter.part||q.reference?.split('/')[1]?.startsWith(filter.part))&&
  (!filter.difficulty||String(q.difficulty)===filter.difficulty)&&
  (!filter.fresh||!attempted.has(q.id))&&(!filter.topics?.length||filter.topics.includes(q.topic))&&(!filter.subject||q.subject===filter.subject)&&
  (!search||[q.title,q.prompt,q.reference,topicName(q.topic)].join(' ').toLowerCase().includes(search)));
}

export function builderView(c,questions,draft){
 const {state,esc,input,select,button,heading,topicName}=c, filter=state.builder||{};
 const selected=draft.ids.map(id=>questions.find(q=>q.id===id)).filter(Boolean);
 const matches=matchingBuilderQuestions(c,questions);
 const size=12,start=Math.min(state.builderOffset||0,Math.floor(Math.max(0,matches.length-1)/size)*size);
 const counts=new Map();
 for(const q of questions)if(!filter.format||kindOfQuestion(q)===filter.format)counts.set(q.topic,(counts.get(q.topic)||0)+1);
 const topics=TOPICS.filter(t=>counts.has(t.id)&&(!filter.subject||t.subject===filter.subject));
 const choices=topics.map(t=>'<label><input type="checkbox" name="topics" value="'+esc(t.id)+'" '+(filter.topics?.includes(t.id)?'checked':'')+'>'+esc((filter.subject?'':SUBJECTS[t.subject].name+' / ')+t.title)+'<small>'+counts.get(t.id)+'</small></label>').join('');
 const rows=matches.slice(start,start+size).map(q=>{
  const included=draft.ids.includes(q.id);
  return '<li><div><strong>'+esc(/^Question \d+$/.test(q.title)?topicName(q.topic):q.title)+'</strong><small>'+kindOfQuestion(q)+' · '+esc(q.reference||SUBJECTS[q.subject].name)+' · '+q.max+(q.max===1?' mark':' marks')+' · '+difficultyBadge(q)+'</small></div>'+
   '<details class="builder-preview"><summary>Preview question</summary><p class="preserve">'+esc(q.prompt)+'</p>'+c.sourcePreview(q,false,esc)+'<details><summary>Show mark scheme</summary>'+(c.sourcePreview(q,true,esc)||'<p>'+esc(q.answer||q.correctOption||'See the source mark scheme.')+'</p>')+'</details><div class="button-row">'+resourceLinks(q).map(([label,href])=>'<a class="btn quiet" href="'+esc(href)+'" target="_blank" rel="noopener">'+label+'</a>').join('')+'</div></details>'+button(included?'Added':'Add question','builder-add','quiet','data-id="'+q.id+'" '+(included?'disabled':''))+'</li>';
 }).join('');
 const compact=globalThis.matchMedia?.('(max-width: 760px)').matches;
 return heading('Exam builder','Choose questions, arrange them in order and download a printable exam.')+
  '<div class="resource-split exam-layout"><section class="panel resource-panel"><div class="draft-jump"><h2>Choose questions</h2>'+button('Your paper ('+selected.length+') ↓','jump-draft','quiet')+'</div><form class="resource-filters" id="builder-filters">'+

  select('Subject','subject',[['','All subjects'],...Object.keys(SUBJECTS).map(code=>[code,SUBJECTS[code].name])],filter.subject)+formatPicker(questions.filter(q=>!filter.subject||filter.subject===q.subject),filter.format)+input('Search questions','search',filter.search,'search')+
  '<details class="chapter-bank"><summary>Chapters · <span>'+(filter.topics?.length?filter.topics.length+' selected':'All chapters')+'</span></summary><input type="search" aria-label="Search chapters" placeholder="Search chapters"><div>'+choices+'</div><p hidden>No matching chapters.</p></details>'+
  '<details class="builder-options" '+(!compact||filter.year||filter.part||filter.difficulty||filter.fresh?'open':'')+'><summary>Paper, year and difficulty</summary><div class="resource-filters">'+
  select('Year','year',[['','All years'],...Array.from(new Set(paperCatalogue.map(p=>String(p.year)))).sort().reverse()],filter.year)+
  select('Paper','part',[['','All papers'],...['1','2','3','4','5','6'].map(n=>[n,'Paper '+n])],filter.part)+
  select('Difficulty','difficulty',[['','All levels'],...difficultyNames.slice(1).map((name,i)=>[String(i+1),(i+1)+' · '+name])],filter.difficulty)+
  '<label class="checkbox"><input type="checkbox" name="fresh" '+(filter.fresh?'checked':'')+'> Unattempted only</label></div></details>'+
  '<button class="btn primary">Filter questions</button></form>'+
  '<div class="section-heading"><small role="status">'+(matches.length?start+1+'–'+Math.min(start+size,matches.length)+' of ':'')+matches.length+' results</small><div class="button-row">'+
  button('Previous','builder-page','quiet','data-offset="'+(start-size)+'" '+(!start?'disabled':''))+
  button('Next','builder-page','quiet','data-offset="'+(start+size)+'" '+(start+size>=matches.length?'disabled':''))+'</div></div><ul class="resource-list">'+rows+'</ul>'+(rows?'':'<p>No matching questions. Add questions to your bank or change the filters.</p>')+
  '</section><section class="panel resource-panel"><h2 id="draft-heading" tabindex="-1">Your paper</h2>'+(compact?'<details class="filter-fold"><summary>Draw a random set</summary>':'')+'<details class="refine"><summary>How difficulty is estimated</summary><p>1 is easiest and 5 is most demanding. We rank questions against other years and variants of the same subject and paper. Written estimates use marks and page count. Where local source text is available, the rating also accounts for command verbs, multi-step calculation, data interpretation, programming demands and multiple relevant topics. When source text is unavailable, the original marks, page count and MCQ demand estimates are retained. These are relative workload estimates, not official ratings or student success rates. Your own questions keep your ratings.</p></details><div class="draw-sizes" role="group" aria-label="Set question count">'+[10,15,25].map((count,i)=>button(['Quick','Standard','Long'][i]+'<small>'+count+' questions</small>','draw-size','quiet','data-count="'+count+'"')).join('')+'</div><form id="builder-draw" class="resource-filters">'+input('Number of questions','count',5,'number','min="1" max="100" required')+'<button class="btn" '+(matches.length?'':'disabled')+'>Draw from matching questions</button></form>'+(compact?'</details>':'')+

  (selected.length?'<p class="paper-total">'+selected.length+(selected.length===1?' question':' questions')+' · '+selected.reduce((n,q)=>n+Number(q.max),0)+' marks · ~'+Math.ceil(selected.reduce((n,q)=>n+(q.correctOption?1.875:1.5*q.max),0))+' min (estimate) · '+selected.filter(q=>q.correctOption).length+' MCQs · '+selected.filter(q=>!q.correctOption).length+' FRQs</p>':
   '<div class="draft-hint"><p>Choose a question on the left or draw a set to start your paper.</p></div>')+
  '<div class="draft-actions" '+(selected.length?'':'hidden')+'><form id="builder-save" class="resource-filters">'+input('Paper title','title',draft.title,'text','required maxlength="120"')+
  '<button class="btn" '+(selected.length?'':'disabled')+'>Save paper</button></form><div class="button-row">'+
  button('Download PDF','builder-pdf','primary',selected.length?'':'disabled')+button('Sit this paper','builder-sit','quiet',selected.length?'':'disabled')+
  '</div><p role="status" id="export-status" aria-live="polite"></p><ol class="resource-list">'+selected.map((q,index)=>
   '<li><div><strong>'+(/^Question \d+$/.test(q.title)?'Question '+(index+1):esc(q.title))+'</strong><small>'+kindOfQuestion(q)+' · '+esc(q.reference||topicName(q.topic))+' · '+difficultyBadge(q)+'</small></div><div class="button-row">'+
   button('↑','builder-move','quiet','data-id="'+q.id+'" data-step="-1" aria-label="Move question '+(index+1)+' up" '+(index?'':'disabled'))+
   button('↓','builder-move','quiet','data-id="'+q.id+'" data-step="1" aria-label="Move question '+(index+1)+' down" '+(index===selected.length-1?'disabled':''))+
   button('Remove','builder-remove','quiet','data-id="'+q.id+'" aria-label="Remove question '+(index+1)+'"')+'</div></li>').join('')+
  '</ol><div class="button-row">'+
  button('Print paper','builder-print','quiet',selected.length?'':'disabled')+button('Print mark scheme','builder-print-scheme','quiet',selected.length?'':'disabled')+button('New paper','builder-new','quiet')+
  '</div></div>'+(c.customPapers?.length?'<h3>Saved papers</h3>':'')+'<ul class="resource-list">'+(c.customPapers||[]).map(p=>
  '<li><div><strong>'+esc(p.title)+'</strong><small>'+p.ids.length+' questions</small></div>'+button('Open','builder-open','quiet','data-id="'+p.id+'"')+'</li>').join('')+'</ul></section></div>';
}

export function calendarView(c){
 const {state,heading,button,filters,scoped,all,events,planned,plans,esc,mins,date}=c;
 const today=localDate(),month=state.calendarMonth||today.slice(0,7),selected=state.calendarDate||today;
 const byDate=new Map();
 function add(day,label,record,minutes=0){
  const entries=byDate.get(day)||[];
  entries.push({label,record,minutes});byDate.set(day,entries);
 }
 for(const item of events)add(item.date,item.type,item.record,item.type==='Review'?0:Number(item.record.minutes)||0);
 for(const plan of planned){
  if(!plan.subject||state.subject==='all'||plan.subject===state.subject)add(plan.date,plan.done?'Completed plan':'Planned',plan);
 }
 for(const exam of scoped('exam'))add(localDate(new Date(exam.datetime)),'Exam',exam);
 for(const plan of plans){
  if(plan.finish<today)continue;
  for(const item of syllabusSchedule(plan.subject,plan.level,today,plan.finish,all('topic')).milestones)add(item.date,'Syllabus',item.topic);
 }
 const selectedEntries=byDate.get(selected)||[];
 const monthTotal=[...byDate].filter(([day])=>day.startsWith(month)).flatMap(([,entries])=>entries).reduce((sum,item)=>sum+item.minutes,0);
 const monthName=new Date(month+'-01T12:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'});
 return heading('Study calendar','See paper attempts, practice, reviews and upcoming plans in one place.','<div class="button-row">'+button('Today','calendar-today','quiet')+button('Plan a session','plan-session','primary')+'</div>')+filters()+
 '<div class="resource-split calendar-layout"><section class="panel resource-panel"><div class="section-heading"><div><h2>'+esc(monthName)+'</h2><p>'+mins(monthTotal)+' of recorded study</p></div>'+
 '<div class="button-row">'+button('‹','calendar-month','quiet','data-step="-1" aria-label="Previous month"')+
 button('›','calendar-month','quiet','data-step="1" aria-label="Next month"')+'</div></div>'+
 '<div class="student-calendar">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day=>'<span class="weekday">'+day+'</span>').join('')+
 monthDays(month).map(day=>{
  const entries=byDate.get(day.date)||[];
  return '<button type="button" data-action="calendar-day" data-date="'+day.date+'" aria-pressed="'+(day.date===selected)+'" aria-label="'+date(day.date)+
   ', '+entries.length+' entries" class="'+(day.current?'':'outside')+'"><span>'+day.number+'</span>'+(entries.length?'<small>'+entries.length+'</small>':'')+'</button>';
 }).join('')+'</div></section><section class="panel resource-panel"><h2>'+date(selected)+'</h2>'+
 (selectedEntries.length?'<ul class="resource-list">'+selectedEntries.map(({label,record,minutes})=>{
  const title=label==='Paper'?paperCode(record):label==='Exam'?SUBJECTS[record.subject].name+' · Paper '+record.paper:record.title||(label==='Review'?'Q'+record.question:'Focused study');
  const actions=label==='Paper'?button('Open','detail','quiet','data-id="'+record.id+'"'):label==='Exam'?button('Open','edit-exam','quiet','data-id="'+record.id+'"'):
   label==='Syllabus'?button('Practise','practise-topic','quiet','data-topic="'+record.id+'"'):'';
  return '<li><div><strong>'+esc(title)+'</strong><small>'+label+(minutes?' · '+mins(minutes):'')+'</small></div>'+actions+'</li>';
 }).join('')+'</ul>':'<p>Nothing planned or recorded for this day.</p>')+
 '</section></div>';
}
export function syllabusPlansView(c,plans){
 const {heading,button,filters,all,esc,date,topicName}=c;
 const today=localDate();
 return heading('Syllabus plans','Spread unfinished syllabus topics up to your finish date.',button('Add syllabus plan','syllabus-plan','primary'))+filters()+
 (plans.length?plans.map(plan=>{
  const schedule=syllabusSchedule(plan.subject,plan.level,today,plan.finish,all('topic'));
  return '<section class="panel resource-panel"><div class="section-heading"><div><h2>'+esc(SUBJECTS[plan.subject].name)+' · '+plan.level+'</h2>'+
  '<p>'+schedule.complete+' of '+schedule.total+' topics complete · finish '+date(plan.finish)+'</p></div><div class="button-row">'+
  button('Edit','syllabus-plan','quiet','data-id="'+plan.id+'"')+button('Remove','remove-syllabus-plan','quiet','data-id="'+plan.id+'"')+'</div></div>'+
  '<progress value="'+schedule.complete+'" max="'+Math.max(schedule.total,1)+'" aria-label="Syllabus completion"></progress>'+
  '<ul class="resource-list">'+schedule.milestones.map(({topic,date:day})=>'<li><div><strong>'+esc(topicName(topic.id))+'</strong><small>'+
  (day?date(day):'Finish date passed')+'</small></div><div class="button-row">'+button('Update progress','topic','quiet','data-topic="'+topic.id+'"')+
  button('Practise','practise-topic','quiet','data-topic="'+topic.id+'"')+'</div></li>').join('')+'</ul></section>';
 }).join(''):'<section class="panel resource-panel"><h2>Plan your syllabus finish date</h2><p>Choose a subject and stage to schedule its remaining topics.</p></section>');
}
