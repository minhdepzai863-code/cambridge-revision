import {SUBJECTS,COMPONENTS,SERIES} from './domain.mjs';
import {TOPICS} from './syllabus.mjs';
import {kindOfQuestion,formatPicker,resourceLinks,difficultyNames,difficultyBadge,catalogQuestions} from './revision-tools.mjs';
import previews from './question-previews.mjs';
import csPreviews from './cs-question-previews.mjs';

const biology=['Cell structure','Biological molecules','Enzymes','Cell membranes and transport','The mitotic cell cycle','Nucleic acids and protein synthesis','Transport in plants','Transport in mammals','Gas exchange','Infectious diseases','Immunity','Energy and respiration','Photosynthesis','Homeostasis','Control and coordination','Inheritance','Selection and evolution','Classification, biodiversity and conservation','Genetic technology'];
const physics=['Physical quantities and units','Kinematics','Dynamics','Forces, density and pressure','Work, energy and power','Deformation of solids','Waves','Superposition','Electricity','D.C. circuits','Particle physics'];
const physicsA2=['Motion in a circle','Gravitational fields','Temperature','Ideal gases','Thermodynamics','Oscillations','Electric fields','Capacitance','Magnetic fields','Alternating currents','Quantum physics','Nuclear physics','Medical physics','Astronomy and cosmology'];
const computing=['Information representation','Communication','Hardware','Processor fundamentals','System software','Security, privacy and data integrity','Ethics and ownership','Databases','Algorithm design','Data types and structures','Programming','Software development','Data representation','Communication and internet technologies','Hardware and virtual machines','System software','Security','Artificial intelligence','Computational thinking and problem-solving','Further programming'];
function details(q){
 const match=q.reference?.match(/^(\d+)\/(\d{1,2})\/(F\/M|M\/J|O\/N)\/(\d{2})\b/);
 return match?{paper:match[2][0],variant:match[2][1]||'',series:match[3],year:'20'+match[4]}:{};
}
const schemeNext=new Map(),schemeGroups=new Map();
for(const question of catalogQuestions){
 if(question.correctOption||!question.schemeUrl)continue;
 const key=question.schemeUrl.split('#')[0];
 if(!schemeGroups.has(key))schemeGroups.set(key,[]);
 schemeGroups.get(key).push(question);
}
const questionNumber=q=>Number(q.reference?.match(/ Q(\d+)$/)?.[1])||0;
for(const group of schemeGroups.values()){
 group.sort((a,b)=>questionNumber(a)-questionNumber(b));
 group.forEach((q,i)=>schemeNext.set(q.id,group[i+1]||null));
}
export function sourcePreview(q,answer,esc,topical=false){
 const pages=previews[q.id],cs=csPreviews[q.id];
 const selected=cs?(answer?cs.scheme:cs.question):pages?(answer?pages.slice(1):pages.slice(0,1)):[];
 if(answer&&!q.correctOption&&q.schemeUrl&&questionNumber(q)){
  const file=q.schemeUrl.split('#')[0].split('/').pop();
  if(/^\d{4}_[msw]\d{2}_ms_\d{1,2}\.pdf$/.test(file)){
   const next=schemeNext.get(q.id),n=questionNumber(q),last=schemeNext.has(q.id)&&next===null;
   const start=Number(q.schemePage)||1;
   const saved=selected.length?'<div class="scheme-fallback" hidden><p>Saved preview (may contain only part of the solution).</p>'+selected.map(src=>'<img class="source-question" src="'+src+'" alt="'+esc('Saved mark scheme for '+(q.reference||q.title))+'">').join('')+'</div>':'';
   return '<div class="source-pdf" data-file="'+esc(file)+'" data-page="'+start+'" data-scheme-question="'+n+'" data-scheme-next="'+(last?0:questionNumber(next||{})||n+1)+'" data-scheme-next-page="'+(Number(next?.schemePage)||0)+'" data-scheme-reference="'+esc(q.reference||q.title)+'"><a href="'+esc(q.schemeUrl)+'" target="_blank" rel="noopener">Open full mark scheme</a>'+saved+'</div>';
  }
 }
 if(!selected.length&&q.page){
  const url=answer?q.schemeUrl:q.questionUrl;
  const file=url?.split('#')[0].split('/').pop();
  const page=Number(answer?q.schemePage:q.page);
  if(answer&&q.correctOption)return '<p class="answer-block">Correct answer <strong>'+esc(q.correctOption)+'</strong></p>';
  if(answer&&page===1)return '<p>Open the full mark scheme and find '+esc(q.title)+'.</p>';
  if(/^\d{4}_[msw]\d{2}_(qp|ms)_\d{1,2}\.pdf$/.test(file)){
   const label=(answer?'Mark scheme starts on page ':'Original paper · page ')+page;
   const caption=topical&&!answer?'':'<a href="'+esc(url)+'" target="_blank" rel="noopener">'+label+'</a>';
   return '<div class="source-pdf" data-file="'+esc(file)+'" data-page="'+page+'" data-count="'+(answer?1:Number(q.pages))+'" data-number="'+(answer?'':Number(q.autoCrop)||'')+'" data-page-crops="'+(answer?'':esc(q.pageCrops?JSON.stringify(q.pageCrops):""))+'" data-crop="'+(answer?'':esc(q.crop?.join(',')||''))+'">'+caption+'</div>';
  }
 }
 return selected.map((src,index)=>'<img class="source-question" src="'+src+'" alt="'+esc((answer?'Mark scheme':'Original question')+' for '+(q.reference||q.title)+(selected.length>1?' · page '+(index+1):''))+'">').join('');
}
export function topicalView(c,questions,bookmarks,sessions,files){
 const {state,heading,button,input,select,esc,topicName}=c;
 const f=state.topical||{},subject=f.subject||'9702',done=new Set(sessions.map(s=>s.questionId)),saved=new Set(bookmarks.map(b=>b.recordId));
 const topics=TOPICS.filter(t=>t.subject===subject&&(!f.stage||t.level===f.stage||t.level==='AS/A2')&&
  (!f.paper||t.components.includes(Number(f.paper))||(['9700','9701','9702'].includes(subject)&&f.paper==='1'&&t.components.includes(2))));
 const chapter=t=>String(t.group).split('.')[0];
 const chapters=[...new Set(topics.map(chapter))];
 const pool=questions.filter(q=>q.subject===subject);
 const subjectPool=pool.filter(q=>!f.format||kindOfQuestion(q)===f.format);
 const chapterCounts=new Map();
 const chapterByTopic=new Map(topics.map(t=>[t.id,chapter(t)]));
 for(const q of subjectPool){
  const id=chapterByTopic.get(q.topic);
  if(id&&(!f.stage||q.level==='AS/A2'||q.level===f.stage)&&(!f.paper||details(q).paper===f.paper)){
   chapterCounts.set(id,(chapterCounts.get(id)||0)+1);
  }
 }
 const available=subjectPool.filter(q=>{
  const d=details(q), t=topics.find(item=>item.id===q.topic);
  return (!f.chapters?.length||t&&f.chapters.includes(chapter(t)))&&(!f.years?.length||f.years.includes(d.year))&&
   (!f.stage||q.level==='AS/A2'||q.level===f.stage)&&(!f.paper||d.paper===f.paper)&&(!f.year||d.year===f.year)&&(!f.series||d.series===f.series)&&
   (!f.paperCode||q.reference?.startsWith(f.paperCode+' Q'))&&(!f.variant||d.variant===f.variant)&&(!f.min||Number(q.max)>=Number(f.min))&&(!f.max||Number(q.max)<=Number(f.max))&&
   (!f.chapter||(t&&chapter(t)===f.chapter))&&(!f.topic||q.topic===f.topic||(f.topic==='untagged'&&!q.topic))&&(!f.difficulty||String(q.difficulty)===f.difficulty)&&
   (f.status==='saved'?saved.has(q.id):f.status==='done'?done.has(q.id):f.status==='todo'?!done.has(q.id):true)&&
   (!f.search||[q.title,q.reference,q.prompt,topicName(q.topic)].join(' ').toLowerCase().includes(f.search.trim().toLowerCase()));
 });
 if(f.sort==='newest'||f.sort==='oldest')available.sort((a,b)=>{
  const first=details(a),second=details(b),seasons=['F/M','M/J','O/N'];
  return (f.sort==='oldest'?1:-1)*(Number(first.year||0)-Number(second.year||0)||seasons.indexOf(first.series)-seasons.indexOf(second.series));
 });
 if(f.paperCode&&(!f.sort||f.sort==='default'))available.sort((a,b)=>Number(a.reference.split(' Q')[1])-Number(b.reference.split(' Q')[1]));
 const active=available.find(q=>q.id===state.topicalId)||available[0];
 const index=available.indexOf(active);
 const any=(label,items)=>[['',label],...items];
 const size=10,start=Math.floor(Math.max(0,index)/size)*size;
 const jump=(label,pos)=>button(label,'topical-open','quiet',available[pos]?'data-id="'+esc(available[pos].id)+'"':'disabled');
 const compact=globalThis.matchMedia?.('(max-width: 880px)').matches;
 const chapterTitle=id=>subject==='9700'&&biology[Number(id)-1]||subject==='9702'&&[...physics,...physicsA2][Number(id)-1]||subject==='9618'&&computing[Number(id)-1]||COMPONENTS[subject][id]?.[0]||topics.find(t=>chapter(t)===id)?.title||'Syllabus chapter';
 const years=[...new Set(subjectPool.map(q=>details(q).year).filter(Boolean))].sort().reverse();
 const choices=(key,label,items)=>'<details class="bank-multi"><summary>'+label+(f[key]?.length?' ('+f[key].length+')':'')+'</summary><div>'+items.map(([value,name])=>'<label><input type="checkbox" name="'+key+'" value="'+esc(value)+'" '+(f[key]?.includes(value)?'checked':'')+'>'+esc(name)+'</label>').join('')+'</div></details>';
 const chapterSelect=select('Chapter','chapter',any('All chapters',chapters.map(id=>[id,id+' · '+chapterTitle(id)+' ('+(chapterCounts.get(id)||0)+')'])),f.chapter);
 const answer=state.topicalAnswer&&state.topicalId===active?.id;
 const source=active&&state.topicalId?sourcePreview(active,answer,esc,true):'';
 const browsing=!state.topicalId&&!state.bankTopics;
 const filters='<form id="topical-filters" class="resource-filters">'+
  '<small class="cr-course">Cambridge International · AS &amp; A Level</small>'+
  select('Subject','subject',Object.keys(SUBJECTS).map(id=>[id,SUBJECTS[id].name+' ('+id+')']),subject)+
  formatPicker(pool,f.format)+select('Stage','stage',any('AS + A2',['AS','A2']),f.stage)+
  select('Paper','paper',any('All papers',Object.keys(COMPONENTS[subject]).map(p=>[p,'P'+p+' · '+COMPONENTS[subject][p][0]])),f.paper)+
  (!compact||browsing?chapterSelect:'')+
  choices('chapters','Multiple chapters',chapters.filter(id=>chapterCounts.has(id)).map(id=>[id,id+' · '+chapterTitle(id)]))+
  choices('years','Multiple years',years.map(y=>[y,y]))+
  select('Topic / subtopic','topic',any('All topics',[...(!f.chapter&&subjectPool.some(q=>!q.topic)?[['untagged','Topic not assigned']]:[]),...topics.filter(t=>!f.chapter||chapter(t)===f.chapter).map(t=>[t.id,t.code+' '+t.title])]),f.topic)+
  '<details class="refine" '+(['year','series','variant','min','max','difficulty','sort'].some(k=>f[k]&&f[k]!=='default')?'open':'')+'><summary>Session, marks and sorting</summary><div class="resource-filters">'+
  select('Year','year',any('All years',years),f.year)+
  select('Season','series',any('All seasons',Object.values(SERIES).map((label,i)=>[['F/M','M/J','O/N'][i],label])),f.series)+
  select('Variant','variant',any('All variants',[...new Set(subjectPool.map(q=>details(q).variant).filter(Boolean))].sort()),f.variant)+
  select('Sort questions','sort',[['default','Paper order'],['newest','Newest first'],['oldest','Oldest first']],f.sort)+
  input('Minimum marks','min',f.min,'number','min="1"')+input('Maximum marks','max',f.max,'number','min="1"')+
  select('Difficulty','difficulty',any('Any difficulty',[...new Set(subjectPool.map(q=>q.difficulty).filter(Number.isFinite))].sort().map(n=>[n,n+' · '+difficultyNames[n]])),f.difficulty)+
  '</div></details>'+
  select('Progress','status',any('All questions',[['saved','Bookmarked'],['done','Completed'],['todo','Not completed']]),f.status)+
  input('Search questions','search',f.search,'search','placeholder="Topic, keyword or paper reference"')+
  '<button class="btn primary">Apply filters</button>'+button('Reset filters','topical-reset','quiet')+'</form>'+
  (f.paperCode?'<p class="small">Paper '+esc(f.paperCode)+' '+button('Clear paper selection','topical-clear-paper','quiet')+'</p>':'');
 const list=available.slice(start,start+size).map(q=>'<li><button type="button" data-action="topical-open" data-id="'+esc(q.id)+'" '+(q===active?'aria-current="true"':'')+'><strong>'+esc(q.title)+'</strong><small>'+esc(q.reference||topicName(q.topic))+' · '+esc(q.max)+(q.max===1?' mark':' marks')+' · '+difficultyBadge(q)+'</small><small>'+[saved.has(q.id)?'Bookmarked':'',done.has(q.id)?'Completed':''].filter(Boolean).join(' · ')+'</small></button></li>').join('');

 const preview=active&&state.topicalId?'<section class="panel resource-panel topical-preview"><div class="button-row">'+
  button('← Results','bank-results','quiet')+
  button('Back to topics','back-topics','quiet')+
  button('Previous','topical-open','quiet',index>0?'data-id="'+esc(available[index-1].id)+'"':'disabled')+
  button('Shuffle','topical-shuffle','quiet',available.length>1?'data-ids="'+esc(available[(index+1+Math.floor(Math.random()*(available.length-1)))%available.length].id)+'"':'disabled')+
  button('Next','topical-open','quiet question-next',index+1<available.length?'data-id="'+esc(available[index+1].id)+'"':'disabled')+
  button(answer?'Show question':'Show mark scheme','topical-answer','quiet scheme-toggle','data-id="'+esc(active.id)+'" aria-pressed="'+Boolean(answer)+'"')+
  '</div><div class="question-heading"><h2 tabindex="-1">'+esc(active.title)+'</h2><small role="status">'+(index+1)+' of '+available.length+'</small></div>'+
  '<p class="question-meta">'+esc(active.reference||'Saved question')+' · '+esc(active.max)+(active.max===1?' mark':' marks')+' · '+(active.suggested?'Suggested topic · ':'')+esc(topicName(active.topic))+'</p>'+
  '<small class="question-level">'+difficultyBadge(active)+(active.source==='cambridge'?' (estimate)':'')+'</small>'+
  '<small class="bank-hint">← → Navigate · E Answer · Esc Results</small>'+
  (source.includes('source-question')?button('Enlarge pages','expand-source','quiet'):'')+(source?'<div class="working-tools" role="group" aria-label="Session annotations"><button type="button" value="pen" aria-pressed="false">Pen</button><button type="button" value="highlight" aria-pressed="false">Highlight</button><button type="button" value="undo">Undo</button><button type="button" value="clear">Clear</button><small>Until reload</small></div><div class="working-area" data-sheet="'+esc(active.id)+'-'+answer+'">'+source+'<svg viewBox="0 0 1000 1000" preserveAspectRatio="none" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"></svg></div>':'<p class="preserve">'+esc(answer?(active.answer||active.correctOption||'See the linked mark scheme.'):active.prompt)+'</p>')+
  (!answer?files(active.files):'')+
  '<div class="button-row">'+resourceLinks(active).filter(([name])=>answer&&name!=='Question paper').map(([name,href])=>'<a href="'+esc(href)+'" class="btn quiet" target="_blank" rel="noopener">'+name+'</a>').join('')+
  button('Practise question','open-question','primary','data-id="'+esc(active.id)+'"')+
  button(saved.has(active.id)?'Edit bookmark':'Bookmark','bookmark','quiet','data-id="'+esc(active.id)+'"')+
  button('Add to exam','topical-add','quiet','data-id="'+esc(active.id)+'"')+'</div></section>':'<section class="panel resource-panel">'+button('← Back to topics','back-topics','quiet')+'<h2>No matching questions</h2><p>Change the filters or add a question for this topic. The paper catalogue lists full papers beyond the indexed question bank.</p></section>';
 const showIndex=state.bankTopics&&!state.topicalId&&available.length&&!Object.entries(f).some(([key,value])=>value&&value.length&&!['stage','subject'].includes(key)&&value!=='default');
 const counts=new Map();
 if(showIndex)for(const q of available)counts.set(q.topic,(counts.get(q.topic)||0)+1);
 const library=showIndex?'<section class="topic-library"><header><h2>CAIE '+esc(f.stage||'AS & A Level')+' '+esc(SUBJECTS[subject].name)+' '+subject+' Question Bank</h2><p>'+available.length+' questions. First up — '+esc(topicName(active.topic))+' · '+esc(active.reference||active.title)+' · '+esc(active.max)+(active.max===1?' mark':' marks')+'</p>'+button('Browse questions','bank-results','quiet')+button('Open first question','topical-open','quiet','data-id="'+esc(active.id)+'"')+'</header>'+
  chapters.filter(id=>chapterCounts.has(id)).map((id,i)=>{
   const rows=topics.filter(t=>chapter(t)===id&&counts.has(t.id));
   const title=chapterTitle(id);
   return '<details '+(i<3?'open':'')+'><summary>'+esc(id)+' · '+esc(title)+'</summary><div>'+rows.map(t=>'<button type="button" data-library-topic="'+esc(t.id)+'"><span>'+esc(t.code+' '+t.title)+'</span><small>'+counts.get(t.id)+' →</small></button>').join('')+'</div></details>';
  }).join('')+'</section>':preview;
 const grid=!showIndex&&!state.topicalId&&available.length>0;
 const pageSize=24;
 const pages=Math.ceil(available.length/pageSize);
 const page=Math.min(state.bankPage||0,Math.max(0,pages-1));
 const from=page*pageSize;
 const answers=Boolean(state.bankAnswers);
 const pager='<div class="bank-pages">'+
  button('«','bank-page','quiet','aria-label="First page" data-page="0" '+(!page?'disabled':''))+
  button('‹','bank-page','quiet','aria-label="Previous page" data-page="'+(page-1)+'" '+(!page?'disabled':''))+
  '<span>'+(page+1)+' / '+pages+'</span>'+
  button('›','bank-page','quiet','aria-label="Next page" data-page="'+(page+1)+'" '+(page+1>=pages?'disabled':''))+
  button('»','bank-page','quiet','aria-label="Last page" data-page="'+(pages-1)+'" '+(page+1>=pages?'disabled':''))+'</div>';
 const gallery=grid?'<section class="bank-results"><div class="bank-bar">'+
  '<div class="bank-tabs">'+['Questions','Answers'].map((label,i)=>button(label,'bank-mode','quiet','data-mode="'+i+'" aria-pressed="'+(Boolean(i)===answers)+'"')).join('')+'</div>'+
  button('Topics','back-topics','quiet')+pager+
  button(f.status==='todo'?'Show finished':'Hide finished','bank-finished','quiet','aria-pressed="'+(f.status==='todo')+'"')+
  '<small role="status" tabindex="-1">'+(from+1)+'–'+Math.min(from+pageSize,available.length)+' of '+available.length+' questions</small></div>'+
  '<div class="question-grid">'+available.slice(from,from+pageSize).map(q=>{
   const attrs='data-id="'+esc(q.id)+'"';
   const pdf=answers?q.schemeUrl:q.questionUrl;
   const body=sourcePreview(q,answers,esc,true)||'<p class="preserve">'+esc(answers?q.answer||q.correctOption||'No answer saved':q.prompt)+'</p>';
   return '<article class="bank-card"><header><strong>'+esc(q.reference||q.title)+' · '+kindOfQuestion(q)+'</strong>'+difficultyBadge(q)+'</header>'+
    '<div class="bank-sheet">'+body+'</div>'+
    '<footer><small>'+esc(q.max)+(q.max===1?' mark':' marks')+(done.has(q.id)?' · Completed':'')+(saved.has(q.id)?' · Saved':'')+'</small>'+
    (answers&&q.schemePage===1&&pdf&&!q.correctOption?'<a target="_blank" rel="noopener" href="'+esc(pdf)+'">Full scheme</a>':'')+
    button('Inspect','topical-open','quiet',attrs+' aria-label="Inspect '+esc(q.reference||q.title)+'"')+'</footer></article>';
  }).join('')+'</div>'+(pages>1?pager:'')+'</section>':'';
 return heading('Topical questions','Select a paper preview to inspect it.',button('Add question','new-question','quiet'))+
  '<div class="topical-layout"><section class="panel resource-panel">'+
  (compact?(browsing?'':'<div class="chapter-picker">'+chapterSelect.replace('<select ','<select form="topical-filters" ' )+'</div>')+'<details class="filter-fold"><summary>'+esc(SUBJECTS[subject].name)+' · '+(f.topic?esc(topicName(f.topic)):f.chapter?'Chapter '+esc(f.chapter):'All topics')+' · Change filters</summary>':'<h2>Find questions</h2>')+filters+
  (grid?(compact?'</details>':''):(compact?'</details><details class="filter-fold" '+(!active?'open':'')+'><summary>Browse '+available.length+' questions</summary>':'')+
  '<div class="section-heading"><small role="status">'+(available.length?start+1+'–'+Math.min(start+size,available.length)+' of ':'')+available.length+' questions</small><div class="button-row">'+jump('Back 10',start-size)+jump('Next 10',start+size)+'</div></div><ul class="topical-list">'+list+'</ul>'+(compact?'</details>':''))+'</section>'+(gallery||library)+'</div>';
}


