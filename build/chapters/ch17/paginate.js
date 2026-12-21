// A worked diagram can take the facing column while the next paragraph fills
// the left. Keep its semantic anchor immediately after the original prompt.
function reserveFacingWorkedFigure(figure, left, right) {
  const example = figure.closest('.example') || left;
  const ref = example.querySelector('a[href="#'+CSS.escape(figure.id)+'"]') || (figure.dataset.proseAnchor && left.querySelector('#'+CSS.escape(figure.dataset.proseAnchor)));
  if (!ref || !left.contains(ref) || right.children.length) return false;
  const figBox = figure.getBoundingClientRect(), lane = left.getBoundingClientRect();
  const anchor = document.createElement('div'), plane = document.createElement('div');
  const space = document.createElement('div');
  anchor.className = 'worked-float-anchor';
  plane.className = 'worked-float-plane';
  space.className = 'worked-float-space';
  space.setAttribute('aria-hidden','true');
  space.dataset.reservesId = figure.id;
  const inset = figBox.left-lane.left, top = (figure.closest('.example')?12:5) / .75;
  plane.style.width = figBox.width+'px';
  figure.before(anchor); anchor.append(plane); plane.append(figure);
  figure.dataset.floatCorner = 'top-right';
  figure.dataset.flowMode = 'reserved';
  right.prepend(space);
  space.style.height = (top + plane.getBoundingClientRect().height + 5 / .75)+'px';
  const origin = anchor.getBoundingClientRect(), target = space.getBoundingClientRect();
  plane.style.left = (target.left-origin.left+inset)+'px';
  plane.style.top = (target.top-origin.top+top)+'px';
  return true;
}

// A deferred plate is drawn on the next sheet. aria-owns keeps its actual
// tagged block with the original paragraph. Use the same order for source QA.
function chapterInReadingOrder(chapter) {
  const copy = chapter.cloneNode(true);
  for (const slot of copy.querySelectorAll('[data-logical-float]')) {
    const target = copy.querySelector('#' + CSS.escape(slot.dataset.logicalFloat));
    if (!target) throw Error('Missing deferred float ' + slot.dataset.logicalFloat);
    slot.replaceChildren(target);
  }
  return copy;
}

function positionChapterPlates(chapter) {
  for (const plane of chapter.querySelectorAll('.review-span-plane')) {
    const page = plane.closest('.layout-page');
    const corner = plane.firstElementChild.dataset.floatCorner;
    page.style.minHeight = '714pt';
    const paper = page.getBoundingClientRect(), origin = plane.parentElement.getBoundingClientRect();
    const x = corner.endsWith('-right') ? (524 - 251.5) / .75 : 0;
    const y = corner.startsWith('top') ? 5 / .75 : (714 - 5) / .75 - plane.getBoundingClientRect().height;
    plane.style.left = (paper.left + x - origin.left) + 'px';
    plane.style.top = (paper.top + y + Number(plane.dataset.stackInset||0) - origin.top) + 'px';
  }
}

