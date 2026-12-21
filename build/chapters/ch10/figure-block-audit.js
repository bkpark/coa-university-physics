// Audit the actual paginated print geometry. Artwork may be narrower than the
// space reserved for its complete figure. All distances reported are points.
function auditFigureBlocks(ch, info, floats) {
  const wide = new Set(["Figure 10.1", "Figure 10.20", "Figure 10.31"]);
  const epsilon = 1; // one CSS pixel for Chromium's fractional line geometry
  const pt = n => Math.round(n * 75) / 100;
  const placements = [];
  const findings = [];
  const pageInk = new Map();
  const rect = node => node.getBoundingClientRect();
  const overlap = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left);

  // Restrict the measuring lane only for the inset already provided by a
  // worked example, numbered exercise or list. A narrower arbitrary figure
  // wrapper must not be able to pass as that figure's available column width.
  function availableEdges(block, container) {
    const bounds = rect(container);
    let left = bounds.left, right = bounds.right;
    for (let p = block.parentElement; p && p !== container; p = p.parentElement) {
      if (!p.matches(".example,.note,.exercise-body,ol,ul,li")) continue;
      const css = getComputedStyle(p);
      const length = name => parseFloat(css[name]) || 0;
      left += length("marginLeft") + length("borderLeftWidth") + length("paddingLeft");
      right -= length("marginRight") + length("borderRightWidth") + length("paddingRight");
    }
    return {left, right};
  }

  // Range rectangles measure the real wrapped lines. MathJax's visible SVG is
  // checked independently of its clipped assistive MathML and hidden text.
  function inkOnPage(page) {
    if (pageInk.has(page)) return pageInk.get(page);
    const ink = [];
    const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
      const parent = text.parentElement;
      if (!text.textContent.trim() ||
          parent.closest("figure,.picture,svg,math,.math-source,mjx-assistive-mml,style,script,template")) continue;
      if (getComputedStyle(parent).visibility !== "visible") continue;
      range.setStart(text, text.length - text.data.trimStart().length);
      range.setEnd(text, text.data.trimEnd().length);
      for (const bounds of range.getClientRects()) {
        if (bounds.width > epsilon && bounds.height > epsilon)
          ink.push({bounds, kind:"text", id:parent.closest("[id]")?.id || "", sample:text.data.trim().slice(0, 55)});
      }
    }
    for (const svg of page.querySelectorAll("mjx-container > svg")) {
      if (svg.closest("figure,.picture,mjx-assistive-mml") || getComputedStyle(svg).visibility !== "visible") continue;
      const bounds = rect(svg);
      if (bounds.width > epsilon && bounds.height > epsilon)
        ink.push({bounds, kind:"math", id:svg.closest(".math-source")?.dataset.math || ""});
    }
    pageInk.set(page, ink);
    return ink;
  }

  for (const entry of info.images) {
    const media = ch.querySelector("#" + CSS.escape(entry.anchor));
    const art = media?.querySelector("img");
    const block = art?.closest("figure") || media;
    const page = block?.closest(".layout-page");
    const column = block?.dataset.figureLane==="both" ? null : block?.dataset.figureLane ? floats.laneFor(block.id) : block?.closest(".print-column");
    const band = block?.closest(".full-band");
    const position = {figure:entry.label, anchor:entry.anchor, page:Number(page?.dataset.page) || null};
    const add = (issue, details = {}) => findings.push({...position, issue, ...details});
    if (!art || !page || (!column && !band)) {
      add("Missing artwork or paginated containing lane");
      continue;
    }

    const spanning = wide.has(entry.label);
    const laneType = column ? "column" : "span";
    if (spanning !== (laneType === "span"))
      add(spanning ? "Expected a two-column band" : "Unexpected spanning illustration");
    const bounds = rect(block), picture = rect(art);
    if (block.hasAttribute("data-full-column-photo") && Math.abs(picture.width - bounds.width) > epsilon)
      add("Photograph does not fill the available figure width", {artPt:pt(picture.width), blockPt:pt(bounds.width)});
    const caption = block.querySelector("figcaption");
    const captionRect = caption ? rect(caption) : null;
    const owner = column || page;
    const lane = rect(owner), expected = availableEdges(block, owner);
    if (bounds.left > expected.left + epsilon || bounds.right < expected.right - epsilon ||
        bounds.left < lane.left - epsilon || bounds.right > lane.right + epsilon)
      add("Figure block does not reserve its available measure", {
        reservedPt:pt(bounds.width), requiredPt:pt(expected.right - expected.left)
      });
    if (picture.width < epsilon || picture.height < epsilon ||
        picture.left < bounds.left - epsilon || picture.right > bounds.right + epsilon ||
        picture.top < bounds.top - epsilon || picture.bottom > bounds.bottom + epsilon)
      add("Artwork is empty or outside its reserved block");
    if (captionRect && (captionRect.width < epsilon || captionRect.height < epsilon ||
        captionRect.left < bounds.left - epsilon || captionRect.right > bounds.right + epsilon ||
        captionRect.top < bounds.top - epsilon || captionRect.bottom > bounds.bottom + epsilon))
      add("Caption is empty or outside its reserved block");
    if (!spanning && captionRect && captionRect.top < picture.bottom - epsilon)
      add("Ordinary caption is positioned beside or over its artwork");
    if (!spanning && Math.abs((picture.left + picture.right - bounds.left - bounds.right) / 2) > epsilon)
      add("Column artwork is not centered in its reserved block");

    // Use the entire physical column for the no-prose check, including the
    // indent of an exercise. For a spanning plate, test both physical columns.
    // This catches text and math beside a narrow or floating parent as well as
    // text painted inside the boundary of a nominally full-width figure.
    const obstructions = inkOnPage(page).filter(({bounds:b}) =>
      overlap(lane, b) > epsilon &&
      Math.min(bounds.bottom, b.bottom) - Math.max(bounds.top, b.top) > epsilon);
    if (obstructions.length) {
      add("Body text or math alongside the figure", {
        count:obstructions.length,
        examples:obstructions.slice(0, 4).map(({kind, id, sample}) => ({kind, id, sample}))
      });
    }
    placements.push({...position, lane:laneType, requiredWidthPt:pt(expected.right - expected.left),
      blockWidthPt:pt(bounds.width), artWidthPt:pt(picture.width),
      captionWidthPt:captionRect ? pt(captionRect.width) : null, alongside:obstructions.length});
  }
  return {placements, findings};
}
