// Measure a pair of columns in the actual print face before each page break.
// Native fragmented multicolumn layout leaves the final fragment in the left
// column when a wide block follows. Independent pages balance that last pair.
function paginateChapter(ch) {
  const source = [...ch.children];
  ch.replaceChildren();
  const limit = 711 * 96 / 72;
  const records = [];
  const newPage = () => {
    const p = document.createElement('div');
    p.className = 'layout-page';
    ch.append(p);
    records.push(p);
    return p;
  };
  let page = newPage();
  const fits = () => page.getBoundingClientRect().height <= limit;
  const selector = '.keep-solution-start,.exercise,figure,.equation,.table-wrap,.para,.definition,li,.objectives,.picture';
  function slice(band, cut, front) {
    const range = document.createRange();
    range.selectNodeContents(band);
    if (front) range.setEndAfter(cut); else range.setStartAfter(cut);
    const part = band.cloneNode(false);
    part.append(range.cloneContents());
    // A continuation table inherits the column keys and units from its actual source.
    // Measure the repeated row in the same layout trial as the rest of the table.
    if(!front && ch.dataset.repeatHeaders && band.classList.contains('full-band')){
      const header=cut.closest('table')?.tHead, table=part.querySelector('table');
      if(header && table && !table.tHead && table.querySelector('tbody tr')){
        const repeat=header.cloneNode(true);
        repeat.dataset.printRepeat='true';repeat.setAttribute('aria-hidden','true');
        for(const el of repeat.querySelectorAll('[id]'))el.removeAttribute('id');
        table.insertBefore(repeat,table.tBodies[0]);
      }
    }
    return part;
  }
  function place(band) {
    const hasEarlier = page.children.length > 0;
    page.append(band);
    if (fits()) return;
    // Try a side caption or a small proportional reduction only if it actually
    // keeps the complete plate on this page. Honor the approved Figure 4.4 pilot.
    const fig = band.classList.contains('full-band') && band.querySelector('figure');
    if (ch.dataset.fitPlates && hasEarlier && fig && !fig.dataset.fixedPlacement && !band.querySelector('.exercise')) {
      const img=fig.querySelector('img'),cap=fig.querySelector('figcaption');
      const label=cap?.querySelector('strong')?.textContent.trim();
      if (img && cap && !['Figure 4.4','Figure 6.17','Figure 6.33'].includes(label)) {
        const original=img.style.width, w=parseFloat(original);
        for(const factor of [1,.97,.94]){
          const width=w*factor;
          img.style.width=width+'pt';
          if(width>=270 && width<=393){
            fig.classList.add('side-caption');fig.style.setProperty('--art-width',img.style.width);
          }
          if(fits()){fig.dataset.fitWidth=img.style.width;return;}
          fig.classList.remove('side-caption');fig.style.removeProperty('--art-width');
        }
        img.style.width=original;
      }
    }
    band.remove();
    if (band.classList.contains('column-band') || band.querySelector('table') || (!hasEarlier && band.querySelector('.exercise'))) {
      const points = band.classList.contains('column-band') ?
        [...band.querySelectorAll(selector)].filter(e => !e.parentElement.closest(selector) && !e.dataset.keepHeading) :
        band.querySelector('table') ? [...band.querySelectorAll('tbody tr')].filter(tr=>!tr.closest('td,th')) :
        [...band.querySelectorAll('.exercise-body .problem > .para,.exercise-body .problem > .media')];
      // Keep headings, lists, illustrations and exercise numbers with their text.
      let lo = 0, hi = points.length - 1, chosen = -1;
      while (lo <= hi) {
        const i = Math.floor((lo + hi) / 2);
        const trial = slice(band, points[i], true);
        page.append(trial);
        if (fits()) { chosen = i; lo = i + 1; } else hi = i - 1;
        trial.remove();
      }
      if (chosen >= 0) {
        const front = slice(band, points[chosen], true);
        const rest = slice(band, points[chosen], false);
        page.append(front);
        if (rest.textContent.trim() || rest.querySelector('img,mjx-container')) {
          page = newPage();
          place(rest);
        } else page.append(rest);
        return;
      }
    }
    if (hasEarlier) { page = newPage(); place(band); return; }
    page.append(band);
    if (!fits()) throw Error('Unsplit block exceeds printable height: ' + band.textContent.trim().slice(0,90));
  }
  source.forEach(band=>{if(band.dataset.sectionPageStart && page.children.length)page=newPage();
    if(band.querySelector('.exemplar-single-page')){
      if(page.children.length)page=newPage();
      place(band);
      page=newPage();
    }else {

      place(band);
    }
  });
  return records.map(p => Math.round(p.getBoundingClientRect().height * .75));
}




