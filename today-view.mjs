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
 const exam=scoped('exam').filter(x=>Date.parse(x.datetime)>=Date.now()).sort((a,b)=>Date.parse(a.datetime)-Date.parse(b.datetime))[0];
 const p=state.practice,session=p?practiceProgress(p):null;
 const practice=p?.mode==='mcq'?'MCQ practice':'Focused study';
 const selected=due.find(m=>m.id===state.focusMistake)||due[0];
 const action=(label,route)=>`<a class="pw-secondary" href="${esc(c.path||'/workspace')}#${route}" data-route="${route}">${label} <span aria-hidden="true">→</span></a>`;
 const act=(label,key,extra='')=>button(label+' <span aria-hidden="true">→</span>',key,'pw-secondary',extra);
 const meter=(value,max)=>max>0?`<progress class="pw-task-meter" aria-label="Task progress" value="${value}" max="${max}"></progress>`:'';
 const glyph=(code)=>`<span class="pw-task-symbol" data-code="${esc(code||'')}" aria-hidden="true">${code&&code!=='all'?c.subjectIcon(code):c.icon('file')}</span>`;
 const task=(title,code,meta,cta,progress='')=>`<article class="pw-task">${glyph(code)}<div class="pw-task-info"><strong>${title}</strong><small>${subject(code)} · ${meta}</small></div>${progress}${cta}</article>`;
 const group=(label,rows)=>rows.length?`<div class="pw-task-group"><h3>${label}</h3>${rows.join('')}</div>`:'';
 const review=due.slice(0,4).map(m=>task(esc(topicLabel(m)),m.subject,m.retryDate&&m.retryDate<localDate()?'Overdue correction':'1 correction due',act('Review','retry',`data-id="${esc(m.id)}"`)));
 if(due.length>4)review.push(task('More corrections',state.subject,count(due.length-4,'correction'),action('View all','review')));
 if(bookmarks)review.push(task('Saved questions',state.subject,count(bookmarks,'review')+' due',action('Review','review')));
 const ongoing=[];
 if(p)ongoing.push(task(practice,question?.subject,session.answered+' of '+session.total+' answered',action('Resume','practice'),meter(session.answered,session.total)));
 if(draft)ongoing.push(task('Paper draft',draft.subject,'Step '+(draft.step+1)+' of 5',act('Continue','log'),meter(draft.step+1,5)));
 const ready=[];
 if(upcoming)ready.push(task(esc(upcoming.title),upcoming.subject,date(upcoming.date),action('View plan','plan')));
 const sectionHead=(title,cta)=>`<div class="pw-section-head"><h2>${title}</h2>${cta}</div>`;
 const empty=(symbol,title,copy,cta)=>`<div class="pw-empty"><span aria-hidden="true">${c.icon(symbol)}</span><strong>${title}</strong><p>${copy}</p>${cta}</div>`;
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
  `<h2>${p?esc(question?.title||'Continue studying'):subjects.length?'Ready for another paper?':'Choose your subjects'}</h2>
  <p>${p?practice+' · '+session.answered+' of '+session.total+' answered':subjects.length?'Open a past paper or choose a syllabus topic. Your corrections will appear here when they’re due.':'Add a syllabus to see your progress and plan revision.'}</p>
  ${p?link('Resume session','practice','cr-primary'):subjects.length?button('Find a paper','today-papers','cr-primary'):button('Add subject','new-subject','cr-primary')}
  ${link('Open review queue','review')}`;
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
 const pct=Math.round(100*(session&&!selected?session.answered/session.total:complete/(ids.size||1)))||0;

 const calendar=Array.from({length:7},(_,i)=>{
   const d=new Date(now);d.setDate(now.getDate()+i);
   const iso=localDate(d);
   const sessions=(c.schedule||[]).filter(t=>t.date===iso),exams=scoped('exam').filter(e=>localDate(new Date(e.datetime))===iso); const labels=[...sessions.map(t=>t.title),...exams.map(e=>subjectName(e.subject))];
   return `<button data-action="calendar-day" data-date="${iso}" class="${sessions.length?'planned':''} ${exams.length?'exam-day':''}" aria-current="${i===0?'date':'false'}" title="${esc([iso,...labels].join(' · '))}"><small>${d.toLocaleDateString('en-GB',{weekday:'short'})}</small>${d.getDate()}</button>`;
 }).join('');
 const activity=week.some(d=>d.n)?`<div class="pw-bars">${week.map(({day,iso,n})=>`<div title="${iso} · ${n}"><b>${n}</b><i><span style="--amount:${100*n/peak}%"></span></i><small>${day.toLocaleDateString('en-GB',{weekday:'short'})}</small></div>`).join('')}</div>`:'<p>Your last seven days will appear here once you log a paper or answer a question.</p>';
 return `<div class="cr-today">
  <header><h1>${greeting}</h1><div><time datetime="${localDate()}">${dayFormat.format(new Date())}</time>${action('Open planner','plan')}
  ${state.subject==='all'?'':button(subject(state.subject)+' ×','clear-scope','cr-link','aria-label="Show all subjects"')}</div></header>
  <div class="pw-grid"><aside class="cr-inspector pw-next" aria-label="Revision details" tabindex="-1">
    <div><small class="pw-label">${selected?"Review due":p?"In progress":"Next up"} · ${subject(focus)}</small><section>${inspector}</section>
    ${session&&!selected?`<section><strong>${practice} · ${session.answered} of ${session.total} answered</strong>
    <progress aria-label="Questions answered" value="${session.answered}" max="${session.total}"></progress></section>`:''}</div>
    <div class="pw-ring" style="--amount:${pct}%"><div><b>${session||complete?pct+"%":ids.size||"↗"}</b><small>${session&&!selected?"Session":"Syllabus"}</small></div></div>
  </aside>   <section class="next-exam"><h2>Next examination</h2>${exam?`<div class="pw-days">${days} <small>${days===1?"day":"days"}</small></div>`:""}
    ${exam?`<strong>${subject(exam.subject)}</strong><p>${date(localDate(new Date(exam.datetime)))}</p>`: '<p>Add an exam date to keep your next deadline in sight.</p>'}
    ${exam?action('View plan','exams'):act('Set exam date','new-exam')}
   </section>
</div>
  <section class="course-shelf" aria-labelledby="progress-title">
   <div><h2 id="progress-title">Subject progress</h2><div class="course-links">${act('Manage','choose-subject')}${c.canAdd?button('+ Add subject','new-subject','add-course'):''}</div></div>
   ${subjects.length?`<div class="course-grid">${subjects.map(s=>{
     const ids=topicIds(s);
     const done=all('topic').filter(t=>t.status==='Complete'&&ids.has(t.topicId)).length;
     const progress=progressText(papers.filter(a=>a.subject===s).length,sessions.filter(a=>a.subject===s),done);
     return `<div class="course-entry" data-code="${s}"><button type="button" data-subject-go="${s}" aria-label="${subject(s)}, ${done} of ${ids.size} topics complete">
      <span class="course-symbol" aria-hidden="true">${c.subjectIcon(s)}</span>
      <span><strong>${esc(subjectName(s).replace(' '+s,''))}</strong><small>${s} · ${done} of ${ids.size} topics · ${Math.round(100*done/(ids.size||1))}%</small></span><span aria-hidden="true">↗</span>
      <span class="course-meter"><i style="width:${ids.size?100*done/ids.size:0}%"></i></span>
      ${progress==='Not assessed'?'':`<small>${progress}</small>`}</button>${courseActions(s,subject(s))}</div>`;
   }).join('')}</div>`:button('Choose subjects','choose-subject','cr-link')}
  </section>
  <div class="pw-grid pw-lower"><section>${sectionHead('Study calendar',action('View calendar','calendar'))}<div class="pw-week">${calendar}</div>${(() => {const today=[...(c.schedule||[]).filter(t=>t.date===localDate()).map(t=>t.title),...scoped('exam').filter(e=>localDate(new Date(e.datetime))===localDate()).map(e=>subjectName(e.subject)+' exam')]; return today.length?today.map(t=>`<p>${esc(t)}</p>`).join(''):`<p>Nothing scheduled for today.</p>${act('+ Plan a session','plan-session')}`;})()}</section><section>${sectionHead('Weekly activity',action('View insights','overview'))}${week.some(d=>d.n)?"<small>Completed papers and question attempts</small>":""}${activity}</section></div>
  <div class="study-desk pw-desk">
   <section>${sectionHead('Revision queue',action('View all','review'))}
    ${review.length||ongoing.length||ready.length?group('Needs review',review)+group('In progress',ongoing)+group('Upcoming',ready):empty('check',"You're all caught up.",'No corrections or unfinished sessions are waiting.',act('Start practising','today-bank'))}
   </section><section>${sectionHead('Bookmarks'+(c.saved?.length?' · '+c.saved.length:''),action('View all','bookmarks'))}
    ${(c.saved||[]).slice(0,4).map(b=>`<article class="pw-bookmark" data-bookmark-id="${esc(b.id)}">${glyph(b.subject)}<button type="button" class="pw-bookmark-open" data-action="${b.kind==="attempt"?"detail":"open-question"}" data-id="${esc(b.recordId)}"><strong>${esc(b.title)}</strong><small>${subject(b.subject)}${b.section?' · '+esc(b.section):''}${b.savedAt?' · '+esc(date(localDate(new Date(b.savedAt)))):''}</small><span aria-hidden="true">›</span></button>${button(c.icon('close'),'remove-bookmark','pw-remove',`data-id="${esc(b.id)}" aria-label="Remove bookmark: ${esc(b.title)}"`)}</article>`).join('')||empty('flag','No bookmarks yet','Save questions and papers to revisit them later.',act('Browse questions','today-bank'))}
   </section>
  </div>
 </div>`;
}
