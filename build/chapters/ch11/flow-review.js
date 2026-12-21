// Screen the rendered block geometry. A flag initiates a reading-path review.
const flowLeadingPt = 10.5 * 1.28;
const flowScreenPt = 8 * flowLeadingPt;
const reviewedWorkedFloats = new Set([11, 18]);

function reserveWorkedFigure({row, left, right, figure, leftTail, pageNumber}) {
  const ref = left.querySelector('a[href="#' + CSS.escape(figure.id) + '"]');
  const example = figure.closest('.example');
  if (!example || !ref || !example.contains(ref) || !right.matches(':empty')) return false;
  const anchor = document.createElement('div'), plane = document.createElement('div');
  const space = document.createElement('div');
  anchor.className = 'worked-float-anchor';
  plane.className = 'worked-float-plane';
  space.className = 'worked-float-space';
  space.setAttribute('aria-hidden', 'true');
  space.dataset.reservesId = figure.id;
  figure.before(anchor);
  anchor.append(plane);
  plane.append(figure);
  figure.dataset.floatCorner = 'top-right';
  right.prepend(space);
  space.style.height = (plane.getBoundingClientRect().height + flowLeadingPt * 0.5 / .75) + 'px';
  row.dataset.workedFloat = figure.id;
  row.dataset.leftTailBefore = leftTail.toFixed(2);
  positionWorkedFloats(row);
  if (Math.abs(space.getBoundingClientRect().width * .75 - 251.5) > .1)
    throw Error('Worked figure reservation width on page ' + pageNumber);
  return true;
}

function positionWorkedFloats(root) {
  for (const a of root.querySelectorAll('.worked-float-anchor')) {
    const f = a.querySelector('figure'), plane = a.firstElementChild;
    const space = a.closest('.column-row').querySelector('[data-reserves-id="' + CSS.escape(f.id) + '"]');
    const origin = a.getBoundingClientRect(), target = space.getBoundingClientRect();
    plane.style.left = (target.left - origin.left) + 'px';
    plane.style.top = (target.top - origin.top) + 'px';
  }
}

function physicalLane(element) {
  const plane=element.closest('.instructor-art-plane');
  if(plane){
    const pg=plane.closest('.layout-page'),f=plane.querySelector('figure');
    if(f.dataset.floatCorner.endsWith('span'))return pg;
    const lane=f.dataset.floatCorner.endsWith('right')?'.print-column:last-child':'.print-column:first-child';
    return pg.querySelector('.column-row > '+lane);
  }
  const anchor = element.closest('.worked-float-anchor');
  if (!anchor) return element.closest('.print-column,.full-band');
  const row = anchor.closest('.column-row'), figure = anchor.querySelector('figure');
  return row.querySelector('[data-reserves-id="' + CSS.escape(figure.id) + '"]').parentElement;
}

