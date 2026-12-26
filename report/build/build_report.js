// Builds the English term-project report (academic layout) as DOCX.
// Usage: node build_report.js <out.docx> [toc.json]
const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, ImageRun, Header, Footer,
  AlignmentType, WidthType, BorderStyle, ShadingType, PageNumber, HeadingLevel, PageBreak,
  LevelFormat, PositionalTab, PositionalTabAlignment, PositionalTabLeader, PositionalTabRelativeTo,
  TabStopType, VerticalAlign,
} = require("docx");

const OUT = process.argv[2] || "report.docx";
const TOC = process.argv[3] && fs.existsSync(process.argv[3]) ? JSON.parse(fs.readFileSync(process.argv[3])) : {};
const FONT = "Times New Roman";
const MONO = "Courier New";
const W = 9070; // A4 width 11906 - 2 x 1418 (2.5 cm margins)
const REPO = "https://github.com/yamanarslan/bookstore-testing-project";
const DEC = JSON.parse(fs.readFileSync(__dirname + "/decisions.json", "utf8"));

// ---------------------------------------------------------------- inline markup: **bold**, *italic*, `code`
function runs(text, base = {}) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), font: FONT, ...base }));
    const t = m[0];
    if (t.startsWith("**")) out.push(new TextRun({ text: t.slice(2, -2), bold: true, font: FONT, ...base }));
    else if (t.startsWith("`")) out.push(new TextRun({ text: t.slice(1, -1), font: MONO, size: (base.size || 24) - 3 }));
    else out.push(new TextRun({ text: t.slice(1, -1), italics: true, font: FONT, ...base }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), font: FONT, ...base }));
  return out;
}
const P = (text, opts = {}) => new Paragraph({
  children: runs(text, opts.run || {}), alignment: opts.align || AlignmentType.JUSTIFIED,
  spacing: { line: 360, before: 0, after: 120 }, ...opts.para,
});
const bullet = (text, level = 0) => new Paragraph({
  children: runs(text), numbering: { reference: "bullets", level }, alignment: AlignmentType.JUSTIFIED,
  spacing: { line: 312, after: 60 },
});
const numbered = (text, ref = "steps") => new Paragraph({
  children: runs(text), numbering: { reference: ref, level: 0 }, alignment: AlignmentType.JUSTIFIED,
  spacing: { line: 312, after: 60 },
});
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: t, font: FONT })], pageBreakBefore: false });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: t, font: FONT })] });
const H3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun({ text: t, font: FONT })] });
const pageBreak = () => new Paragraph({ children: [new PageBreak()] });
const code = (lines) => lines.map((l, i) => new Paragraph({
  children: [new TextRun({ text: l, font: MONO, size: 19 })], spacing: { line: 240, before: i === 0 ? 60 : 0, after: i === lines.length - 1 ? 160 : 0 },
  shading: { type: ShadingType.CLEAR, color: "auto", fill: "F2F2F2" }, indent: { left: 284 },
}));

// ---------------------------------------------------------------- tables and figures
let tableNo = 0, figNo = 0;
const border = { style: BorderStyle.SINGLE, size: 4, color: "808080" };
const borders = { top: border, bottom: border, left: border, right: border };
function cellPara(text, bold, align) {
  return new Paragraph({ children: runs(String(text), { size: 19, bold }), alignment: align || AlignmentType.LEFT, spacing: { line: 240, before: 0, after: 0 } });
}
function table(caption, headers, rows, widths, opts = {}) {
  tableNo += 1;
  const total = widths.reduce((a, b) => a + b, 0);
  const scale = W / total;
  const ws = widths.map((w) => Math.floor(w * scale));
  ws[ws.length - 1] += W - ws.reduce((a, b) => a + b, 0);
  const aligns = opts.align || headers.map(() => AlignmentType.LEFT);
  const mk = (cells, head) => new TableRow({
    tableHeader: head, cantSplit: true,
    children: cells.map((c, i) => new TableCell({
      borders, width: { size: ws[i], type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER,
      margins: { top: 50, bottom: 50, left: 90, right: 90 },
      shading: head ? { type: ShadingType.CLEAR, color: "auto", fill: "E7E6E6" } : undefined,
      children: [cellPara(c, head, head ? AlignmentType.LEFT : aligns[i])],
    })),
  });
  return [
    new Paragraph({ children: [new TextRun({ text: `Table ${tableNo}. `, bold: true, font: FONT, size: 21 }), ...runs(caption, { size: 21 })],
      spacing: { before: 200, after: 80, line: 260 }, keepNext: true, alignment: AlignmentType.LEFT }),
    new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: ws, rows: [mk(headers, true), ...rows.map((r) => mk(r, false))] }),
    ...(opts.note ? [new Paragraph({ children: runs(opts.note, { size: 19, italics: true }), spacing: { before: 60, after: 160, line: 260 } })]
      : [new Paragraph({ children: [], spacing: { before: 0, after: 120 } })]),
  ];
}
function figure(path, caption, widthPx) {
  figNo += 1;
  const buf = fs.readFileSync(path);
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  const width = widthPx || 600;
  return [
    new Paragraph({ children: [new ImageRun({ type: "png", data: buf, transformation: { width, height: Math.round(width * h / w) },
      altText: { title: `Figure ${figNo}`, description: caption, name: `figure${figNo}` } })],
      alignment: AlignmentType.CENTER, spacing: { before: 160, after: 60 }, keepNext: true }),
    new Paragraph({ children: [new TextRun({ text: `Figure ${figNo}. `, bold: true, font: FONT, size: 21 }), ...runs(caption, { size: 21 })],
      alignment: AlignmentType.CENTER, spacing: { before: 0, after: 200, line: 260 } }),
  ];
}
const C = AlignmentType.CENTER, R = AlignmentType.RIGHT, L = AlignmentType.LEFT;

// ---------------------------------------------------------------- table of contents (static, two-pass)
const HEADINGS = [];
const h1 = (t) => { HEADINGS.push([1, t]); return H1(t); };
const h2 = (t) => { HEADINGS.push([2, t]); return H2(t); };
function tocLines() {
  return HEADINGS.map(([lvl, t]) => new Paragraph({
    children: [new TextRun({ text: t, font: FONT, size: 23, bold: lvl === 1 }),
      new TextRun({ text: "\t" + String(TOC[t] || "0"), font: FONT, size: 23, bold: lvl === 1 })],
    tabStops: [{ type: TabStopType.RIGHT, position: W, leader: "dot" }],
    indent: { left: lvl === 1 ? 0 : 400 }, spacing: { before: lvl === 1 ? 100 : 0, after: 30, line: 276 },
  }));
}

// ================================================================ CONTENT
const body = [];
const add = (...xs) => xs.forEach((x) => (Array.isArray(x) ? body.push(...x) : body.push(x)));

