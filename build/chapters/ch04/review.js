/* Chapter 7's chapter-level review structure, applied to the existing Chapter 4 nodes. */
function prepareReview(ch) {
  const compact = node => node.textContent.replace(/\s+/g, " ").trim();
  const expect = (condition, message) => {
    if (!condition) throw new Error("Chapter 4 review: " + message);
  };
  const link = (href, label) => {
    const a = document.createElement("a");
    a.setAttribute("href", href);
    a.textContent = label;
    return a;
  };
  const review = ch.querySelector(":scope > .chapter-review");
  const intro = ch.querySelector(":scope > .module");
  const numberedSections = [...ch.querySelectorAll(":scope > .module")].slice(1);
  for (const module of [intro, ...numberedSections]) module.dataset.printModule = module.id;
  review.dataset.printModule = "review";
  const reviewTitle = review?.firstElementChild;
  expect(compact(reviewTitle) === "Chapter Review",
    "unexpected chapter structure");
  const ids = [...ch.querySelectorAll("[id]")].map(node => node.id);
  const preserved = [...ch.querySelectorAll(".math-source, .exercise, img, a[href]")];
  const exerciseKeys = [...ch.querySelectorAll(".exercise")].map(node => node.id);
  const reviewNumbers = [...review.querySelectorAll(".exercise")].map(node => Number(node.dataset.number));
  expect(reviewNumbers.every((value, i) => value === i + 1),
    "expected consecutive review exercise numbers");
  reviewTitle.id = "chapter-4-review";
  // Retain the review opening and its existing bookmark independently of the
  // numbered teaching sections and the section labels inside the review.

  // Remove redundant generated group headings only when they carry no source identity.
  function removeHeading(node, tag) {
    expect(node?.tagName === tag && !node.id && !node.childElementCount,
      "unexpected anchored or decorated review heading");
    node.remove();
  }
  const termHeading = reviewTitle.nextElementSibling;
  expect(compact(termHeading) === "Key Terms", "missing key terms heading");
  const glossaries = [...review.querySelectorAll(":scope > .glossary")];
  expect(glossaries.length > 0, "unexpected glossary group count");
  const termSection = document.createElement("section");
  termSection.className = "chapter-key-terms wide pilot-keep";
  termSection.dataset.pageStart = "true";
  termHeading.before(termSection);
  const alphabetical = document.createElement("div");
  alphabetical.className = "glossary glossary-alphabetical";
  termSection.append(reviewTitle, termHeading, alphabetical);
  const terms = [];
  for (const [i, glossary] of glossaries.entries()) {
    const h = glossary.previousElementSibling;
    expect(numberedSections.some(section=>compact(section.querySelector(":scope > h2"))===compact(h)), "glossary section label mismatch");
    removeHeading(h, "H3");
    expect(!glossary.id && [...glossary.children].every(node => node.matches(".definition")),
      "unexpected glossary wrapper content");
    terms.push(...glossary.children);
    glossary.remove();
  }
  const termName = node => compact(node.querySelector(":scope > .term"));
  const collator = new Intl.Collator("en", {sensitivity: "base"});
  terms.sort((a, b) => collator.compare(termName(a), termName(b)));
  alphabetical.append(...terms);
  expect(terms.length > 0, "missing definitions");
  // The approved chapter-level glossary reads down each column. A column
  // break falls between complete definitions, with both columns on one page.
  const glossarySides = [document.createElement("div"), document.createElement("div")];
  alphabetical.replaceChildren(...glossarySides);
  glossarySides[0].append(...terms.slice(0, Math.ceil(terms.length / 2)));
  glossarySides[1].append(...terms.slice(Math.ceil(terms.length / 2)));

  // The source generator adds both a repeated category title and a section label.
  // For a chapter-wide category, the last module supplied the source node only.
  for (const block of review.querySelectorAll(":scope > .section")) {
    const h3 = block.previousElementSibling;
    const h4 = block.firstElementChild;
    if (block.matches('.review-problems') && h4.matches('.exercise')) { expect(h3?.tagName === 'H3', 'missing problem group section'); block.prepend(h3); continue; }
    if (block.matches('.review-challenge') && h4.matches('.exercise')) {
      const h2 = h3.previousElementSibling;
      expect(compact(h2) === 'Challenge Problems', 'missing chapter challenge title');
      removeHeading(h3, 'H3');
      block.prepend(h2);
      continue;
    }
    expect(h3?.tagName === "H3" && h4?.tagName === "H4", "unexpected review group");
    if (block.matches(".key-equations,.review-additional-problems,.review-challenge")) {
      const h2 = h3.previousElementSibling;
      expect(h2?.tagName === "H2" && compact(h2) === compact(h4), "chapter-level group label mismatch");
      removeHeading(h3, "H3");
      removeHeading(h4, "H4");
      block.prepend(h2);
    } else {
      expect(block.matches(".key-concepts,.review-conceptual-questions,.review-problems"),
        "unexpected review category");
      removeHeading(h4, "H4");
      block.prepend(h3);
    }
  }
  const keyEquationTable = review.querySelector(".key-equations > .table-wrap");
  expect(keyEquationTable?.querySelectorAll("tr").length > 0, "expected 16 key-equation rows");
  const tableBlock = document.createElement("div");
  tableBlock.className = "wide pilot-keep instructor-key-table";
  tableBlock.id = "chapter-4-key-equations-float";
  const tableTitle = keyEquationTable.previousElementSibling;
  tableTitle.id = "chapter-4-key-equations-title";
  tableTitle.before(tableBlock);
  tableBlock.append(tableTitle, keyEquationTable);
  const equationTable = keyEquationTable.querySelector("table");
  const cols=document.createElement("colgroup");
  for(let i=0;i<2;i++){const col=document.createElement("col");col.style.width="50%";cols.append(col);}
  equationTable.prepend(cols);equationTable.style.cssText="width:100%;table-layout:fixed";
  equationTable.setAttribute("aria-labelledby", tableTitle.id);
  for (const row of equationTable.rows) {
    const original = row.cells[0];
    const label = document.createElement("th");
    label.scope = "row";
    for(const a of original.attributes)label.setAttribute(a.name,a.value);
    label.style.cssText="font-weight:normal;text-align:left;background:transparent";
    label.append(...original.childNodes);
    original.replaceWith(label);
  }

  const opener = document.createElement("div");
  opener.className = "opener-columns wide pilot-keep";
  const left = document.createElement("div");
  left.className = "opener-prose";
  const paragraphs = [...intro.querySelectorAll(":scope > .para")];
  expect(paragraphs.length >= 1, "unexpected introduction");
  paragraphs[0].before(opener);
  // The three introductory paragraphs and section guide share the plate page.
  const right = document.createElement("div");
  left.append(...paragraphs.slice(0, 2));
  right.append(...paragraphs.slice(2));
  const guide = document.createElement("nav");
  guide.setAttribute("aria-label", "In This Chapter");
  guide.dataset.chapterContents = "true";
  guide.style.cssText = "padding:9pt 11pt 7pt;margin:0;box-sizing:border-box;background:#f1f4f5;border-block:.65pt solid #a2b1b6;color:#163a50";
  const guideLabel = document.createElement("strong");
  guideLabel.textContent = "In This Chapter";
  guideLabel.style.cssText = "display:block;font-family:Arial,sans-serif;font-size:12pt;margin:0 0 6pt";
  const ul = document.createElement("ul");
  ul.style.cssText = "list-style:none;padding:0;margin:0";
  for (const [index, section] of numberedSections.entries()) {
    const heading = section.querySelector(":scope > h2");
    expect(compact(heading).startsWith("4." + (index + 1) + " "), "numbered opener label mismatch");
    section.dataset.pageStart = "true";
    const li = document.createElement("li");
    li.style.margin = "0 0 4pt";
    li.append(link("#" + section.id, compact(heading)));
    ul.append(li);
  }
  const reviewItem = document.createElement("li");
  reviewItem.style.margin = "0";
  reviewItem.append(link("#" + reviewTitle.id, "Chapter Review and Exercises"));
  ul.append(reviewItem);
  guide.append(guideLabel, ul);
  right.append(guide);
  opener.append(left, right);
  // Reserve the actual guide height in the right lane while retaining its
  // logical position after all three paragraphs for tagged PDF readers.
  right.style.position = "relative";
  guide.style.position = "absolute";
  guide.style.inset = "0 0 auto";
  const reservation = document.createElement("div");
  reservation.setAttribute("aria-hidden", "true");
  reservation.style.cssText = "float:right;width:100%;height:" +
    (guide.getBoundingClientRect().height + 7) + "px";
  right.prepend(reservation);


  return {terms: terms.map(termName), reviewExercises: reviewNumbers.length, keyEquationRows: keyEquationTable.querySelectorAll("tr").length};
}
