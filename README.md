# Cambridge Revision

Practise Cambridge AS & A Level past papers, check your answers against mark schemes and revisit the questions that cost you marks.

**Mathematics 9709** · **Physics 9702** · **Computer Science 9618**

[Open the live website](https://cambridge-revision.vercel.app/)　·　[Download the 25-second demo (MP4)](https://github.com/minhdepzai863-code/cambridge-revision/raw/refs/heads/main/docs/media/demo.mp4)　·　[Run locally](#run-locally)

[![Cambridge Revision V2 tour from the study dashboard to a three-question Physics paper](docs/media/tour.webp)](https://github.com/minhdepzai863-code/cambridge-revision/raw/refs/heads/main/docs/media/demo.mp4)

*The video and screenshots show the [V2 preview](https://github.com/minhdepzai863-code/cambridge-revision/pull/4). The live site uses the earlier layout.*

## Build a Physics quiz

1. Open the [V2 exam builder](https://cambridge-revision-git-rede-b7bfe0-minhdepzai863-codes-projects.vercel.app/workspace#builder), choose **Physics** and apply the filter.
2. Add three questions. Use the arrows under **Your paper** to put the question you want to tackle first at the top.
3. Name the quiz and select **Download PDF**. Use **Print mark scheme** separately when you’re ready to check your work.

![Three selected Physics questions reordered in the exam builder, with the PDF download control](docs/media/quiz.png)

## Plan your next session

| Today | Past papers |
| --- | --- |
| [![Dashboard with subject progress and the revision queue](docs/media/home.png)](docs/media/home.png) | [![Past paper search with year, session and component filters](docs/media/papers.png)](docs/media/papers.png) |
| Choose a topic or pick up a task from your revision queue. | Find a paper by code, year or session and open its mark scheme. |

After marking a paper, record your score and log the questions you missed. Use spaced review to attempt those questions again and check your progress by topic.

### On mobile

<p align="center">
  <img src="docs/media/mobile.png" width="31%" alt="Mobile home page with shortcuts to practice tools">
  <img src="docs/media/today-dark.png" width="31%" alt="Today in dark mode with subject progress">
  <img src="docs/media/search.png" width="31%" alt="Past paper search on a phone">
</p>

## Run locally

Use Node.js 22 or later. From the repository root, run

```sh
npm ci
npm run dev
```

Open [localhost on port 4173](http://127.0.0.1:4173). Local work stays in this browser. Export a JSON backup before clearing site data or switching devices.

<details>
<summary><strong>Checks, builds and deployment</strong></summary>

```sh
npm run check
npm test
npm run build
```

The production build goes to `dist`. For browser tests, install the Playwright version and Chromium browser specified in [the CI workflow](.github/workflows/checks.yml), then run `npm run test:browser`. Vercel uses [vercel.json](vercel.json).

</details>

<details>
<summary><strong>Storage, cloud sync and setup</strong></summary>

### Appearance

Settings & backup offers Blue, Paper, Sage (the original green), White, Dark, or the device theme. Dark uses a softer forest-charcoal palette. A quiet notebook grid is enabled by default and can be turned off. Appearance is saved per browser. The sidebar provides a quick dark-mode switch.

### Data

Local work uses IndexedDB and remains separate from the signed-in Supabase workspace. Export a complete JSON backup before clearing site data or moving devices. Cloud records use owner-scoped row-level security. The private revision-files bucket accepts PDF, PNG, JPEG, and WebP files up to 20 MB each. Question papers must be PDFs.

config.mjs contains a public publishable key. Authorization is enforced by database and storage policies. Never commit a service-role key, private token, or .env file.

Thresholds require supplied evidence or a labelled manual estimate. Partial attempts do not receive full-paper grades.

### Cloud updates

Apply the migration in supabase/migrations and release the matching static build in the same release window. The write guard rejects direct writes from already-open older clients. Those clients must refresh to get the version-aware save flow.

The cloud compares each record version in the same transaction as the write or delete. A rejected edit is held on the current device under Settings & backup → Cloud conflicts. Review or export it there, or explicitly use the recovered edit. The replaced cloud version is retained in that device's recovery list. Copy local data to cloud can be run again after an interruption. It reuses uploaded attachments and previously copied records, and puts differing copies in Cloud conflicts.

### Paper sources on main

Paper catalogue links to 176 question paper and mark-scheme pairs for Cambridge Mathematics, Physics, and Computer Science and to Cambridge's subject collections. Exam builder uses the saved question bank and linked catalogue questions. The topical index includes 40 Physics MCQs, six Mathematics questions and four Computer Science questions from May/June 2024. These records have inline previews from their source papers and mark schemes. The included 9702/12 MCQ set uses the published answer key. Questions and diagrams from that set are read in the linked source PDF. A printable custom paper includes the saved prompts and references for linked questions.

### Setup and verification

- Auth Site URL: https://cambridge-revision.vercel.app
- Auth redirect allowlist: `https://cambridge-revision.vercel.app/**`
- Existing schema reference: supabase/schema.sql (review before running)
- Checklist evidence and remaining limitations: [VERIFICATION.md](VERIFICATION.md)
- Syllabus edition and assessment audit: [SYLLABUS_AUDIT.md](SYLLABUS_AUDIT.md)

Core navigation is Overview, Papers, Mistakes, Review, and Progress. Expand Study tools for the syllabus, exam plan, question bank, practice studio, thresholds, and full paper history.

</details>

---

## Copyright and non-affiliation

Cambridge Revision is an independent educational project and is not affiliated with or endorsed by Cambridge International. Cambridge examination materials remain the property of their respective copyright holders. Any software license for this project does not extend to third-party content.

The [MIT License](LICENSE) covers only the project's original software. See the [notice for users and moderators](NOTICE.md) for guidance on sharing materials and reporting concerns.

