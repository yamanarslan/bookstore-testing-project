#!/usr/bin/env bash
# Rebuild the report: figures -> DOCX pass 1 -> PDF -> TOC page numbers -> DOCX pass 2 -> PDF.
# Run from report/build. Needs: node + npm package "docx", python3 + matplotlib + pillow,
# graphviz (dot), LibreOffice (soffice) and poppler-utils (pdfinfo, pdftotext) for the PDF and TOC.
set -euo pipefail
cd "$(dirname "$0")"
OUT=../Bookstore_Testing_Report
python3 make_figs.py
dot -Tpng fig/state.dot -o fig/fig_state.png
[ -f fig/fig_dashboard.png ] || { echo "fig/fig_dashboard.png missing: run screenshot_dashboard.py"; exit 1; }
node build_report.js pass1.docx toc.json
if command -v soffice >/dev/null; then
  soffice --headless --convert-to pdf pass1.docx >/dev/null
  python3 find_toc_pages.py pass1.pdf pass1.docx.headings.json
  node build_report.js "$OUT.docx" toc.json
  (cd .. && soffice --headless --convert-to pdf Bookstore_Testing_Report.docx >/dev/null)
  echo "report rebuilt: $OUT.docx and $OUT.pdf"
else
  node build_report.js "$OUT.docx" toc.json
  echo "LibreOffice not found: DOCX rebuilt with the previous TOC page numbers; export the PDF from Word."
fi
zip -d "$OUT.docx" "*/" >/dev/null 2>&1 || true
rm -f pass1.docx pass1.pdf pass1.docx.headings.json "$OUT.docx.headings.json"