// ---------------------------------------------------------------- Abstract
add(new Paragraph({ children: [new TextRun({ text: "Abstract", bold: true, font: FONT, size: 28 })], alignment: C, spacing: { after: 200 } }));
add(P("This report documents the systematic testing of a small Python online-bookstore application supplied as the course project. The requirements in the project brief served as the test oracle; the supplied implementation was not treated as a specification. Equivalence partitioning, boundary value analysis, decision tables and state-transition testing were used to derive an expanded pytest suite of 117 test cases, later extended to 129 with targeted, property-based (Hypothesis) and load tests. Run against the original code, the expanded suite failed 10 tests, which an isolation check attributed to three defects: a premium-discount boundary error, the rejection of orders for exactly the available stock, and the possibility of cancelling a shipped order. Each defect was reported as a GitHub issue and corrected in its own pull request."));
add(P("Statement and branch coverage rose from 60.0 % and 42.3 % (starter suite) to 100 % and 100 %. Mutation analysis showed what coverage could not: the 100 %-coverage round-1 suite scored 88.9 % on 18 hand-made mutants, and targeted tests raised this to 100 %; the mutmut tool killed 101 of 122 mutants, the 21 survivors only altering exception message text. A GitHub Actions workflow re-ran the suite on every push: the failure count fell 10 → 4 → 1 → 0 across the fixes, a deliberately injected boundary fault was caught by 14 tests in a single run, and the final suite passes on Python 3.11, 3.12 and 3.13. Two causes of flaky tests were demonstrated and repaired."));
add(P("**Keywords:** software testing, test design, boundary value analysis, decision tables, state-transition testing, code coverage, mutation testing, continuous integration, flaky tests.", { para: { spacing: { before: 120, after: 120, line: 360 } } }));
add(pageBreak());

// ---------------------------------------------------------------- TOC
add(new Paragraph({ children: [new TextRun({ text: "Table of Contents", bold: true, font: FONT, size: 28 })], alignment: C, spacing: { after: 240 } }));
const TOC_INDEX = body.length; // TOC lines inserted here later
add(pageBreak());

// ---------------------------------------------------------------- 1 Introduction
add(h1("1. Introduction"));
add(P("The project is a test-engineering exercise on a deliberately small application: `bookstore/pricing.py` computes discount rates, shipping fees and order totals, and `bookstore/orders.py` manages inventory and an order lifecycle. The application contains planted defects. The task is to design tests systematically from the requirements, find and correct the defects, measure the adequacy of the tests with coverage and mutation analysis, and support the work with continuous integration (CI), all with reproducible evidence."));
add(P("Throughout the report, the requirements of the project brief (§4) are the only oracle. They are referred to by the identifiers in Table 1. All amounts are integer cents. The work was carried out in a GitHub repository; every number in this report is taken from a file in that repository and the file is named next to the claim or in Appendix B."));
add(table("Requirement identifiers used for traceability.", ["ID", "Requirement (project brief §4)"], [
  ["P1", "A negative subtotal raises `ValueError`; zero is a valid subtotal."],
  ["P2", "Premium customers: 15 % discount for subtotals of at least 10,000, otherwise 10 %. Non-premium: 5 % with a coupon, otherwise 0 %. Premium and coupon discounts do not stack."],
  ["P3", "Shipping is free for subtotals of at least 15,000. Otherwise premium shipping costs 500, non-premium express 1,500, all other shipping 1,000."],
  ["P4", "Total = subtotal − ⌊discount⌋ + shipping, where shipping is based on the original (undiscounted) subtotal."],
  ["O1", "A new order needs a unique ID, an existing SKU, quantity > 0, unit price > 0 and sufficient stock (ordering exactly the available stock is allowed). An invalid order raises `ValueError` and changes nothing."],
  ["O2", "A successful order reduces stock, stores its total and has status PLACED."],
  ["O3", "Only PLACED orders can be shipped or cancelled. Shipping keeps stock unchanged; cancelling restores stock exactly once."],
  ["O4", "SHIPPED and CANCELLED are terminal. An invalid transition raises `ValueError` without changing state or inventory; an unknown order ID raises `KeyError`."],
], [8, 92]));
add(table("Environment and tools.", ["Item", "Version / setting"], [
  ["Language", "Python 3.12 (3.12.3, 3.12.14 and 3.12.16) in the local runs; 3.11, 3.12 and 3.13 in CI"],
  ["Test framework", "pytest 8.4.2, pytest-cov 7.1.0, coverage.py 7.18.0"],
  ["Property-based testing", "Hypothesis 6.x (`derandomize=True`)"],
  ["Mutation testing", "own reproducible runner (`mutation/run_mutants.py`), mutmut 3.10.0"],
  ["Flaky-test demonstration", "pytest-randomly 3.x (demo only)"],
  ["Version control and CI", "Git, GitHub, GitHub Actions on `ubuntu-latest`"],
  ["Repository", `${REPO}`],
], [30, 70]));

// ---------------------------------------------------------------- 2 Setup and baseline
add(h1("2. Setup and Baseline"));
add(P("The starter code was committed unchanged as the first commit (`eb887ca`) and is kept on the branch `baseline-original`, so the original behaviour remains accessible. The submitted ZIP also contains it in `baseline/bookstore/`. Before any test was added, the two starter tests were run with branch coverage (`evidence/01_baseline/`)."));
add(...code(["python -m pip install -r requirements.txt",
  "python -m pytest -v --cov=bookstore --cov-branch --cov-report=term-missing --cov-report=xml"]));
add(table("Baseline: starter suite on the original code.", ["Measure", "Result"], [
  ["Tests", "2 passed, 0 failed"],
  ["Statement coverage", "30 / 50 = 60.0 %"],
  ["Branch coverage", "11 / 26 = 42.3 %"],
  ["Combined figure reported by pytest-cov", "41 / 76 = 53.9 % (displayed as 54 %)"],
  ["CI (run #2, branch `baseline-original`)", "success"],
], [55, 45]));
add(P("The baseline already shows the central lesson of the project: the starter suite passes on code that contains three defects. Statement and branch coverage are reported separately throughout; the single \"Cover\" column printed by pytest-cov combines statements and branch outcomes and is neither metric on its own."));

