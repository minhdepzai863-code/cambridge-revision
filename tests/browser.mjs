import assert from 'node:assert/strict';
import {catalogQuestions} from '../revision-tools.mjs';
import {TOPICS} from '../syllabus.mjs';
import test, {after,before} from 'node:test';
import {createRequire} from 'node:module';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,extname} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin='http://127.0.0.1:4182';
let browser,server,downloads;
before(async()=>{
 downloads=await mkdtemp(join(tmpdir(),'cambridge-browser-'));
 if(!process.env.CAMBRIDGE_BROWSER_ROUTE){
 server=spawn(process.execPath,['server.mjs','dist'],{env:{...process.env,PORT:'4182'},stdio:['ignore','pipe','inherit']});
 await once(server.stdout,'data');
 }
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined});
});
after(async()=>{
 await browser?.close();
 server?.kill();
 if(downloads)await rm(downloads,{recursive:true,force:true});
});

function pdf(text){
 const objects=[
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
  null,
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
 ];
 const content='BT /F1 14 Tf 60 700 Td ('+text+') Tj ET';
 objects[3]='<< /Length '+content.length+' >>\nstream\n'+content+'\nendstream';
 let body='%PDF-1.4\n';
 const offsets=objects.map((object,i)=>{
  const start=body.length;
  body+=(i+1)+' 0 obj\n'+object+'\nendobj\n';
  return start;
 });
 return Buffer.from(body+'xref\n0 6\n0000000000 65535 f \n'+offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+
  'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+body.length+'\n%%EOF\n');
}
async function localPage(t,options){
 const context=await browser.newContext(options);
 context.setDefaultTimeout(7000);
 t.after(()=>context.close());
 if(process.env.CAMBRIDGE_BROWSER_ROUTE){
  const types={'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml'};
  await context.route(origin+'/**',async route=>{
   const pathname=new URL(route.request().url()).pathname;
   const path=pathname==='/'?'index.html':pathname.slice(1)+(extname(pathname)?'':'.html');
   await route.fulfill({path:join('dist',path),contentType:types[extname(path)]});
  });
 }
 return context.newPage();
}
const action=(page,name)=>page.locator('[data-action="'+name+'"]').first();

test('PDFs, marking, refresh, export and restore in a fresh workspace',async t=>{
 const page=await localPage(t);
 // Keep the CI exercise deterministic and cover the filename-recognition fallback.
 await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
 await page.goto(origin+'/workspace#log');
 const qp=pdf('9709/11 May/June 2024 Question paper');
 const ms=pdf('Mark scheme');
 await page.locator('#paper-files').setInputFiles([
  {name:'9709_s24_qp_11.pdf',mimeType:'application/pdf',buffer:qp},
  {name:'9709_s24_ms_11.pdf',mimeType:'application/pdf',buffer:ms}
 ]);
 await page.getByText(/2 attachments stored/).waitFor();
 await page.locator('#wizard-form button[type=submit]').click();
 await page.locator('#wizard-form button[type=submit]').click();
 await page.locator('[name=marks]').fill('67');
 await page.locator('[name=max]').fill('75');
 await page.locator('[name=minutes]').fill('94');
 await page.locator('#wizard-form button[type=submit]').click();
 await action(page,'add-row').click();
 await page.getByLabel('Question 1 available marks').fill('2');
 await page.getByLabel('Question 1 obtained marks').fill('1');
 await page.getByLabel('Question 1 topic').selectOption('9709:1.1');
 await page.locator('#wizard-form button[type=submit]').click();
 await page.getByRole('button',{name:/save attempt/i}).click();
 await page.waitForURL('**/workspace#detail:*');
 await page.reload();
 await page.getByRole('heading',{name:'9709/11/M/J/24'}).waitFor();
 await page.goto(origin+'/workspace#settings');
 const pendingDownload=page.waitForEvent('download');
 await action(page,'backup').click();
 const download=await pendingDownload;
 const target=join(downloads,'backup.json');
 await download.saveAs(target);
 const data=JSON.parse(await readFile(target,'utf8'));
 const attempt=data.records.find(record=>record.kind==='attempt');
 assert.equal(attempt.marks,67);
 assert.equal(attempt.questions[0].marks,1);
 assert.deepEqual(Buffer.from(data.files.find(file=>file.name.includes('_qp_')).data,'base64'),qp);
 assert.deepEqual(Buffer.from(data.files.find(file=>file.name.includes('_ms_')).data,'base64'),ms);
 const fresh=await localPage(t);
 await fresh.goto(origin+'/workspace#settings');
 await fresh.locator('#import-backup').setInputFiles(target);
 await fresh.getByRole('button',{name:'Restore backup',exact:true}).click();
 await fresh.getByText(/1 restored/).waitFor();
 await fresh.goto(origin+'/workspace#detail:'+data.records.find(record=>record.kind==='attempt').id);
 await fresh.getByRole('heading',{name:'9709/11/M/J/24'}).waitFor();
 await action(fresh,'preview-paper').click();
 await fresh.locator('iframe[src^="blob:"]').waitFor();
});

test('password recovery verifies the callback, updates the password and returns to login',async t=>{
 const page=await localPage(t);
 const calls=[];
 await page.route('**/auth/v1/**',async route=>{
  const request=route.request(),url=new URL(request.url());
  calls.push([request.method(),url.pathname,request.headers().authorization]);
  const body=url.pathname.endsWith('/user')?{id:'00000000-0000-4000-8000-000000000001'}:{};
  if(request.method()==='PUT')assert.deepEqual(request.postDataJSON(),{password:'test-password-123'});
  await route.fulfill({json:body,headers:{'access-control-allow-origin':'*'}});
 });
 await page.goto(origin+'/forgot-password');
 await page.getByLabel('Email address').fill('student@example.com');
 await page.getByRole('button',{name:'Send recovery link'}).click();
 await page.getByText(/check your email|recovery link has|if an account/i).last().waitFor();
 await page.goto(origin+'/#type=recovery&access_token=recovery-test-token&refresh_token=recovery-test-refresh');
 await page.waitForURL('**/reset-password');
 await page.getByLabel('New password',{exact:true}).fill('test-password-123');
 await page.getByLabel('Confirm password').fill('test-password-123');
 await page.getByRole('button',{name:'Save new password'}).click();
 await page.waitForURL('**/login');
 assert.deepEqual(calls.map(call=>call.slice(0,2)),[['POST','/auth/v1/recover'],['GET','/auth/v1/user'],['PUT','/auth/v1/user']]);
 assert.equal(calls.at(-1)[2],'Bearer recovery-test-token');
});

test('mobile menu closes with Escape, returns focus and navigates without page overflow',async t=>{
 const page=await localPage(t,{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await page.goto(origin+'/workspace');
 const toggle=page.getByRole('button',{name:'Open navigation'});
 await toggle.click();
 const menu=page.getByRole('dialog',{name:'Workspace navigation'});
 await menu.getByRole('button',{name:'Close navigation'}).waitFor();
 await page.keyboard.press('Escape');
 assert.equal(await toggle.evaluate(el=>el===document.activeElement),true);
 await toggle.click();

 await menu.getByRole('button',{name:'Practice'}).click();
 await page.waitForURL('**/workspace#papers');
 assert.equal(await menu.count(),0);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
});


test('a custom paper survives refresh and MCQ feedback flows into the review queue',async t=>{
 const page=await localPage(t,{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await page.goto(origin+'/workspace#builder');
 await page.getByRole('heading',{name:'Exam builder'}).waitFor();
 await page.getByRole('button',{name:'Add question',exact:true}).first().click();
 await page.getByRole('button',{name:'Add question',exact:true}).first().click();
 await page.getByLabel('Paper title').fill('My Physics mock');
 await page.getByRole('button',{name:'Save paper',exact:true}).click();
 await page.getByText('Custom paper saved.').waitFor();
 await page.reload();
 assert.equal(await page.getByLabel('Paper title').inputValue(),'My Physics mock');
 await page.getByRole('button',{name:'Sit this paper'}).click();
 await page.getByRole('radio',{name:'A',exact:true}).check();
 await page.getByRole('button',{name:'Check answer'}).click();
 await page.getByText('You chose A. Correct answer C.').waitFor();
 await page.reload();
 await page.getByText('You chose A. Correct answer C.').waitFor();
 await page.locator('.cr-menu').click();
 await page.locator('.drawer-tabs summary').click();
 await page.getByRole('navigation',{name:'Open workspace tabs'}).getByRole('button',{name:'Exam builder',exact:true}).click();
 await page.getByRole('heading',{name:'Exam builder'}).waitFor();
 await page.locator('.cr-menu').click();
 assert.ok(await page.locator('.drawer-tabs').evaluate(el=>el.open));
 await page.getByRole('navigation',{name:'Open workspace tabs'}).getByRole('button',{name:'Close Exam builder tab'}).click();
 await page.getByText('You chose A. Correct answer C.').waitFor();
 await page.goto(origin+'/workspace#review');
 await page.getByRole('heading',{name:'Scheduled corrections'}).waitFor();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
});

test('calendar, syllabus milestones, and weighted grade targets work from the workspace',async t=>{
 const page=await localPage(t);
 await page.goto(origin+'/workspace#calendar');
 await page.getByRole('heading',{name:'Study calendar'}).waitFor();
 const day=page.locator('.student-calendar button[aria-pressed=true]');
 const selectedDate=await day.getAttribute('data-date');
 await page.getByRole('button',{name:'Plan a session',exact:true}).click();
 await page.getByLabel('Session title').fill('Quadratics timed practice');
 assert.equal(await page.getByLabel('Date',{exact:true}).inputValue(),selectedDate);
 await page.getByRole('button',{name:'Add to study plan'}).click();
 await page.getByText('Quadratics timed practice',{exact:true}).waitFor();
 await page.goto(origin+'/workspace#syllabus-plan');
 await page.getByRole('button',{name:'Add syllabus plan'}).click();
 const finish=new Date();
 finish.setDate(finish.getDate()+10);
 const end=finish.getFullYear()+'-'+String(finish.getMonth()+1).padStart(2,'0')+'-'+String(finish.getDate()).padStart(2,'0');
 await page.getByLabel('Finish date').fill(end);
 await page.getByRole('button',{name:'Save syllabus plan'}).click();
 await page.getByRole('heading',{name:'Mathematics · AS'}).waitFor();
 await page.goto(origin+'/workspace#calculator');
 const route=page.getByLabel('Examination route');
 await route.selectOption('AS: P1 + P5');
 await page.getByLabel('Paper 1 raw marks').fill('60');
 await page.getByLabel('Paper 5 mark source').selectOption('future');
 await page.getByLabel('Manual target boundary (weighted marks, optional)').fill('90');
 await page.getByRole('button',{name:'Calculate target'}).click();
 await page.getByText('You need 30 of the 50 remaining weighted marks (60%).').waitFor();
});


test('cloud startup failure keeps retry centred and recovers on the same route',async t=>{
 const page=await localPage(t);
 await page.addInitScript(()=>localStorage.setItem('ct-session',JSON.stringify({
  user:{id:'demo'},access_token:'test',expires_at:Math.floor(Date.now()/1000)+3600
 })));
 let offline=true;
 await page.route('**/rest/v1/**',route=>offline?route.abort():route.fulfill({json:[]}));
 await page.goto(origin+'/dashboard#settings');
 const retry=page.getByRole('button',{name:'Try again'});
 await retry.waitFor();
 for(const width of [1920,1280,390,320]){
  await page.setViewportSize({width,height:720});
  const box=await retry.boundingBox();
  assert.ok(Math.abs(box.x+box.width/2-width/2)<5&&box.y>200&&box.y<530);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 offline=false;
 await retry.click();
 await page.locator('.cr-shell #main').waitFor();
 assert.ok(page.url().endsWith('/dashboard#settings'));
});

test('a stale cloud edit is recovered, and a second change blocks applying it',async t=>{
 const page=await localPage(t);
 const second=await localPage(t);
 const owner='00000000-0000-4000-8000-000000000001';
 const record={id:owner,kind:'settings',payload:{id:owner,kind:'settings',displayName:'Original',subjects:['9709','9702','9618']},version:'version-one'};
 const conflicts=[];
 for(const browserPage of [page,second]){
  await browserPage.addInitScript(id=>{
   localStorage.setItem('ct-session',JSON.stringify({user:{id,email:'student@example.com'},
    access_token:'cloud-test-token',refresh_token:'cloud-test-refresh',expires_at:Math.floor(Date.now()/1000)+3600}));
  },owner);
  await browserPage.route('**/rest/v1/**',async route=>{
   const request=route.request();
   if(request.method()==='GET')return route.fulfill({json:[record]});
   const [change]=request.postDataJSON().changes;
   if(change.expected_version!==record.version){
    conflicts.push(change);
    return route.fulfill({status:409,json:{code:'PT409',message:'A cloud record changed before this save.'}});
   }
   record.payload=change.payload;
   record.version='version-'+Date.now();
   return route.fulfill({json:[record]});
  });
  await browserPage.goto(origin+'/dashboard#profile');
  await browserPage.getByLabel('Display name').waitFor();
 }
 await page.getByLabel('Display name').fill('Pending edit');
 await second.getByLabel('Display name').fill('Device two');
 await second.getByRole('button',{name:'Save profile'}).click();
 await second.getByText('Study preferences saved.').waitFor();
 await page.getByRole('button',{name:'Save profile'}).click();
 await page.getByText(/Cloud work changed/).waitFor();
 assert.equal(record.payload.displayName,'Device two');
 assert.equal(conflicts[0].expected_version,'version-one');
 await page.goto(origin+'/dashboard#settings');
 await page.getByRole('button',{name:'Cloud conflicts'}).click();
 const dialog=page.getByRole('dialog',{name:'Cloud conflicts'});
 await dialog.getByRole('button',{name:'Use recovered edit'}).waitFor();
 await dialog.locator('summary').first().click();
 await dialog.getByText(/Pending edit/).waitFor();
 await dialog.getByText(/Device two/).waitFor();
 await second.getByLabel('Display name').fill('Another edit');
 await second.getByRole('button',{name:'Save profile'}).click();
 await second.getByText('Study preferences saved.').waitFor();
 await dialog.getByRole('button',{name:'Use recovered edit'}).click();
 await page.getByRole('dialog').getByRole('button',{name:'Use recovered edit'}).click();
 await page.getByText(/Cloud work changed/).waitFor();
 assert.equal(record.payload.displayName,'Another edit');
 await page.getByRole('button',{name:'Close dialog'}).click();
 await page.getByRole('button',{name:'Cloud conflicts'}).click();
 await dialog.getByRole('button',{name:'Use recovered edit'}).first().click();
 await page.getByRole('dialog').getByRole('button',{name:'Use recovered edit'}).click();
 await page.getByText('Recovered work saved to the cloud.').waitFor();
 assert.equal(record.payload.displayName,'Pending edit');
 await dialog.locator('summary').first().click();
 await dialog.locator('summary').filter({hasText:'settings'}).first().evaluate(summary=>summary.parentElement.open=true);
 await dialog.getByText(/Another edit/).first().waitFor();
});


test('copy resumes after an interruption and keeps a subsequently edited cloud record',async t=>{
 const page=await localPage(t);
 const owner='00000000-0000-4000-8000-000000000099';
 const ids=['00000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000020'];
 const remote=new Map();
 let interrupt=true;
 await page.route('**/rest/v1/**',async route=>{
  const request=route.request();
  if(request.method()==='GET')return route.fulfill({json:[...remote.values()]});
  const [change]=request.postDataJSON().changes;
  if(change.id===ids[1]&&interrupt)return route.fulfill({status:503,json:{message:'Connection interrupted'}});
  if(remote.has(change.id))return route.fulfill({status:409,json:{code:'PT409'}});
  const row={id:change.id,kind:change.kind,payload:change.payload,version:'cloud-version'};
  remote.set(row.id,row);
  return route.fulfill({json:[row]});
 });
 await page.goto(origin+'/workspace#settings');
 await page.getByRole('heading',{name:'Storage & account'}).waitFor();
 const backup={app:'cambridge-revision',version:1,files:[],records:ids.map((id,i)=>({
  id,kind:'exam',subject:'9709',level:'AS',paper:'12',duration:110,datetime:'2027-05-0'+(i+1)+'T09:00:00Z'
 }))};
 await page.locator('#import-backup').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
 await page.getByRole('button',{name:'Restore backup',exact:true}).click();
 await page.getByText(/2 restored/).waitFor();
 await page.evaluate(id=>localStorage.setItem('ct-session',JSON.stringify({user:{id,email:'student@example.com'},
  access_token:'cloud-test-token',refresh_token:'cloud-test-refresh',expires_at:Math.floor(Date.now()/1000)+3600})),owner);
 await page.goto(origin+'/dashboard#settings');
 async function copy(){
  await page.getByRole('button',{name:'Copy local data to cloud'}).click();
  await page.getByRole('button',{name:'Copy to cloud',exact:true}).click();
 }
 await copy();
 await page.getByText('Connection interrupted',{exact:true}).waitFor();
 assert.equal(remote.size,1);
 await page.getByRole('button',{name:'Close dialog'}).click();
 interrupt=false;
 remote.get(ids[0]).payload={...remote.get(ids[0]).payload,duration:120};
 await copy();
 await page.getByText('1 copied, 0 already present. 1 in Cloud conflicts.').waitFor();
 assert.equal(remote.size,2);
 assert.equal(remote.get(ids[0]).payload.duration,120);
 await copy();
 await page.getByText('0 copied, 1 already present. 1 in Cloud conflicts.').waitFor();
});


test('Past papers opens the catalogue, filters paired PDFs, and keeps saved attempts accessible',async t=>{
 const page=await localPage(t);
 await page.goto(origin+'/workspace#papers');
 await page.getByRole('heading',{name:'Find a paper',exact:true}).waitFor();
 await page.getByLabel('Search papers').fill('9709/12/F/M/25');
 await page.getByRole('button',{name:'Filter papers'}).click();
 const row=page.getByRole('row').filter({hasText:'9709/12/F/M/25'});
 await row.getByRole('link',{name:'Question paper 9709/12/F/M/25'}).waitFor();
 assert.match(await row.getByRole('link',{name:'Mark scheme 9709/12/F/M/25'}).getAttribute('href'),/9709_m25_ms_12\.pdf$/);
 await page.locator('.pw-nav [data-route=review]').click();
 await page.locator('.hub-tabs [data-route=saved-papers]').click();
 await page.waitForURL('**/workspace#saved-papers');
 await page.locator('.cr-menu').click();
 await page.locator('.drawer-tabs summary').click();
 await page.getByRole('navigation',{name:'Open workspace tabs'}).getByRole('button',{name:'Past papers',exact:true}).click();
 await row.getByRole('button',{name:'Log 9709/12/F/M/25'}).click();
 await page.waitForURL('**/workspace#log');
 await page.getByRole('link',{name:'Mark scheme',exact:true}).waitFor();
});

test('timed MCQ tests keep choices through reload and reveal answers only after submission',async t=>{
 const page=await localPage(t);
 await page.goto(origin+'/workspace#mcq');
 await page.locator('select[aria-label="Switch course"]').selectOption('9702');
 await page.locator('#mcq-filters [name=stage]').selectOption('AS');
 assert.match(await page.locator('#main').innerText(),/selectable MCQs in Physics AS/);
 await page.getByRole('button',{name:'Timed test',exact:true}).click();
 await page.getByLabel('Number of questions').fill('2');
 await page.getByRole('button',{name:'Start MCQ practice'}).click();
 await page.getByRole('radio',{name:'C',exact:true}).check();
 await page.getByRole('button',{name:'Question 2',exact:true}).click();
 await page.getByRole('radio',{name:'D',exact:true}).check();
 await page.reload();
 assert.equal(await page.getByRole('radio',{name:'D',exact:true}).isChecked(),true);
 assert.equal(await page.getByRole('link',{name:'Mark scheme',exact:true}).count(),0);
 await page.getByRole('button',{name:'Submit test',exact:true}).click();
 await page.getByRole('heading',{name:'MCQ test results'}).waitFor();
 await page.getByText('2 / 2 correct').waitFor();
});


test('Topical uses chapter filters and shows original questions and schemes before adding to a mock',async t=>{
 const page=await localPage(t);
 await page.goto(origin+'/workspace#bank');
 await page.getByRole('heading',{name:'Topical questions'}).waitFor();
 await page.locator('#topical-filters [name=chapter]').selectOption('2');
 await page.getByRole('img',{name:/Original question for 9702/}).first().waitFor();
 assert.equal(await page.locator('.source-question').first().evaluate(img=>img.complete&&img.naturalWidth>0),true);
 await page.locator('.bank-card [data-action=topical-open]').first().click();
 await page.getByRole('button',{name:'Show mark scheme',exact:true}).click();
 await page.getByRole('img',{name:/Mark scheme for 9702/}).first().waitFor();
 await page.getByRole('button',{name:'Add to exam',exact:true}).click();
 await page.getByRole('navigation',{name:'Paper tools'}).getByRole('button',{name:/Exam builder/}).click();
 await page.getByRole('button',{name:'Remove question 1'}).waitFor();
});


test('catalogue opens Computer Science questions with subject-specific topics and all source pages',async t=>{
 const page=await localPage(t);
 await page.goto(origin+'/workspace#papers');
 await page.getByLabel('Search papers').fill('9618/12/M/J/24');
 await page.getByRole('button',{name:'Filter papers'}).click();
 await page.getByRole('button',{name:'Questions for 9618/12/M/J/24'}).click();
 await page.getByRole('heading',{name:'Topical questions'}).waitFor();
 assert.equal(await page.locator('select[aria-label="Switch course"]').inputValue(),'9618');
 await page.locator('#topical-filters [name=search]').fill('');
 await page.locator('#topical-filters [name=chapter]').selectOption('8');
 await page.locator('.bank-card [data-action=topical-open]').first().click();
 const preview=page.locator('.topical-preview');
 await preview.getByRole('heading',{name:'Relational database design'}).waitFor();
 assert.equal(await preview.getByRole('img',{name:/Original question/}).count(),2);
 await preview.getByRole('button',{name:'Show mark scheme'}).click();
 await preview.getByRole('img',{name:/Mark scheme/}).waitFor();
});

test('Today opens the original routes, searches by keyboard and never creates an untouched draft',async t=>{
 const page=await localPage(t,{viewport:{width:1440,height:1024}});
 await page.goto(origin+'/workspace');
 await page.getByRole('heading',{name:'Revision queue'}).waitFor();
 await page.getByLabel('Qualification level').selectOption('AS');
 await page.locator('.cr-welcome-actions [data-action=guide-dismiss]').click();
 await page.locator('.pw-next [data-action=today-papers]').click();
 assert.equal(await page.locator('#catalogue-filters [name=stage]').inputValue(),'AS');
 await page.keyboard.press('Control+k');
 await page.getByLabel('Find a subject or tool').fill('physics');
 await page.keyboard.press('Enter');
 await page.waitForURL('**/workspace#syllabus');
 await action(page,'log').click();
 await page.waitForURL('**/workspace#log');
 await page.locator('.course-links-bar [data-route=home]').click();
 await page.waitForURL('**/workspace#home');
 assert.doesNotMatch(await page.locator('.pw-desk').innerText(),/Paper draft/);
 assert.equal(await page.evaluate(()=>localStorage.getItem('ct-draft-local-local')),null);
});

test('the reader switches between paired PDFs and preserves direct source links',async t=>{
 const page=await localPage(t);
 await page.route('https://pastpapers.papacambridge.com/**',route=>route.fulfill({body:pdf('Test PDF'),contentType:'application/pdf'}));
 await page.goto(origin+'/workspace#papers');
 await action(page,'read-paper').click();
 const reader=page.locator('.cr-reader');
 assert.match(await reader.locator('iframe').getAttribute('src'),/_qp_/);
 await reader.getByRole('button',{name:'Mark scheme'}).click();
 const scheme=await reader.locator('iframe').getAttribute('src');
 assert.match(scheme,/_ms_/);
 assert.equal(await reader.getByRole('link').getAttribute('href'),scheme);
 await page.keyboard.press('Escape');
 await reader.waitFor({state:'hidden'});
});

test('new practice cannot silently replace a running set',async t=>{
 const page=await localPage(t);
 await page.goto(origin+'/workspace#mcq');
 await page.getByLabel('Number of questions').fill('2');
 await page.getByRole('button',{name:'Start MCQ practice'}).click();
 await page.waitForURL('**/workspace#practice');
 await page.goto(origin+'/workspace#bank');
 await page.locator('.bank-bar [data-action=back-topics]').click();
 await page.getByRole('button',{name:'Open first question'}).click();
 await page.getByRole('button',{name:'Practise question',exact:true}).first().click();
 const dialog=page.getByRole('dialog');
 await dialog.getByText('Unfinished practice').waitFor();
 await dialog.getByRole('button',{name:'Cancel'}).click();
 await page.goto(origin+'/workspace#home');
 await page.locator('.pw-task-info').getByText(/0 of 2 answered/).waitFor();
 await page.locator('.pw-desk').getByText('Resume',{exact:false}).click();
 await page.getByRole('radio',{name:'A',exact:true}).waitFor();
});

test('workspace views reflow and navigation stays reachable on small screens',async t=>{
 const page=await localPage(t);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 for(const width of [1920,1440,1366,1280,1024,820,768,390,320]){
  await page.setViewportSize({width,height:width===1440?1024:width===820?1180:844});
  for(const route of ['home','papers','bank','mcq','builder','practice','syllabus','review','mistakes','analytics','history','overview','saved-papers','calendar','plan','bookmarks','exams','boundaries','calculator','syllabus-plan','settings','profile','log']){
   await page.goto(origin+'/workspace#'+route);
   await page.locator('.cr-shell #main').waitFor();
   await page.waitForFunction(hash=>location.hash===hash&&document.querySelector('.cr-bar > span')?.textContent,'#'+route);
   await page.evaluate(()=>document.fonts.ready);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,route+' at '+width);
   if(width<=820)assert.ok((await page.locator('.cr-menu').boundingBox()).y>=0,route);
  }
 }
 assert.deepEqual(errors,[]);
});

test('archive filenames open indexed practice with bounded lists and no redundant paper links',async t=>{
 const page=await localPage(t);
 await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
 await page.goto(origin+'/workspace#papers');
 await page.getByLabel('Search papers').fill('9702_s26_ms_13.pdf');
 await page.getByRole('button',{name:'Filter papers'}).click();
 await page.getByRole('button',{name:'Questions for 9702/13/M/J/26'}).click();
 await page.locator('.bank-card').first().getByText(/Preview unavailable/).waitFor();
 await page.locator('.bank-card [data-action=topical-open]').first().click();
 await page.locator('.topical-preview').getByText(/Preview unavailable/).waitFor();
 assert.equal(await page.locator('.topical-list li').count(),10);
 await page.getByRole('button',{name:'Next 10',exact:true}).click();
 await page.locator('.topical-preview h2').getByText('Question 11',{exact:true}).waitFor();
 assert.equal(await page.locator('.source-pdf a').count(),0);
 assert.equal(await page.locator('.source-pdf').getAttribute('data-file'),'9702_s26_qp_13.pdf');
 await page.locator('[data-action=topical-answer]').click();
 await page.locator('.topical-preview .answer-block').waitFor();
});

test('builder draws only from the selected subject, component and year',async t=>{
 const page=await localPage(t);
 await page.goto(origin+'/workspace#builder');
 await page.locator('select[aria-label="Switch course"]').selectOption('9709');
 await page.locator('#builder-filters [name=year]').selectOption('2025');
 await page.locator('#builder-filters [name=part]').selectOption('1');
 await page.locator('#builder-draw button').click();
 const draft=page.locator('.exam-layout ol li');
 await draft.first().waitFor();
 assert.equal(await draft.count(),5);
 for(const row of await draft.allTextContents())assert.match(row,/9709\/1\d\/[FMO]\/[MJN]\/25 Q/);
});

test('new students can explore, dismiss and reopen the guide without changing study data',async t=>{
 const page=await localPage(t,{viewport:{width:390,height:844},reducedMotion:'reduce'});
 await page.goto(origin+'/workspace');
 await page.getByRole('button',{name:'Take the quick tour'}).click();
 const dialog=page.getByRole('dialog');
 await dialog.getByRole('button',{name:'Next',exact:true}).click();
 await dialog.getByRole('heading',{name:'How much time do you have?'}).waitFor();
 await dialog.getByRole('button',{name:'Next',exact:true}).click();
 await dialog.getByRole('button',{name:'Back',exact:true}).click();
 await dialog.getByRole('button',{name:'1 Choose'}).click();
 await dialog.getByRole('button',{name:'Skip guide'}).click();
 await page.reload();
 await page.getByRole('heading',{name:'Revision queue'}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Take the quick tour'}).count(),0);
 const trigger=page.getByRole('button',{name:'Open quick guide'});
 await trigger.click();
 await page.keyboard.press('Escape');
 await page.locator('#dialog').waitFor({state:'hidden'});
 await trigger.click();
 await dialog.getByRole('button',{name:/Topical questions/}).click();
 await page.waitForURL('**/workspace#bank');
 assert.equal(await page.evaluate(()=>localStorage.getItem('ct-draft-local-local')),null);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
});

test('builder packs reordered questions into one A4 download and filters by difficulty',async t=>{
 const page=await localPage(t);
 await page.goto(origin+'/workspace#builder');
 for(let i=0;i<3;i++)await page.getByRole('button',{name:'Add question',exact:true}).first().click();
 await page.getByLabel('Move question 2 up').click();
 assert.match(await page.locator('.exam-layout ol li').first().innerText(),/9702\/12\/M\/J\/24 Q2/);
 await page.getByLabel('Paper title').fill('Practice set');
 const pending=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download PDF'}).click();
 const file=await pending;
 assert.equal(file.suggestedFilename(),'Practice set.pdf');
 const bytes=await readFile(await file.path());
 const pdf=bytes.toString('latin1');
 assert.match(pdf,/^%PDF-1.4/);
 assert.match(pdf,/\/Type \/Pages \/Count 1 /);
 assert.match(pdf,/\/MediaBox \[0 0 595.28 841.89\]/);
 const start=Number(pdf.match(/startxref\n(\d+)/)[1]);
 assert.equal(pdf.slice(start,start+4),'xref');
 await page.locator('#builder-filters [name=difficulty]').selectOption('4');
 await page.getByRole('button',{name:'Filter questions'}).click();
 const rows=await page.locator('.exam-layout ul:has(.builder-preview) li').allTextContents();
 assert.ok(rows.length>0&&rows.every(row=>row.includes('4/5')));
 assert.equal(await page.locator('.exam-layout ol li').count(),3);
});

test('missing source cannot silently produce a partial exam',async t=>{
 const page=await localPage(t);
 await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
 await page.goto(origin+'/workspace#builder');
 await page.getByRole('button',{name:'Add question',exact:true}).first().click();
 await page.locator('#builder-filters [name=search]').fill('9702/13/M/J/26 Q1');
 await page.getByRole('button',{name:'Filter questions'}).click();
 await page.getByRole('button',{name:'Add question',exact:true}).first().click();
 await page.getByRole('button',{name:'Download PDF'}).click();
 await page.locator('#export-status').getByText(/Could not include question 2/).waitFor();
 assert.equal(await page.locator('.exam-layout ol li').count(),2);
});

test('landing tools and the subject register open real practice and syllabus views',async t=>{
 const page=await localPage(t);
 for(const width of [1440,820,390,320]){
  await page.setViewportSize({width,height:900});
  await page.goto(origin+'/');
  await page.getByRole('navigation',{name:'Revision tools'}).waitFor();
  await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('#landing-subjects option').count(),6);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 await page.getByRole('navigation',{name:'Revision tools'}).getByRole('link',{name:/Exam builder/}).click();
 await page.locator('#builder-filters').waitFor();
 await page.goto(origin+'/workspace#home');
 await page.locator('.course-grid [data-subject-go="9702"]').click();
 await page.waitForURL('**/workspace#syllabus');
});

test('subject shortcuts open filtered resources and mobile students can jump to their draft',async t=>{
 const page=await localPage(t,{viewport:{width:390,height:844}});
 await page.goto(origin+'/workspace#home');
 await page.locator('[data-course="9709"][data-mode="papers"]').click();
 await page.locator('.subject-switch [data-value="9709"][aria-pressed=true]').waitFor();
 assert.match(await page.locator('.paper-shelf tbody tr').first().innerText(),/9709/);
 await page.locator('.subject-switch [data-value="9702"]').click();
 await page.locator('.subject-switch [data-value="9702"][aria-pressed=true]').waitFor();
 await page.goto(origin+'/workspace#home');
 await page.locator('[data-course="9702"][data-mode="builder"]').click();
 await page.locator('#builder-filters').waitFor();
 assert.equal(await page.locator('select[aria-label="Switch course"]').inputValue(),'9702');
 const add=page.locator('[data-action=builder-add]').first();
 assert.ok((await add.boundingBox()).y<844);
 await add.click();
 await page.getByRole('button',{name:/Your paper .*1/}).click();
 assert.equal(await page.evaluate(()=>document.activeElement.id),'draft-heading');
});

test('add a subject from Today and retain it across reloads',async t=>{
 const page=await localPage(t,{viewport:{width:390,height:844}});
 await page.goto(origin+'/workspace#home');
 await page.locator('.course-links [data-action=new-subject]').click();
 await page.locator('#modal-form select[name=subject]').selectOption('9701');
 await page.getByRole('dialog').getByRole('button',{name:'Add subject',exact:true}).click();
 const course=page.locator('.course-grid [data-subject-go="9701"]');
 await course.waitFor();
 await page.reload();
 await course.waitFor();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
});

test('Phone users can jump from syllabus to practice and read enlarged paper pages',async t=>{
 const page=await localPage(t,{viewport:{width:390,height:844}});
 await page.goto(origin+'/workspace#syllabus');
 await page.locator('.syllabus-group:has(.topic-start) > summary').first().click();
 const start=page.locator('.topic-start').first();
 await start.waitFor();
 const id=await start.getAttribute('data-topic');
 await start.click();
 await page.locator('.bank-card [data-action=topical-open]').first().click();
 await page.locator('.topical-preview').waitFor();
 assert.equal(await page.locator('#topical-filters [name=topic]').inputValue(),id);
 await page.locator('.chapter-picker select').selectOption('');
 assert.equal(await page.locator('#topical-filters [name=topic]').inputValue(),'');
 await page.goto(origin+'/workspace#papers');
 await page.locator('.paper-shelf .filter-fold summary').first().click();
 await page.getByLabel('Search papers').fill('9618 12 MJ 2024');
 await page.getByRole('button',{name:'Filter papers'}).click();
 await page.getByRole('button',{name:'Questions for 9618/12/M/J/24'}).click();
 await page.locator('.bank-card [data-action=topical-open]').first().click();
 const expand=page.getByRole('button',{name:'Enlarge pages'});
 await expand.click();
 await page.locator('dialog.reading-dialog img').first().waitFor();
 await page.keyboard.press('Escape');
 await page.locator('dialog.reading-dialog').waitFor({state:'detached'});
 assert.ok(await expand.evaluate(el=>el===document.activeElement));
});

test('small screens keep chapter choices and component marks accessible',async t=>{
 const page=await localPage(t,{viewport:{width:390,height:844}});
 await page.goto(origin+'/workspace#mcq');
 await page.locator('select[aria-label="Switch course"]').selectOption('9702');
 const field=page.locator('.chapter-scroll input').first();
 await field.check();
 assert.equal(await page.locator('#mcq-start').evaluate(form=>new FormData(form).get('topics')),await field.inputValue());
 assert.ok(await page.locator('.chapter-scroll').evaluate(el=>el.scrollWidth<=el.clientWidth));
 await page.goto(origin+'/workspace#calculator');
 await page.locator('#calculator table').waitFor();
 assert.ok(await page.locator('#calculator .table-wrap').evaluate(el=>el.scrollWidth<=el.clientWidth));
});

test('builder searches multiple chapters and draws a preset without duplicate choices',async t=>{
 const page=await localPage(t);
 await page.goto(origin+'/workspace#builder');
 await page.locator('select[aria-label="Switch course"]').selectOption('9702');
 await page.locator('.chapter-bank summary').click();
 assert.ok(await page.locator('.chapter-bank').evaluate(el=>el.open));
 const search=page.getByLabel('Search chapters');
 await search.fill('zzzz');
 await page.getByText('No matching chapters.').waitFor();
 await search.fill('');
 const choices=page.locator('.chapter-bank input[type=checkbox]');
 await choices.nth(0).check();
 await choices.nth(1).check();
 await page.getByText('2 selected',{exact:true}).waitFor();
 await page.locator('[data-count="10"][data-action="draw-size"]').click();
 await page.locator('#builder-draw button').click();
 await page.locator('.exam-layout ol li').first().waitFor();
 assert.equal(await page.locator('.exam-layout ol li').count(),10);
 assert.equal(await page.locator('.chapter-bank :checked').count(),2);
});

test('the subject fan opens the question bank, the interactive demo marks an answer and motion can be reduced',async t=>{
 const page=await localPage(t,{viewport:{width:898,height:900}});
 await page.goto(origin+'/');
 assert.equal(await page.locator('.paper-fan img').count(),5);
 await page.getByRole('link',{name:'Browse Physics questions',exact:true}).click();
 await page.locator('.question-grid').waitFor();
 assert.equal(await page.getByLabel('Switch course').inputValue(),'9702');
 await page.goto(origin+'/');
 await page.getByLabel('Find a subject or paper').fill('Mathematics (9709)');
 await page.getByLabel('Find a subject or paper').press('Enter');
 await page.locator('.question-grid').waitFor();
 assert.equal(await page.getByLabel('Switch course').inputValue(),'9709');
 await page.goto(origin+'/');
 await page.locator('.answers label').nth(0).click();
 await page.locator('.sample-lab button').click();
 assert.match(await page.locator('.sample-lab output').innerText(),/Correct/);
 assert.equal(await page.locator('.study-tour .feature-stage').count(),4);
 assert.match(await page.locator('.sample-lab .projectile-diagram').getAttribute('aria-label'),/horizontal distance/);
 assert.match(await page.locator('.sample-lab .projectile-work').innerText(),/2\.4 m/);
 await page.locator('.answers label').nth(1).click();
 assert.equal(await page.locator('.projectile-work').isVisible(),false);
 await page.locator('.sample-lab button').click();
 assert.match(await page.locator('.sample-lab output').innerText(),/correct answer is A/);
 await page.locator('.study-tour article').last().scrollIntoViewIfNeeded();
 await page.locator('.study-tour article.on-stage').last().waitFor();
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.locator('.still .cr-intro').waitFor();
 await page.setViewportSize({width:320,height:780});
 for(const tab of await page.locator('.demo-rail button').all()){
  await tab.click();
  assert.ok(await page.locator('.demo-scene:not([hidden])').evaluate(el=>el.scrollWidth<=el.clientWidth));
 }
});

test('course picker, topic explorer, session ink and practice sizes work together',async t=>{
 const page=await localPage(t);
 await page.goto(origin+'/workspace#bank');
 const course=page.getByLabel('Switch course');
 await course.selectOption('9618');
 await page.locator('.bank-bar [data-action=back-topics]').click();
 assert.match(await page.locator('.topic-library h2').innerText(),/9618/);
 await course.selectOption('9702');
 await page.locator('.bank-bar [data-action=back-topics]').click();
 await page.locator('[data-library-topic]').first().click();
 await page.locator('.bank-card [data-action=topical-open]').first().click();
 await page.getByRole('button',{name:'Pen',exact:true}).click();
 const pad=page.locator('.working-area > svg');
 await pad.scrollIntoViewIfNeeded();
 const {x,y}=await pad.boundingBox();
 await page.mouse.move(x+20,y+20);
 await page.mouse.down();
 await page.mouse.move(x+70,y+40);
 await page.mouse.up();
 assert.equal(await pad.locator('polyline').count(),1);
 await page.getByRole('button',{name:'Undo',exact:true}).click();
 assert.equal(await pad.locator('polyline').count(),0);
 await page.goto(origin+'/workspace#mcq');
 await page.locator('.set-size button[value="5"]').click();
 assert.equal(await page.getByLabel('Number of questions').inputValue(),'5');
});

test('theme toggle and automatic worked example respect manual step selection',async t=>{
 const page=await localPage(t,{viewport:{width:390,height:844}});
 await page.goto(origin+'/');
 const toggle=page.locator('[data-action=public-theme]');
 await toggle.click();
 await page.locator('html[data-theme=blue]').waitFor();
 await toggle.click();
 await page.locator('html[data-theme=black]').waitFor();
 await page.locator('.paper-walkthrough').scrollIntoViewIfNeeded();
 assert.equal(await page.locator('[data-demo-play]').count(),1);
 await page.locator('#demo-panel-1').waitFor({timeout:9000});
 await page.getByRole('button',{name:'Pause walkthrough'}).click();
 assert.equal(await page.getByRole('button',{name:'Play walkthrough'}).isVisible(),true);
 await page.getByRole('tab',{name:'Check',exact:true}).click();
 await page.locator('#demo-panel-3').waitFor();
 assert.match(await page.locator('#demo-panel-3 .ink-page').getAttribute('aria-label'),/3x⁴.*x = ±√5/);
 await page.getByRole('button',{name:'Replay walkthrough'}).click();
 await page.locator('#demo-panel-0').waitFor();
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.reload();
 await page.locator('.paper-walkthrough').scrollIntoViewIfNeeded();
 await page.locator('#demo-panel-0').waitFor();
 assert.equal(await page.locator('[data-demo-play]').isDisabled(),true);
});

test('landing sections share margins and keep the dashboard inside the page',async t=>{
 const page=await localPage(t);
 await page.goto(origin+'/');
 for(const width of [320,390,820,1440,1920]){
  await page.setViewportSize({width,height:900});
  const edges=await page.evaluate(()=>['.folio-top .folio-width','.intro-content','.lesson>div','.study-tour article','.tour-wrap','.landing-dashboard-section','.study-paths','.cam-finish'].map(sel=>{
   const box=document.querySelector(sel).getBoundingClientRect();
   return [sel,box.left,box.right];
  }));
  for(const [sel,left,right] of edges){
   assert.ok(left>=0 && right<=width+1,sel+' exceeds '+width);
   if(width>=1024)assert.ok(Math.abs(left-edges[0][1])<2,sel+' misaligned at '+width);
  }
  assert.equal(await page.locator('.cam-finish').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
 }
});

test('account screens fit narrow phones and keep account links and theme controls operable',async t=>{
 const page=await localPage(t,{viewport:{width:320,height:720}});
 await page.goto(origin+'/login');
 await page.getByRole('link',{name:'Create an account',exact:true}).click();
 await page.getByLabel('Password',{exact:true}).waitFor();
 assert.equal(await page.locator('input[name=password]').getAttribute('autocomplete'),'new-password');
 await page.getByRole('link',{name:'Back to log in'}).click();
 await page.locator('[data-action=public-theme]').click();
 await page.locator('html[data-theme=blue]').waitFor();
 assert.equal(await page.locator('input[name=password]').getAttribute('autocomplete'),'current-password');
 await page.getByRole('link',{name:'Forgot password?'}).click();
 await page.getByRole('button',{name:'Send recovery link'}).waitFor();
 for(const route of ['login','signup','forgot-password','reset-password']){
  await page.goto(origin+'/'+route);
  await page.locator('.account-form').waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route);
 }
});

test('Paperward themes use live study panels and matching dashboard previews',async t=>{
 const page=await localPage(t,{viewport:{width:1280,height:800}});
 await page.goto(origin+'/workspace#home');
 for(const [theme,bg,banner,preview] of [
 ['blue','rgb(243, 241, 235)','rgb(255, 253, 247)','preview-day'],
 ['white','rgb(243, 241, 235)','rgb(255, 253, 247)','preview-day'],
 ['black','rgb(23, 25, 29)','rgb(34, 37, 43)','preview-night']
 ]){
  await page.evaluate(theme=>window.revisionAppearance.set(theme),theme);
  await page.waitForFunction(values=>getComputedStyle(document.querySelector('#main')).backgroundColor===values[0]&&getComputedStyle(document.querySelector('.pw-next')).backgroundColor===values[1],[bg,banner]);
  assert.ok(await page.locator('.pw-ring').isVisible());
  await page.goto(origin+'/');
  assert.equal(await page.locator('.landing-progress-detail,.landing-dashboard-body').count(),0);
  const image=page.locator('.today-preview .'+preview);
  await image.scrollIntoViewIfNeeded();
  await page.waitForFunction(cls=>document.querySelector('.'+cls).naturalWidth>0,preview);
  assert.equal(await image.evaluate(img=>img.naturalWidth),1920);
  assert.ok(await image.isVisible());
  assert.equal(await page.locator('.today-preview img:visible').count(),1);
  await page.goto(origin+'/workspace#home');
 }
});

test('overview keeps the task full width and the builder opens on questions',async t=>{
 const page=await localPage(t,{viewport:{width:1440,height:900}});
 await page.goto(origin+'/workspace#overview');
 const row=await page.locator('.desk-next').boundingBox();
 const desk=await page.locator('.study-desk').boundingBox();
 assert.ok(row.width>=desk.width*.95);
 assert.ok(await page.locator('.desk-next-task').evaluate(el=>el.scrollWidth<=el.clientWidth));
 await page.goto(origin+'/workspace#builder');
 const add=await page.locator('[data-action=builder-add]').first().boundingBox();
 assert.ok(add.y+add.height<=900);
 await page.setViewportSize({width:390,height:844});
 await page.goto(origin+'/workspace#mcq');
 await page.locator('[data-action=pick-chapters]').click();
 assert.ok(await page.locator('.chapter-scroll input').first().evaluate(el=>el===document.activeElement));
 await page.locator('[data-action=mcq-setup]').click();
 assert.ok(await page.locator('#mcq-start [name=count]').evaluate(el=>el===document.activeElement));
});

test('pagination retains the footer, nested builder scroll and expanded question list',async t=>{
 const page=await localPage(t,{viewport:{width:390,height:844}});
 await page.goto(origin+'/workspace#papers');
 await page.locator('.paper-shelf .filter-fold summary').first().click();
 const footer=page.locator('.catalogue-bottom');
 await footer.scrollIntoViewIfNeeded();
 const y=(await footer.boundingBox()).y;
 for(const step of ['1','-1']){
  await footer.locator('[data-step="'+step+'"]').click();
  assert.ok(Math.abs((await footer.boundingBox()).y-y)<2);
  assert.ok(await page.evaluate(()=>scrollY>1000));
  assert.ok(await page.locator('#catalogue-filters').isVisible());
 }
 await page.goto(origin+'/workspace#bank');
 await page.locator('.bank-card [data-action=topical-open]').first().click();
 await page.locator('.filter-fold summary').filter({hasText:'Browse'}).click();
 await page.getByRole('button',{name:'Next 10',exact:true}).click();
 await page.locator('.topical-preview h2').getByText('Question 11',{exact:true}).waitFor();
 assert.ok(await page.locator('.topical-list').isVisible());
 await page.setViewportSize({width:1440,height:844});
 await page.goto(origin+'/workspace#builder');
 const panel=page.locator('.exam-layout > section').first();
 await panel.evaluate(el=>el.scrollTop=150);
 await panel.getByRole('button',{name:'Next',exact:true}).click();
 assert.equal(await panel.evaluate(el=>el.scrollTop),150);
 await panel.getByRole('button',{name:'Previous',exact:true}).click();
 assert.equal(await panel.evaluate(el=>el.scrollTop),150);
});

test('extended banks restore the chapter and expose all three MCQ courses',async t=>{
 const page=await localPage(t);
 page.setDefaultTimeout(4500);
 await page.goto(origin+'/workspace#bank');
 const course=page.getByLabel('Switch course');
 for(const [subject,count] of [['9231',265],['9700',1216]]){
  await course.selectOption(subject);
  await page.locator('.bank-bar [data-action=back-topics]').click();
  assert.ok((await page.locator('.topic-library header').innerText()).includes(count+' questions'));
  const last=page.locator('.topic-library details').last();
  await last.evaluate(node=>node.open=true);
  const topic=last.locator('[data-library-topic]').first();
  await topic.scrollIntoViewIfNeeded();
  await topic.evaluate(node=>node.addEventListener('click',()=>{
   window.scrollBeforeTopic=node.closest('.topic-library').scrollTop;
  },{once:true}));
  await topic.click();
  const before=await page.evaluate(()=>window.scrollBeforeTopic);
 await page.locator('.bank-card [data-action=topical-open]').first().click();
  await page.locator('.topical-preview .difficulty-band').waitFor();
  await page.locator('[data-action=back-topics]').click();
  assert.equal(await course.inputValue(),subject);
  assert.ok(await last.evaluate(node=>node.open));
  assert.ok(Math.abs(await page.locator('.topic-library').evaluate(node=>node.scrollTop)-before)<2);
 }
 await page.goto(origin+'/workspace#mcq');
 for(const subject of ['9700','9701','9702']){
  const count=catalogQuestions.filter(q=>q.subject===subject&&q.correctOption).length;
  await course.selectOption(subject);
  assert.ok((await page.locator('#main').innerText()).includes(count+' selectable MCQs'));
 }
});

test('grid combines chapters and years, pages, inspects and returns',async t=>{
 const page=await localPage(t);
 page.setDefaultTimeout(6500);
 await page.goto(origin+'/workspace#bank');
 await page.getByLabel('Switch course').selectOption('9702');
 const form=page.locator('#topical-filters');
 await form.locator('[name=paper]').selectOption('1');
 for(const [key,values] of [['chapters',[4,5,6]],['years',[2018,2019,2020,2021,2022,2023,2024,2025]]]){
  await form.locator('.bank-multi').filter({has:page.locator('[name='+key+']')}).locator('summary').click();
  for(const value of values){
   const box=form.locator('[name='+key+'][value="'+value+'"]');
   if(await box.count())await box.check();
  }
 }
 await form.getByText('Apply filters').click();
 const bar=page.locator('.bank-bar');
 const chapters=new Set(TOPICS.filter(t=>t.subject==='9702'&&['4','5','6'].includes(String(t.group).split('.')[0])).map(t=>t.id));
 const expected=catalogQuestions.filter(q=>q.subject==='9702'&&q.reference.split('/')[1].startsWith('1')&&chapters.has(q.topic)&&Number(q.reference.split('/').at(-1).split(' ')[0])>=18&&Number(q.reference.split('/').at(-1).split(' ')[0])<=25).length;
 assert.ok((await bar.innerText()).includes(expected+' questions'));
 await bar.getByLabel('Next page').click();
 assert.match(await bar.innerText(),/25–48/);
 const card=page.locator('.bank-card').first();
 const id=await card.locator('strong').innerText();
 await card.locator('header').click();
 await page.keyboard.press('e');
 await page.locator('.topical-preview .answer-block').waitFor();
 await page.keyboard.press('Escape');
 assert.equal(await card.locator('strong').innerText(),id);
 await bar.getByText('Answers').click();
 assert.equal(await page.locator('.bank-card .answer-block').count(),24);
});

test('question types follow subject availability and a mixed draft retains both formats',async t=>{
 const page=await localPage(t);
 await page.goto(origin+'/workspace#bank');
 const subject=page.getByLabel('Switch course');
 await subject.selectOption('9702');
 for(const type of ['FRQ','MCQ']){
  await page.locator('.pw-types label').filter({hasText:type}).click();
  const labels=await page.locator('.bank-card header strong').allInnerTexts();
  assert.ok(labels.length>0&&labels.every(label=>label.endsWith(type)));
 }
 await subject.selectOption('9231');
 assert.equal(await page.locator('.pw-types').count(),0);
 assert.match(await page.locator('.pw-single').innerText(),/FRQ/);
 await page.goto(origin+'/workspace#builder');
 await subject.selectOption('9702');
 for(const type of ['MCQ','FRQ']){
  await page.locator('.pw-types label').filter({hasText:type}).click();
  await page.locator('[data-action=builder-add]').first().click();
 }
 assert.match(await page.locator('.paper-total').innerText(),/1 MCQs · 1 FRQs/);
 await subject.selectOption('9709');
 assert.equal(await page.locator('.pw-types').count(),0);
 assert.match(await page.locator('.paper-total').innerText(),/2 questions/);
});

test('A2 originals stay separate from Cambridge papers in every subject',async t=>{
 const page=await localPage(t);
 await page.goto(origin+'/workspace#mcq');
 await page.locator('#mcq-filters [name=stage]').selectOption('A2');
 for(const id of ['9700','9701','9702','9709','9231','9618']){
  await page.getByLabel('Switch course').selectOption(id);
  assert.match(await page.locator('.mcq-sample').innerText(),/Paperward A2 practice/);
  assert.equal(await page.locator('.chapter-scroll tbody tr').count(),6);
  assert.ok(await page.locator('[data-mode="paper"]').isDisabled());
 }
 await page.locator('#mcq-start .primary').click();
 await page.locator('#mcq-answer label').first().click();
 await page.locator('#mcq-answer button').click();
 await page.locator('.notice').filter({hasText:'Correct answer'}).waitFor();
});
test('tour previews work without opening the workspace',async t=>{
 const p=await localPage(t);
 await p.goto(origin+'/');
 await p.locator('.study-tour').scrollIntoViewIfNeeded();
 const verifyImages=()=>p.locator('.study-tour img').evaluateAll(images=>Promise.all(images.map(img=>{img.loading='eager';return img.decode()})));
 await verifyImages();
 for(const i of [1,2]){
  await p.locator('[data-key="'+i+'"]').click();
  await verifyImages();
 }
 await p.getByLabel('Preview a topic').selectOption('2');
 assert.match(await p.locator('[data-demo=bank] img').getAttribute('src'),/9709/);
 await p.locator('[data-key="0"]').click();
 assert.match(await p.locator('.pw-result').innerText(),/scalar/);
 await p.locator('[data-reorder]').click();
 assert.match(await p.locator('[data-ref]').first().innerText(),/Q5/);
 await p.locator('[data-print]').click();
 assert.equal(await p.locator('.pw-print img').count(),3);
 await p.locator('[data-schedule]').click();
 assert.equal(await p.locator('.pw-month .session').innerText(),'14');
});
test('one navigation pill follows hover and keyboard focus and returns to the active tool',async t=>{
 const p=await localPage(t);
 await p.goto(origin+'/workspace#home');
 await p.emulateMedia({reducedMotion:'reduce'});
 const nav=p.locator('.pw-nav'),line=nav.locator('.pw-indicator');
 for(const route of ['papers','builder','calendar','review']){
  const tab=nav.locator('[data-route="'+route+'"]');
  await tab.hover();
  const a=await tab.boundingBox(),b=await line.boundingBox();
  assert.ok(Math.abs(a.x-b.x)<1&&Math.abs(a.width-b.width)<1);
 }
 await p.locator('#main h1').hover();
 assert.ok(Math.abs((await line.boundingBox()).x-(await nav.locator('[aria-current]').boundingBox()).x)<1);
 await nav.locator('[aria-current]').focus();
 await p.keyboard.press('Tab');
 assert.ok(Math.abs((await line.boundingBox()).x-(await nav.locator(':focus').boundingBox()).x)<1);
 assert.equal(await line.evaluate(n=>n.getAnimations().length),0);
 await p.emulateMedia({reducedMotion:'no-preference'});
 await nav.locator('[data-route=overview]').hover();
 assert.ok(await line.evaluate(n=>n.getAnimations().some(a=>a.playState==='running')));
 await nav.locator('[data-route=builder]').hover();
 await line.evaluate(n=>Promise.all(n.getAnimations().map(a=>a.finished)));
 assert.ok(Math.abs((await line.boundingBox()).x-(await nav.locator('[data-route=builder]').boundingBox()).x)<1);
 await nav.locator('[data-route=builder]').click();
 await p.waitForURL('**/workspace#builder');
 await p.locator('#main h1').hover();
 assert.equal(await nav.locator('[aria-current]').getAttribute('data-route'),'builder');
});

test('visible previews advance, respect a manual answer and freeze offscreen',async t=>{
 const p=await localPage(t,{viewport:{width:1366,height:900}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(origin+'/');
 await p.addStyleTag({content:'*{scroll-behavior:auto!important}'});
 const bank=p.locator('[data-demo=bank]');
 await bank.scrollIntoViewIfNeeded();
 await p.waitForSelector('[data-demo=bank][data-frame="1"]');
 await bank.locator('[data-answer="1"]').click();
 assert.match(await bank.locator('output').innerText(),/Correct/);
 await p.locator('.projectile-diagram').scrollIntoViewIfNeeded();
 await p.waitForFunction(()=>document.querySelector('.moving-ball').transform.baseVal[0]?.matrix.e>116);
 const [x,y]=await p.locator('.moving-ball').evaluate(n=>{const m=n.transform.baseVal[0].matrix;return [m.e,m.f]});
 assert.ok(Math.abs(y-38-126*((x-112)/168)**2)<.01);
 await p.locator('.retake-chart').scrollIntoViewIfNeeded();
 await p.waitForTimeout(200);
 const before=await p.locator('.moving-ball').getAttribute('transform');
 await p.waitForTimeout(300);
 assert.equal(await p.locator('.moving-ball').getAttribute('transform'),before);
 await p.emulateMedia({reducedMotion:'reduce'});
 await p.locator('.still').waitFor();
 assert.deepEqual(await p.locator('.retake-chart .pw-bars b').allTextContents(),['52 / 75','57 / 75','60 / 75','68 / 75']);
 assert.equal(await p.locator('.retake-chart canvas').count(),4);
 assert.match(await bank.locator('output').innerText(),/Correct/);
 assert.deepEqual(errors,[]);
});


test('hub permalinks, stable toolbar and drawer survive navigation and history',async t=>{
 for(const width of [1440,320]){
  const p=await localPage(t,{viewport:{width,height:650},reducedMotion:'reduce'});
  await p.goto(origin+'/workspace#home');
  const nav=p.locator('.pw-nav'),drawer=p.locator('.drawer-pages');
  await nav.waitFor();
  await p.evaluate(()=>document.fonts.ready);
  const bounds=await nav.boundingBox();
  assert.deepEqual(await nav.locator('button span').allTextContents(),['Today','Practice','Exam builder','Review','Plan','Progress']);
  async function visit(route,from='.pw-nav'){
   await p.locator(from+' [data-route="'+route+'"]').click();
   await p.waitForURL('**/workspace#'+route);
   assert.deepEqual(await nav.boundingBox(),bounds);
   assert.ok(await p.locator('.cr-log span').isVisible());
   assert.ok(await nav.evaluate(n=>[...n.querySelectorAll('button')].every(b=>b.offsetLeft+b.offsetWidth<=n.clientWidth+1&&b.scrollWidth<=b.clientWidth+1)));
  }
  await visit('builder');
  await visit('papers');
  await visit('bank','.hub-tabs');
  await visit('mcq','.hub-tabs');
  await p.locator('.mcq-chapters select').waitFor();
  await visit('builder','.hub-tabs');
  for(const routes of [['review','mistakes','bookmarks','saved-papers'],['calendar','plan','exams'],['overview','analytics','history']]){
   await visit(routes[0]);
   assert.deepEqual(await p.locator('.hub-tabs a').evaluateAll(nodes=>nodes.map(n=>n.hash.slice(1))),routes);
   for(const route of routes.slice(1))await visit(route,'.hub-tabs');
   await p.goBack();
   await p.locator('.hub-tabs [aria-current][data-route="'+routes.at(-2)+'"]').waitFor();
   await p.goForward();
   await p.locator('.hub-tabs [aria-current][data-route="'+routes.at(-1)+'"]').waitFor();
  }
  await p.locator('.cr-menu').click();
  await drawer.locator('[data-group=Subjects] summary').click();
  await drawer.locator('[data-group="Syllabus & grades"] summary').click();
  const capture=()=>drawer.evaluate(el=>[el.clientWidth,el.scrollTop,...[...el.querySelectorAll('details[open]')].map(d=>d.dataset.group)]);
  await drawer.evaluate(el=>el.scrollTop=32);
  const old=await capture();
  assert.ok(old[1]>0);
  await drawer.locator('[data-route=calendar]').click();
  await p.goBack();
  await p.locator('.cr-menu').click();
  assert.deepEqual(await capture(),old);
  await p.close();
 }
});

test('sitting a long written paper reveals all mark scheme pages lazily',async t=>{
 const page=await localPage(t,{viewport:{width:1280,height:800}});
 // Synthetic PDF engine: deterministic page count and printed question label for
 // the real catalogue reference, without fetching the archive during CI.
 await page.route('https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.296/build/pdf.min.mjs',route=>route.fulfill({
  contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},
  body:'export const GlobalWorkerOptions={}; export function getDocument({url}){const scheme=url.includes("_ms_");return {promise:Promise.resolve({numPages:scheme?30:12,getPage:async p=>({getViewport:({scale})=>({width:800*scale,height:600*scale,convertToViewportPoint:(x,y)=>[x,y]}),getTextContent:async()=>({items:scheme&&p===21?[{str:"3(a)",transform:[1,0,0,1,100,100],height:10}]:[]}),render:({canvas})=>{canvas.getContext("2d").fillRect(0,0,1,1);return {promise:Promise.resolve()}}})})}}'
 }));
 await page.goto(origin+'/workspace#builder');
 await page.locator('#builder-filters [name=subject]').selectOption('9618');
 await page.locator('#builder-filters [name=search]').fill('9618/41/M/J/21 Q3');
 await page.getByRole('button',{name:'Filter questions'}).click();
 await page.locator('[data-action="builder-add"][data-id="9618-s21-41-q3"]').click();
 await page.getByRole('button',{name:'Sit this paper'}).click();
 await page.getByRole('button',{name:'Reveal answer'}).click();
 const preview=page.locator('.source-pdf[data-scheme-question="3"]');
 await preview.locator('.source-scheme-page').first().waitFor();
 assert.equal(await preview.locator('.source-scheme-page').count(),10);
 assert.equal(await preview.locator('.source-scheme-page').last().getAttribute('data-page'),'30');
 await preview.locator('.source-scheme-page').last().scrollIntoViewIfNeeded();
 await page.getByRole('img',{name:/Mark scheme for 9618\/41\/M\/J\/21 Q3.*page 30/}).waitFor();
 assert.ok(await preview.getByRole('link',{name:'Open full mark scheme'}).isVisible());
});
