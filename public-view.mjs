import {themeGlyph} from './theme-glyph.mjs';
import {workedNotebook,animateWriting} from './handwriting.mjs';
const courses=[['9702','Physics','12',2],['9709','Mathematics','11',1],['9702','Physics','12',5],['9618','Computer Science','12',1],['9709','Mathematics','11',2]];
const subjects=[['9700','Biology'],...courses.slice(1,4),['9701','Chemistry'],['9231','Further Mathematics']];
function frontPage(){
 return `<section class="cr-intro" aria-labelledby="landing-headline">
  <div class="cr-sky" aria-hidden="true"></div>
  <div class="intro-content">
   <span class="intro-kicker">${book} Cambridge International AS &amp; A Level</span>
   <h1 id="landing-headline">Make every <span>paper count.<svg viewBox="0 0 300 20" aria-hidden="true"><path d="M4 16Q120 -1 294 9" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg></span></h1>
   <p>Practise by topic, build a paper and track your marks.</p>
   <a class="intro-start" href="/workspace#bank">Browse questions <span aria-hidden="true">→</span></a>
   <div class="intro-stats">9,691 questions <i></i> 2,962 papers <i></i> 6 subjects</div>
  </div>
  <div class="paper-fan" aria-label="Browse by subject">${courses.map(([code,name,part,num],i)=>`<a class="fan-item" href="/workspace?subject=${code}#bank" aria-label="Browse ${name} questions${i===0||i===4?" · Q"+num:""}" style="--n:${i-2};--rise:${Math.abs(i-2)};--delay:${Math.abs(i-2)*85}ms">
   <div class="fan-paper"><small>AS &amp; A LEVEL <b>${code}</b></small><strong>${name}</strong><span>${code}/${part}/M/J/24 · Q${num}</span><img src="/assets/${code}-s24-${part}-q${num}.webp" alt=""></div></a>`).join('')}</div>

 </section>`;
}

import {mark as book} from './brand.mjs';
const appearance = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>';
const brand = `<a class="folio-brand" href="/"><span class="folio-mark">${book}</span><span>paperward.<small>Independent study workspace</small></span></a>`;

const appearanceButton=()=>`<button type="button" class="btn quiet folio-theme" data-action="public-theme" aria-label="Switch light or dark appearance">${themeGlyph}</button>`;
export function publicShell(content, signedIn = false, landing = false, accountPath = '') {
  return `<div class="public-folio${landing?' revision-landing':accountPath?' account-entry':''}"><header class="folio-top"><div class="folio-width">
    ${brand}<nav aria-label="Public navigation">
    ${landing ? `<form class="subject-find" action="/workspace#bank" role="search"><input type="search" name="q" aria-label="Find a subject or paper" placeholder="Subject or paper code" list="landing-subjects" maxlength="80" required><datalist id="landing-subjects">${subjects.map(([code,name])=>`<option value="${name} (${code})"></option>`).join('')}</datalist><button aria-label="Search questions"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></button></form><a class="folio-nav-detail" href="/workspace#papers">Past papers</a>` : ''}
    ${appearanceButton()}
    ${landing?`<details class="folio-appearance"><summary class="folio-theme" aria-label="Landing page options">${appearance}</summary><div class="folio-appearance-options"><a class="folio-compact-link" href="#method">How it works</a><a class="folio-compact-link" href="#preview">Progress</a><a class="folio-compact-link" href="#cambridge">About</a><label><input type="checkbox" data-film-control> Enable animations</label></div></details>`:''}
    ${signedIn ? '<a class="btn primary" href="/dashboard">Open dashboard</a>' : `<a class="btn quiet" href="/login"${accountPath==="/login"?' aria-current="page"':''}>Log in</a><a class="btn primary" href="/signup" data-entry-cta${accountPath==="/signup"?' aria-current="page"':''}>Start revising</a>`}
    </nav></div></header>
    <main id="main" tabindex="-1">${content}</main>
    <footer id="cambridge" class="folio-width folio-footer"><span>${book} paperward.</span><span>Independent tool for Cambridge International AS &amp; A Level. No institutional affiliation.</span><a href="/workspace">Local workspace</a></footer>
  </div>`;
}