// ---------------------------------------------------------------- 3 Test design
add(h1("3. Systematic Test Design"));
add(P("Test cases were derived from the requirements with four black-box techniques [1], [2]: equivalence partitioning, boundary value analysis, decision tables and state-transition testing. Expected results come from the requirements only, never from the behaviour of the supplied code. The full design, including every partition and rule, is in `docs/test_design.md`; this section summarises it."));
add(h2("3.1 Equivalence Partitions and Boundary Values"));
add(table("Equivalence partitions and the boundary values tested.", ["Input", "Partitions (valid / invalid)", "Boundary values tested"], [
  ["Subtotal (discount, P1/P2)", "< 0 invalid; 0–9,999 valid; ≥ 10,000 valid", "−1, 0, 1, 9,999, 10,000, 10,001"],
  ["Subtotal (shipping, P1/P3)", "< 0 invalid; 0–14,999 valid; ≥ 15,000 valid", "−1, 0, 1, 14,999, 15,000, 15,001"],
  ["Discount rounding (P4)", "exact cents; fractional cents", "19 × 5 % = 0.95 → 0; 999 × 5 % → 49; 10,001 × 15 % → 1,500"],
  ["Quantity vs. stock S = 10 (O1)", "≤ 0 invalid; 1–S valid; > S invalid", "−5, −1, 0, 1, 9, 10, 11; stock 1 and stock 0"],
  ["Unit price (O1)", "≤ 0 invalid; ≥ 1 valid", "−2,000, −1, 0, 1"],
  ["SKU / order ID (O1)", "existing / unknown SKU; new / used ID", "unknown SKU; ID reused in each state"],
], [26, 38, 36]));
add(h2("3.2 Decision Tables"));
add(P("The discount and shipping rules each depend on three conditions, giving complete tables of 2³ = 8 rules. Negative subtotals are handled separately (P1) and tested for every flag combination. All eight rules of each complete table are implemented as tests, with the boundary values 9,999/10,000 and 14,999/15,000 as the values of the threshold condition."));
add(table("Complete discount decision table (C1: subtotal ≥ 10,000; C2: premium; C3: coupon).", ["Rule", "DR1", "DR2", "DR3", "DR4", "DR5", "DR6", "DR7", "DR8"], [
  ["C1", "T", "T", "T", "T", "F", "F", "F", "F"],
  ["C2", "T", "T", "F", "F", "T", "T", "F", "F"],
  ["C3", "T", "F", "T", "F", "T", "F", "T", "F"],
  ["**Rate %**", "15", "15", "5", "0", "10", "10", "5", "0"],
], [16, 10.5, 10.5, 10.5, 10.5, 10.5, 10.5, 10.5, 10.5], { align: [L, C, C, C, C, C, C, C, C] }));
add(table("Reduced discount decision table (– = don't care).", ["Rule", "C1", "C2", "C3", "Rate %", "Merges", "Justification"], [
  ["R-D1", "T", "T", "–", "15", "DR1, DR2", "Premium ignores the coupon (no stacking)."],
  ["R-D2", "F", "T", "–", "10", "DR5, DR6", "Premium ignores the coupon (no stacking)."],
  ["R-D3", "–", "F", "T", "5", "DR3, DR7", "The threshold applies to premium customers only."],
  ["R-D4", "–", "F", "F", "0", "DR4, DR8", "The threshold applies to premium customers only."],
], [9, 6, 6, 6, 9, 15, 49], { align: [L, C, C, C, C, L, L] }));
add(table("Complete shipping decision table (C1: subtotal ≥ 15,000; C2: premium; C3: express).", ["Rule", "SR1", "SR2", "SR3", "SR4", "SR5", "SR6", "SR7", "SR8"], [
  ["C1", "T", "T", "T", "T", "F", "F", "F", "F"],
  ["C2", "T", "T", "F", "F", "T", "T", "F", "F"],
  ["C3", "T", "F", "T", "F", "T", "F", "T", "F"],
  ["**Fee**", "0", "0", "0", "0", "500", "500", "1,500", "1,000"],
], [16, 10.5, 10.5, 10.5, 10.5, 10.5, 10.5, 10.5, 10.5], { align: [L, C, C, C, C, C, C, C, C] }));
add(table("Reduced shipping decision table.", ["Rule", "C1", "C2", "C3", "Fee", "Merges", "Justification"], [
  ["R-S1", "T", "–", "–", "0", "SR1–SR4", "Above the threshold shipping is always free."],
  ["R-S2", "F", "T", "–", "500", "SR5, SR6", "Express surcharge is defined for non-premium customers only."],
  ["R-S3", "F", "F", "T", "1,500", "SR7", "–"],
  ["R-S4", "F", "F", "F", "1,000", "SR8", "–"],
], [9, 6, 6, 6, 9, 15, 49], { align: [L, C, C, C, C, L, L] }));
add(h2("3.3 State-Transition Testing"));
add(P("The order lifecycle has four states: NONE (order ID unknown), PLACED, SHIPPED and CANCELLED, of which the last two are terminal (Figure 1). Every cell of the state × event table was turned into a test (Table 9). Each invalid transition is checked both for the expected exception and for the absence of side effects, by comparing a deep snapshot of `stock` and `orders` taken before the call."));
add(figure("fig/fig_state.png", "Order lifecycle state diagram. T8 (re-using an existing order ID in any state) is omitted for readability.", 600));
add(table("State × event table (tests: T0 and T0x in `test_orders_place.py`, T1–T8 in `test_orders_lifecycle.py`).", ["ID", "State", "Event", "Next state", "Expected effect"], [
  ["T0", "NONE", "place (valid)", "PLACED", "stock −= quantity; total stored"],
  ["T0x", "NONE", "place (invalid)", "NONE", "`ValueError`; no change"],
  ["T1", "PLACED", "ship", "SHIPPED", "stock unchanged"],
  ["T2", "PLACED", "cancel", "CANCELLED", "stock += quantity"],
  ["T3", "SHIPPED", "ship", "SHIPPED", "`ValueError`; no change"],
  ["T4", "SHIPPED", "cancel", "SHIPPED", "`ValueError`; stock **not** restored"],
  ["T5", "CANCELLED", "ship", "CANCELLED", "`ValueError`; no change"],
  ["T6", "CANCELLED", "cancel", "CANCELLED", "`ValueError`; stock restored only once"],
  ["T7", "NONE", "ship / cancel", "NONE", "`KeyError`; no change"],
  ["T8", "any existing", "place (same ID)", "unchanged", "`ValueError` (duplicate ID); no change"],
], [8, 16, 18, 18, 40]));

