import {landingView,demoQuestions} from './public-view.mjs';
import {overviewView} from './workspace-view.mjs';
import {localDate} from './domain.mjs';
import {studyEvents} from './study-view.mjs';

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
}[char]));
const number = new Intl.NumberFormat('en-GB',{maximumFractionDigits:1});
const date = new Intl.DateTimeFormat('en-GB',{dateStyle:'medium'});
const fileIcon = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 13h8 M8 17h5"/></svg>';

export function renderLanding(signedIn=false) {
  const attempts=[52,57,60,68].map((marks,index)=>{
    const day=new Date();
    day.setDate(day.getDate()-[12,7,3,0][index]);
    return {id:'demo-'+index,subject:'9709',paper:'11',series:'s',year:2024,date:localDate(day),scope:'full',marks,max:75,minutes:45+index*5};
  });
  const scoped=kind=>kind==='attempt'?attempts:[];
  const preview=overviewView({
    preview:true,state:{},scoped,activity:studyEvents(attempts,[],[]),esc,link:()=> '',
    pct:value=>number.format(value)+'%',
    mins:value=>Math.floor(value/60)+'h '+Math.round(value%60)+'m',
    date:value=>date.format(new Date(value+'T12:00'))
  });
  const files=[['9709_s24_qp_11.pdf','Question paper'],['9709_s24_ms_11.pdf','Mark scheme'],['worked-answers.pdf','Completed answers']];
  const attachments='<ul class="file-list demo-attachments">'+files.map(([name,role])=>
    `<li class="file-row">${fileIcon}<strong>${name}</strong><span class="pill">${role}</span></li>`
  ).join('')+'</ul>';
  const scores=[attempts[0],attempts.at(-1)];
  const trail=`<figure class="retake-chart">
    <figcaption>Mathematics &middot; Paper 11 <small>May/June 2024</small></figcaption>
    ${scores.map(({marks,max},i)=>`<div class="score-line"><span>${i?'Retake':'First attempt'}</span><strong>${marks}<small> / ${max}</small></strong>
      <div aria-hidden="true"><i style="width:${100*marks/max}%"></i></div></div>`).join('')}
    <p><strong>Q1(b) &middot; Quadratics</strong> Remember both roots when solving <var>x</var>&sup2; = 5.</p>
  </figure>`;
  return landingView(signedIn,preview,{attachments,trail,marks:'<ul class="sample-marks">'+demoQuestions.map(q=>`<li><span>Q${esc(q.number)} &middot; ${esc(q.topic)}</span><strong>${q.marks} / ${q.max}</strong></li>`).join('')+'</ul>'});
}
