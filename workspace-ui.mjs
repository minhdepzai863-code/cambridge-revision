import {themeGlyph} from './theme-glyph.mjs';
const crest='<svg width="38" height="42" viewBox="0 0 40 44" aria-hidden="true"><path fill="#a9c2ff" d="M2 3h36v21q0 11-18 18Q2 35 2 24z"/><path stroke="#142346" stroke-width="2.5" d="M8 12q7 0 12 4 5-4 12-4v14q-7 0-12 4-5-4-12-4zm12 4v14" fill="none"/></svg>';
// The same destinations power the sidebar, keyboard search and open tabs.
/** @typedef {[route: string, title: string, glyph: string]} Destination */
/** @type {Array<[label: string, items: Destination[]]>} */
export const groups = [
 ['Workspace',[['home','Today','calendar']]],
 ['Practice',[['papers','Past papers','file'],['bank','Topical questions','folder'],['mcq','MCQ practice','check'],['builder','Exam builder','edit'],['practice','Focused study','play']]],
 ['Review',[['review','Review queue','repeat'],['mistakes','Mistakes','flag'],['bookmarks','Bookmarks','flag'],['saved-papers','Saved attempts','file'],['history','Study history','clock'],['analytics','Analytics','chart'],['overview','Study overview','chart']]],
 ['Plan',[['calendar','Study calendar','calendar'],['plan','Study plan','calendar'],['syllabus','Subjects & syllabus','check'],['syllabus-plan','Syllabus plans','book'],['exams','Examination plan','calendar'],['boundaries','Grade thresholds','flag'],['calculator','Grade targets','chart']]]
];

export function workspaceShell(c, content) {
 const {state,icon,esc,button,collapsed,subjects,account,cloud,due,title,path,tabs}=c;
 const current=({log:'papers',catalogue:'papers',detail:'saved-papers',onboarding:'home'})[state.route]||state.route;
 const item=([route,name,glyph],subject=false)=>{
  const active=subject?current==='syllabus'&&state.subject===route:current===route;
  const count=route==='review'?due:0;
  return `<button type="button" ${subject?'data-subject-go':'data-route'}="${route}" ${active?'aria-current="page"':''}
    title="${esc(name)}" aria-label="${esc(name)}${count?' · '+count+' due':''}">${icon(glyph)}<span>${esc(name)}</span>${count?'<small>'+count+'</small>':''}</button>`;
 };
 const group=(name,items,isSubject=false)=>`<details class="drawer-group" data-group="${name}" ${!collapsed.has(name)||items.some(([route])=>isSubject?current==='syllabus'&&state.subject===route:route===current)?'open':''}>
   <summary>${name}</summary>${items.map(entry=>item(entry,isSubject)).join('')}
   ${isSubject&&!items.length?button('Add subject','new-subject'):''}</details>`;
 const menu=state.menu;
 const links=['home','papers','bank','mcq','builder','review','calendar'];
 if(current==='papers')links.push('saved-papers');
 if(!links.includes(current)&&groups.some(([,items])=>items.some(([route])=>route===current)))links.push(current);
 const tools='<nav class="course-links-bar" aria-label="Paper tools">'+links.map(route=>item(groups.flatMap(g=>g[1]).find(d=>d[0]===route))).join('')+'</nav>';
 return `<div class="cr-shell course-mode">
  <aside id="workspace-navigation" class="study-drawer" ${menu?'role="dialog" aria-modal="true" aria-label="Workspace navigation"':'hidden'}>
   <header><a href="${path}#home" aria-label="Cambridge Revision">${crest}<span>Cambridge Revision</span></a>
    <button data-action="menu" id="close-navigation" aria-label="Close navigation">${icon('close')}</button>
   </header>
   <div class="drawer-pages">
    <nav aria-label="Main navigation">
     ${item(groups[0][1][0])}
     ${state.tabs.length>1?tabs:''}
     ${group('Subjects',subjects,true)}
     <div role="navigation" aria-label="Paper tools">${group(groups[1][0],groups[1][1])}</div>
     ${groups.slice(2).map(([name,items])=>group(name,items)).join('')}
    </nav>
   </div>
   <footer>
    ${item(['settings','Settings','settings'])}
    <button data-action="toggle-theme" class="mode-switch" aria-label="Switch light or dark appearance">${themeGlyph}</button>
    ${item(['profile','Profile','book'])}
    <button data-action="auth" aria-label="${cloud?'Cloud':'Local'} storage and account" title="${esc(account)}">${icon(cloud?'cloud':'check')}<span>${esc(account)}</span></button>
    ${cloud?'<button data-action="signout" aria-label="Sign out">'+icon('arrow')+'<span>Sign out</span></button>':''}
   </footer>
  </aside>
  ${menu?'<button class="cr-scrim" data-action="menu" aria-label="Close navigation" tabindex="-1"></button>':''}
  <div class="cr-content" ${menu?'inert':''}>
   <header class="topbar cr-bar">
    <button class="cr-menu" data-action="menu" aria-label="Open navigation" aria-controls="workspace-navigation" aria-expanded="${menu}">${icon('menu')}</button>
    <a class="course-brand" aria-label="Cambridge Revision" href="${path}#home">Cambridge Revision</a><div class="course-picker"></div>
    <span>${esc(title)}</span>
   <button type="button" class="cr-search" data-action="workspace-search" aria-label="Search workspace" aria-keyshortcuts="Control+k Meta+k">${icon('search')}<span>Search subjects and tools</span><kbd>Ctrl K</kbd></button>
    ${button('Guide','guide','cr-guide-trigger','aria-label="Open quick guide" aria-haspopup="dialog"')}
    ${state.route==='log'?'':button(icon('plus')+'<span>Log paper</span>','log','cr-log','aria-label="Log paper" title="Log paper"')}
    ${state.route==='home'?`<select aria-label="Qualification level" id="cr-level">${['all','AS','A2'].map(l=>`<option value="${l}" ${state.level===l?'selected':''}>${l==='all'?'AS + A2':l}</option>`).join('')}</select>`:''}
   </header>
   ${tools}
   <main id="main" tabindex="-1">${content}</main>
  </div></div>`;
}

export function openSearch({modal,subjects,icon,esc}){
 const entries=[...groups.flatMap(([,items])=>items),['settings','Settings & backup','settings'],['profile','Student profile','book'],...subjects];
 modal('Search workspace',`<input type="search" id="cr-query" aria-label="Find a subject or tool" placeholder="Find a subject or tool" autocomplete="off">
  <div class="cr-results">${entries.map(([key,name,glyph])=>`<button ${subjects.some(([code])=>code===key)?'data-subject-go':'data-route'}="${key}">${icon(glyph)}${esc(name)}</button>`).join('')}</div>
  <p role="status" id="cr-no-results" hidden>No matching tools or subjects.</p>`);
 const query=/** @type {HTMLInputElement} */(document.querySelector('#cr-query'));
 const buttons=Array.from(document.querySelectorAll('.cr-results button'),el=>/** @type {HTMLButtonElement} */(el));
 query.oninput=()=>{
  for(const b of buttons)b.hidden=!b.textContent.toLowerCase().includes(query.value.trim().toLowerCase());
  document.getElementById('cr-no-results').hidden=buttons.some(b=>!b.hidden);
 };
 query.onkeydown=e=>{
  const first=buttons.find(b=>!b.hidden);
  if(e.key==='Enter')first?.click();
  if(e.key==='ArrowDown')first?.focus();
 };
 query.focus();
}
