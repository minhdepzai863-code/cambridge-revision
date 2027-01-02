import test from 'node:test';
import assert from 'node:assert/strict';
import {auditCoverage,inScope} from '../scripts/question-coverage.mjs';
import {catalogQuestions,paperCatalogue} from '../revision-tools.mjs';
import {importedPapers} from '../question-imports.mjs';

test('coverage audit rejects duplicate and incomplete records and preserves existing coverage',()=>{
 const report=auditCoverage();
 assert.deepEqual(report.errors,[]);
 const minimum={'9231':38,'9618':119,'9700':40,'9701':189,'9702':230,'9709':31};
 for(const s of report.subjects)assert.ok(s.indexed>=minimum[s.subject],s.subject);
 assert.ok(report.papers.every(inScope));
 assert.ok(!report.papers.some(p=>['9700','9701','9702'].includes(p.subject)&&['3','5'].includes(p.paper[0])));
 const target=catalogQuestions.find(q=>q.correctOption);
 assert.ok(auditCoverage(paperCatalogue,[...catalogQuestions,target]).errors.some(e=>e.includes('Duplicate ID')));
 assert.ok(auditCoverage(paperCatalogue,catalogQuestions.filter(q=>q.id!==target.id)).errors.some(e=>e.includes('Incomplete')));
});
test('source-checked imports preserve question pages, marks and usable difficulty',()=>{
 assert.ok(Object.keys(importedPapers).length>=77);
 const report=auditCoverage();
 assert.ok(report.papers.filter(p=>p.verifiedImport).every(p=>p.status==='indexed'));
 assert.ok(catalogQuestions.every(q=>q.difficulty>=1&&q.difficulty<=5));
});

