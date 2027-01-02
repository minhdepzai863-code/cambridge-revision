# Importing original exam-question metadata

The existing full-paper catalogue remains unchanged. For topical practice and custom exams, Physics, Chemistry and Biology include components 1, 2 and 4. Mathematics, Further Mathematics and Computer Science include all listed components. Earlier qualifications can have one-digit component codes.

Use paired, legitimately obtained PDFs named by their Cambridge references (for example 9702_s24_qp_12.pdf and 9702_s24_ms_12.pdf). The importer processes local files; it does not publish PDFs or question text.

1. In a Python environment with pypdfium2 and pdfplumber installed, prepare a manifest from the directories containing your originals:

       node scripts/prepare-question-import.mjs outputs/manifest.json PATH_TO_PDFS

2. Extract and verify candidate question metadata:

       python scripts/import-papers.py outputs/manifest.json outputs/candidates.json --strict

   A nonzero exit means one or more papers need manual review. The output contains successfully checked papers separately from rejected papers and reasons. Inspect the printed question numbering, page crops, scheme marks and topics with the originals before publishing. The script checks 40 MCQ keys or individually reconciled written marks and retains content hashes. Topic matches are suggestions from the supplied text, not human-reviewed classification. Difficulty is a cohort-relative estimated workload.

3. Merge the accepted metadata only. Existing question IDs are preserved and duplicate or incomplete imports are rejected.

       node scripts/merge-question-import.mjs outputs/candidates.json
       npm test
       npm run build

4. Run the coverage audit and regenerate the report:

       node scripts/question-coverage.mjs
       node scripts/question-coverage.mjs --json
       node scripts/question-coverage.mjs --strict

   Strict mode fails while any paper in scope lacks a complete index. The regular unit tests also reject corrupt records and coverage regressions even while the archive is incomplete. Record any additional source catalogue gaps before declaring completeness.

The first recovery pass adds 77 previously unindexed local paper pairs (1,789 questions). One available local pair (9702_s09_2) was rejected because its question-paper marks could not be reconciled with the mark scheme. Many remaining pairs were absent from the local archive; this report does not claim they are unavailable elsewhere. Suggested and missing topic tags still require classification review.

## Recent-paper priority

The next import priority is Mathematics (9709), then Physics (9702, papers 1, 2 and 4), then Further Mathematics (9231). The 2016–2026 catalogue is the target denominator, with 85% as the minimum threshold and 90% as the preferred target per subject. Older papers remain in the full audit. Run:

    node scripts/priority-coverage.mjs
    node scripts/priority-coverage.mjs --missing
    node scripts/priority-coverage.mjs --strict

The prioritized missing list orders subjects as above, then most recent year first. The strict check fails until all three subjects reach 85%. The recent Mathematics recovery uses paired original PDFs from the public component archives; only papers whose marks, boundaries and cover identities reconcile are imported. The originals are not published in the repository.

## Source-text annotations

After extracting question boundaries, generate the manifest from a directory of original PDFs or a previously saved filename-to-path registry. Keep the manifest in ignored outputs, because it contains local file paths.

    node scripts/prepare-question-analysis.mjs outputs/analysis-manifest.json PATH_TO_PDFS

    python scripts/extract-question-text.py outputs/analysis-manifest.json outputs/analysis-text.json
    node scripts/annotate-question-text.mjs outputs/analysis-text.json

The optional legacy extraction JSON inputs contain previously extracted source slices, when available. Both stages process source text locally; only numeric difficulty adjustments, suggested syllabus IDs and evidence flags are committed in question-analysis.mjs. The rubric considers cognitive command verbs, quantitative multi-step work, data interpretation, programming demands and corroborating topic cues. Existing topic tags are preserved. A suggested topic is not a human-reviewed classification; ambiguous questions stay unassigned.

    node scripts/question-coverage.mjs --missing
    node scripts/question-coverage.mjs --strict-topics

The first command outputs the missing paper pairs; the second returns a failing exit status while any indexed question lacks a topic.