// ---------------------------------------------------------------- 4 Implementation and traceability
add(h1("4. Test Implementation and Traceability"));
add(P("The design was implemented in pytest [5]. A `shop` fixture creates a fresh `Bookstore` for every test, so no test depends on state left by another; lifecycle fixtures (`placed`, `shipped`, `cancelled`) build on it. Every test added by the team carries a `@pytest.mark.req(...)` marker naming the requirements it verifies, and a small pytest plugin (`tools/traceability.py`) generates the requirement → test matrix in `docs/traceability.md`. The starter tests were kept unchanged."));
add(table("Test files of the final suite (129 test cases).", ["File", "Cases", "Technique / content"], [
  ["`test_starter.py`", "2", "original starter tests, unchanged"],
  ["`test_pricing_discount.py`", "32", "discount partitions, boundaries, complete decision table DR1–DR8"],
  ["`test_pricing_shipping.py`", "26", "shipping partitions, boundaries, complete decision table SR1–SR8"],
  ["`test_pricing_total.py`", "17", "total formula, rounding down, shipping on the original subtotal"],
  ["`test_orders_place.py`", "23", "placement partitions and boundaries, invalid input leaves state unchanged"],
  ["`test_orders_lifecycle.py`", "17", "state-transition table T1–T8"],
  ["`test_orders_flags.py`", "5", "targeted tests for flag forwarding (added after mutation round 1)"],
  ["`test_properties.py`", "6", "Hypothesis properties H1–H5 and stateful model H6"],
  ["`test_load.py`", "1", "seeded 10,000-operation consistency test"],
], [32, 9, 59], { align: [L, R, L] }));
add(table("Requirement coverage by test cases (a case may verify several requirements).", ["Req.", "Subject", "Test cases"], [
  ["P1", "negative subtotal", "29"], ["P2", "discount rate", "29"], ["P3", "shipping fee", "23"], ["P4", "order total", "27"],
  ["O1", "order validation", "24"], ["O2", "successful order", "17"], ["O3", "ship / cancel", "12"], ["O4", "terminal states", "14"],
], [12, 58, 30], { align: [L, L, R], note: "Untraced: the 2 starter tests. Source: docs/traceability.md." }));
add(h2("4.1 Property-Based and Load Tests"));
add(P("Between the two mutation rounds, six Hypothesis [7] tests were added. Expected values come from a small reference model written from the requirements (`tests/order_model.py`); the only exception is the upper bound in H4, which uses the shipping fee of the application, itself checked against the model by H2. All properties use `derandomize=True` and at most 200 examples, so the generated inputs are the same in every run with the same Hypothesis version and do not make CI flaky. H1–H4 check the discount rate, shipping fee, integer total formula and the bounds 0 ≤ total ≤ subtotal + shipping; H5 checks that negative subtotals are rejected; H6 is a stateful test that drives random sequences of place/ship/cancel (up to 50 steps) and compares every outcome, the stock conservation invariant and stored totals with the model."));
add(P("The load test (`tests/test_load.py`) generates 10,000 operations with `random.Random(2026)` on initial stock A = 500, B = 200, C = 0, compares stock with the model after every operation and recomputes the conservation invariant every 1,000 operations. Timing is recorded but not asserted, because the brief states no performance requirement and a time limit would make the test flaky. The operations run sequentially in one thread and the measured time includes the reference model and all checks, so the test is evidence of consistency, not of application throughput or behaviour under concurrent use."));
add(table("Load test: operation mix (identical in all three runs).", ["Operation", "Success", "ValueError", "KeyError", "Total"], [
  ["place", "446", "4,514", "0", "4,960"], ["ship", "243", "843", "1,416", "2,502"],
  ["cancel", "203", "837", "1,498", "2,538"], ["**Total**", "**892**", "**6,194**", "**2,914**", "**10,000**"],
], [28, 18, 18, 18, 18], { align: [L, R, R, R, R], note: "Loop times of the three runs: 0.483 s, 0.483 s, 0.474 s (about 21,000 operations/s, including model and checks). Source: evidence/06_load/load_run.txt." }));

// ---------------------------------------------------------------- 5 Defects
add(h1("5. Defect Detection and Correction"));
add(P("The 117-case expanded suite was run against the unmodified implementation: **10 failed and 107 passed** (`evidence/02_defects/expanded_on_original.txt`). To confirm that each failure has exactly one cause, each correction was applied alone to a scratch copy and the suite re-run (Table 13). The failures split 6 / 3 / 1, so every recorded failure is explained by exactly one of three defects. Both results can be repeated with `python baseline/run_baseline.py`, which runs the suite on the included original code."));
add(table("Isolation check: failures remaining when one correction is applied alone.", ["Correction applied", "Failures remaining", "Failures removed"], [
  ["none (original code)", "10", "–"], ["D1 only", "4", "6"], ["D2 only", "7", "3"], ["D3 only", "9", "1"],
], [50, 25, 25], { align: [L, R, R] }));
const defect = (cap, rows) => table(cap, ["Field", "Description"], rows, [22, 78]);
add(defect("Defect D1 – premium 15 % discount not applied at exactly 10,000 cents (issue #1, fixed in PR #4).", [
  ["Requirement", "P2: 15 % for subtotals of **at least** 10,000."],
  ["Location", "`pricing.py`, `discount_rate`, line 4: `if premium and subtotal > 10000:`"],
  ["Reproducing tests", "6, e.g. `test_discount_complete_decision_table[DR1]`, `test_premium_discount_threshold_boundaries[10000-15]`"],
  ["Expected / actual", "`discount_rate(10000, True, False)` → expected 15, actual 10; `order_total(10000, True, False, False)` → expected 9,000, actual 9,500"],
  ["Found by", "boundary value analysis (on-point value)"],
  ["Correction", "`subtotal >= 10000`"],
]));
add(defect("Defect D2 – ordering exactly the available stock is rejected (issue #2, fixed in PR #5).", [
  ["Requirement", "O1: ordering exactly the available stock is permitted."],
  ["Location", "`orders.py`, `place`, line 14: `if quantity >= self.stock[sku]:`"],
  ["Reproducing tests", "3: `test_place_quantity_within_stock[10-0]`, `test_place_exactly_last_unit`, `test_cancelled_stock_can_be_ordered_again`"],
  ["Expected / actual", "order of 10 with stock 10 → expected PLACED and stock 0; actual `ValueError('insufficient stock')`"],
  ["Found by", "boundary value analysis (quantity = stock)"],
  ["Correction", "`if quantity > self.stock[sku]:`"],
]));
add(defect("Defect D3 – a SHIPPED order can be cancelled and its stock restored (issue #3, fixed in PR #6).", [
  ["Requirement", "O3/O4: only PLACED orders can be cancelled; SHIPPED is terminal; invalid transitions change nothing."],
  ["Location", "`orders.py`, `cancel`, line 30 (original revision): `if order['status'] == 'CANCELLED':` – only one terminal state checked"],
  ["Reproducing test", "1: `test_T4_shipped_cancel_rejected`"],
  ["Expected / actual", "place 3 units (stock 10 → 7), ship, cancel → expected `ValueError`, status SHIPPED, stock 7; actual: no error, status CANCELLED, stock 10"],
  ["Found by", "state-transition testing (row T4)"],
  ["Correction", "guard on the only valid source state: `if order['status'] != 'PLACED':`"],
]));
add(P("Each defect was corrected with a one-line change in its own branch, commit and pull request (`Fixes #n`), merged in the order D1 → D2 → D3. CI recorded the effect of each fix: the failure count fell from 10 (runs #1 and #3) to 4 (run #5), 1 (run #8) and 0 (run #11). No requirement, starter test or assertion was changed to make a test pass."));