function scanColumnTails(ch) {
  const candidates = [], shortEndings = [];
  const unit = el => {
    const txt = el?.textContent.replace(/\s+/gu,' ').trim() || '';
    const fig = el?.matches('figure') ? el : el?.querySelector('figure');
    return el ? {id: el.id || el.closest('[id]')?.id || '', text:txt.slice(0,130),
      figure: fig ? Number(fig.dataset.number) : null, kind: el.className || el.localName} : null;
  };
  const pages = [...ch.querySelectorAll('.layout-page')];
  function ink(e) {
    return Math.max(0,e.getBoundingClientRect().height * .75);
  }
  function eligibleItems(e) {
    return [...e.querySelectorAll('[data-pilot-item]')].filter(x => !x.closest('.worked-float-anchor'));
  }
  for (const [i,p] of pages.entries()) {
    const next = pages[i+1], nextFirst = next?.querySelector('[data-pilot-item]');
    const boundary = !next || !!next.querySelector('[data-page-start]') || !!nextFirst?.closest('[data-page-start]');
    const bands = [...p.children].filter(e=>e.matches('.column-row,.full-band'));
    const base = p.getBoundingClientRect().top;
    const carried = p.querySelector('.pilot-fragment-rest');
    if (boundary && carried && ink(p)<=5*flowLeadingPt &&
        !p.querySelector('h1,h2,h3,h4,figure,table,.equation,img')) {
      shortEndings.push({page:i+1,occupiedPt:inchRound(ink(p)),continuation:unit(carried)});
    }
    // Use physical occupied rectangles, including remote float reservations.
    // A wide band occupies both lanes. Ignore the duplicate assistive math layer.
    const pg=p.getBoundingClientRect(), intervals=[[],[]];
    function measure(rect) {
      if(!rect.width||!rect.height)return;
      const l=(rect.left-pg.left)*.75,r=(rect.right-pg.left)*.75;
      const a=Math.max(0,(rect.top-base)*.75),b=Math.min(714,(rect.bottom-base)*.75);
      if(b<=a)return;
      [[0,251.5],[272.5,524]].forEach(([x,y],k)=>{if(Math.min(r,y)-Math.max(l,x)>1)intervals[k].push([a,b]);});
    }
    for(const elm of p.querySelectorAll('figure,table,img,mjx-container > svg,.media-2,.objectives'))measure(elm.getBoundingClientRect());
    const walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);
    for(let t=walker.nextNode();t;t=walker.nextNode()){
      if(!t.textContent.trim()||t.parentElement.closest('math,svg,mjx-container,figure,table,.media-2,.objectives,[aria-hidden=true]'))continue;
      const range=document.createRange();range.setStart(t,t.data.search(/\S/u));range.setEnd(t,t.data.trimEnd().length);
      for(const rect of range.getClientRects())measure(rect);
    }
    const hardEnd=!next || !!chr11.sections.find(id=>next.querySelector('#'+id)) ||
      !!next.querySelector('#chapter-11-review,h2[data-page-start]');
    for(const [k,measurements] of intervals.entries()) {
      let cursor=0;
      for(const [a,b] of [...measurements.sort((v,w)=>v[0]-w[0]),[714,714]]){
        if(a-cursor>=flowScreenPt-.05)candidates.push({page:i+1,side:k?'right':'left',
          fromPt:inchRound(cursor),toPt:inchRound(a),gapPt:inchRound(a-cursor),
          stop:a<713.9?'internal':hardEnd?'hard end':'following material'});
        cursor=Math.max(cursor,b);
      }
    }
  }
  const bands = pages.map(p => [...p.querySelectorAll(':scope > .column-row,:scope > .full-band')].map(b => {
    const cols = b.matches('.column-row') ? [...b.children] : [b];
    return cols.map(c => eligibleItems(c).map(e => ({
      ...unit(e), y:inchRound((e.getBoundingClientRect().top-p.getBoundingClientRect().top)*.75),
      height:inchRound(ink(e)), end:e.textContent.trim().slice(-65)
    })));
  }));
  return {bands,shortEndings,leadingPt:inchRound(flowLeadingPt),thresholdPt:inchRound(flowScreenPt),candidates};
}
// Check the callout's physical destination separately from its source-order anchor.
function workedFloatChecks(ch) {
  return [...ch.querySelectorAll('.worked-float-anchor')].map(a => {
    const f=a.querySelector('figure'), row=a.closest('.column-row'), page=a.closest('.layout-page');
    const left=row.firstElementChild, right=row.lastElementChild, ref=left.querySelector('a[href="#'+CSS.escape(f.id)+'"]');
    const strategy=a.nextElementSibling, firstRight=right.querySelector('[data-pilot-item]');
    const body=firstRight?.getBoundingClientRect(), box=f.getBoundingClientRect(), top=right.getBoundingClientRect().top;
    if (!ref || !strategy || !firstRight || ref.closest('.example')!==a.closest('.example') ||
        !(ref.compareDocumentPosition(f)&Node.DOCUMENT_POSITION_FOLLOWING) ||
        !(f.compareDocumentPosition(strategy)&Node.DOCUMENT_POSITION_FOLLOWING) ||
        !left.contains(strategy) || strategy.querySelector('h4')?.textContent.trim()!=='Strategy' ||
        Math.abs(box.left-right.getBoundingClientRect().left)>.5 || Math.abs(box.top-top)>.5 || body.top<box.bottom-1)
      throw Error('Worked figure reference, source order or physical continuation mismatch: '+f.id);
    return {figure:Number(f.dataset.number),page:Number(page.dataset.page),initialTailPt:Number(row.dataset.leftTailBefore),
      widthPt:inchRound(box.width*.75),figureHeightPt:inchRound(box.height*.75),
      leftTailPt:inchRound(714-(left.getBoundingClientRect().bottom-page.getBoundingClientRect().top)*.75),
      rightClearancePt:inchRound((body.top-box.bottom)*.75),order:'prompt, figure and caption, strategy, solution'};
  });
}
