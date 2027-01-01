const dayFormat=new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'long',year:'numeric'});
const count=(n,label)=>n+' '+label+(n===1?'':'s');

export function practiceProgress(p){
 const total=p.ids.length;
 const answered=p.test?Object.values(p.test.answers||{}).filter(Boolean).length:p.index+Number(Boolean(p.feedback));
 return {total,answered:Math.min(total,answered)};
}

export function progressText(papers,sessions,topics){
 const pieces=[];
 if(papers)pieces.push(count(papers,'completed paper'));
 if(sessions.length){
  const correct=sessions.filter(s=>Number(s.marks)===Number(s.max)).length;
  pieces.push(count(sessions.length,'question')+' attempted ('+correct+' correct)');
 }
 if(topics)pieces.push(count(topics,'topic')+' complete');
 return pieces.join(' · ')||'Not assessed';
}

export function courseActions(code,name){
 return '<div class="course-actions" role="group" aria-label="'+name+' practice">'+
  [['papers','Past papers'],['bank','By topic'],['builder','Build test']].map(([mode,label])=>
   '<button type="button" data-action="course-practice" data-course="'+code+'" data-mode="'+mode+'">'+label+'</button>'
  ).join('')+'</div>';
}

export function todayView(c){
 const {state,esc,button,link,localDate,date,activeSubjects,all,scoped,subjectName,topicLabel,
  full,due,source,draft,question,upcoming,bookmarks,topicIds}=c;
 const subjects=activeSubjects().filter(s=>state.subject==='all'||s===state.subject);
 const subject=s=>s&&s!=='all'?esc(subjectName(s)):'All subjects';
 const papers=scoped('attempt').filter(full),sessions=scoped('session');
 const exam=scoped('exam').filter(x=>Date.parse(x.datetime)>Date.now()).sort((a,b)=>Date.parse(a.datetime)-Date.parse(b.datetime))[0];
 const p=state.practice,session=p?practiceProgress(p):null;
 const practice=p?.mode==='mcq'?'MCQ practice':'Focused study';
 const selected=due.find(m=>m.id===state.focusMistake)||due[0];
 const row=(title,code,status,action,active=false)=>`<tr ${active?'class="is-selected"':''}>
  <th scope="row">${title}</th><td>${subject(code)}</td><td>${status}</td><td>${action}</td></tr>`;
 const group=(label,rows)=>rows.length?`<tbody><tr><th colspan="4" scope="rowgroup">${label}</th></tr>${rows.join('')}</tbody>`:'';
 const review=due.slice(0,4).map(m=>row(
  button(esc(topicLabel(m)),'inspect-mistake','cr-item',`data-id="${esc(m.id)}" aria-pressed="${selected===m}"`),
  m.subject,'1 correction due',button('Review','retry','cr-link',`data-id="${esc(m.id)}"`),selected===m));
 if(due.length>4)review.push(row('More corrections',state.subject,count(due.length-4,'correction'),link('View all','review')));
 if(bookmarks)review.push(row('Bookmarks',state.subject,count(bookmarks,'review')+' due',link('Review','review')));
 const ongoing=[];
 if(p)ongoing.push(row(practice,question?.subject,session.answered+'/'+session.total+' answered',link('Resume','practice')));
 if(draft)ongoing.push(row('Paper draft',draft.subject,'Step '+(draft.step+1)+' of 5',button('Resume','log','cr-link')));
 const ready=[];
 if(upcoming)ready.push(row(esc(upcoming.title),upcoming.subject,date(upcoming.date),link('View plan','plan')));
 ready.push(row('Past paper bank',state.subject,c.intro?'Full exam':'—',button('Browse','today-papers','cr-link')));
 if(!c.intro)ready.push(row('Topical questions',state.subject,'—',button('Choose topic','today-bank','cr-link')));
 const focus=selected?.subject||question?.subject||upcoming?.subject||subjects[0];
 const welcome=c.intro&&subjects.length;
 const inspector=welcome?`<h2>Start with one question.</h2>
  <p>Pick a topic, try a past paper question and check your work against the mark scheme.</p>
  ${button('Choose a topic →','today-bank','cr-primary',`data-course="${esc(focus)}"`)}
  <div class="cr-welcome-actions">${button('Take the quick tour','guide','cr-link','aria-haspopup="dialog"')}${button('Dismiss','guide-dismiss','cr-link')}</div>`:selected?`<h2>${esc(topicLabel(selected))}</h2>
  <p>${subject(selected.subject)} · ${esc(selected.level)}</p>
  <dl><div><dt>Mistake log</dt><dd>${count(Number(selected.lost),'mark')} lost</dd></div>
  <div><dt>Review due</dt><dd>${!selected.retryDate||selected.retryDate===localDate()?'Today':date(selected.retryDate)}</dd></div></dl>
  <p>Return to the original question, then retry without the mark scheme.</p>
  ${link('Open review queue','review','cr-primary')}
  ${source}`:
  `<h2>${p?'Continue studying':subjects.length?'Ready for another paper?':'Choose your subjects'}</h2>
  <p>${p?esc(question?.title):subjects.length?'Open a past paper or choose a syllabus topic. Your corrections will appear here when they’re due.':'Add a syllabus to see your progress and plan revision.'}</p>
  ${p?link('Resume session','practice','cr-primary'):subjects.length?button('Find a paper','today-papers','cr-primary'):button('Add subject','new-subject','cr-primary')}
  ${link('Open review queue','review')}`;
 const glyphs={'9702':'⚛','9709':'∫','9618':'&lt;/&gt;','9701':'H₂','9700':'⌬','9231':'Σ'};
 const now=new Date(),hour=now.getHours();
 const greeting='Good '+(hour<12?'morning':hour<18?'afternoon':'evening')+(c.name?', '+esc(c.name):'');
 const dayKey=d=>Date.parse(localDate(d)+'T00:00:00Z');
 const days=exam?(dayKey(new Date(exam.datetime))-dayKey(now))/86400000:0;
 const week=Array.from({length:7},(_,i)=>{
   const day=new Date(now);day.setDate(now.getDate()-6+i);
   const iso=localDate(day);
   return {day,iso,n:[...papers,...sessions].filter(a=>a.date===iso).length};
 });
 const peak=Math.max(1,...week.map(d=>d.n));
 const ids=new Set(subjects.flatMap(s=>[...topicIds(s)]));
 const complete=all('topic').filter(t=>ids.has(t.topicId)&&t.status==='Complete').length;
 const pct=Math.round(100*(session?session.answered/session.total:complete/(ids.size||1)))||0;

 const calendar=Array.from({length:7},(_,i)=>{
   const d=new Date(now);d.setDate(now.getDate()+i);
   const iso=localDate(d);
   const labels=[...(c.schedule||[]).filter(t=>t.date===iso).map(t=>t.title),...scoped('exam').filter(e=>localDate(new Date(e.datetime))===iso).map(e=>subjectName(e.subject))];
   return `<button data-action="calendar-day" data-date="${iso}" class="${labels.length?'planned':''}" title="${esc([iso,...labels].join(' · '))}"><small>${d.toLocaleDateString('en-GB',{weekday:'short'})}</small>${d.getDate()}</button>`;
 }).join('');
 const activity=week.some(d=>d.n)?`<div class="pw-bars">${week.map(({day,iso,n})=>`<div title="${iso} · ${n}"><b>${n}</b><i><span style="--amount:${100*n/peak}%"></span></i><small>${day.toLocaleDateString('en-GB',{weekday:'short'})}</small></div>`).join('')}</div>`:'<p>Your last seven days will appear here once you log a paper or answer a question.</p>';
 return `<div class="cr-today">
  <header><h1>${greeting}</h1><div><time datetime="${localDate()}">${dayFormat.format(new Date())}</time>${link('View study plan','plan')}
  ${state.subject==='all'?'':button(subject(state.subject)+' ×','clear-scope','cr-link','aria-label="Show all subjects"')}</div></header>
  <div class="pw-grid"><aside class="cr-inspector pw-next" aria-label="Revision details" tabindex="-1">
    <div><small class="pw-label">${p?"In progress":selected?"Review due":"Next up"} · ${subject(focus)}</small><section>${inspector}</section>
    ${session?`<section><strong>${practice} · ${session.answered} of ${session.total} answered</strong>
    <progress aria-label="Questions answered" value="${session.answered}" max="${session.total}"></progress></section>`:''}</div>
    <div class="pw-ring" style="--amount:${pct}%"><div><b>${session||complete?pct+"%":ids.size||"↗"}</b><small>${session?"Session":complete?"Syllabus":"Topics"}</small></div></div>
  </aside>   <section class="next-exam"><h2>Next examination</h2>${exam?`<div class="pw-days">${days} <small>${days===1?"day":"days"}</small></div>`:""}
    ${exam?`<strong>${subject(exam.subject)}</strong><p>${date(localDate(new Date(exam.datetime)))}</p>`: '<p>Add an exam date to keep your next deadline in sight.</p>'}
    ${exam?link('View plan','exams'):button('Set exam date','new-exam','cr-link')}
   </section>
</div>
  <section class="course-shelf" aria-labelledby="progress-title">
   <div><h2 id="progress-title">Subject progress</h2><div class="course-links">${button('Manage subjects','choose-subject','cr-link')}${c.canAdd?button('+ Add subject','new-subject','add-course'):''}</div></div>
   ${subjects.length?`<div class="course-grid">${subjects.map(s=>{
     const ids=topicIds(s);
     const done=all('topic').filter(t=>t.status==='Complete'&&ids.has(t.topicId)).length;
     const progress=progressText(papers.filter(a=>a.subject===s).length,sessions.filter(a=>a.subject===s),done);
     return `<div class="course-entry" data-code="${s}"><button type="button" data-subject-go="${s}" aria-label="${subject(s)}, ${done} of ${ids.size} topics complete">
      <span class="course-symbol" aria-hidden="true">${glyphs[s]||'+'}</span>
      <span><strong>${esc(subjectName(s).replace(' '+s,''))}</strong><small>${s} · ${done} of ${ids.size} topics · ${Math.round(100*done/(ids.size||1))}%</small></span><span aria-hidden="true">↗</span>
      <span class="course-meter"><i style="width:${ids.size?100*done/ids.size:0}%"></i></span>
      ${progress==='Not assessed'?'':`<small>${progress}</small>`}</button>${courseActions(s,subject(s))}</div>`;
   }).join('')}</div>`:button('Choose subjects','choose-subject','cr-link')}
  </section>
  <div class="pw-grid pw-lower"><section><h2>Study calendar</h2><div class="pw-week">${calendar}</div><p>${upcoming?date(upcoming.date)+" · "+esc(upcoming.title):"Schedule your next revision session."}</p>${link("Full calendar ↗","calendar")}</section><section><h2>Last 7 days</h2>${week.some(d=>d.n)?"<small>Completed papers and question attempts</small>":""}${activity}${link("Study overview ↗","overview")}</section></div>
  <div class="study-desk">
   <section><h2 id="queue-title">Revision queue</h2>
    <table aria-labelledby="queue-title" class="cr-queue"><thead><tr><th>Item</th><th>Subject</th><th>Progress</th><th>Action</th></tr></thead>
    ${group('Needs review',review)}${group('In progress',ongoing)}${group('Ready to study',ready)}</table>
   </section><section><h2>Bookmarks</h2>${(c.saved||[]).slice(0,4).map(b=>button(esc(b.title),b.kind==="attempt"?"detail":"open-question","cr-link",`data-id="${esc(b.recordId)}"`)).join("")||"<p>Save questions and paper sections here for your next session.</p>"}${link("All bookmarks ↗","bookmarks")}</section>

  </div>

 </div>`;
}
