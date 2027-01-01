import {themeGlyph} from './theme-glyph.mjs';
import {notebook,animateWriting} from './handwriting.mjs';
const courses=[
 ['9700','Biology','Cell structure','Identify the structures labelled A and B.','<ellipse cx="147" cy="65" rx="87" ry="48"/><ellipse cx="135" cy="64" rx="27" ry="23"/><circle cx="131" cy="59" r="7"/><path d="M130 60 50 15H30M220 90l40 18h18M170 45q15-20 30 0t-30 0M90 72q12-21 15 0t-15 0"/><text x="16" y="18">A</text><text x="280" y="112">B</text>'],
 ['9709','Mathematics','Pure Mathematics 1','Find the coordinates of the turning point.','<path d="M18 95H286m-5-4 5 4-5 4M80 132V8l-4 6m4-6 4 6M39 127Q150-79 261 127"/><text x="90" y="13">y</text><text x="287" y="108">x</text><text x="177" y="24">y = f(x)</text>'],
 ['9702','Physics','Kinematics','A ball is launched horizontally from a table.','<path d="M16 40H97V122H286M16 122H97M24 43V119m-4-6 4 6 4-6M20 49l4-6 4 6M108 30H178l-6-4m6 4-6 4"/><circle class="projectile" fill="#243353" cx="97" cy="30" r="9"/><path stroke-dasharray="4 4" d="M97 30Q177.5 30 258 122"/><text x="124" y="20">4 m/s</text><text x="32" y="85">1.8 m</text>'],
 ['9618','Computer Science','Logic gates','Complete the truth table for the circuit.','<path d="M37 30h50M37 60h50M87 14h22a32 32 0 0 1 0 64H87zM141 46h26v18h29M37 100h159M185 49Q208 82 185 115Q231 115 253 82Q231 49 185 49ZM253 82h25"/><text x="19" y="34">A</text><text x="19" y="64">B</text><text x="19" y="104">C</text><text x="281" y="86">X</text>'],
 ['9701','Chemistry','Energetics','Sketch the reaction pathway with a catalyst.','<path d="M32 9V118H281M43 68h40C137 68 121 12 158 12S188 96 232 96H271"/><text x="46" y="58">Reactants</text><text x="212" y="84">Products</text>']
];
const subjects=[...courses,['9231','Further Mathematics']];
function frontPage(){
 return `<section class="cr-intro" aria-labelledby="landing-headline">
  <div class="cr-sky" aria-hidden="true"></div>
  <div class="intro-content">
   <span class="intro-kicker">${book} Cambridge International AS &amp; A Level</span>
   <h1 id="landing-headline">Past papers, <span>by topic.<svg viewBox="0 0 300 20" aria-hidden="true"><path d="M4 16Q120 -1 294 9" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg></span></h1>
   <p>Choose a chapter, try a question and check the mark scheme.</p>
   <a class="intro-start" href="/workspace#bank">Browse questions <span aria-hidden="true">→</span></a>
   <div class="intro-stats">9,691 questions <i></i> 2,962 papers <i></i> 6 subjects</div>
  </div>
  <div class="paper-fan" aria-label="Browse by subject">${courses.map(([code,name,title,prompt,diagram],i)=>`<a class="fan-item" href="/workspace?subject=${code}#bank" aria-label="Browse ${name} questions" style="--n:${i-2};--rise:${Math.abs(i-2)};--delay:${Math.abs(i-2)*85}ms">
   <div class="fan-paper"><small>AS &amp; A LEVEL <b>${code}</b></small><strong>${name}</strong><span>${title}</span>
   <svg viewBox="0 0 300 140" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">${diagram}</svg>
   <p>${prompt}</p><div class="paper-rules"></div></div></a>`).join('')}</div>
  <nav class="subject-row" aria-label="All subjects">${subjects.map(([code,name])=>`<a href="/workspace?subject=${code}#bank">${name} <small>${code}</small></a>`).join('')}</nav>
 </section>`;
}

