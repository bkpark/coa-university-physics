// Measure the placement on the paginated document, including real wrapped
// prose. Ignore MathJax's hidden assistive copy when measuring visible ink.
function measureFigureLayout(ch, info, plates, floats) {
  const pt = n => Math.round(n * 75) / 100;
  const pageFor = e => Number(e?.closest(".layout-page")?.dataset.page) || null;
  const pageBox = (node, page) => {
    const r = node.getBoundingClientRect(), p = page.getBoundingClientRect();
    return [pt(r.left-p.left),pt(r.top-p.top),pt(r.width),pt(r.height)];
  };
  function beside(figure, column) {
    if (!column || !["left","right"].includes(getComputedStyle(figure).float)) return [];
    const f = figure.getBoundingClientRect(), lines = new Set();
    const walker = document.createTreeWalker(column,NodeFilter.SHOW_TEXT);
    for (let t=walker.nextNode();t;t=walker.nextNode()) {
      if (!t.textContent.trim() || t.parentElement.closest("figure,svg,mjx-assistive-mml")) continue;
      const range=document.createRange();
      range.selectNodeContents(t);
      for (const r of range.getClientRects()) {
        if (r.width > 2 && r.height > 0 && r.top >= f.top-1 && r.bottom <= f.bottom+1 &&
            (r.right <= f.left+1 || r.left >= f.right-1)) lines.add(pt(r.top-f.top));
      }
    }
    return [...lines].sort((a,b)=>a-b);
  }
  return info.images.map(entry => {
    const media=document.getElementById(entry.anchor), image=media.querySelector("img");
    const fig=media.closest("figure"), plate=fig || media, page=image.closest(".layout-page");
    const column=plate.dataset.figureLane==="both" ? null : plate.dataset.figureLane ? floats.laneFor(plate.id) : plate.closest(".print-column"), anchor=fig?.id;
    const refs=anchor ? [...ch.querySelectorAll('a[href="#'+CSS.escape(anchor)+'"]')] : [];
    const first=refs[0];
    const outer=pageBox(plate,page), art=pageBox(image,page);
    return {label:entry.label,anchor:entry.anchor,page:pageFor(plate),width:art[2],height:art[3],art,outer,
      column:column?(column===column.parentElement.firstElementChild?"left":"right"):null,
      imageCredit:fig?.querySelector("figcaption")?.textContent.match(/credit[^)]*/i)?.[0] || null,
      firstReferencePage:pageFor(first),firstReferenceY:first?vtop(first):null,
      captionBox:fig?.querySelector("figcaption")?pageBox(fig.querySelector("figcaption"),page):null,
      float:getComputedStyle(plate).float, besideLines:beside(plate,column),
      decision:plates.images.find(p=>p.anchor===entry.anchor)?.treatment};
  });
  function vtop(node) {
    const p=node.closest(".layout-page");
    return pt(node.getBoundingClientRect().top-p.getBoundingClientRect().top);
  }
}