// ---------------------------------------------------------------- 6 Coverage
add(h1("6. Coverage Analysis"));
add(P("Coverage was measured with coverage.py [6] through pytest-cov with branch measurement enabled. Statement coverage is lines-covered / lines-valid and branch coverage is branches-covered / branches-valid, both read from `coverage.xml` (Table 17, Figure 2)."));
add(table("Statement and branch coverage, calculated separately.", ["Run", "Code", "Suite", "Statements", "Branch outcomes"], [
  ["C0", "original", "starter (2)", "30 / 50 = 60.0 %", "11 / 26 = 42.3 %"],
  ["C1", "corrected", "starter (2)", "30 / 50 = 60.0 %", "11 / 26 = 42.3 %"],
  ["C2", "corrected", "expanded (117)", "50 / 50 = 100 %", "26 / 26 = 100 %"],
  ["C3", "final", "final (129)", "50 / 50 = 100 %", "26 / 26 = 100 %"],
], [8, 14, 18, 30, 30], { align: [L, L, L, R, R] }));
add(figure("fig/fig_coverage.png", "Statement and branch coverage for the four measurements (from evidence/01_baseline and evidence/03_coverage).", 560));
add(P("The starter suite misses 20 statements and 15 branch outcomes. All of them are `raise` or `return` statements reached only through conditions the two starter tests never make true, plus the whole `ship` and `cancel` methods, which the starter tests never call. They are listed line by line in `docs/coverage_analysis.md`. The design-derived suite reaches all of them without any coverage-only tests; this is expected, because the complete decision tables reach every `return` and the state × event table exercises `ship` and `cancel` fully. C0 and C1 are identical because the corrections changed only the conditions of existing `if` statements, not the number of statements or branches."));
add(P("Coverage, however, has clear blind spots, which the project made visible:"));
add(bullet("**Executed is not checked.** In C0 the starter suite executed the defective lines of D1 (`pricing.py:4`) and D2 (`orders.py:14`) and still passed."));
add(bullet("**Boundary values.** Branch coverage of `pricing.py:4` is satisfied by subtotals 9,999 and 20,000; it does not require 10,000, the value that exposes D1."));
add(bullet("**Conditions inside one decision.** `orders.py:12` joins three conditions with `or`; branch coverage needs only one to be true. Each condition is covered by its own tests, which coverage.py does not report."));
add(bullet("**Missing code.** D3 was a missing check. Coverage measures code that exists and cannot reveal a guard that is absent."));

// ---------------------------------------------------------------- 7 Mutation
add(h1("7. Mutation Testing"));
add(P("Mutation analysis [1], [3] measures whether the assertions detect small faults on the covered lines. A reproducible runner (`mutation/run_mutants.py`) copies the project to a temporary directory, applies exactly one change on a given line, runs each suite with a 60-second timeout and records the outcome and the killing tests from JUnit XML. The mutation score is killed / (killed + non-equivalent survived) × 100. No mutant was classified as equivalent, invalid or timed out."));
add(h2("7.1 Round 1 and Round 2"));
add(P("Round 1 used mutants M1–M12 on the corrected code: the starter suite killed 2 (16.7 %), the expanded suite all 12 (100 %). The mutmut tool [8], run as a cross-check, killed 99 of 122 automatically generated mutants and revealed two genuine gaps: `Bookstore.place` could stop forwarding the `coupon` or `express` flag to `order_total` without any test failing, because the only placement test with flags used a premium customer, for whom both flags are irrelevant. Round 2 added M13–M18 (including the two forwarding faults) and compared three suites on all 18 mutants (Table 18, Figure 3). The tests that kill each mutant are listed per suite in `mutation/results_round1.md` and `mutation/results_round2.md`."));
const mutRows = [
  ["M1", "pricing.py:2", "`subtotal < 0` → `<= 0`", "relational", "survived", "killed", "killed"],
  ["M2", "pricing.py:4", "`>= 10000` → `> 10000`", "relational", "survived", "killed", "killed"],
  ["M3", "pricing.py:4", "`premium and` → `premium or`", "boolean", "survived", "killed", "killed"],
  ["M4", "pricing.py:5", "`return 15` → `return 10`", "constant", "survived", "killed", "killed"],
  ["M5", "pricing.py:16", "`>= 15000` → `> 15000`", "relational", "survived", "killed", "killed"],
  ["M6", "pricing.py:18", "`if premium` → `if not premium`", "boolean", "killed", "killed", "killed"],
  ["M7", "pricing.py:21", "`return 1500` → `return 1000`", "constant", "survived", "killed", "killed"],
  ["M8", "pricing.py:27", "`subtotal - discount` → `+`", "arithmetic", "survived", "killed", "killed"],
  ["M9", "pricing.py:26", "`// 100` → `/ 100`", "arithmetic", "survived", "killed", "killed"],
  ["M10", "orders.py:14", "`quantity > stock` → `>=`", "relational", "survived", "killed", "killed"],
  ["M11", "orders.py:12", "`unit_price <= 0` → `< 0`", "relational", "survived", "killed", "killed"],
  ["M12", "orders.py:17", "`stock -= quantity` → `+=`", "arithmetic", "killed", "killed", "killed"],
  ["M13", "orders.py:16", "`coupon` argument → `False`", "constant", "survived", "**survived**", "killed"],
  ["M14", "orders.py:16", "`express` argument → `False`", "constant", "survived", "**survived**", "killed"],
  ["M15", "orders.py:32", "cancel `+=` → `-=`", "arithmetic", "survived", "killed", "killed"],
  ["M16", "orders.py:24", "`!= 'PLACED'` → `==`", "relational", "survived", "killed", "killed"],
  ["M17", "pricing.py:4", "`>= 10000` → `>= 9999`", "constant", "survived", "killed", "killed"],
  ["M18", "pricing.py:19", "`return 500` → `return 1000`", "constant", "survived", "killed", "killed"],
];
add(table("Round-2 mutant catalogue and outcomes per suite (source: mutation/results_round2.csv).", ["ID", "Location", "Change", "Operator", "Starter", "Round-1 suite", "Final suite"],
  mutRows, [7, 14, 31, 13, 11, 13, 11], { align: [L, L, L, L, C, C, C] }));
