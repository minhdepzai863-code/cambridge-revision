// Single-line pen gestures. Each subpath is one pen-down action, on a 20-unit baseline.
const shapes={
 '0':'M9 2C2 1 -2 20 6 20C14 21 17 0 8 2',
 '1':'M3 7Q7 5 10 2L8 20',
 '2':'M1 7C3 -1 16 0 12 7Q10 12 1 19Q7 18 14 19',
 '3':'M2 4Q14 -2 12 5Q11 8 6 10C19 8 13 24 1 18',
 '4':'M9 1Q5 6 1 13L15 12|M11 7L10 20',
 '5':'M14 2L4 2L2 10C17 4 15 24 1 18',
 '6':'M12 2C5 3 -4 19 6 20C13 21 17 6 3 11',
 '7':'M1 3Q8 2 14 2Q7 12 5 20|M4 10L12 10',
 '8':'M8 10C-3 5 9 -1 12 3Q15 7 7 10C-3 15 2 21 8 20C15 19 15 14 8 10',
 '9':'M13 6C10 -5 -3 6 3 11Q8 15 13 5L9 20',
 x:'M2 9Q7 15 13 20|M13 8L1 20',t:'M7 2Q1 24 11 18|M0 9L12 8',
 s:'M11 9C5 5 -3 12 6 14C17 16 7 23 1 19',
 m:'M2 9L1 20C6 4 10 6 9 19Q17 -2 17 20',
 a:'M12 10C4 3 -3 21 5 20Q10 19 12 9Q10 17 13 20',
 b:'M5 1L2 20C3 6 15 5 13 13Q11 21 3 19',
 c:'M12 10C4 3 -5 24 13 19',d:'M12 10C4 4 -3 22 6 20Q13 17 14 1Q11 13 13 20',
 e:'M2 15Q14 13 11 9C6 4 -6 23 13 19',
 f:'M13 3Q6 -5 5 10L2 25|M0 10L11 9',g:'M12 10C7 3 -5 19 5 19Q10 18 13 8Q13 32 1 25',
 h:'M5 1L2 20C6 5 13 5 12 19',i:'M4 9L3 20|M5 3L5 3.6',
 k:'M4 1L2 20|M13 8L3 14L13 20',l:'M5 1Q1 20 5 20',
 n:'M2 9L1 20Q12 -3 12 20',o:'M8 8C0 6 -2 21 7 20C15 19 15 7 7 8',
 p:'M3 9L1 26|M3 14C9 -2 21 16 3 18',r:'M2 8L2 20Q4 8 12 8',
 u:'M3 9C-2 25 10 23 13 8L12 20',v:'M2 8L6 20L14 8',
 w:'M1 9Q4 31 9 10Q13 30 18 8',y:'M2 8Q4 27 13 8Q12 29 2 25',
 '+':'M1 12L15 12|M9 5L8 19','−':'M1 12L14 11','=':'M1 9L15 8|M1 15L15 14',
 '×':'M2 7L13 17|M14 7L2 18','(':'M9 0Q-2 11 7 24',')':'M2 0Q13 12 2 24',
 '√':'M0 12L5 20L11 1L28 1','²':'M2 2C6 -5 15 0 2 8L10 8',
 '⁴':'M6 -2L1 5L10 5|M8 1L8 9','±':'M2 9L14 9|M8 3L8 15|M1 19L15 19',
 '.':'M3 19L3 19.7',',':'M4 18L1 23','/':'M11 1L1 21',
 '→':'M1 12L24 11|M17 5L24 11L16 18'
};
const widths={' ':10,'.':7,',':7,i:7,l:8,t:13,'(':11,')':11,m:21,w:21,'²':12,'⁴':12,'√':13,'→':28};
const examples={
 physics:['1.8 = 1/2 × 10 × t²','t = 0.6 s','x = 4 × 0.6','~x = 2.4 m'],
 start:['3x⁴ − 12x² − 15 = 0','~divide by 3','x⁴ − 4x² − 5 = 0'],
 factor:['~factorise','(x² − 5)(x² + 1) = 0','x² = 5   or   x² = −1','~no real roots for −1'],
 fix:['x² = 5','x = √5','~remember both signs','~x = ±√5'],
 review:['~check both roots','(±√5)² = 5','3 × 25 − 12 × 5 − 15 = 0','~x = −√5 ,  √5']
};
export function notebook(key){
 const lines=examples[key];
 let drawing='',n=0;
 lines.forEach((line,j)=>{
  let x=28;
  const blue=line.startsWith('~');
  for(const ch of line.replace('~','')){
   const y=22+47*j+Math.sin(n*37)*.85;
   const width=2.2+.27*Math.sin(n*11);
   if(shapes[ch])drawing+='<g transform="translate('+x+' '+y+') rotate('+(Math.sin(n*22)*3-1)+') skewX(-4)" stroke="'+(blue?'#2958b5':'#252325')+'" stroke-width="'+width+'">'+shapes[ch].split('|').map(d=>'<path d="'+d+'"/>').join('')+'</g>';
   x+=widths[ch]||16;n++;
  }
  if(j===lines.length-1)drawing+='<path stroke="#3560bc" stroke-width="2" d="M26 '+(49+47*j)+'q'+Math.floor(x/2)+' -3 '+(x-24)+' -1"/>';
 });
 const grid=Array.from({length:19},(_,i)=>'M'+(i*23+4)+' 0v220 M0 '+(i*23+1)+'h440').join(' ');
 return '<svg class="ink-page" viewBox="0 0 '+(key==='physics'?312:key==='fix'?358:410)+' '+(lines.length*47+16)+'" role="img" aria-label="'+lines.join('. ').replaceAll('~','')+'"><path d="'+grid+'" fill="none" stroke="#999eac" stroke-width=".72" opacity=".52"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">'+drawing+'</g><g class="nib" visibility="hidden" transform="translate(0 0)"><g transform="rotate(35)"><path d="M0 0L-6 -19L-6 -150Q0 -157 6 -150L6 -19Z" fill="#f7f6f3" stroke="#aaa" stroke-width=".6"/><path d="M2 -148L5 -147V-20L1 -5Z" fill="#cbc9c7"/><path d="M-2 -6L0 0L2 -6Z" fill="#969390"/></g></g></svg>';
}
// The same page accumulates each part of the verified 9709/11 Q1(b) solution.
// Earlier lines remain inked when the pen begins the next part.
export function workedNotebook(stage){
 const chapters=[
  ['3x⁴ − 12x² − 15 = 0','x⁴ − 4x² − 5 = 0'],
  ['(x² − 5)(x² + 1) = 0','x² = 5  or  x² = −1'],
  ['~x = √5  or  x = −√5','no real roots for −1'],
  ['3 × 25 − 12 × 5 − 15 = 0','~x = ±√5']
 ];
 let drawing='',n=0;
 for(let section=0;section<=stage;section++){
  let lines='';
  chapters[section].forEach((line,i)=>{
   let x=26;
   const blue=line.startsWith('~'),y=18+(section*2+i)*39;
   for(const ch of line.replace('~','')){
    if(shapes[ch])lines+=`<g transform="translate(${x} ${y+Math.sin(n*37)*.6}) rotate(${Math.sin(n*22)*2-1}) skewX(-4)" stroke="${blue?'#2958b5':'#252325'}" stroke-width="2.1">${shapes[ch].split('|').map(d=>`<path d="${d}"/>`).join('')}</g>`;
    x+=widths[ch]||16;n++;
   }
   if(section===3&&i===1)lines+=`<path stroke="#3560bc" stroke-width="2" d="M26 ${y+26}q${Math.floor(x/2)} -3 ${x-24} -1"/>`;
  });
  if(section===0)lines+='<path stroke="#325eae" stroke-width="1.6" d="M320 28q15 15 0 32l-2 -8m2 8l8 -4M338 44h16m-9 -6h1m-1 12h1M360 37q15 -4 5 7q11 7 -5 8"/>';
  if(section===3)lines+='<path stroke="#325eae" stroke-width="1.7" d="M19 286l137 -2 1 38 -139 1Z"/>';
  drawing+=`<g data-stage="${section}">${lines}</g>`;
 }
 const grid=Array.from({length:21},(_,i)=>`M${i*23+4} 0v340 M0 ${i*23+1}h440`).join(' ');
 const label=chapters.slice(0,stage+1).flat().join('. ').replaceAll('~','');
 return `<svg class="ink-page" data-cumulative viewBox="0 0 440 340" role="img" aria-label="${label}"><path d="${grid}" fill="none" stroke="#999eac" stroke-width=".72" opacity=".4"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${drawing}</g><g class="nib" visibility="hidden" transform="translate(0 0)"><g transform="rotate(35)"><path d="M0 0L-6 -19L-6 -150Q0 -157 6 -150L6 -19Z" fill="#f7f6f3" stroke="#aaa" stroke-width=".6"/><path d="M2 -148L5 -147V-20L1 -5Z" fill="#cbc9c7"/><path d="M-2 -6L0 0L2 -6Z" fill="#969390"/></g></g></svg>`;
}
export function animateWriting(page,enabled){
 if(!page)return;
 page.stopPen?.();
 const pen=page.querySelector('.nib');
 const strokes=[...page.querySelectorAll(page.hasAttribute('data-cumulative')?'[data-ink-new] path':'g[stroke-linecap] path')];
 let handle=0;
 page.stopPen=()=>{
  cancelAnimationFrame(handle);
  pen.setAttribute('visibility','hidden');
  strokes.forEach(p=>{p.style.visibility='visible';p.style.strokeDasharray='none'});
 };
 if(!enabled())return;
 const steps=strokes.map(p=>{
  const length=p.getTotalLength();
  p.style.visibility='hidden';
  return {p,length,matrix:p.parentNode.transform.baseVal.consolidate()?.matrix};
 });
 let index=0,then=0;
 function frame(time){
  if(!enabled()||!page.isConnected||page.closest('[hidden]'))return page.stopPen();
  if(!then)then=time;
  const {p,length,matrix}=steps[index];
  const t=Math.min(1,(time-then)/(page.hasAttribute('data-cumulative')?Math.min(50,16+length*.9):26+length*1.3));
  const pos=length*t*(1.25-.25*t);
  p.style.visibility='visible';
  p.style.strokeDasharray=pos+' 1000';
  const point=p.getPointAtLength(pos);
  const tip=matrix?point.matrixTransform(matrix):point;
  pen.setAttribute('transform','translate('+tip.x+' '+tip.y+')');
  pen.setAttribute('visibility','visible');
  if(t===1){index++;then=time;if(index===steps.length)return page.stopPen()}
  handle=requestAnimationFrame(frame);
 }
 handle=requestAnimationFrame(frame);
}
