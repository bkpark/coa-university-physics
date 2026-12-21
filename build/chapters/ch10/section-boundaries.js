// Verify the actual pages after pagination and floating, using the original
// chapter to check ownership even when section wrappers have been fragmented.
function auditSectionBoundaries(ch, original) {
  const modules = [...original.querySelectorAll(':scope > .module')];
  const parts = [...modules.map(m => ({id:m.id, title:m.querySelector(':scope > h2').textContent.trim()})),
    {id:'review', title:'Chapter Review'}];
  const rendered = [...ch.querySelectorAll(':scope > .layout-page')];
  const ownerByPage = new Map();
  const rows = [];
  const points = px => Math.round(px * 75) / 100;
  for (const page of rendered) {
    const owners = new Set([...page.querySelectorAll('[data-print-module]')].map(n => n.dataset.printModule));
    if (owners.size !== 1) throw Error('Section boundary crossed or empty on page ' + page.dataset.page);
    const [id] = owners;
    const pageNumber = Number(page.dataset.page);
    ownerByPage.set(page,id);
    if (rows.at(-1)?.id === id) {
      rows.at(-1).end = pageNumber;
      continue;
    }
    const expected = parts[rows.length];
    if (id !== expected?.id) throw Error('Unexpected section order on page ' + pageNumber);
    const row = {...expected, start:pageNumber, end:pageNumber};
    rows.push(row);
    if (rows.length === 1) continue;
    if (id === 'review') {
      const title = page.querySelector('#chapter-10-review');
      if (!title || !page.querySelector('[data-pilot-item]')?.contains(title))
        throw Error('Chapter Review did not open its page');
      continue;
    }
    const heading = page.querySelector('[data-print-module="'+CSS.escape(id)+'"] > h2');
    const left = page.querySelector('.column-row > .print-column:first-child');
    if (!heading || heading.textContent.trim() !== row.title || !left?.contains(heading) ||
        page.querySelector('[data-pilot-item]') !== heading)
      throw Error('Numbered heading must be the first item in the left column: ' + row.title);
    const box = heading.getBoundingClientRect(), pg = page.getBoundingClientRect();
    const reference = rows[1];
    row.leftPt = points(box.left - pg.left);
    row.topPt = points(box.top - pg.top);
    // Compare with the chapter's own first teaching page. The outer limit
    // also catches a uniform accidental displacement of every section.
    if (row.leftPt < -1 || row.leftPt > 2 || row.topPt < 0 || row.topPt > 25 ||
        Math.abs(row.topPt - reference.topPt) > 1)
      throw Error('Numbered section missed its top-left opening: ' + row.title);
    for (const item of left.querySelectorAll('[data-pilot-item]')) {
      if (item !== heading && !item.contains(heading) && !heading.contains(item) &&
          item.getBoundingClientRect().top < box.bottom - 1)
        throw Error('Content precedes or overlaps the section heading: ' + row.title);
    }
  }
  if (rows.length !== parts.length || rows[0].start !== 1 || rows[0].end !== 1)
    throw Error('Missing numbered section, review, or separate chapter opener');
  let sourceIdsChecked = 0;
  for (const node of original.querySelectorAll('[id]')) {
    const owner = node.closest('.module,.chapter-review');
    if (!owner) continue;
    const id = owner.classList.contains('chapter-review') ? 'review' : owner.id;
    const page = ch.querySelector('#'+CSS.escape(node.id))?.closest('.layout-page');
    if (ownerByPage.get(page) !== id) throw Error('Source content crossed its section boundary: ' + node.id);
    sourceIdsChecked++;
  }
  return {sections:rows, sourceIdsChecked, pages:rendered.length};
}