// Paginate using the browser's actual print fonts, image sizes and MathJax SVGs.
// Each column is a single flow in DOM order. A span begins a new row.
function paginateChapter(ch) {
  const pageLimit = 714 * 96 / 72;
  const cleanText = e => e.textContent.replace(/\s+/gu, '');
  const originalText = cleanText(ch);
  const originalIds = [...ch.querySelectorAll('[id]')].map(e => e.id);
  const wrapperSource = new WeakMap();
  const pages = [];
  const placedPlates = [];
  const waiting = [];
  const height = e => e.getBoundingClientRect().height;
  const div = cls => Object.assign(document.createElement('div'), {className: cls});
  const records = [];

  // Several worked parts are a single HTML list item containing prose, a
  // figure or table, and multiple display equations. Preserve the parent LI
  // while letting only its genuinely wide children cross the gutter.
  function divideCompoundItem(item) {
    const block = 'figure,.table-wrap,.equation,.para,p,ul,ol,.note,.example';
    if (![...item.children].some(e => e.matches(block))) return false;
    const originalWide = item.classList.contains('wide');
    const content = [...item.childNodes];
    let run = [];
    const parts = [];
    function finishRun() {
      if (!run.length) return;
      if (run.some(n => n.nodeType === 1 || n.textContent.trim())) {
        const prose = div('para pilot-list-prose');
        prose.style.marginBlock = '0';
        prose.append(...run);
        if (prose.querySelector('[data-pilot-math-span]')) prose.classList.add('wide');
        parts.push(prose);
      }
      run = [];
    }
    for (const node of content) {
      if (node.nodeType === 1 && node.matches(block)) {
        finishRun(); parts.push(node);
      } else run.push(node);
    }
    finishRun();
    item.replaceChildren(...parts);
    const inset = (item.closest('.example,.note') ? 13 : 0) + 22;
    const bodyWidth = 251.5 - inset;
    for (const equation of parts.filter(p => p.matches('.equation') && !p.querySelector('.equation-number'))) {
      const svg = equation.querySelector('mjx-container > svg');
      if (!svg) continue;
      const extra = svg.getBoundingClientRect().width * .75 - bodyWidth;
      if (extra > 0 && extra <= 14) {
        const offset = Math.ceil(extra) + 1;
        equation.style.marginLeft = '-' + offset + 'pt';
        equation.style.width = 'calc(100% + ' + offset + 'pt)';
        equation.classList.remove('wide');
        equation.dataset.listMarginFit = String(offset);
      }
    }
    if (originalWide && !item.querySelector('.wide,[data-pilot-math-span]')) {
      // A preprocessed item may carry the older coarse mark. Retain that mark
      // on the actual oversized expression if its measured SVG requires it.
      const limit = (251.5 - inset) * 96 / 72;
      for (const part of parts) if (!part.hasAttribute('data-list-margin-fit') && [...part.querySelectorAll('mjx-container > svg')].some(s => s.getBoundingClientRect().width > limit))
        part.classList.add('wide');
    }
    item.classList.remove('wide');
    item.dataset.compoundListItem = 'true';
    return true;
  }
  function collect(node, ancestors = [], carriedPage = false, carriedColumn = false) {
    const listWrapper = node.matches('li') && divideCompoundItem(node);
    const pageStart = carriedPage || node.hasAttribute('data-page-start');
    const columnStart = carriedColumn || node.hasAttribute('data-column-start');
    const wide = node.matches('.wide, h1') || (node.parentElement === ch && node.matches('.unit'));
    const wrapper = listWrapper || node.matches('.module, .chapter-review, .section, .example, .note, ol, ul, .glossary, .chapter-key-terms, section');
    const keep = node.matches('.pilot-keep, .check-understanding, .objectives, .media-2');
    const mixed = [...node.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (wrapper && !wide && !keep && !mixed && node.children.length) {
      const descendants = ancestors.concat(node);
      [...node.children].forEach((e, i) => collect(e, descendants, !i && pageStart, !i && columnStart));
    } else {
      const item = node;
      records.push({node:item, ancestors, wide: wide || !!node.querySelector('.wide'), pageStart, columnStart});
    }
  }
  for (const list of ch.querySelectorAll('ol')) {
    let value = list.start || 1;
    for (const li of list.children) if (li.tagName === 'LI') {
      if (li.hasAttribute('value')) value = li.value;
      li.value = value++;
    }
  }
  [...ch.children].forEach(e => collect(e));
  ch.replaceChildren();

  function isHeading(e) {
    if (e.matches('h1,h2,h3,h4,h5,h6')) return true;
    const h = e.matches('.para') && e.querySelector(':scope > :is(h2,h3,h4,h5,h6)');
    return h && cleanText(e) === cleanText(h);
  }
  function leadFor(a, b) {
    if (!a || !b) return false;
    if (isHeading(a)) return true;
    if (b.id === 'm58381--fs-id1165039125104') return false;
    if (!a.matches('.para,p,li') || !b.matches('.equation,.table-wrap,figure,.picture,.wide:has(table)')) return false;
    if (b.matches('figure,.picture')) {
      // Keep the worked solution's direct introduction with its diagnostic graph.
      const link=b.id && a.querySelector('a[href="#'+CSS.escape(b.id)+'"]');
      
      if(link && b.closest('.example') && a.textContent.trim().replace(/[.\s]+$/u,'').endsWith(link.textContent.trim()))
        return true;
      return /(?:below|as follows)\s*[:.]?$/iu.test(a.textContent.trim());
    }
    // An immediately adjacent prose introduction belongs with its display.
    // Long explanations can still divide at a safe sentence earlier in the paragraph.
    return b.matches('.equation') || /[:,;]\s*$/u.test(a.textContent) ||
      /(?:table|equations?|gives|obtain|find|yields?|given by|equal to|as follows)\s*[:.]?$/iu.test(a.textContent.trim());
  }
  const packets = [];
  for (let i = 0; i < records.length;) {
    const group = [records[i++]];
    while (i < records.length && !records[i].pageStart && !records[i].columnStart &&
           leadFor(group.at(-1).node, records[i].node)) group.push(records[i++]);
    packets.push(group);
  }

  let page, row, column, left, right;
  let nextDedicated = null;
  function emptySheet() {
    page = div('layout-page');
    page.dataset.page = String(pages.length + 1);
    ch.append(page);
    pages.push(page);
    row = column = left = right = null;
  }
  function newPage() {
    if (nextDedicated) {
      const plate=nextDedicated;
      nextDedicated=null;
      emptySheet(); startRow();
      mountPlate(plate);
    }
    emptySheet();
  }
  function startRow() {
    row = div('column-row');
    left = div('print-column');
    right = div('print-column');
    row.append(left, right);
    page.append(row);
    column = left;
    const previousSheet=pages[pages.indexOf(page)-1];
    if (previousSheet?.querySelector('figure[data-number="18"]') && !paintedAhead.has(20)) {
      schedulePlate(19,'top-right');
      schedulePlate(20,'bottom-span');
    } else if (previousSheet?.querySelector('figure[data-number="20"]') && !paintedAhead.has(21)) {
      schedulePlate(21,'top-left');
      schedulePlate(22,'bottom-span');
    }
    if (previousSheet?.querySelector('figure[data-number="30"]') && !paintedAhead.has(31)) {
      schedulePlate(31,'top-right');
      schedulePlate(32,'bottom-span');
    }
    if (previousSheet?.querySelector('figure[data-number="32"]') && !paintedAhead.has(33)) {
      schedulePlate(33,'bottom-left');
      schedulePlate(34,'bottom-right');
    }
    if (previousSheet?.querySelector('figure[data-number="38"]') && !paintedAhead.has(39)) schedulePlate(39,'top-left');
    while (waiting.length && waiting[0].from !== page && (!waiting[0].earliest || Number(page.dataset.page)>=waiting[0].earliest)) {
      const next = waiting.shift();
      if (next.plate) mountPlate(next.plate);
      else { append(column, [next.record]); noteGroup([next.record]); }
    }
  }
  function nextColumn() {
    if (column === left && row) column = right;
    else {
      if (row && !isOccupied(row)) row.remove();
      newPage(); startRow();
    }
  }
  function isOccupied(e) { return !!e?.querySelector('[data-pilot-item]'); }

  // Reuse adjacent ancestor wrappers within one column; start a fresh shallow
  // wrapper only when the original module, example, note or list continues.
  function append(target, group) {
    const added = [];
    group.forEach(({node,ancestors}) => {
      let parent = target;
      for (const source of ancestors) {
        let tail = parent.lastElementChild;
        if (!tail || wrapperSource.get(tail) !== source) {
          tail = source.cloneNode(false);
          wrapperSource.set(tail, source);
          parent.append(tail);
          added.push(tail);
        }
        parent = tail;
      }
      node.dataset.pilotItem = '';
      parent.append(node);
      added.push(node);
    });
    return () => added.reverse().forEach(n => n.remove());
  }
  // At a column foot the exterior margin of an example or note separates
  // nothing. Its visible rule, caption clearance and content area still count.
  function fitsPage(pg, commit=false) {
    const h=height(pg);
    if(h<=pageLimit+.25) return true;
    if(h>pageLimit+10) return false;
    const adjusted=[];
    for(const lane of pg.querySelectorAll(".column-row:last-child > .print-column")) {
      for(let e=lane.lastElementChild;e;e=e.lastElementChild) {
        const ordinaryFoot = e.dataset.paragraphModule === 'm58358' && e.matches('.para,p');
        if(!ordinaryFoot && !e.matches(".example,.note,.exercise,.exercise .para,.exercise p")) continue;
        if(parseFloat(getComputedStyle(e).marginBottom)<=0) continue;
        adjusted.push([e,e.style.marginBottom]); e.style.marginBottom="0";
      }
    }
    const inside=height(pg)<=pageLimit+.25;
    if(!inside || !commit) for(const [e,value] of adjusted) e.style.marginBottom=value;
    else for(const [e] of adjusted) e.dataset.discardedFootMargin="";
    return inside;
  }
  const fits = () => fitsPage(page);
  const makePart = (record, node, continuation = false) =>
    ({...record, node, pageStart: false, columnStart: false, continuation});
  function splitAt(record, textNode, offset) {
    const source = record.node;
    const r = document.createRange();
    r.selectNodeContents(source);
    r.setEnd(textNode, offset);
    const a = source.cloneNode(false);
    a.append(r.cloneContents());
    r.selectNodeContents(source);
    r.setStart(textNode, offset);
    const b = source.cloneNode(false);
    b.append(r.cloneContents());
    a.classList.add('pilot-fragment-first');
    b.classList.add('pilot-fragment-rest');
    if (source.matches('li')) b.style.listStyleType = 'none';
    return [makePart(record, a), makePart(record, b, true)];
  }
  function textCuts(e) {
    const result = [];
    const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      if (t.parentElement.closest('.math-source,mjx-container,svg,math,a,figure,table,.equation,.media,h1,h2,h3,h4,h5,h6, [data-no-split]')) continue;
      for (const match of t.data.matchAll(/\S+\s+/gu)) {
        const offset = match.index + match[0].length;
        if (/^[.,;:!?%)\]}]/u.test(t.data.slice(offset)) || /[([{]$/u.test(match[0].trimEnd())) continue;
        result.push({t, offset, sentence: /[.!?]["”')\]]*\s+$/u.test(match[0])});
      }
    }
    return result;
  }
  function fitParagraph(group, target, index, allowed) {
    const record = group[index];
    const e = record.node;
    if (!e.matches('.para,p,li') || e.matches('.pilot-keep') || e.querySelector('ol,ul') || e.closest('table')) return null;
    const leading = group.slice(0,index);
    const trailing = group.slice(index + 1);
    let points = textCuts(e);
    if (points.length < 12) return null;
    // Keep the moving-observer figure reference and its worked reasoning on
    // the sheet with the diagram. The introductory sentences can flow ahead.
    if (e.id === 'm58381--fs-id1165039334783' && page.querySelector('figure[data-number="32"]') && !paintedAhead.has(33)) {
      const ref = e.querySelector('a[href="#m58381--CNX_UPhysics_17_07_Doppler4"]');
      if (!ref) throw Error('Missing moving-observer figure reference');
      points = points.filter(p => p.sentence && (p.t.compareDocumentPosition(ref) & Node.DOCUMENT_POSITION_FOLLOWING));
    }

    const next = trailing[0]?.node;
    if (next?.matches('figure[id]') && (record.ancestors.some(a => a.matches('.example'))) &&
        e.querySelector('a[href="#'+CSS.escape(next.id)+'"]')) {
      // Keep the sentence introducing a worked graph with the graph. Earlier
      // complete sentences can still use the remaining space in the column.
      const ref=e.querySelector('a[href="#'+CSS.escape(next.id)+'"]');
      const keepWithDiagram=Boolean(ref);
      points = points.filter(p => p.sentence && (!keepWithDiagram || (p.t.compareDocumentPosition(ref)&Node.DOCUMENT_POSITION_FOLLOWING)));
      if (!points.length) return null;
    }
    let lo = 0, hi = points.length - 1, best = -1, bestHeight = 0;
    function test(i) {
      const p = points[i];
      const [a,b] = splitAt(record,p.t,p.offset);
      const undo = append(target, [...leading,a]);
      const h = height(a.node);
      const ok = allowed();
      undo();
      return {a,b,ok,h};
    }
    while (lo <= hi) {
      const mid = Math.floor((lo + hi)/2);
      const trial = test(mid);
      if (trial.ok) { best = mid; bestHeight = trial.h; lo = mid + 1; }
      else hi = mid - 1;
    }
    if (best < 0) return null;
    // Leave two readable lines on each side. A heading preceding the break
    // must bring substantive prose with it; one extra line is desirable there.
    const line = 10.5 * 1.28 * 96 / 72;
    const refOnPage = piece => [...piece.querySelectorAll('a[href^="#"]')].some(link=>{
      const id=link.getAttribute("href").slice(1);
      return !!target.closest(".layout-page")?.querySelector("figure#"+CSS.escape(id));
    });
    const frontLines = leading.some(r => isHeading(r.node)) || e.querySelector('h4') ? 3 : 2;
    for (let i = best; i >= 0; i--) {
      const trial = test(i);
      if (trial.h + .5 < frontLines * line) return null;
      const undo = append(target, [trial.b]);
      const restHeight = height(trial.b.node);
      undo();
      if (restHeight + .5 < 2 * line || !cleanText(trial.b.node)) continue;
      // A list item may itself contain several displays. Divide intervening
      // prose only, so the end of a column never points to a missing display.
      const firstInk = [...trial.b.node.childNodes].find(n =>
        n.nodeType === 1 ? cleanText(n) || n.matches('figure,table,img,.media') : n.textContent.trim());
      if (firstInk?.nodeType === 1 && firstInk.matches('.equation,figure,.table-wrap') &&
          /[:,;=]\s*$/u.test(trial.a.node.textContent)) continue;
      // Prefer a nearby sentence boundary without giving up substantial space.
      if (!points[i].sentence) {
        for (let j = i - 1; j >= Math.max(0,i - 16); j--) {
          const cut = points[j];
          const plateAhead = target.closest('.column-row')?.nextElementSibling?.matches('.full-band');
          const clause = plateAhead && /;\s*$/u.test(cut.t.data.slice(0,cut.offset));
          if (!cut.sentence && !clause) continue;
          const earlier = test(j);
          if (refOnPage(trial.a.node) && !refOnPage(earlier.a.node)) break;
          // A floated setup diagram can sit between the two halves of a
          // strategy paragraph. Prefer to finish its short first sentence.
          const exampleWithArt = e.querySelector('h4') && !leading.length && target.querySelector('.example figure');
          const allowance = exampleWithArt ? 2 * line : line;
          if (bestHeight - earlier.h <= allowance + .5 && earlier.h + .5 >= frontLines * line)
            return [[...leading,earlier.a], [earlier.b,...trailing]];
          break;
        }
      }
      return [[...leading,trial.a], [trial.b,...trailing]];
    }
    return null;
  }
  // A multipart text question can break between complete questions. For an
  // illustrated question, only an opening setup can move to the other column
  // on the same page; keep its positional reference, question and art together.
  function splitExercise(group,target,allowed) {
    const record=group.at(-1), exercise=record.node;
    if (!exercise.matches('.exercise') || record.continuation) return null;
    const prompt=exercise.querySelector(':scope > .exercise-body > .problem > .para');
    if (!prompt || prompt.querySelector('figure,table,ul,ol')) return null;
    const illustrated=!!exercise.querySelector('img');
    if (illustrated && target!==left) return null;
    const cuts=textCuts(prompt).filter(c=>c.sentence);
    for (const cut of cuts.reverse()) {
      const [first,rest]=splitAt(record,cut.t,cut.offset);
      const front=first.node.querySelector('.problem').textContent.trim();
      const back=rest.node.querySelector('.problem').textContent.trim();
      if (illustrated) {
        const reference=/\b(below|above|shown|figure|diagram|illustrat\w*)\b/iu;
        if (reference.test(front) || !reference.test(back)) continue;
      } else {
        const nextPart=/[.?!]$/u.test(front) && /^\([b-z]\)\s/iu.test(back);
        const setupAndQuestion=target===left && /[.!?]$/u.test(front) &&
          /^(?:what|how|calculate|find|determine|is|would|show|estimate|compare|explain|does|at what|why|can|if)\b/iu.test(back);
        // The open-pipe experiment ends with the complete part (a). Part (b)
        // introduces a new apparatus condition in its own sentence.
        const changedExperiment=exercise.dataset.number==='146' && front.includes('(a)') &&
          /frequencies and wavelengths\?$/iu.test(front) && back.startsWith('Next ') && back.includes('(b)');
        if(!nextPart && !setupAndQuestion && !changedExperiment) continue;
      }
      const lines=10.5*1.28*96/72;
      const head=[...group.slice(0,-1),first], undo=append(target,head);
      const frontHeight=height(first.node.querySelector('.problem > .para'));
      const inside=allowed();
      undo();
      if (!inside || frontHeight<3*lines-1) continue;
      const undoRest=append(target,[rest]);
      const restHeight=height(rest.node.querySelector('.problem > .para'));
      undoRest();
      if(restHeight<2*lines-1) continue;
      rest.node.dataset.exerciseContinuation=exercise.dataset.number;
      return [head,[rest]];
    }
    return null;
  }
  function splitTable(group,target,allowed) {
    // The chapter-level equation reference can span pages at complete rows.
    // The two columns are fixed at half the text measure in every segment.
    const index=group.findIndex(record=>record.node.matches('.instructor-key-table'));
    if(index<0)return null;
    const record=group[index], base=record.node;
    const rows=[...base.querySelector('table').rows];
    if(rows.length<5)return null;
    function part(start,end) {
      const block=base.cloneNode(true);
      const table=block.querySelector('table');
      for(const [i,row] of [...table.rows].entries())if(i<start||i>=end)row.remove();
      if(start) {
        block.querySelector('h2,h3')?.remove();
        block.removeAttribute('id');
        block.querySelector('.table-wrap').removeAttribute('id');
        table.setAttribute('aria-label','Key Equations, continued');
        table.removeAttribute('aria-labelledby');
        const caption=table.createCaption();
        caption.dataset.printRepeat='true';
        caption.setAttribute('aria-hidden','true');
        caption.textContent='Key Equations (continued)';
      }
      return makePart(record,block,start>0);
    }
    // Keep at least two data rows on each page.
    for(let count=rows.length-2;count>=2;count--) {
      const left=[...group.slice(0,index),part(0,count)];
      const undo=append(target,left);const ok=allowed();undo();
      if(ok)return [left,[part(count,rows.length),...group.slice(index+1)]];
    }
    return null;
  }
  // Test the existing row against a smaller column height when a following
  // span is too tall. Left fills to the available height before right starts.
  const rowGroups = new WeakMap();
  const lastWideRecord = new WeakMap();
  function noteGroup(group) {
    if (!rowGroups.has(row)) rowGroups.set(row, []);
    rowGroups.get(row).push(group);
  }
  function rowAtHeight(original, limit, trialOnly = false, leftPadding = 0, leftCeiling = 0, rightPadding = 0, rightCeiling = 0) {
    if (limit < 16) return null;
    const oldGroups = rowGroups.get(original) || [];
    if (!oldGroups.length) return false;
    const trial = div('column-row');
    const slots = [div('print-column'), div('print-column')];
    if(leftPadding)slots[0].style.paddingBottom=leftPadding+"px";
    if(leftCeiling)slots[0].style.paddingTop=leftCeiling+"px";
    if(rightPadding)slots[1].style.paddingBottom=rightPadding+"px";
    if(rightCeiling)slots[1].style.paddingTop=rightCeiling+"px";
    trial.append(...slots);
    original.replaceWith(trial);
    const withinRow = () => height(trial) <= limit + .15;
    let which = 0;
    const queue = oldGroups.map(g => g.map(r => makePart(r,r.node.cloneNode(true))));
    let success = true;
    while (queue.length) {
      const g = queue.shift();
      const target = slots[which];
      const undo = append(target,g);
      if (withinRow()) continue;
      undo();
      if (which === 1) { success = false; break; }
      let pair = null;
      for (let i = g.length-1; i >= 0 && !pair; i--) pair = fitParagraph(g,target,i,withinRow);
      if (pair) { append(target,pair[0]); queue.unshift(pair[1]); }
      else queue.unshift(g);
      which++;
    }
    if (!success || trialOnly) trial.replaceWith(original);
    if (success && !trialOnly) rowGroups.set(trial,oldGroups);
    return success ? trial : null;
  }
  function fitAbove(span, trialOnly = false) {
    if (!row || !isOccupied(row) || height(span) > pageLimit) return false;
    return !!rowAtHeight(row, height(row) - (height(page)-pageLimit), trialOnly);
  }
  function fitAroundSpans(earlierOnly = false) {
    const rows = [...page.children].filter(e => e.matches('.column-row') && rowGroups.has(e) && (!earlierOnly || e !== row));
    if (rows.length < (earlierOnly ? 1 : 2)) return false;
    const slack = rows.reduce((sum,e) => sum+Math.abs(height(e.firstElementChild)-height(e.lastElementChild))/2,0);
    if (slack + 6 < height(page)-pageLimit) return false;
    const changed = [];
    for (const original of rows.reverse()) {
      const h = height(original), gap = height(page)-pageLimit;
      const difference = Math.abs(height(original.firstElementChild)-height(original.lastElementChild));
      if (difference < 16) continue;
      const desired = Math.max(0,h-gap-1);
      let candidate = rowAtHeight(original,desired);
      if (!candidate) {
        let low = Math.max(desired,h-difference/2-6), high = h;
        while (high-low > 2) {
          const mid = (high+low)/2;
          if (rowAtHeight(original,mid,true)) high = mid;
          else low = mid;
        }
        if (h-high > 4) candidate = rowAtHeight(original,high);
      }
      if (!candidate) continue;
      changed.push([original,candidate]);
      if (fits()) return true;
    }
    for (const [original,trial] of changed) trial.replaceWith(original);
    return false;
  }
  function addNarrow(group) {
    if (!row) startRow();
    const requested = group.length===1 && group[0].node;
    if(requested && requested.matches('figure[data-facing-worked]') && column===left && !right.children.length && !row.previousElementSibling){
      const undoFloat=append(left,group);
      if(reserveFacingWorkedFigure(requested,left,right)){noteGroup(group);return;}
      undoFloat();
    }
    const undo = append(column,group);
    // When the second column below a broad plate runs out, the preceding
    // two-column row may still have room. Move only as much as this unit needs.
    if (fits() || (column === right && page.querySelector(':scope > .full-band') && fitAroundSpans(true))) {
      noteGroup(group); return;
    }
    undo();
    // Screen the actual left tail. Only reviewed setup diagrams may move to
    // the top of an empty facing column, with room preserved for their captions.
    const figure = group.length === 1 && group[0].node;
    if (figure && figure.matches('figure[data-facing-worked]') &&
        column === left && !right.children.length && !row.previousElementSibling &&
        714-height(left)*.75 >= 4*10.5*1.28) {
      const remove = append(left,group);
      if (reserveFacingWorkedFigure(figure,left,right)) {
        if (!fits()) throw Error('Facing-column figure outside page: '+figure.id);
        noteGroup(group); return;
      }
      remove();
    }
    let pair = null;
    for (let i = group.length - 1; i >= 0 && !pair; i--) pair = fitParagraph(group,column,i,fits);
    if (!pair && column === left && group.at(-1).node.matches('.objectives')) {
      // Keep the section heading, introduction and several complete objectives
      // together. The remaining bullets continue at the top of the facing column.
      const record = group.at(-1);
      const list = record.node.querySelector(':scope > ul');
      const count = list?.children.length || 0;
      for (let cut = count - 1; cut >= 2 && !pair; cut--) {
        const first = record.node.cloneNode(true), rest = record.node.cloneNode(false);
        const restList = list.cloneNode(false);
        restList.removeAttribute('id');
        for (const li of [...first.querySelector(':scope > ul').children].slice(cut)) restList.append(li);
        rest.append(restList);
        const firstPart = [...group.slice(0,-1),makePart(record,first)];
        const undo = append(column,firstPart), inside = fits();
        undo();
        if (inside) pair = [firstPart,[makePart(record,rest,true)]];
      }
    }
    if (!pair) pair = splitExercise(group,column,fits) || splitTable(group,column,fits);
    if (pair) {
      append(column,pair[0]); noteGroup(pair[0]);
      nextColumn(); addNarrow(pair[1]); return;
    }
    if (!isOccupied(column) && page.children.length === 1 && column === left) {
      // A genuinely overheight intact block gets the full printable measure.
      row.remove(); row = column = left = right = null;
      addWide(group); return;
    }
    nextColumn(); addNarrow(group);
  }
  function addWide(group) {
    const previousBand = page.lastElementChild;
    const previous = lastWideRecord.get(previousBand);
    if (previous && group[0].ancestors.some(a => previous.ancestors.includes(a) && a.matches('ol,ul,.example')) &&
        !group.some(r => r.node.matches('figure,.table-wrap') || r.node.querySelector('figure,table'))) {
      // Consecutive broad equations in one worked solution share the actual
      // example rule and list margins. Reopening an OL for each line produces
      // spurious vertical gaps and can push the following diagram off the page.
      const undo = append(previousBand,group);
      if (fits()) { lastWideRecord.set(previousBand,group.at(-1)); return; }
      undo();
    }
    const band = div('full-band');
    const occupied = isOccupied(page);
    page.append(band);
    const undo = append(band,group);
    if (fits() || fitAbove(band) || fitAroundSpans()) {
      lastWideRecord.set(band,group.at(-1));
      row = column = left = right = null; return;
    }
    undo();
    const pair = splitTable(group,band,() => fits() || fitAbove(band,true));
    if (pair) {
      append(band,pair[0]);
      if (!fits() && !fitAbove(band)) throw Error('Unstable split-table geometry');
      newPage(); addWide(pair[1]); return;
    }
    band.remove();
    // If the wide chart just misses, following prose can finish this page.
    // The chart opens the next page and retains its original tag and link.
    const chart=group.at(-1).node;
    if (occupied && row && column && group.length===1 && !waiting.length &&
        chart.matches('figure') && ['4','26','32'].includes(chart.dataset.number)) {
      deferFloat(group[0],preparePlate(group[0],524,'top-span'));
      return;
    }
    if (occupied) { newPage(); addWide(group); return; }
    throw Error('Overheight full-width block: ' + group.map(r => r.node.id || r.node.textContent.trim().slice(0,80)).join(' / '));
  }

  function preparePlate(record, width, corner) {
    const anchor=div('review-span-anchor'), plane=div('review-span-plane'), block=record.node;
    anchor.append(plane);plane.append(block);plane.style.width=width+'pt';
    block.style.setProperty('width','100%','important');
    block.style.setProperty('float',corner.endsWith('-right') ? 'right' : 'left','important');
    block.style.setProperty('margin','0','important');
    block.dataset.floatCorner=corner;block.dataset.flowMode='reserved';
    page.append(anchor);
    const inkHeight=height(plane);
    anchor.remove();
    return {record:makePart(record,anchor), block, plane, anchor, inkHeight, corner};
  }

  // Keep the original table/figure tag at its source boundary. The reserved
  // height limits the normal left-first flow above or below the physical plate.
  function retainReadingPosition(record, block) {
    const logical = div('logical-float-origin');
    logical.dataset.logicalFloat = block.id;
    logical.setAttribute('role', 'group');
    logical.setAttribute('aria-owns', block.id);
    if (block.matches('.table-wrap')) block.setAttribute('role', 'group');
    const location = makePart(record, logical);
    append(column, [location]); noteGroup([location]);
  }
  function deferFloat(record, plate = null) {
    retainReadingPosition(record, plate ? plate.block : record.node);
    waiting.push({from: page, plate, record});
  }

  function mountPlate(plate) {
    const {corner} = plate;
    const clearance = plate.block.dataset.number === '32' && corner === 'bottom-span' ? 5 : 10;
    const reserve = plate.inkHeight + clearance / .75;
    const atTop = corner.startsWith('top');
    if (corner.endsWith('span')) {
      const slot = div('review-band-slot');
      slot.setAttribute('aria-hidden', 'true'); slot.style.height = reserve + 'px';
      if (atTop) row.before(slot); else row.after(slot);
    } else {
      const lane = corner.endsWith('right') ? right : left;
      const stacked = atTop ? parseFloat(lane.style.paddingTop) || 0 : 0;
      if (stacked) plate.plane.dataset.stackInset = String(stacked);
      lane.style[atTop ? 'paddingTop' : 'paddingBottom'] = (stacked + reserve) + 'px';
    }
    append(column, [plate.record]); noteGroup([plate.record]);
    placedPlates.push({...plate, page});
    if (!fits()) throw Error('Insufficient room for ' + plate.block.id);
  }

  function reserveAtCorner(group, corner, ahead = false) {
    if (group.length > 1) addNarrow(group.slice(0, -1));
    if (!row) startRow();
    const spanning = corner.endsWith('span');
    const atTop = corner.startsWith('top');
    const toRight = corner.endsWith('right');
    const plate = preparePlate(group.at(-1), spanning ? 524 : 251.5, corner);
    const reserve = plate.inkHeight + 10 / .75;
    const occupied = placedPlates.filter(item => item.page === page);
    const sameCorner = occupied.some(item => item.corner === corner ||
        (item.corner.startsWith('top') === atTop && (spanning || item.corner.endsWith('span'))));
    const hasSectionHeading = row.querySelector('.objectives') !== null;
    const canDefer = false;
    if ((spanning && atTop && hasSectionHeading) || sameCorner) {
      if (ahead) return false;
      if (canDefer) { deferFloat(group.at(-1), plate); return; }
      newPage(); startRow();
    } else if (isOccupied(row)) {
      // Try the existing lanes, then repack the same groups within the
      // remaining height while preserving any earlier float reservations.
      const lane = toRight ? right : left;
      const property = atTop ? 'paddingTop' : 'paddingBottom';
      const old = lane.style[property];
      let fitsHere;
      if (spanning) {
        fitsHere = height(page) + reserve <= pageLimit + .15;
      } else {
        lane.style[property] = reserve + 'px';
        fitsHere = fits();
        lane.style[property] = old;
      }
      if (!fitsHere) {
        const outsideRow = Math.max(0, height(page) - height(row));
        const padding = (lane, property) => parseFloat(lane.style[property]) || 0;
        const filled = rowAtHeight(row, pageLimit - outsideRow - (spanning ? reserve : 0), false,
          padding(left,'paddingBottom') + (!spanning && !toRight && !atTop ? reserve : 0),
          padding(left,'paddingTop') + (!spanning && !toRight && atTop ? reserve : 0),
          padding(right,'paddingBottom') + (!spanning && toRight && !atTop ? reserve : 0),
          padding(right,'paddingTop') + (!spanning && toRight && atTop ? reserve : 0));
        if (filled) {
          row = filled; [left, right] = row.children; column = isOccupied(right) ? right : left;
        } else {
          if (ahead) return false;
          if (canDefer) { deferFloat(group.at(-1), plate); return; }
          newPage(); startRow();
        }
      }
    }
    mountPlate(plate);
    return true;
  }

  // Mount the plates for a section opener together, before body text consumes
  // either reservation. Their accessible source anchors are inserted in order.
  const earlyLayouts = {
    m58375: [[2,'top-right'],[3,'bottom-span']],
    m58377: [[12,'top-right'],[13,'bottom-right']],
    m58378: [[16,'top-right']],
    m58379: [[24,'top-right'],[25,'top-right']],
    m58380: [[29,'bottom-span']],
    m58381: [[30,'bottom-span']],
    m58382: [[35,'bottom-span']]
  };
  const requestedCorners = {
    7:'top-left',8:'top-right',9:'bottom-right',11:'top-right',14:'top-span',15:'top-span',
    20:'bottom-span',21:'top-left',22:'bottom-span',23:'top-span',27:'top-left',28:'top-right',
    32:'bottom-span',36:'top-span'
  };
  const chapterFigures = new Map(records.filter(({node})=>node.matches('figure[data-number]')).map(r=>[Number(r.node.dataset.number),r]));
  const paintedAhead = new Set();
  function schedulePlate(number,corner) {
    const source=chapterFigures.get(number);
    const plate=preparePlate(source,corner.endsWith('span')?524:251.5,corner);
    plate.record.ancestors=[];
    mountPlate(plate);
    paintedAhead.add(number);
  }
  newPage();
  for(const packet of packets) {
    const block=packet.at(-1).node;
    // Backfill with the figure's interference discussion, then turn the sheet
    // before the next worked example. Its strategy reads continuously.
    if(nextDedicated && packet[0].node.id==='m58378--fs-id1165039297484') newPage();
    if(packet[0].pageStart && isOccupied(page)) newPage();
    if(packet[0].columnStart && isOccupied(column)) nextColumn();
    const section=packet[0].ancestors.find(a=>a.matches('.module'))?.id;
    if (packet[0].pageStart && earlyLayouts[section]) {
      if (!row) startRow();
      for (const [n,corner] of earlyLayouts[section]) schedulePlate(n,corner);
    }
    // The first Interactive belongs to Sound Waves, following the glass figure.
    // Reserve a full-column slot underneath that figure, leaving the left lane
    // available for the speaker discussion and its reference to Figure 17.3.
    if (block.id==='m58375--fs-id1165039069281') {
      if (packet.length>1) addNarrow(packet.slice(0,-1));
      if (!row) startRow();
      const record=packet.at(-1);
      const prior=placedPlates.find(p=>p.page===page && p.block.dataset.number==='2');
      if (!prior) throw Error('Wine glass figure missing at Interactive');
      const plate=preparePlate(record,251.5,'top-right');
      plate.block.setAttribute('role','group');
      const preceding=prior.inkHeight+10/.75;
      plate.plane.dataset.stackInset=String(preceding);
      right.style.paddingTop=(preceding+plate.inkHeight+10/.75)+'px';
      append(column,[plate.record]); noteGroup([plate.record]);
      placedPlates.push({...plate,page});
      if (!fits()) throw Error('Interactive reservation exceeds page');
      continue;
    }
    if (block.matches('.exercise[data-number="55"], .exercise[data-number="131"]')) {
      if (!row) startRow();
      const record=records.find(r=>r.node.dataset.problemFigure===block.dataset.number);
      const plate=preparePlate(record,251.5,'top-right');
      plate.record.ancestors=[];
      mountPlate(plate);
    }
    if (block.hasAttribute('data-problem-figure')) {
      if (packet.length>1) addNarrow(packet.slice(0,-1));
      retainReadingPosition(packet.at(-1),block);
      continue;
    }
    const number=block.matches('figure')? Number(block.dataset.number):null;
    if (paintedAhead.has(number)) {
      if(packet.length>1)addNarrow(packet.slice(0,-1));
      if(!row)startRow();
      retainReadingPosition(packet.at(-1),block);
      continue;
    }
    if (number===17) {
      if(packet.length>1)addNarrow(packet.slice(0,-1));
      if(!row)startRow();
      const source=packet.at(-1);
      nextDedicated=preparePlate(source,524,'top-span');
      nextDedicated.record.ancestors=[];
      retainReadingPosition(source,block);
      continue;
    }
    // Reserve a complete group on the following sheet. Text continues
    // through the current column while each figure retains its source anchor.
    const groupForNext = number===36 ? [[36,'top-span'],[37,'bottom-left'],[38,'bottom-right']] :
      number===21 && page.querySelector('figure[data-number="20"]') ? [[21,'top-left'],[22,'bottom-span']] :
      number===23 && page.querySelector('figure[data-number="22"]') ? [[23,'top-span']] : null;
    if (number===39 && !paintedAhead.has(39)) {
      if(packet.length>1)addNarrow(packet.slice(0,-1));
      if(!row)startRow();
      deferFloat(packet.at(-1),preparePlate(packet.at(-1),251.5,'top-left'));
      paintedAhead.add(39);
      continue;
    }
    if (groupForNext) {
      if(packet.length>1)addNarrow(packet.slice(0,-1));
      if(!row)startRow();
      for(const [n,corner] of groupForNext) {
        const plate=preparePlate(chapterFigures.get(n),corner.endsWith('span')?524:251.5,corner);
        plate.record.ancestors=[];
        waiting.push({from:page,plate});paintedAhead.add(n);
      }
      retainReadingPosition(packet.at(-1),block);
      continue;
    }
    if (row && column && ((number===14 && isOccupied(row)) ||
        (number===15 && isOccupied(row)))) {
      if(packet.length>1)addNarrow(packet.slice(0,-1));
      deferFloat(packet.at(-1),preparePlate(packet.at(-1),524,'top-span'));
      continue;
    }
    if (requestedCorners[number]) {
      reserveAtCorner(packet,requestedCorners[number]);
      continue;
    }
    // Keep each narrow body table at its reading position while the prose fills the available lane.
    const tableCorners = {'m58376--fs-id1165038173568':'top-right', 'm58377--fs-id1165038154659':'top-right', 'm58377--fs-id1165036752747':'top-left', 'm58381--fs-id1165039331591':'bottom-span'};
    if (block.id==='m58377--fs-id1165038154659' && row && column && page.querySelector('figure[data-number="14"]')) {
      if(packet.length>1)addNarrow(packet.slice(0,-1));
      deferFloat(packet.at(-1),preparePlate(packet.at(-1),251.5,'top-right'));
      continue;
    }
    if (block.id==='m58377--fs-id1165036752747' && waiting.some(w=>w.plate?.block.id==='m58377--fs-id1165038154659')) {
      if(packet.length>1)addNarrow(packet.slice(0,-1));
      deferFloat(packet.at(-1),preparePlate(packet.at(-1),251.5,'top-left'));
      waiting.at(-1).earliest=Number(page.dataset.page)+2;
      continue;
    }
    if (block.id === 'm58377--fs-id1165036752747' && page.querySelector('#m58377--fs-id1165038154659')) {
      if (packet.length > 1) addNarrow(packet.slice(0,-1));
      deferFloat(packet.at(-1),preparePlate(packet.at(-1),251.5,'top-left'));
      continue;
    }
    if (tableCorners[block.id]) {
      reserveAtCorner(packet,tableCorners[block.id]);
      continue;
    }
    if (block.matches('figure[data-number="29"],figure[data-number="33"],figure[data-number="34"]')) {
      reserveAtCorner(packet, 'top-right');
      continue;
    }
    if(packet.some(r=>r.wide)) addWide(packet);
    else addNarrow(packet);
  }
  // After fitting the full-width intensity display, the following narrow row
  // can inherit the shorter height tested before the earlier row was packed.
  // Refill its left lane using the height actually available on that page.
  const intensityRow=ch.querySelector('#m58377--fs-id1165038396092')?.closest('.column-row');
  if (intensityRow && intensityRow===intensityRow.parentElement.lastElementChild &&
      !intensityRow.querySelector('figure,table,.review-span-plane,.worked-float-anchor') &&
      height(intensityRow.lastElementChild)>height(intensityRow.firstElementChild)+72) {
    const room=pageLimit-(height(intensityRow.parentElement)-height(intensityRow));
    rowAtHeight(intensityRow,room);
  }
  for (const pg of pages) {
    if (!isOccupied(pg)) throw Error('Empty layout page '+pg.dataset.page);
    if (!fitsPage(pg,true)) throw Error('Overheight page '+pg.dataset.page);
  }
  // Repacking around a span can make a formerly rejected left lane available.
  // A row containing only a right lane reads from the available left lane.
  for (const strip of ch.querySelectorAll('.column-row')) {
    const [first, second] = strip.children;
    if (!isOccupied(first) && isOccupied(second)) strip.prepend(second);
  }
  if (ch.querySelectorAll('.review-span-plane').length !== placedPlates.length)
    throw Error('A page reservation was lost during repagination');
  positionChapterPlates(ch);
  const seen = new Set();
  const numbered = new Set();
  for (const item of ch.querySelectorAll('li[data-compound-list-item]')) {
    const source = wrapperSource.get(item);
    if (numbered.has(source)) item.style.listStyleType = 'none';
    numbered.add(source);
  }
  for (const el of ch.querySelectorAll('[id]')) {
    if (seen.has(el.id)) {
      if (wrapperSource.has(el)) el.classList.add('pilot-continuation');
      el.removeAttribute('id');
    } else seen.add(el.id);
  }
  const missing = originalIds.filter(id => !seen.has(id));
  if (missing.length) throw Error('Paginator lost IDs: ' + missing.slice(0,12).join(', '));
  // Header repetitions occur only on split tables and have an explicit marker.
  if (waiting.length) throw Error("Unplaced deferred object");
  let taggedCopy = chapterInReadingOrder(ch);
  if (ch.querySelector('[data-print-repeat]')) {

    taggedCopy.querySelectorAll('[data-print-repeat]').forEach(e => e.remove());
  }
  if (cleanText(taggedCopy) !== originalText) {
    const actual = cleanText(taggedCopy);
    let i = 0;
    while (i < Math.min(actual.length,originalText.length) && actual[i] === originalText[i]) i++;
    throw Error('Paginator reading order mismatch at ' + i + '; wanted ' + originalText.slice(i-30,i+70) + '; got ' + actual.slice(i-30,i+70));
  }
  const recordsByPage = pages.map(p => ({
    page:Number(p.dataset.page), heightPt:Math.round(height(p)*.75),
    rows:[...p.children].map(row => {
      if (row.classList.contains('full-band')) return {spanPt:Math.round(height(row)*.75)};
      return {columnPt:[...row.children].map(col => Math.round(height(col)*.75))};
    })
  }));
  window.coaPageMetrics = recordsByPage;
  return recordsByPage.map(r => r.heightPt);
}
