// Run with node scripts/question-coverage.mjs. Output is Markdown.
import {SUBJECTS} from '../domain.mjs';
import {TOPICS} from '../syllabus.mjs';
import {catalogQuestions, paperCatalogue} from '../revision-tools.mjs';

const url = q => q.questionUrl.split('#')[0];
const indexed = new Set(catalogQuestions.map(url));
const tagged = new Set(catalogQuestions.map(q => q.topic).filter(Boolean));
const missing = TOPICS.filter(t => !tagged.has(t.id));
const values = items => [...new Set(items)].sort((a,b) => Number(a)-Number(b)).join(', ') || 'None';
const component = p => p.paper[0];
const totals = (questions, papers, topics) => [
  questions.length,
  questions.filter(q => q.correctOption).length,
  papers.filter(p => indexed.has(url(p))).length + '/' + papers.length,
  topics.filter(t => !tagged.has(t.id)).length + '/' + topics.length,
  questions.filter(q => !q.topic).length,
  questions.filter(q => !q.correctOption && !(q.schemePage > 1)).length
];

console.log('# Topical question coverage\n');
console.log('Run `node scripts/question-coverage.mjs` from the repository root to refresh this report.\n');
console.log('| Subject | Questions | MCQs | Indexed papers / catalogue | Missing topics / syllabus | Untagged | Written questions without a scheme page |');
console.log('| --- | ---: | ---: | ---: | ---: | ---: | ---: |');
const subjects = Object.keys(SUBJECTS).sort();
const label = id => SUBJECTS[id].name + ' (' + id + ')';
for (const id of subjects) {
  const match = row => row.subject === id;
  console.log('| ' + [label(id), ...totals(catalogQuestions.filter(match), paperCatalogue.filter(match), TOPICS.filter(match))].join(' | ') + ' |');
}
console.log('| ' + ['**Total**', ...totals(catalogQuestions, paperCatalogue, TOPICS)].join(' | ') + ' |');

for (const id of subjects) {
  const catalogue = paperCatalogue.filter(p => p.subject === id);
  const papers = catalogue.filter(p => indexed.has(url(p)));
  const components = new Set(papers.map(component));
  const absent = missing.filter(t => t.subject === id);
  console.log('\n## ' + label(id) + '\n');
  console.log('- Indexed years — ' + values(papers.map(p => p.year)));
  console.log('- Indexed components — ' + values(papers.map(component)));
  console.log('- Indexed paper codes including variants — ' + values(papers.map(p => p.paper)));
  console.log('- Catalogue components without indexed questions — ' + values(catalogue.map(component).filter(c => !components.has(c))));
  console.log('- Syllabus codes without tagged questions — ' + (absent.map(t => t.code).join(', ') || 'None'));
}

console.log('\n## Limitations\n');
console.log('- A paper counts when at least one indexed question links to it. Listed years and components may have gaps in sessions or variants.');
console.log('- ' + catalogQuestions.filter(q => q.suggested).length + ' questions have suggested tags. Missing topics have no matching tag, but may appear in untagged or multi-topic questions.');
console.log('- Page 1 is the full-scheme fallback. Other page references are starting points and may omit later pages.');
console.log('- This offline report checks metadata only. It does not test live PDFs, crop accuracy, answers or syllabus alignment.');
console.log('- Question paper and mark scheme hosts — ' + [...new Set(paperCatalogue.flatMap(p => [p.questionUrl,p.schemeUrl]).map(link => new URL(link).hostname))].sort().join(', '));
