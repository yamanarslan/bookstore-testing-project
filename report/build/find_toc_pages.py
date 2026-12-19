"""Read heading page numbers from the pass-1 PDF and write toc.json (needs poppler-utils)."""
import json, re, subprocess, sys
pdf, heads_json = sys.argv[1], sys.argv[2]
heads = json.load(open(heads_json))
n = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", pdf], capture_output=True, text=True).stdout).group(1))
pages = [subprocess.run(["pdftotext", "-f", str(i), "-l", str(i), "-layout", pdf, "-"], capture_output=True, text=True).stdout for i in range(1, n + 1)]
start = max(i for i, p in enumerate(pages) if "Table of Contents" in p) + 1
res = {}
for lvl, t in heads:
    for i in range(start, n):
        if any(re.sub(r"\s+", " ", l).strip().startswith(t) for l in pages[i].splitlines()):
            res[t] = i + 1; start = i; break
    else:
        sys.exit(f"heading not found in PDF: {t}")
json.dump(res, open("toc.json", "w"), indent=0)
print(f"toc.json: {len(res)} headings, {n} pages")
