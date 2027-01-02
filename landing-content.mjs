import {landingView} from './public-view.mjs';

export function renderLanding(signedIn=false) {
  const attempts=[52,57,60,68].map(marks=>({marks,max:75}));
  const first=attempts[0],last=attempts.at(-1);
  const trail=`<figure class="retake-chart">
    <figcaption>Mathematics · Paper 11 <small>May/June 2024</small></figcaption>
    <div class="gain"><strong>+${last.marks-first.marks}</strong> marks <span>over ${attempts.length} attempts</span></div>
    <div class="pw-bars">${attempts.map(({marks,max},i)=>`<div><b>${marks} / ${max}</b><i><span style="--amount:${100*marks/max}%"></span></i><small>Try ${i+1}</small></div>`).join("")}</div>
    <p><strong>Example scores</strong> Best attempt · 91%</p>
  </figure>`;
  return landingView(signedIn,trail);
}
