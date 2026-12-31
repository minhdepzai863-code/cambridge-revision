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
  const first=attempts[0],last=attempts.at(-1);
  const points=attempts.map(({marks,max},i)=>[34+i*128,188-160*marks/max]);
  const line=points.map(([x,y])=>x+','+y).join(' ');
  const trail=`<figure class="retake-chart">
    <figcaption>Mathematics · Paper 11 <small>May/June 2024</small></figcaption>
    <div class="gain"><strong>+${last.marks-first.marks}</strong> marks <span>over ${attempts.length} attempts</span></div>
    <svg viewBox="0 0 452 226" role="img" aria-label="Scores out of 75 by attempt: ${attempts.map(a=>a.marks).join(', ')}">
      <path d="M12 28H440M12 81H440M12 135H440M12 188H440" fill="none" stroke="currentColor" opacity=".14" stroke-dasharray="3 5"/>
      <polygon class="gain-area" points="34,188 ${line} 418,188"/>
      <polyline class="gain-line" points="${line}" fill="none" stroke-width="4" stroke-linejoin="round" pathLength="1"/>
      ${points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="6" stroke-width="3"/><text x="${x}" y="${y-15}">${attempts[i].marks}</text><text class="attempt-name" x="${x}" y="214">Try ${i+1}</text>`).join('')}
    </svg>
    <p><strong>Q1(b) · Quadratics</strong> Both roots checked &nbsp; x = ±√5</p>
  </figure>`;
  return landingView(signedIn,preview,{attachments,trail,marks:'<ul class="sample-marks">'+demoQuestions.map(q=>`<li><span>Q${esc(q.number)} &middot; ${esc(q.topic)}</span><strong>${q.marks} / ${q.max}</strong></li>`).join('')+'</ul>'});
}