add(table("Mutation scores.", ["Experiment", "Mutants", "Killed", "Survived", "Score"], [
  ["Round 1 – starter suite", "12", "2", "10", "16.7 %"],
  ["Round 1 – expanded suite (117)", "12", "12", "0", "100.0 %"],
  ["Round 2 – starter suite", "18", "2", "16", "11.1 %"],
  ["Round 2 – round-1 expanded suite (117)", "18", "16", "2", "88.9 %"],
  ["Round 2 – final suite (129)", "18", "18", "0", "100.0 %"],
  ["mutmut – round 1", "122", "99", "23", "81.1 %"],
  ["mutmut – round 2", "122", "101", "21", "82.8 %"],
], [44, 13, 13, 14, 16], { align: [L, R, R, R, R] }));
add(figure("fig/fig_mutation.png", "Mutation scores of the suites in both rounds and of the mutmut cross-check.", 560));
add(h2("7.2 Interpretation"));
add(P("The round-1 expanded suite had 100 % statement and 100 % branch coverage, yet it missed M13 and M14: the forwarding line was executed, but no assertion depended on the forwarded value. Five targeted tests in `test_orders_flags.py` place orders with a coupon, with express shipping, with both, with the premium flag, and with a subtotal at the free-shipping threshold, and assert both the returned and the stored total. The first three, which use non-premium orders, killed M13, M14 and the two mutmut forwarding mutants. The load test and the stateful Hypothesis test, added in the same week, also kill M13 and M14. The starter suite kills only M6 and M12, the two mutants that change the single shipping value and stock update it checks."));
add(P("The two experiments answer different questions and their scores are reported separately. The 100 % score refers to the 18 hand-made mutants only; on the 122 mutants generated automatically by mutmut the final suite scores 101/122 = 82.8 %."));
add(P("The 21 mutmut survivors only replace or remove the text of exception messages (for example `'negative subtotal'` → `'XXnegative subtotalXX'`). The brief specifies the exception type, not the message, so asserting message text would over-specify the oracle. They are reported as survived and are not claimed to be equivalent, because their observable behaviour does differ."));

// ---------------------------------------------------------------- 8 CI
const ciRuns = JSON.parse(fs.readFileSync(__dirname + "/../../evidence/05_ci/ci_runs.json", "utf8"));
const recordedSha = n => "`" + ciRuns.find(r => r.run_number === n).sha + "`";
add(h1("8. Continuous Integration"));
add(h2("8.1 Workflow Inspection"));
add(table("The supplied GitHub Actions workflow (`.github/workflows/tests.yml`).", ["Aspect", "Supplied workflow", "Observed in the run logs"], [
  ["Trigger", "every `push` and every `pull_request`", "each fix branch produced a push run and a pull-request run"],
  ["Runner", "`ubuntu-latest`, one job `test`", "image ubuntu-26.04"],
  ["Python", "`actions/setup-python@v5`, 3.12", "CPython 3.12.16"],
  ["Installation", "`pip install -r requirements.txt`", "pytest, pytest-cov, coverage, Hypothesis"],
  ["Tests and coverage", "`pytest -v --cov=bookstore --cov-branch`, terminal report + `coverage.xml`", "129 tests, 100 % / 100 % on the final code"],
  ["Artifact", "`coverage.xml` uploaded with `if: always()`", "uploaded also when tests fail (run #20)"],
  ["Failure signal", "non-zero pytest exit code fails the job", "run #20: \"Process completed with exit code 1\""],
], [16, 42, 42]));
add(h2("8.2 Three Recorded Runs"));
add(P("With the supplied GitHub Actions [9] workflow unchanged, three runs were recorded. A boundary fault on P3 was injected on a separate branch so that `main` stayed green: the free-shipping condition `subtotal >= 15000` was changed to `subtotal >= 16000`. The next commit, a `git revert`, restored the code; its tree matched the main branch at the time. The commit IDs below are those recorded by GitHub Actions before the repository history was rewritten; `evidence/git_history.md` maps them to the current IDs."));
add(table("The three required CI runs.", ["Run", "Purpose", "Commit", "Result", "Tests"], [
  ["#19", "corrected application, full suite (`main`)", recordedSha(19), "success", "129 passed"],
  ["#20", "temporary fault injected (`ci-fault-demo`)", recordedSha(20), "**failure**", "14 failed, 115 passed"],
  ["#21", "fault reverted (`ci-fault-demo`)", recordedSha(21), "success", "129 passed"],
], [8, 44, 14, 14, 20], { align: [L, L, L, L, L] }));
add(table("Tests that detected the injected fault in run #20.", ["Detecting tests", "Count", "Design origin"], [
  ["`test_shipping_complete_decision_table[SR1–SR4]`", "4", "shipping decision table (C1 = T)"],
  ["free-shipping threshold boundaries at 15,000 and 15,001", "2", "boundary value analysis"],
  ["premium + express at 15,000", "1", "boundary value"],
  ["order-total formula and original-subtotal cases at 15,000", "3", "order-total partitions"],
  ["`test_place_uses_original_subtotal_for_free_shipping`", "1", "targeted placement test"],
  ["Hypothesis properties H2 and H3", "2", "property-based testing"],
  ["`test_seeded_10000_operation_consistency`", "1", "load and consistency test"],
  ["**Total**", "**14**", ""],
], [52, 10, 38], { align: [L, R, L] }));
add(P("Only subtotals between 15,000 and 15,999 behave differently under the fault, so only tests using a value in that range could detect it. Decision-table, boundary value, order-total, property-based and load tests all did. The starter suite alone, whose only shipping test uses 5,000, would have passed."));
add(figure("fig/fig_ci.png", "Failing tests in selected CI runs: the original code, the three fix pull requests, the final suite, the injected fault and its revert, and the Python 3.11–3.13 matrix (source: evidence/05_ci/ci_runs.json).", 560));
add(h2("8.3 Improvements after the Required Runs"));
add(P("After the three runs, the workflow was improved in a separate pull request (#9): a matrix over Python 3.11, 3.12 and 3.13 with `fail-fast: false`; action versions that run on Node.js 24 (`checkout@v5`, `setup-python@v6`, `upload-artifact@v6`), which removed the Node.js 20 deprecation warning shown in runs #19–#21; JUnit XML and HTML coverage uploaded per Python version (artifact names must be unique in `upload-artifact` v4 and later); and a job summary (`tools/ci_summary.py`) with test counts and separate statement and branch coverage. In runs #22 and #23 all three jobs passed with 129 tests each."));
add(P("Over the project, CI acted as the regression safety net: it was red on the original code, showed the failure count falling with every fix, stayed green for every later pull request and caught the injected regression in one 21-second run. No branch-protection rule was configured; pull requests #4 and #5 were merged while red on purpose (the remaining failures belonged to the other defects, checked against the expected counts) and every other pull request was merged only after a green run. Runs #48 and #49 are also red: they repeat the two intermediate fix branches, which were pushed again on 20 December after the history rewrite, and show the expected 1 and 4 failures."));