// Source: Cambridge International 9709/11, May/June 2024, Q1 and its published mark scheme.
export const demoQuestions = [
  {number:'1(a)',marks:2,max:2,topic:'Quadratics'},
  {number:'1(b)',marks:2,max:3,topic:'Quadratics'}
];
const samples=[
 ['1.4 · Scalars and vectors','9702-s24-12-q1','Physics · 9702/12/M/J/24 Q1',1,'MCQ',1],
 ['2.1 · Motion','9702-s24-12-q5','Physics · 9702/12/M/J/24 Q5',1,'MCQ',2],
 ['1.1 · Quadratics','9709-s24-11-q1','Mathematics · 9709/11/M/J/24 Q1',5,'FRQ',2]
];
const scan=i=>`<img src="/assets/${samples[i][1]}.webp" alt="${samples[i][2]}" loading="lazy">`;
function preview(key,index=key==="papers"?1:0,expanded=false){
 const [,,ref,marks,type,demand]=samples[index];
 if(key==='bank')return `<label>Topic <select aria-label="Preview a topic">${samples.map(([t],i)=>`<option value="${i}" ${index===i?'selected':''}>${t}</option>`).join('')}</select></label><div class="pw-row">${ref} · ${type} · ${demand}/5 difficulty · ${marks} ${marks===1?'mark':'marks'}</div><div class="pw-crop">${scan(index)}</div>`;
 if(key==='papers')return `<b>May / June 2024</b>${['9702/12','9709/11','9618/12'].map((id,i)=>`<div class="pw-row">${['Physics','Maths','Computing'][i]} · ${id}<button data-sheet="${i}" aria-pressed="${!expanded&&index===i}" aria-label="Show ${id} question">QP</button><button data-key="${i}" aria-pressed="${expanded&&index===i}" aria-label="Show ${id} scheme">MS</button></div>`).join('')}<div class="pw-result" role="status">${expanded?index===0?'Q1 · C — A scalar has magnitude only.':`<div class="pw-crop"><img src="/assets/${index===1?"9709-s24-11-q1":"9618-s24-12-q1"}-scheme.webp" alt="Mark scheme · question 1"></div>`:`<div class="pw-crop">${index===2?'<img src="/assets/9618-s24-12-q1.webp" alt="Computing question 1">':scan(index?2:0)}</div>`}</div>`;
 if(key==='builder'){
  const order=[0,1,2].map(i=>samples[(index+i)%3]);
  return expanded?`<button data-close>← Edit order</button><div class="pw-print">${order.map(q=>scan(samples.indexOf(q))).join('')}</div>`:
  `<b>Your paper · ${order.reduce((n,q)=>n+q[3],0)} marks</b>${order.map(q=>`<div class="pw-row" data-ref="${q[1]}">${q[2].split(' · ')[1]} <em>${q[4]} · ${q[3]}</em></div>`).join('')}<div class="pw-row"><button data-reorder>First to last</button><button data-print>Print preview</button></div>`;
 }
 return `<b>June 2026 · Example plan</b><div class="pw-month">${[...'MTWTFSS'].map(d=>'<i>'+d+'</i>').join('')}${Array.from({length:30},(_,i)=>`<i class="${i===17?'exam':expanded&&i===13?'session':''}">${i+1}</i>`).join('')}</div><div class="pw-row">18 · Physics exam <button data-schedule aria-pressed="${expanded}">${expanded?'14 · Retake added ✓':'+ Plan retake'}</button></div>`;
}
function featureScene(key){
 return `<div class="feature-stage demo-stage"><section class="pw-demo" data-demo="${key}">${preview(key)}</section></div>`;
}
function mountExamples(landing,signal){
 for(const box of landing.querySelectorAll('[data-demo]')){
  let index=box.dataset.demo==="papers"?1:0,expanded=false;
  function update(e){
   const el=e.target.closest('button,select');
   if(!el||el.matches('select')!==(e.type==='change'))return;
   const before=Array.from(box.querySelectorAll('[data-ref]'),r=>r.dataset.ref);
   const d=el.dataset;
   if(d.reorder!==undefined)index=(index+1)%3;
   else if(el.matches('select'))index=Number(el.value);
   else if(d.schedule!==undefined)expanded=!expanded;
   else if(d.key!==undefined||d.sheet!==undefined){expanded=d.key!==undefined;index=Number(d.key??d.sheet)}
   else expanded=d.print!==undefined;
   const next=el.matches('select')?'select':d.print!==undefined?'[data-close]':d.close!==undefined?'[data-print]':'[data-'+Object.keys(d)[0]+'="'+Object.values(d)[0]+'"]';
   box.innerHTML=preview(box.dataset.demo,index,expanded);
   box.querySelector(next)?.focus({preventScroll:true});
   if(!landing.classList.contains('still')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    if(d.reorder!==undefined)box.querySelectorAll('[data-ref]').forEach((row,i)=>row.animate([{translate:'0 '+(before.indexOf(row.dataset.ref)-i)*100+'%'},{translate:'0 0'}],{duration:360,easing:'ease-out'}));
    else (box.querySelector('.pw-result,.pw-crop,.session,.pw-print')||box).animate([{opacity:.45,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:300});
   }
  }
  box.addEventListener('click',update,{signal});box.addEventListener('change',update,{signal});
 }
}

const demoSteps = ['Simplify','Factorise','Correct','Check'];
function paperWalkthrough() {
  const scenes = [
    ['Make the coefficient 1','Divide every term by 3. The roots stay the same.'],
    ['Find the two factors','Set each factor equal to zero.'],
    ['Recover the missing root','A real square cannot equal −1. Both signs of √5 are solutions.'],
    ['Substitute both answers','Both roots satisfy the original equation.']
  ];
  return `<section class="landing-walkthrough paper-walkthrough" id="features" aria-label="Past-paper walkthrough">
    <header class="demo-mast">
      <strong>Mathematics · Paper 11 Q1(b)</strong><span>May/June 2024</span>
    </header>
    <div class="demo-rail" role="tablist" aria-label="Paper walkthrough steps">${demoSteps.map((label,i)=>`<button type="button" role="tab" id="demo-step-${i}" aria-controls="demo-panel-${i}" aria-selected="${i===0}" tabindex="${i===0?0:-1}"><span aria-hidden="true">0${i+1}</span>${label}</button>`).join('')}</div>
    <div class="demo-scenes">
      ${scenes.map(([title, description], index)=>`<section class="demo-scene" role="tabpanel" id="demo-panel-${index}" aria-labelledby="demo-step-${index}" tabindex="0"${index?' hidden':''}>
        <h3>${title}</h3><p>${description}</p><div class="demo-evidence">${workedNotebook(index)}</div>
      </section>`).join('')}
    </div>
    <footer class="demo-controls"><span data-demo-position>Step 1 of 4</span><button type="button" data-demo-play aria-label="Play walkthrough">▶ Play</button></footer>
  </section>`;
}

export function bindPreviewTabs(group, onChange = () => {}, allowMotion = () => true) {
  const tabs = [...group.querySelectorAll('[role="tab"]')];
  const panels = tabs.map(tab=>group.querySelector('#'+tab.getAttribute('aria-controls')));
  let active = tabs.findIndex(tab=>tab.getAttribute('aria-selected')==='true');
  let animation;
  function select(index,{focus=false,motion=false}={}) {
    if (index!==active) {
      animation?.cancel();
      const direction = index>active?1:-1;
      active = index;
      tabs.forEach((tab,i)=>{
        tab.setAttribute('aria-selected', String(i===index));
        tab.tabIndex = i===index?0:-1;
        panels[i].hidden = i!==index;
      });
      const incoming = panels[index];
      if (motion && allowMotion() && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        animation = incoming?.animate?.([
          {opacity:.8,transform:`translateX(${direction*6}px)`},
          {opacity:1,transform:'translateX(0)'}
        ], {duration:180,easing:'cubic-bezier(.2,.7,.3,1)'});
      }
      onChange(index);
    }
    if (focus) tabs[index].focus({preventScroll:true});
  }
  tabs.forEach((tab,index)=>{
    tab.addEventListener('click',event=>select(index,{motion:event.detail>0}));
    tab.addEventListener('keydown',event=>{
      const shortcuts={ArrowRight:(index+1)%tabs.length,ArrowLeft:(index+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1};
      if (!Object.hasOwn(shortcuts,event.key)) return;
      event.preventDefault();
      select(shortcuts[event.key],{focus:true});
    });
  });
  return select;
}

export function initPaperWalkthrough(root) {
  const landing = root.querySelector('.revision-landing');
  if (!landing) return;
  const lifetime = new AbortController();
  const {signal} = lifetime;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tour = landing.querySelector('.paper-walkthrough');
  const control = landing.querySelector('[data-film-control]');
  const playback = tour.querySelector('[data-demo-play]');
  const position = tour.querySelector('[data-demo-position]');
  const dashboard = landing.querySelector('.landing-progress-detail');
  dashboard?.querySelector('summary').addEventListener('click',event=>{
    if(!event.detail||dashboard.open)return;
    requestAnimationFrame(()=>{
      if(!dashboard.open||dashboard.getBoundingClientRect().bottom<=innerHeight)return;
      dashboard.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
    });
  },{signal});

  let active = 0;
  let timer;
  let playing = false;
  let motion = !reduced.matches;
  let fromPlayback = false, automatic = true, visible = false;


  const intro=landing.querySelector('.cr-intro');
  const observer=new IntersectionObserver(([entry])=>intro.classList.toggle('offscreen',!entry.isIntersecting));
  observer.observe(intro);
  const fan=intro.querySelector('.paper-fan');
  const tilt=event=>{
   if(reduced.matches||!motion||event.pointerType!=='mouse')return;
   const offset=(event.clientX/innerWidth-.5)*16;
   fan.style.transform='translate3d('+offset+'px,0,0)';
  };
  intro.addEventListener('pointermove',tilt,{signal});
  intro.addEventListener('pointerleave',()=>fan.style.transform='',{signal});
  signal.addEventListener('abort',()=>observer.disconnect());
  function refresh(){
    landing.classList.toggle('still',!motion||reduced.matches);
    if(!motion||reduced.matches)fan.style.transform='';

  }
  refresh();
  mountExamples(landing,signal);
  const sample=landing.querySelector('.sample-lab');
  sample.addEventListener('submit',event=>{
    event.preventDefault();
    const correct=new FormData(sample).get('range')==='A';
    sample.querySelector('output').textContent=correct?'Correct — the range is 2.4 m.':'The correct answer is A — 2.4 m.';
    sample.classList.add('solved');
    sample.querySelector('.projectile-work').hidden=false;
    sample.querySelector('[value="A"]').closest('label').classList.add('is-correct');
    if(!correct)sample.querySelector('input:checked')?.closest('label').classList.add('is-incorrect');

  },{signal});
  sample.addEventListener('change',()=>{
    sample.classList.remove('solved');
    sample.querySelector('output').textContent='';
    sample.querySelector('.projectile-work').hidden=true;
    sample.querySelectorAll('.answers label').forEach(label=>label.classList.remove('is-correct','is-incorrect'));
  },{signal});
  const select = bindPreviewTabs(tour, index => {
    tour.querySelectorAll('.ink-page').forEach(page=>page.stopPen?.());
    active = index;
    position.textContent=`Step ${active+1} of ${demoSteps.length}`;
    if (!fromPlayback) { automatic = false; stop(); }
    if (fromPlayback) animateWriting(tour.querySelector('#demo-panel-'+index+' .ink-page'),()=>motion&&!reduced.matches);
    refreshPlayback();
  }, () => motion);

  function refreshPlayback(){
    playback.disabled=!motion||reduced.matches;
    const label=playing?'Pause':active===demoSteps.length-1?'Replay':'Play';
    playback.textContent=(playing?'Ⅱ ':'▶ ')+label;
    playback.setAttribute('aria-label',label+' walkthrough');
  }

  function stop() {
    clearTimeout(timer);
    playing = false;
    tour.querySelector('.demo-scene:not([hidden]) .ink-page')?.stopPen?.();
    refreshPlayback();
  }

  function advance() {
    timer = setTimeout(() => {
      if (active === demoSteps.length - 1) {
        automatic = false;
        stop();
        return;
      }
      fromPlayback = true;
      select(active + 1, {motion:true});
      fromPlayback = false;
      advance();
    }, 4900);
  }

  const appear=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      entry.target.classList.add('on-stage');
      appear.unobserve(entry.target);
    }
  },{threshold:.22});

  landing.querySelectorAll('.study-tour article, .retake-chart, .lesson>div, .tour-wrap, .cam-finish').forEach(el=>appear.observe(el));
  signal.addEventListener('abort',()=>{appear.disconnect();watch.disconnect();landing.querySelectorAll('.ink-page').forEach(page=>page.stopPen?.())});
  function startPlayback() {
    if (playing) return;
    if (active === demoSteps.length - 1){
      fromPlayback=true;
      select(0, {motion:true});
      fromPlayback=false;
    }else animateWriting(tour.querySelector('.demo-scene:not([hidden]) .ink-page'),()=>motion&&!reduced.matches);
    playing = true;
    refreshPlayback();
    advance();
  }
  function syncPlayback() {
    if (!visible || document.hidden || !motion || reduced.matches) {
      if (playing) stop();
    } else if (automatic) startPlayback();
    refreshPlayback();
  }
  const watch = new IntersectionObserver(([entry])=>{
    visible = entry.intersectionRatio >= .3;
    if (visible) tour.classList.add('on-stage');
    syncPlayback();
  }, {threshold:.3});
  watch.observe(tour);
  control.checked = motion;
  control.addEventListener('change', () => { motion = control.checked; refresh(); syncPlayback(); }, {signal});
  reduced.addEventListener('change', () => { motion = control.checked = !reduced.matches; refresh(); syncPlayback(); }, {signal});
  document.addEventListener('visibilitychange', syncPlayback, {signal});
  tour.addEventListener('focusin', event => { if(event.target!==playback){automatic = false; stop();} }, {signal});
  playback.addEventListener('click',()=>{
    automatic=!playing;
    if(playing)stop();
    else if(motion&&!reduced.matches)startPlayback();
  },{signal});
  refreshPlayback();
  landing.querySelectorAll('.folio-compact-link').forEach(link=>link.addEventListener('click',()=>{
    link.closest('details').open = false;
  },{signal}));
  return () => {

    stop();

    lifetime.abort();
  };
}