const book = '<svg width="38" height="42" viewBox="0 0 40 44" aria-hidden="true"><path fill="#a9c2ff" d="M2 3h36v21q0 11-18 18Q2 35 2 24z"/><path stroke="#142346" stroke-width="2.5" d="M8 12q7 0 12 4 5-4 12-4v14q-7 0-12 4-5-4-12-4zm12 4v14" fill="none"/></svg>';
const appearance = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>';
const brand = `<a class="folio-brand" href="/"><span class="folio-mark">${book}</span><span>Cambridge Revision<small>Independent study workspace</small></span></a>`;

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
    <footer id="cambridge" class="folio-width folio-footer"><span>Cambridge Revision</span><span>Independent tool for Cambridge International AS &amp; A Level. No institutional affiliation.</span><a href="/workspace">Local workspace</a></footer>
  </div>`;
}

// Source: Cambridge International 9709/11, May/June 2024, Q1 and its published mark scheme.
export const demoQuestions = [
  {number:'1(a)',marks:2,max:2,topic:'Quadratics'},
  {number:'1(b)',marks:2,max:3,topic:'Quadratics'}
];
function featureScene(key){
 const visuals={
  bank:'<b>AS Physics · 9702</b><span>1 &nbsp; Physical quantities and units</span><span>2 &nbsp; Kinematics</span><span>3 &nbsp; Dynamics</span><strong>2.1 &nbsp; Equations of motion →</strong>',
  scheme:'<b>Mark scheme · Kinematics</b><span>Time of flight &nbsp; &nbsp; 0.60 s</span><span>Horizontal distance &nbsp; &nbsp; 2.4 m</span><strong>✓ &nbsp; 2 marks earned</strong>',
  builder:'<b>Your paper</b><span>01 &nbsp; Kinematics</span><span>02 &nbsp; Forces and motion</span><span>03 &nbsp; Energy</span><strong>↓ &nbsp; Physics practice.pdf</strong>',
  calendar:'<b>Revision calendar</b><div>'+Array.from({length:21},(_,i)=>'<i>'+ (i+1)+'</i>').join('')+'</div><strong>14 &nbsp; · &nbsp; Retake Physics</strong>'
 };
 return '<div class="feature-stage '+key+'" aria-hidden="true"><div>'+visuals[key]+'</div></div>';
}

const demoSteps = ['Simplify','Factorise','Correct','Check'];
function paperWalkthrough() {
  const scenes = [
    ['Make the coefficient 1','Divide every term by 3. The roots stay the same.',notebook('start')],
    ['Find the two factors','A real number squared cannot equal −1.',notebook('factor')],
    ['Recover the missing root','Both signs give 5 when squared. Writing only the positive root loses a mark.',notebook('fix')],
    ['Substitute both answers','Both roots satisfy the original equation.',notebook('review')]
  ];
  return `<section class="landing-walkthrough paper-walkthrough" id="features" aria-label="Past-paper walkthrough">
    <header class="demo-mast">
      <strong>Mathematics · Paper 11</strong><span>May/June 2024</span>
    </header>
    <div class="demo-rail" role="tablist" aria-label="Paper walkthrough steps">${demoSteps.map((label,i)=>`<button type="button" role="tab" id="demo-step-${i}" aria-controls="demo-panel-${i}" aria-selected="${i===0}" tabindex="${i===0?0:-1}"><span aria-hidden="true">0${i+1}</span>${label}</button>`).join('')}</div>
    <div class="demo-scenes">
      ${scenes.map(([title, description, scene], index)=>`<section class="demo-scene" role="tabpanel" id="demo-panel-${index}" aria-labelledby="demo-step-${index}" tabindex="0"${index?' hidden':''}>
        <h3>${title}</h3><p>${description}</p><div class="demo-evidence">${scene}</div>
      </section>`).join('')}
    </div>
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
  const sample=landing.querySelector('.sample-lab');
  sample.addEventListener('submit',event=>{
    event.preventDefault();
    const correct=new FormData(sample).get('range')==='2.4';
    sample.querySelector('output').textContent=correct?'Correct! 2.4 m':'The ball travels 2.4 m in 0.6 s.';
    sample.classList.add('solved');
    animateWriting(sample.querySelector('.ink-page'),()=>motion&&!reduced.matches);
  },{signal});
  sample.addEventListener('change',()=>{
    sample.classList.remove('solved');
    sample.querySelector('output').textContent='';
  },{signal});
  const select = bindPreviewTabs(tour, index => {
    active = index;
    animateWriting(tour.querySelector('#demo-panel-'+index+' .ink-page'),()=>motion&&!reduced.matches);
    if (!fromPlayback) { automatic = false; stop(); }
  }, () => motion);


  function stop() {
    clearTimeout(timer);
    playing = false;
  }

  function advance() {
    if (active === demoSteps.length - 1) {
      automatic = false;
      stop();
      return;
    }
    timer = setTimeout(() => {
      fromPlayback = true;
      select(active + 1, {motion:true});
      fromPlayback = false;
      advance();
    }, active === 0 ? 5100 : 6500);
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
    if (active === demoSteps.length - 1) select(0, {motion:true});
    else animateWriting(tour.querySelector('.demo-scene:not([hidden]) .ink-page'),()=>motion&&!reduced.matches);
    playing = true;
    advance();
  }
  function syncPlayback() {
    if (!visible || document.hidden || !motion || reduced.matches) {
      if (playing) {
        stop();
        tour.querySelector('.demo-scene:not([hidden]) .ink-page')?.stopPen?.();
      }
    } else if (automatic) startPlayback();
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
  tour.addEventListener('focusin', () => { automatic = false; stop(); }, {signal});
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
    ['scheme','02 / Mark schemes','Check each mark.','Compare your working with the published scheme. See which steps earned marks before moving on.','Open topical questions'],
    ['builder','03 / Exam builder','Set your own paper.','Pick individual questions or draw a set by difficulty. Change their order and download a single printable PDF.','Build an exam'],
    ['calendar','04 / Revision calendar','Plan the next attempt.','Put a retake on your calendar and see how it fits around your other subjects.','Open the calendar']
  ];
  return publicShell(`${frontPage()}
<section class="lesson"><div>
 <div><small>PHYSICS &nbsp; / &nbsp; 9702</small><h2>Read the question.<br>Try the maths.<br><span>Check your work.</span></h2>
 <p>Try this short mechanics problem. Choose an answer to see the calculation, then practise with real past papers.</p>
 <a href="/workspace#mcq">Start practising →</a></div>
 <form class="sample-lab" id="sample-question">
 <header><strong>Physics · AS Level</strong><span>01 / 01</span></header>
 <div><small>Kinematics &nbsp; · &nbsp; 1 mark</small>
 <p>A ball rolls off a 1.8 m high ledge at 4 m/s. How far from the base does it land? Use g = 10 m/s² and ignore air resistance.</p>
 <div class="physics-notes"><svg viewBox="0 0 270 200" role="img" aria-label="Horizontal launch from a ledge. Find the horizontal range.">
 <path d="M8 49H83V169H254 M7 169H83 M69 49v120" stroke="#a5acb8" fill="none"/>
 <path d="M83 39h67l-8 -4m8 4-8 4" stroke="white" fill="none"/>
 <circle cx="83" cy="39" r="9" fill="#88aaff"/>
 <path d="M83 39Q242 39 242 169" fill="none" stroke="#abb9e2" stroke-width="2" stroke-dasharray="4 5"/>
 <g fill="#fff" font-size="16"><text x="103" y="27">4 m/s</text><text x="10" y="112">1.8 m</text><text x="145" y="191">x = ?</text></g>
 </svg><div class="physics-work">${notebook("physics")}</div></div>
 <div class="answers">${['1.2','2.4','3.6','7.2'].map((n,i)=>`<label><input type="radio" name="range" value="${n}" required>${'ABCD'[i]} &nbsp; ${n} m</label>`).join('')}</div>
 <footer><output></output><button type="submit">Check answer</button></footer></div></form>
 </div></section>
  <section class="study-tour" aria-label="Workspace tour">
   ${stories.map(([key,label,title,body,cta])=>`<article id="tour-${key}"><div><small>${label}</small><h2>${title}</h2><p>${body}</p><a href="/workspace#${key==='scheme'?'bank':key}">${cta} &rarr;</a></div>${featureScene(key)}</article>`).join('')}
  </section>
  <div class="folio-width landing-content">
    <section class="tour-wrap" id="method"><div><p class="course-label">05 / Worked example</p><h2>Find the <em>missing root.</em></h2><p>If x² = 5, writing only √5 costs a mark. Follow the working to see why both signs matter.</p></div>${paperWalkthrough()}</section>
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
    <section class="cam-finish"><div><h2>Ready for your <em>next paper?</em></h2><a class="btn primary" href="${start}" data-entry-cta>${action} &rarr;</a></div><div class="today-preview"><img class="preview-day" loading="lazy" src="/assets/today-slate.jpg" alt="Today dashboard with subject progress and revision queue" width="1280" height="800"><img class="preview-night" loading="lazy" src="/assets/today-night.jpg" alt="Today dashboard with subject progress and revision queue" width="1280" height="800"></div></section>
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