// ---------------------------------------------------------------- 9 Flaky
add(h1("9. Flaky-Test Investigation"));
add(P("Two known causes of flaky tests [4], order dependence and randomness, were demonstrated in `flaky_demo/`, which lies outside the collected `tests/` directory (`testpaths = [\"tests\"]`) so that no unstable test remains in the final suite. Each version was run ten times (`flaky_demo/run_flaky_demo.py`)."));
add(bullet("**Order dependence.** Two tests shared one module-level `Bookstore`: a writer ordered all 10 units and a reader asserted that the stock was still 10. Each test passed alone; with random ordering (pytest-randomly, seeds 1–10) the reader failed whenever it ran second. Repair: a function-scoped fixture returning a fresh store (test isolation)."));
add(bullet("**Uncontrolled randomness.** A test ordered `random.randint(1, 12)` units from a stock of 10 with an unseeded generator, so it failed whenever the draw exceeded 10. Repair: a locally seeded generator plus explicit boundary cases 1 and 10 (valid) and 11 (rejected) (controlled dependencies)."));
add(table("Flaky-test demonstration results (source: evidence/07_flaky/runs.csv).", ["Cause", "Before: pass / fail", "After: pass / fail", "Repair"], [
  ["Shared state between tests", "8 / 2", "10 / 0", "fresh store per test (fixture)"],
  ["Uncontrolled random input", "9 / 1", "10 / 0", "seeded generator, explicit boundaries"],
], [30, 18, 18, 34], { align: [L, C, C, L] }));
add(P("As additional evidence of isolation, the real 129-test suite was run in ten random orders (seeds 1–10); all ten runs passed (`evidence/07_flaky/main_suite_random_order.md`)."));

// ---------------------------------------------------------------- 10 Dashboard
add(h1("10. Results Dashboard"));
add(P("All results are summarised on a single self-contained web page, `dashboard/index.html` (Figure 5). It is generated by `python tools/build_dashboard.py`, which re-runs the test suite and reads every other figure from the evidence files: coverage XML, mutation CSVs, mutmut status lists, the isolation check, the CI run history exported by `tools/export_ci_runs.py`, and the load and flaky results. The result figures are read from these files; titles, explanatory text and the issue and pull-request numbers are part of the script."));
add(figure("fig/fig_dashboard.png", "Dashboard snapshot at export (" + ciRuns.length + " CI runs, " + ciRuns.filter(r => r.conclusion === "success").length + " successful). Later pushes create additional runs.", 580));

// ---------------------------------------------------------------- 11 Conclusion
add(h1("11. Conclusion"));
add(h2("11.1 Which Tests Were Most Effective?"));
add(P("Boundary value analysis exposed D1 at exactly 10,000 cents and D2 when the requested quantity equalled the available stock; state-transition row T4 exposed D3 by cancelling a shipped order and checking that stock was not restored. In round 1 of the mutation experiment, boundary, decision-table and formula tests killed the ten mutants the starter suite missed. In round 2, the targeted flag-forwarding tests, the load test and the stateful Hypothesis test each killed both M13 and M14. The injected CI fault was caught by 14 tests, among them decision-table, boundary value, property-based and load tests. Overall, the most effective tests were those that compared an exact expected value from the requirements at a boundary or after an invalid transition."));
add(h2("11.2 Did High Coverage Guarantee Defect Detection?"));
add(P("No. The starter suite executed the defective lines of D1 and D2 and still passed, and coverage could not reveal the missing guard behind D3. The round-1 expanded suite reached 100 % statement and 100 % branch coverage but killed only 16 of 18 mutants (88.9 %); M13 and M14 survived because the forwarded flags did not influence any asserted value. Coverage showed what was executed; mutation testing showed what was actually checked."));
add(h2("11.3 How Did CI Support Regression Testing?"));
add(P("CI re-ran the whole suite on every push and pull request. It made the defects visible from the first push (10 failures), confirmed each fix (10 → 4 → 1 → 0), kept every later change green, detected the injected regression within a single run and showed that the suite passes on Python 3.11, 3.12 and 3.13. The uploaded artifacts kept per-run test and coverage reports for inspection."));
add(h2("11.4 Limitations"));
add(bullet("Mutants were hand-selected (12 + 6) and mutmut was the only mutation tool; its 21 message-text survivors were kept by decision."));
add(bullet("Hypothesis tests use bounded value ranges and at most 200 examples per property."));
add(bullet("The brief has no performance requirement, so load-test timings are informative only; concurrent use was not tested."));
add(bullet("Input types outside the brief's contract (e.g. non-integer cents) were not tested."));
add(bullet("The flaky demonstration covers two causes (shared state and uncontrolled randomness), not all known causes."));
add(bullet("Results come from the local environments listed in the evidence files and from the GitHub runners. GitHub keeps run logs and artifacts only for a limited time, so the logs of the three required runs are stored in `evidence/05_ci/`."));
add(P("Overall, systematic design from the requirements found all three defects, coverage located untested code but not weak assertions, mutation analysis exposed the remaining gaps, and CI kept every result reproducible as the project changed."));

// ---------------------------------------------------------------- 12 Contribution
add(h1("12. Contribution Statement"));
add(P(DEC.contribution_intro));
add(table("Contribution of the team members.", ["Member", "Main responsibilities"], DEC.contribution, [30, 70]));

// ---------------------------------------------------------------- References
add(h1("References"));
const refs = [
  "P. Ammann and J. Offutt, *Introduction to Software Testing*, 2nd ed. Cambridge University Press, 2016.",
  "ISTQB, *Certified Tester Foundation Level Syllabus*, version 4.0, International Software Testing Qualifications Board, 2023.",
  "Y. Jia and M. Harman, \"An analysis and survey of the development of mutation testing,\" *IEEE Transactions on Software Engineering*, vol. 37, no. 5, pp. 649–678, 2011.",
  "Q. Luo, F. Hariri, L. Eloussi and D. Marinov, \"An empirical analysis of flaky tests,\" in *Proc. 22nd ACM SIGSOFT International Symposium on Foundations of Software Engineering (FSE)*, 2014, pp. 643–653.",
  "pytest documentation. https://docs.pytest.org",
  "coverage.py documentation. https://coverage.readthedocs.io",
  "Hypothesis documentation. https://hypothesis.readthedocs.io",
  "mutmut – Python mutation tester. https://github.com/boxed/mutmut",
  "GitHub Actions documentation. https://docs.github.com/actions",
];
refs.forEach((r, i) => add(new Paragraph({ children: [new TextRun({ text: `[${i + 1}]`, font: FONT }), new TextRun({ text: "\t", font: FONT }), ...runs(r)],
  tabStops: [{ type: TabStopType.LEFT, position: 567 }], indent: { left: 567, hanging: 567 }, spacing: { line: 276, after: 100 }, alignment: AlignmentType.LEFT })));