export function landingView(signedIn, dashboard, evidence) {
  const start = signedIn ? '/dashboard' : '/signup';
  const action = signedIn ? 'Open dashboard' : 'Start revising';
  const stories = [
    ['bank','01 / Topical questions','Choose a chapter.','Choose a Physics topic and paper to see the original exam questions.','Practise by topic'],
    ['papers','02 / Past papers','Check each mark.','Find a paper by session and variant. Open the matching mark scheme to check your work.','Find a paper'],
    ['builder','03 / Exam builder','Set your own paper.','Pick individual questions or draw a set by difficulty. Change their order and download a single printable PDF.','Build an exam'],
    ['calendar','04 / Revision calendar','Plan the next attempt.','Put a retake on your calendar and see how it fits around your other subjects.','Open the calendar']
  ];
  return publicShell(`${frontPage()}
<section class="lesson"><div>
 <div><small>PHYSICS &nbsp; / &nbsp; 9702</small><h2>Read the question.<br>Try the maths.<br><span>Check your work.</span></h2>
 <p>Try a short projectile-motion problem, then compare your answer with the worked solution.</p>
 <a href="/workspace#mcq">Start practising →</a></div>
 <form class="sample-lab" id="sample-question">
 <header><strong>Physics · AS Level</strong><span>Original practice example</span></header>
 <div><small>Kinematics · Projectile motion</small>
 <p class="projectile-question">A ball rolls horizontally off a platform 1.8 m above the ground at 4.0 m s<sup>−1</sup>. Find its horizontal range. Ignore air resistance and take <i>g</i> = 10 m s<sup>−2</sup>.</p>
 <svg class="projectile-diagram" viewBox="0 0 480 204" role="img" aria-label="Ball leaves a platform horizontally at 4.0 metres per second, drops 1.8 metres to the ground along a curved path, and travels an unknown horizontal distance R.">
   <defs><marker id="velocity-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path fill="currentColor" d="M0 0L6 3L0 6Z"/></marker></defs>
   <path class="projectile-platform" d="M48 45H112V162H48Z"/><path class="projectile-ground" d="M28 162H455"/>
   <path class="projectile-dimension" d="M66 48V159M61 48H71M61 159H71M113 182H411M113 177V187M411 177V187"/>
   <path class="projectile-flight" d="M112 38Q262 38 411 162"/>
   <circle class="projectile-ball" cx="112" cy="38" r="7"/><path class="projectile-vector" d="M123 38H218" marker-end="url(#velocity-arrow)"/>
   <text x="150" y="26" class="projectile-label">4.0 m s⁻¹</text><text x="58" y="108" text-anchor="end" class="projectile-label">1.8 m</text>
   <circle class="projectile-landing" cx="411" cy="162" r="4"/><text x="262" y="198" text-anchor="middle" class="projectile-label">R = ?</text>
 </svg>
 <div class="answers">${['2.4 m','1.2 m','3.6 m','7.2 m'].map((value,i)=>`<label><input type="radio" name="range" value="${'ABCD'[i]}" required><span>${'ABCD'[i]}</span> ${value}</label>`).join('')}</div>
 <footer><output role="status"></output><button type="submit">Check answer</button></footer>
 <section class="projectile-work" hidden aria-label="Worked solution"><h3>Worked solution</h3><ol><li><span>Vertical motion</span><strong>1.8 = ½ × 10 × t²</strong><small>Initial vertical velocity is zero.</small></li><li><span>Time of flight</span><strong>t = √(1.8 ÷ 5) = 0.60 s</strong></li><li><span>Horizontal range</span><strong>R = 4.0 × 0.60 = 2.4 m</strong><small>Horizontal velocity remains constant.</small></li></ol></section></div></form>
 </div></section>
  <section class="study-tour" aria-label="Workspace tour">
   ${stories.map(([key,label,title,body,cta])=>`<article id="tour-${key}"><div><small>${label}</small><h2>${title}</h2><p>${body}</p><a href="/workspace#${key==='scheme'?'bank':key}">${cta} &rarr;</a></div>${featureScene(key)}</article>`).join('')}
  </section>
  <div class="folio-width landing-content">
    <section class="tour-wrap" id="method"><div><p class="course-label">Worked example</p><h2>Find the <em>missing root.</em></h2><p>Follow the complete solution to a genuine Pure Mathematics question. The working builds line by line until both roots are checked.</p></div>${paperWalkthrough()}</section>
    <section class="landing-dashboard-section" id="preview" aria-labelledby="progress-story">
      <header><p class="course-label">06 / Progress</p><h2 id="progress-story">See your marks <em>climb.</em></h2><p>In this example, four attempts took the score from 52 to 68 out of 75. Review the corrections before you try the paper again.</p></header>
      <div class="landing-trail">
        ${evidence.trail}
        <details class="landing-progress-detail">
          <summary>Explore the sample dashboard</summary>
          <figure class="folio-preview landing-dashboard" aria-label="Example marks, score trend and study activity"><figcaption>Example results</figcaption><div class="landing-dashboard-body" inert>${dashboard}</div></figure>
        </details>
      </div>
    </section>
  <nav aria-label="Revision tools" class="study-paths">
    <a href="/workspace#papers"><span><strong>Past papers ↗</strong><small>Find a paper and its mark scheme</small></span></a>
    <a href="/workspace#bank"><span><strong>Topical questions ↗</strong><small>Focus on one syllabus topic</small></span></a>
    <a href="/workspace#builder"><span><strong>Exam builder ↗</strong><small>Choose questions for a printable test</small></span></a>
  </nav>
    <section class="cam-finish"><div><h2>Ready for your <em>next paper?</em></h2><a class="btn primary" href="${start}" data-entry-cta>${action} &rarr;</a></div><div class="today-preview"><img class="preview-day" loading="lazy" src="/assets/pw-day.webp" alt="Today dashboard with subject progress and revision queue" width="1280" height="800"><img class="preview-night" loading="lazy" src="/assets/pw-night.webp" alt="Today dashboard with subject progress and revision queue" width="1280" height="800"></div></section>
  </div>`, signedIn, true);
}

