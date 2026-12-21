// Measure the actual SVG and its visible glyphs at the normal column measure.
// Table cells and captions retain their enclosing template in the inventory.
function measureSourceEquations(ch) {
  const originalWidth = ch.style.getPropertyValue("width");
  const priority = ch.style.getPropertyPriority("width");
  ch.style.setProperty("width", "251.5pt", "important");
  const point = x => Math.round(x * 75) / 100;
  const result = {};
  try {
    for (const formula of ch.querySelectorAll(".math-source")) {
      const svg = formula.querySelector("mjx-container > svg");
      const glyphs = svg.querySelector('g[data-mml-node="math"]');
      const equation = formula.closest(".equation");
      const context = formula.closest("td,th,figcaption") ||
        equation?.querySelector(".equation-body") || formula.closest(".para,p,li,.definition") || formula.parentElement;
      const css = getComputedStyle(context);
      const available = context.getBoundingClientRect().width -
        ["paddingLeft","paddingRight","borderLeftWidth","borderRightWidth"].reduce((n,k) => n + (parseFloat(css[k]) || 0), 0);
      const example = formula.closest(".example")?.querySelector("h3,h4,h5")?.textContent.trim();
      const svgScale = Math.hypot(svg.getScreenCTM().a,svg.getScreenCTM().b);
      result[formula.dataset.math] = {
        key:formula.dataset.math, display:!!equation, owner:context.closest("[id]")?.id || "",
        number:equation?.querySelector(".equation-number")?.textContent.trim() || "",
        kind:formula.closest("td,th") ? "table" : formula.closest("figcaption") ? "caption" :
          equation ? "display" : "in text", example:example || null,
        originalSvgPt:point(svg.getBoundingClientRect().width), originalInkPt:point(glyphs.getBoundingClientRect().width),
        availablePt:point(available), originalSvgScale:svgScale
      };
    }
  } finally {
    if (originalWidth) ch.style.setProperty("width",originalWidth,priority);
    else ch.style.removeProperty("width");
  }
  return result;
}

function measurePrintedEquations(ch, originals) {
  const point = x => Math.round(x * 75) / 100;
  return [...ch.querySelectorAll(".math-source")].filter(m => !m.closest("[data-print-repeat]")).map(m => {
    const svg=m.querySelector("mjx-container > svg"), box=svg.getBoundingClientRect();
    const ink=svg.querySelector('g[data-mml-node="math"]').getBoundingClientRect();
    const column=m.closest(".print-column");
    const context=m.closest("td,th,figcaption,.equation-body,.para,p,li,.definition") || m.parentElement;
    const css=getComputedStyle(context);
    const available=context.getBoundingClientRect().width -
      ["paddingLeft","paddingRight","borderLeftWidth","borderRightWidth"].reduce((n,k) => n + (parseFloat(css[k]) || 0), 0);
    const mathRows=[...svg.querySelectorAll('g[data-mml-node="mtr"]')];
    const matrix=svg.getScreenCTM();
    const relativeScale=Math.hypot(matrix.a,matrix.b)/originals[m.dataset.math].originalSvgScale;
    const checkedRows = m.dataset.equationLines || m.dataset.math === "4415" ? mathRows : [];
    const rowBoxes = checkedRows.map(r => {
      const b=r.getBoundingClientRect();
      const cell=[...r.children].filter(c => c.dataset.mmlNode === "mtd").at(-1);
      const first=cell?.querySelector("use[data-c]");
      return {top:point(b.top-box.top), bottom:point(b.bottom-box.top),
        equalsX:first?.dataset.c === "3D" ? point(first.getBoundingClientRect().x-box.x) : null};
    });
    return {...originals[m.dataset.math], page:Number(m.closest(".layout-page").dataset.page),
      lane:column ? "column" : "span", printedSvgPt:point(box.width), printedInkPt:point(ink.width),
      printedAvailablePt:point(available), scaleRatio:Math.round(relativeScale*10000)/10000,
      lines:Number(m.dataset.alignedLines || m.dataset.equationLines || mathRows.length || 1),
      rowBoxes,
      equationSpan:!!m.closest("[data-pilot-math-span]")};
  });
}

function auditEquationInventory(records) {
  // A genuinely irreducible display can be recorded here after a measured trial.
  // Formulae carried in an established figure caption or table keep that template.
  const reviewedSpans = new Map();
  const findings = [];
  for (const r of records) {
    const add = issue => findings.push({key:r.key,page:r.page,issue});
    if (r.lane === "span" && (r.kind === "display" || r.equationSpan) && !reviewedSpans.has(r.key))
      add("Unreviewed equation span");
    if (Math.max(r.printedInkPt,r.printedSvgPt) > r.printedAvailablePt+1) add("Expression exceeds its available measure");
    if (Math.abs(r.scaleRatio-1) > .005) add("Formula changed type scale");
    if (r.rowBoxes.some((box,i) => i && box.top < r.rowBoxes[i-1].bottom-.5)) add("Overlapping equation rows");
    const equals = r.rowBoxes.map(b=>b.equalsX).filter(x=>x!==null);
    if (equals.length > 1 && Math.max(...equals)-Math.min(...equals) > .75) add("Uneven equality alignment");
  }
  return findings;
}
