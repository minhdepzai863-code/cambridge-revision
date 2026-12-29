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
 const welcome=c.intro&&subjects.length;
 const inspector=welcome?`<h2>New here?</h2>
  <p>Start with one question. Pick a chapter, try it on your own, then check the mark scheme.</p>
  ${button('Choose a topic','today-bank','cr-primary')}
  <div class="cr-welcome-actions">${button('Take the quick tour','guide','cr-link','aria-haspopup="dialog"')}${button('Dismiss','guide-dismiss','cr-link')}</div>`:selected?`<h2>${esc(topicLabel(selected))}</h2>
  <p>${subject(selected.subject)} · ${esc(selected.level)}</p>
  <dl><div><dt>Mistake log</dt><dd>${count(Number(selected.lost),'mark')} lost</dd></div>
  <div><dt>Review due</dt><dd>${!selected.retryDate||selected.retryDate===localDate()?'Today':date(selected.retryDate)}</dd></div></dl>
  <p>Return to the original question, then retry without the mark scheme.</p>
  ${link('Open review queue','review','cr-primary')}
  ${source}`:
  `<h2>${p?'Continue studying':subjects.length?'Start revising':'Choose your subjects'}</h2>
  <p>${p?esc(question?.title):subjects.length?'Open a past paper or choose a syllabus topic. Your corrections will appear here when they’re due.':'Add a syllabus to see your progress and plan revision.'}</p>
  ${p?link('Resume session','practice','cr-primary'):subjects.length?button('Find a paper','today-papers','cr-primary'):button('Add subject','new-subject','cr-primary')}
  ${link('Open review queue','review')}`;
 return `<div class="cr-today">
  <header><h1>Today</h1><div><time datetime="${localDate()}">${dayFormat.format(new Date())}</time>${link('View study plan','plan')}
  ${state.subject==='all'?'':button(subject(state.subject)+' ×','clear-scope','cr-link','aria-label="Show all subjects"')}</div></header>
  <div class="cr-columns ${welcome?'cr-welcome':''}"><div>
   <section><h2 id="queue-title">Revision queue</h2>
    <table aria-labelledby="queue-title" class="cr-queue"><thead><tr><th>Item</th><th>Subject</th><th>Progress</th><th>Action</th></tr></thead>
    ${group('Needs review',review)}${group('In progress',ongoing)}${group('Ready to study',ready)}</table>
   </section>
   <section class="cr-progress"><h2 id="progress-title">Subject progress</h2>
    ${subjects.length?`<table aria-labelledby="progress-title"><thead><tr><th>Subject</th><th>Progress</th></tr></thead>
     <tbody>${subjects.map(s=>{
      const ids=topicIds(s);
      const done=all('topic').filter(t=>t.status==='Complete'&&ids.has(t.topicId)).length;
      return `<tr><th scope="row"><button data-subject-go="${s}">${subject(s)}</button></th><td>${progressText(papers.filter(a=>a.subject===s).length,sessions.filter(a=>a.subject===s),done)}</td></tr>`;
     }).join('')}</tbody></table>`:button('Choose subjects','choose-subject','cr-link')}
   </section>
   <section class="cr-exam"><h2>Next examination</h2>
    <span>${exam?subject(exam.subject)+' · '+date(localDate(new Date(exam.datetime))):'Exam date not set'}</span>
    ${exam?link('View plan','exams'):button('Set date','new-exam','cr-link')}
   </section>
   <div class="cr-extra">${link('Study overview','overview')}${button('Manage subjects','choose-subject','cr-link')}${link('Calendar','calendar')}</div>
  </div>
  <aside class="cr-inspector" aria-label="Revision details" tabindex="-1">
   <section>${inspector}</section>
   ${session?`<section><h2>Session</h2><strong>${practice}</strong><p>${session.answered} of ${session.total} questions answered</p>
    <progress aria-label="Questions answered" value="${session.answered}" max="${session.total}"></progress></section>`:''}
  </aside></div></div>`;
}
