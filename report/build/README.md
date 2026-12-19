# Report build

Rebuilds `../Bookstore_Testing_Report.docx` and `.pdf` from the evidence in this repository.

1. Team decisions (contribution statement, AI-assistance paragraph): edit `decisions.json`.
   `ai_statement.highlight: true` marks the paragraph yellow as "still to confirm"; set it to
   `false` for the final version, or `include: false` to leave the paragraph out.
2. Dashboard figure (optional, after `python tools/build_dashboard.py`):
   `python screenshot_dashboard.py` (needs `pip install playwright pillow` and
   `python -m playwright install chromium`).
3. Build: `npm install docx` (once, in this folder), then `./build.sh`.

Requirements: Node.js, Python 3 with matplotlib and pillow, graphviz (`dot`),
LibreOffice (`soffice`) and poppler-utils (`pdfinfo`, `pdftotext`) for the PDF and the
table-of-contents page numbers. Without LibreOffice the DOCX is rebuilt with the previous
page numbers in `toc.json`; export the PDF from Word.