// ---------------------------------------------------------------- Appendix A
add(h1("Appendix A. Reproducing the Results"));
add(P("All commands are run from the repository root."));
add(table("Commands.", ["Purpose", "Command"], [
  ["Install", "`python -m pip install -r requirements.txt`"],
  ["Full suite", "`python -m pytest -v`"],
  ["Starter suite only", "`python -m pytest -v tests/test_starter.py`"],
  ["Coverage", "`python -m pytest --cov=bookstore --cov-branch --cov-report=term-missing --cov-report=xml`"],
  ["Traceability matrix", "`python -m pytest --collect-only -q -p tools.traceability`"],
  ["Defects on the original code", "`python baseline/run_baseline.py`"],
  ["Load test only", "`python -m pytest -m load -s -q`"],
  ["Mutation round 1 / 2", "`python mutation/run_mutants.py --round 1` / `--round 2`"],
  ["mutmut (Linux, macOS, WSL)", "`pip install mutmut==3.10.0 && mutmut run && mutmut results`"],
  ["Flaky demonstration", "`pip install -r flaky_demo/requirements-demo.txt && python flaky_demo/run_flaky_demo.py`"],
  ["Results dashboard", "`python tools/build_dashboard.py`"],
], [26, 74]));

// ---------------------------------------------------------------- Appendix B
add(h1("Appendix B. Evidence Index"));
add(table("Where the evidence for each part is stored in the repository.", ["Part", "Files"], [
  ["Baseline", "`evidence/01_baseline/` (environment, starter run, coverage)"],
  ["Test design", "`docs/test_design.md`, `docs/traceability.md`"],
  ["Defects", "`baseline/` (original code and reproduction script), `docs/defect_reports.md`, `evidence/02_defects/` (failures on original code, isolation check, CI per fix); GitHub issues #1–#3, PRs #4–#6"],
  ["Coverage", "`docs/coverage_analysis.md`, `evidence/03_coverage/` (XML, terminal output, HTML report)"],
  ["Mutation", "`docs/mutation_round1.md`, `docs/mutation_round2.md`, `mutation/`, `evidence/04_mutation/`"],
  ["CI", "`docs/ci_analysis.md`, `evidence/05_ci/` (logs of runs #19–#21, screenshots, run history JSON)"],
  ["Property and load tests", "`docs/property_and_load_tests.md`, `evidence/06_load/`"],
  ["Flaky tests", "`docs/flaky_investigation.md`, `flaky_demo/`, `evidence/07_flaky/`"],
  ["Commit history", "`evidence/git_history.md` (all commits, one commit per defect fix, commit ID mapping)"],
  ["Consistency check", "`evidence/consistency_check.md`"],
  ["Dashboard", "`dashboard/index.html`, `tools/build_dashboard.py`"],
], [22, 78]));

// ================================================================ title page + document
const titlePage = [
  new Paragraph({ children: [new TextRun({ text: "MANISA CELAL BAYAR UNIVERSITY", bold: true, font: FONT, size: 28 })], alignment: C, spacing: { before: 600, after: 80 } }),
  new Paragraph({ children: [new TextRun({ text: "Faculty of Engineering and Natural Sciences", font: FONT, size: 26 })], alignment: C, spacing: { after: 40 } }),
  new Paragraph({ children: [new TextRun({ text: "Department of Computer Engineering", font: FONT, size: 26 })], alignment: C, spacing: { after: 1200 } }),
  new Paragraph({ children: [new TextRun({ text: "SOFTWARE TESTING", bold: true, font: FONT, size: 28 })], alignment: C, spacing: { after: 80 } }),
  new Paragraph({ children: [new TextRun({ text: "Term Project Report", font: FONT, size: 26 })], alignment: C, spacing: { after: 900 } }),
  new Paragraph({ children: [new TextRun({ text: "Systematic Testing of an Online Bookstore Application:", bold: true, font: FONT, size: 34 })], alignment: C, spacing: { after: 60 } }),
  new Paragraph({ children: [new TextRun({ text: "Test Design, Defect Detection, Coverage, Mutation Analysis and Continuous Integration", bold: true, font: FONT, size: 30 })], alignment: C, spacing: { after: 1400 } }),
  new Paragraph({ children: [new TextRun({ text: "Prepared by", italics: true, font: FONT, size: 24 })], alignment: C, spacing: { after: 120 } }),
  new Paragraph({ children: [new TextRun({ text: "Şekip Yaman Arslan", bold: true, font: FONT, size: 26 }), new TextRun({ text: "   230316005", font: FONT, size: 26 })], alignment: C, spacing: { after: 60 } }),
  new Paragraph({ children: [new TextRun({ text: "Umut Şahin", bold: true, font: FONT, size: 26 }), new TextRun({ text: "   220316051", font: FONT, size: 26 })], alignment: C, spacing: { after: 1200 } }),
  new Paragraph({ children: [new TextRun({ text: "Repository: ", font: FONT, size: 22 }), new TextRun({ text: REPO, font: FONT, size: 22 })], alignment: C, spacing: { after: 60 } }),
  new Paragraph({ children: [new TextRun({ text: "December 2026", font: FONT, size: 24 })], alignment: C }),
  new Paragraph({ children: [new PageBreak()] }),
];

body.splice(TOC_INDEX, 0, ...tocLines());

const doc = new Document({
  creator: "Şekip Yaman Arslan, Umut Şahin",
  title: "Systematic Testing of an Online Bookstore Application",
  description: "Software Testing term project report",
  styles: {
    default: { document: { run: { font: FONT, size: 24 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 30, bold: true, font: FONT, color: "000000" }, paragraph: { spacing: { before: 360, after: 160, line: 276 }, keepNext: true, keepLines: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 26, bold: true, font: FONT, color: "000000" }, paragraph: { spacing: { before: 240, after: 120, line: 276 }, keepNext: true, keepLines: true, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 24, bold: true, italics: true, font: FONT, color: "000000" }, paragraph: { spacing: { before: 200, after: 100, line: 276 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [
    { reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 567, hanging: 283 } } } }] },
    { reference: "steps", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 567, hanging: 340 } } } }] },
  ] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1418, bottom: 1418, left: 1418, right: 1418, header: 708, footer: 708 } }, titlePage: true },
    headers: {
      default: new Header({ children: [new Paragraph({ children: [new TextRun({ text: "Software Testing – Term Project Report", italics: true, font: FONT, size: 18, color: "555555" })],
        alignment: AlignmentType.RIGHT, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "999999", space: 4 } } })] }),
      first: new Header({ children: [new Paragraph({ children: [] })] }),
    },
    footers: {
      default: new Footer({ children: [new Paragraph({ children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 20 })], alignment: C })] }),
      first: new Footer({ children: [new Paragraph({ children: [] })] }),
    },
    children: [...titlePage, ...body],
  }],
});

Packer.toBuffer(doc).then((b) => { fs.writeFileSync(OUT, b); console.log(`wrote ${OUT}: ${tableNo} tables, ${figNo} figures, ${HEADINGS.length} headings`); });
fs.writeFileSync(OUT + ".headings.json", JSON.stringify(HEADINGS));
