/* Chapter 7's chapter-level review structure, applied to the existing Chapter 10 nodes. */
function prepareReview(ch) {
  const compact = node => node.textContent.replace(/\s+/g, " ").trim();
  const expect = (condition, message) => {
    if (!condition) throw new Error("Chapter 10 review: " + message);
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
  expect(compact(reviewTitle) === "Chapter Review" && numberedSections.length === 8,
    "unexpected chapter structure");
  const ids = [...ch.querySelectorAll("[id]")].map(node => node.id);
  const preserved = [...ch.querySelectorAll(".math-source, .exercise, img, a[href]")];
  const exerciseKeys = [...ch.querySelectorAll(".exercise")].map(node => node.id);
  const reviewNumbers = [...review.querySelectorAll(".exercise")].map(node => Number(node.dataset.number));
  expect(reviewNumbers.length === 125 && reviewNumbers.every((value, i) => value === i + 1),
    "expected review exercises 1 through 125");
  reviewTitle.id = "chapter-10-review";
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
  expect(glossaries.length === numberedSections.length, "unexpected glossary group count");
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
    expect(compact(h) === compact(numberedSections[i].querySelector(":scope > h2")), "glossary section label mismatch");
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
  expect(terms.length === 18, "missing definitions");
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
  expect(keyEquationTable?.querySelectorAll("tr").length === 25, "expected 25 key-equation rows");
  keyEquationTable.classList.add("wide");

  const opener = document.createElement("div");
  opener.className = "opener-columns wide pilot-keep";
  const left = document.createElement("div");
  left.className = "opener-prose";
  const paragraphs = [...intro.querySelectorAll(":scope > .para")];
  expect(paragraphs.length === 2, "unexpected introduction");
  paragraphs[0].before(opener);
  left.append(...paragraphs);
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
    expect(compact(heading).startsWith("10." + (index + 1) + " "), "numbered opener label mismatch");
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
  opener.append(left, guide);

  // Print the same provider URL that the reader opens from the callout.
  const simulation = ch.querySelector('#m58328--fs-id1167134515616 a[data-kind="link"]');
  const resourceUrl = simulation?.getAttribute("href");
  expect(resourceUrl === "https://phet.colorado.edu/en/simulations/rotation", "unexpected Ladybug Revolution destination");
  expect(simulation?.closest(".note"), "missing Ladybug Revolution callout");
  const feature = simulation.closest(".note");
  feature.classList.add("pilot-keep");
  const marker = document.createElement("sup");
  marker.className = "chapter-link-marker";
  const markerLink = link("#chapter-10-link-1", "[1]");
  markerLink.setAttribute("aria-label", "Chapter link 1");
  marker.append(markerLink);
  simulation.after(marker);
  const launch = document.createElement("div");
  launch.className = "para interactive-launch";
  const launchUrl = "https://phet.colorado.edu/sims/cheerpj/rotation/latest/rotation.html?simulation=rotation&locale=en";
  launch.append(link(launchUrl, "Launch Ladybug Revolution"));
  const preview = feature.querySelector(":scope > .coa-interactive-preview");
  expect(preview && ch.querySelectorAll(".coa-interactive-preview").length === 1, "expected the Ladybug Revolution preview");
  preview.before(launch);
  const links = document.createElement("section");
  links.className = "chapter-end-links pilot-keep";
  const linksTitle = document.createElement("h2");
  linksTitle.textContent = "Chapter Links";
  const entry = document.createElement("div");
  entry.className = "para";
  entry.id = "chapter-10-link-1";
  entry.append("1. PhET: Ladybug Revolution", document.createElement("br"), link(resourceUrl, resourceUrl));
  links.append(linksTitle, entry);
  review.append(links);

  const currentIds = new Set([...ch.querySelectorAll("[id]")].map(node => node.id));
  expect(ids.every(id => currentIds.has(id)), "an original destination was removed");
  expect(preserved.every(node => ch.contains(node)), "a source math object, exercise, illustration or link was removed");
  expect(exerciseKeys.join("|") === [...ch.querySelectorAll(".exercise")].map(node => node.id).join("|"),
    "exercise order changed");
  return {
    terms: terms.map(termName),
    reviewExercises: reviewNumbers.length,
    keyEquationRows: keyEquationTable.querySelectorAll("tr").length,
    contents: [...guide.querySelectorAll("a")].map(a => a.getAttribute("href")),
    interactive: {resourceUrl, launchUrl}
  };
}
