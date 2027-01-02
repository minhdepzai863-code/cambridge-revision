import {auditCoverage} from './question-coverage.mjs';

// Track recent complete paper indexes in the requested import order.
const subjects=['9709','9702','9231'];
const audit=auditCoverage();
const papers=audit.papers.filter(p=>subjects.includes(p.subject)&&p.year>=2016&&p.year<=2026);
const missing=papers.filter(p=>p.status!=='indexed').sort((a,b)=>subjects.indexOf(a.subject)-subjects.indexOf(b.subject)||b.year-a.year||a.paper.localeCompare(b.paper)||a.series.localeCompare(b.series));
const stats=subjects.map(subject=>{
 const all=papers.filter(p=>p.subject===subject),indexed=all.filter(p=>p.status==='indexed').length;
 return {subject,total:all.length,indexed,missing:all.length-indexed,coverage:100*indexed/all.length,needed85:Math.max(0,Math.ceil(all.length*.85)-indexed),needed90:Math.max(0,Math.ceil(all.length*.90)-indexed)};
});
if(process.argv.includes('--missing')){
 console.log('subject,year,series,paper,status,question_url,scheme_url');
 for(const p of missing)console.log([p.subject,p.year,p.series,p.paper,p.status,p.questionUrl,p.schemeUrl].join(','));
}else console.table(stats);
if(audit.errors.length||process.argv.includes('--strict')&&stats.some(s=>s.needed85>0))process.exitCode=1;
