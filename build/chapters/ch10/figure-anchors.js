// Leave an introduction and its illustration in different columns when both
// are already visible on one page. Measure the actual flow before adding a keep.
function prepareFigureAnchors(ch) {
  const ordinary = new Set(["10.6", "10.7", "10.14", "10.24", "10.31", "10.33", "10.39"]);
  const finalSentence = new Set(["10.14", "10.31"]);
  const rodAndSphere = "m58330--fs-id1167133318645";
  const candidates = [];
  for (const plate of ch.querySelectorAll("figure, #" + rodAndSphere)) {
    const number = plate.querySelector("figcaption strong")?.textContent.trim().replace(/^Figure\s+/, "");
    // The comparison and wind turbine open a facing page. The washer uses
    // a reserved column on its reference page. The inertia plate flows after
    // the complete introduction in a spanning band at the foot of the page.
    if (number === "10.7" || number === "10.10" || number === "10.19" || number === "10.20") continue;
    if (plate.closest(".pilot-keep,.note,.exercise") || (plate.closest(".wide") && !finalSentence.has(number))) continue;
    const prompt = plate.previousElementSibling;
    const worked = plate.parentElement.matches(".example");
    const selector = 'a[href="#' + CSS.escape(plate.id) + '"]';
    if (prompt?.matches("p,.para") && prompt.id && (worked || ordinary.has(number)) &&
        (plate.id === rodAndSphere || prompt.querySelector(selector))) {
      candidates.push({plate, prompt, worked, number: number || "Example 10.12",
        referenceSentence:!worked && ordinary.has(number)});
      continue;
    }
    // Equation reflow can split a previously same-page reference. Reuse this
    // measured keep for the existing adjacent discussion, with no change to
    // the artwork, its position in the reading sequence, or its reserved width.
    const callout = ch.querySelector(selector);
    if (!callout || !plate.parentElement.contains(callout)) continue;
    let discussion = callout;
    while (discussion.parentElement !== plate.parentElement) discussion = discussion.parentElement;
    if (!discussion.matches(".para,p,.note")) continue;
    const ahead = !!(plate.compareDocumentPosition(discussion) & Node.DOCUMENT_POSITION_FOLLOWING);
    if (ahead && discussion !== plate.nextElementSibling) continue;
    candidates.push({plate, prompt:ahead ? plate : discussion, number,
      referenceSentence:!ahead && discussion.matches(".para,p")});
  }

  const decisions = [];
  const resolved = new Set();
  // Earlier changes can move a later figure back onto its reference page.
  // Take one decision at a time in source order and remeasure the remaining flow.
  while (candidates.some(c => !resolved.has(c))) {
    const probe = ch.cloneNode(true);
    // Chromium decodes cloned img elements asynchronously. Reserve their known
    // physical aspect ratios so the synchronous trial has the final print geometry.
    const originals = ch.querySelectorAll("img");
    probe.querySelectorAll("img").forEach((img, i) => {
      img.style.aspectRatio = originals[i].naturalWidth + " / " + originals[i].naturalHeight;
    });
    ch.replaceWith(probe);
    let gap;
    try {
      paginateChapter(probe);
      for (const candidate of candidates) {
        if (resolved.has(candidate)) continue;
        const plate = probe.querySelector("#" + CSS.escape(candidate.plate.id));
        const callout = candidate.plate.id === rodAndSphere ? probe.querySelector("#" + CSS.escape(candidate.prompt.id)) :
          probe.querySelector('a[href="#' + CSS.escape(candidate.plate.id) + '"]');
        if (callout.closest(".layout-page") === plate.closest(".layout-page")) continue;
        gap = candidate;
        break;
      }
    } finally {
      probe.replaceWith(ch);
    }
    if (!gap) break;
    resolved.add(gap);
    if (gap.worked) {
      // The existing paginator binds the example heading to this first block.
      // Preserve the original prompt, figure, caption, IDs, and DOM order.
      const keep = document.createElement("div");
      keep.className = "pilot-keep figure-prompt";
      gap.prompt.before(keep);
      keep.append(gap.prompt, gap.plate);
      decisions.push({figure: gap.number, treatment: "kept inline prompt and figure together after a measured page flip"});
    } else {
      // Start the reference on the figure's page. The paragraph and figure
      // remain independently flowable across the two columns of that page.
      let paragraph = gap.prompt;
      if (finalSentence.has(gap.number) || gap.referenceSentence) {
        // These calls begin the final sentence. Use the existing paginator's
        // paragraph-fragment convention and keep preceding sentences in place.
        const callout = paragraph.querySelector('a[href="#' + CSS.escape(gap.plate.id) + '"]');
        let boundary;
        for (const node of paragraph.childNodes) {
          if (node === callout || node.contains(callout)) break;
          if (node.nodeType !== Node.TEXT_NODE) continue;
          const lastBreak = [...node.data.matchAll(/[.!?]\s+/gu)].at(-1);
          if (lastBreak) boundary = {node, offset: lastBreak.index + lastBreak[0].length};
        }
        if (!boundary && finalSentence.has(gap.number)) throw Error("No source sentence break before Figure " + gap.number);
        if (boundary) {
          const tail = paragraph.cloneNode(false);
          tail.removeAttribute("id");
          const range = document.createRange();
          range.selectNodeContents(paragraph);
          range.setStart(boundary.node, boundary.offset);
          tail.append(range.extractContents());
          paragraph.classList.add("pilot-fragment-first");
          tail.classList.add("pilot-fragment-rest");
          paragraph.after(tail);
          paragraph = tail;
        }
      }
      const previous = paragraph.previousElementSibling;
      const start = previous?.matches("h2,h3,h4,h5,h6") ? previous : paragraph;
      start.dataset.pageStart = "";
      decisions.push({figure: gap.number, treatment: finalSentence.has(gap.number)
        ? "kept the final source reference sentence on its figure's page after a measured page flip"
        : "moved the introduction to the figure's page after a measured page flip"});
    }
  }
  return decisions;
}