const accounts = {
  '/login': ['Log in', 'Enter your email and password to continue.'],
  '/signup': ['Create your account', 'Choose a password with at least 8 characters.'],
  '/forgot-password': ['Reset your password', 'Enter your account email to request a recovery link.'],
  '/reset-password': ['Choose a new password', 'Use at least eight characters.']
};

export function accountView(path, esc, message = '', recovery = false) {
  const [title, intro] = accounts[path];
  const signup = path === '/signup', forgot = path === '/forgot-password', reset = path === '/reset-password';
  const label = forgot ? 'Send recovery link' : reset ? 'Save new password' : title;
  return publicShell(`<div class="folio-width account-layout"><aside class="account-aside">
    <h2>${signup?'Your revision,<br><span>in one place.</span>':'Pick up where<br><span>you left off.</span>'}</h2>
    <p>Keep your past papers, study plan and corrections together across devices.</p>
    <img src="/assets/river-cam.svg" alt="" width="800" height="420">
  </aside><section class="account-form"><h1 tabindex="-1">${title}</h1><p>${intro}</p>
    ${message ? `<div class="notice" role="status">${esc(message)}</div>` : ''}
    ${reset && !recovery ? '<p>This recovery link is unavailable. Request a new one to continue.</p><a class="btn primary" href="/forgot-password">Request a new link</a>' :
    `<form id="account-form" data-screen="${path}">${reset ? '' : '<label class="field"><span>Email address</span><input type="email" name="email" autocomplete="email" required maxlength="254"></label>'}
    ${forgot ? '' : `<label class="field"><span>${reset ? 'New password' : 'Password'}</span><input type="password" name="password" autocomplete="${signup || reset ? 'new-password' : 'current-password'}" ${signup || reset ? 'minlength="8"' : ''} required></label>`}
    ${reset ? '<label class="field"><span>Confirm password</span><input type="password" name="confirmation" autocomplete="new-password" required minlength="8"></label>' : ''}
    <p class="account-error" role="alert" hidden></p><button class="btn primary" type="submit">${label}</button></form>`}
    <div class="account-links">${path === '/login' ? '<a href="/forgot-password">Forgot password?</a><a href="/signup">Create an account</a><a href="/workspace">Use locally</a>' : '<a href="/login">Back to log in</a>'}</div>
  </section></div>`, false, false, path);
}