// Keep working local to the open study session. Question and scheme use different sheets.
const sheets=new Map();
export function mountWorking(root){
 const area=root.querySelector('.working-area');
 if(!area)return;
 const key=area.dataset.sheet;
 const strokes=sheets.get(key)||[];
 const svg=area.querySelector('svg');
 const tools=root.querySelector('.working-tools');
 let mode='',pointer=null;
 function paint(){
  svg.replaceChildren();
  for(const line of strokes){
   const path=document.createElementNS(svg.namespaceURI,'polyline');
   path.setAttribute('points',line.points.join(' '));
   path.setAttribute('stroke',line.highlight?'#ffce22':'#356eee');
   path.setAttribute('stroke-width',line.highlight?'16':'2.2');
   path.setAttribute('vector-effect','non-scaling-stroke');
   path.setAttribute('opacity',line.highlight?'.42':'1');
   svg.append(path);
  }
  for(const b of tools.querySelectorAll('button')){
   if(b.hasAttribute('aria-pressed'))b.setAttribute('aria-pressed',String(b.value===mode));
   else b.disabled=!strokes.length;
  }
  svg.classList.toggle('drawing',!!mode);
 }
 tools.onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.value==='undo')strokes.pop();
  else if(b.value==='clear')strokes.length=0;
  else mode=mode===b.value?'':b.value;
  paint();
 };
 function move(e){
  if(e.pointerId!==pointer)return;
  const r=svg.getBoundingClientRect();
  const p=Math.round(1000*(e.clientX-r.left)/r.width)+','+Math.round(1000*(e.clientY-r.top)/r.height);
  const line=strokes.at(-1);
  if(!line)return;
  line.points.push(p);
  svg.lastChild.setAttribute('points',line.points.join(' '));
 }
 svg.onpointerdown=e=>{
  if(pointer!==null||!mode||e.button!==0)return;
  svg.setPointerCapture(e.pointerId);
  pointer=e.pointerId;
  strokes.push({highlight:mode==='highlight',points:[]});
  sheets.set(key,strokes);
  if(sheets.size>100)sheets.delete(sheets.keys().next().value);
  paint();move(e);
 };
 svg.onpointermove=move;
 svg.onlostpointercapture=()=>{pointer=null};
 paint();
}

