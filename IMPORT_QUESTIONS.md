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

