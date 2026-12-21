// Allocate the full rectangle before the paginator chooses a column break.
// An absolute plane carries the original figure at its place in tagged order.
function prepareInstructorFloats(ch) {
  const topFigure=ch.querySelector('figure[data-number="21"]');
  const intro=topFigure.previousElementSibling, tail=intro.cloneNode(false);
  tail.id='spinning-top-explanation-continuation';
  tail.removeAttribute('data-reserved-first-ref');
  tail.dataset.columnStart='true';
  topFigure.after(tail);
  // The float already reserves its own clearance. There is no next body
  // paragraph here that would need the ordinary paragraph-bottom margin.
  intro.style.marginBottom='0';
  intro.setAttribute('role','paragraph');
  intro.setAttribute('aria-owns',tail.id);

  // Measure a legal clause ending in the actual reserved column. A single
  // logical paragraph owns the remaining text across the intervening figure.
  const precessionFlow=[];
  function fitPrecessionIntro(node, fitsPrefix) {
    if(node!==intro || tail.hasChildNodes())return;
    const full=fitsPrefix(intro.cloneNode(true));
    precessionFlow.push({end:'complete source paragraph',...full});
    if(full.fits) {
      tail.dataset.emptyContinuation='true';tail.style.display='none';return;
    }
    const ends=[];
    for(const text of intro.childNodes) {
      if(text.nodeType!==Node.TEXT_NODE)continue;
      const offsets=[...text.data.matchAll(/[.,;](?=\s)/gu)].map(m=>m.index+1);
      // The preceding mathematical vector may own its sentence-ending period.
      const nextCase=text.data.indexOf('If the top is ');
      if(nextCase>=0)offsets.push(nextCase);
      for(const offset of [...new Set(offsets)].sort((a,b)=>a-b)) {
        const range=document.createRange();
        range.selectNodeContents(intro);range.setEnd(text,offset);
        const trial=intro.cloneNode(false);trial.removeAttribute('aria-owns');
        trial.append(range.cloneContents());
        // Keep the final conditional clause with its consequence.
        if(!trial.textContent.includes('If the top is '))ends.push({text,offset,trial});
      }
    }
    for(const {text,offset,trial} of ends.reverse()) {
      const measurement=fitsPrefix(trial);
      precessionFlow.push({end:trial.textContent.slice(-72),...measurement});
      if(!measurement.fits)continue;
      const rest=document.createRange();rest.selectNodeContents(intro);
      rest.setStart(text,offset);tail.append(rest.extractContents());
      return;
    }
    throw Error('No coherent precession lead fits beside Figure 11.21');
  }
  const definitions = [
    [7,'m58335',3,'right','top'], [8,'m58335',4,'left','bottom'], [9,'m58336',0,'right','top'],
    [11,'m58336',3,'right','top'], [12,'m58336',4,'both','bottom'], [17,'m58337',2,'right','top'],
    [19,'m58338',0,'right','top'], [20,'m58338',0,'left','bottom'], [21,'m58338',0,'right','bottom'], [22,'m58338',1,'both','bottom']
  ];
  const pt=96/72, gap=5*pt, limit=714*pt, active=new Map(), starts=new Map();
  for(const [n,scope,offset,side,edge] of definitions) {
    const f=ch.querySelector('figure[data-number="'+n+'"]');
    const anchor=document.createElement('div'),plane=document.createElement('div');
    const width=side==='both'?524:251.5;
    anchor.className='instructor-art-anchor';plane.className='instructor-art-plane';
    anchor.style.cssText='position:relative;height:0;margin:0;padding:0';
    plane.style.cssText='position:absolute;display:flow-root;top:0;left:0;width:'+width+'pt';
    f.before(anchor);anchor.append(plane);plane.append(f);
    f.classList.remove('wide');f.dataset.flowMode='reserved';
    f.dataset.floatCorner=edge+'-'+(side==='both'?'span':side);
    f.style.cssText+=';width:100%;max-width:100%;margin:0;clear:both';
    f.style.setProperty('float',side==='right'?'right':'left','important');
    const h=plane.getBoundingClientRect().height;
    active.set(n,{n,scope,offset,side,edge,f,anchor,plane,width,h});
  }
  function forPage(page) {
    return [...active.values()].filter(s=>starts.has(s.scope) && starts.get(s.scope)+s.offset===Number(page.dataset.page));
  }
  function pageSpace(page) {
    for(const s of forPage(page))if(s.side==='both') {
      page.style.paddingBottom=(s.h+2*gap)+'px';s.page=page;
    }
  }
  function enter(page,scope) {
    if(scope && !starts.has(scope)) starts.set(scope,Number(page.dataset.page));
    pageSpace(page);
  }
  function laneSpace(page,row,left,right) {
    if(row.previousElementSibling)return;
    for(const s of forPage(page))if(s.side!=='both') {
      const lane=s.side==='left'?left:right;
      lane.style[s.edge==='bottom'?'paddingBottom':'paddingTop']=(s.h+2*gap)+'px';
      s.lane=lane;s.page=page;
    }
  }
  function place() {
    const out=[];
    for(const s of active.values()) {
      const f=document.getElementById(s.f.id),plane=f.parentElement,a=plane.parentElement;
      const pg=f.closest('.layout-page'), box=pg.getBoundingClientRect(), ab=a.getBoundingClientRect();
      if(s.page!==pg)throw Error('Instructor float anchor '+s.n+' on '+pg.dataset.page+'; reservation on '+s.page?.dataset.page);
      const col=s.side==='both'?pg:s.lane;
      if(!col?.isConnected)throw Error('Reserved lane was lost for '+s.n);
      const x=col.getBoundingClientRect().left,y=box.top+(s.edge==='top'?gap:limit-gap-s.h);
      plane.style.left=(x-ab.left)+'px';plane.style.top=(y-ab.top)+'px';
      const fr=f.getBoundingClientRect(),ref=ch.querySelector('a[href="#'+CSS.escape(f.id)+'"]');
      if(Math.abs(fr.top-y)>1||Math.abs(fr.width/pt-s.width)>.2||Math.abs(fr.height-s.h)>1)throw Error('Unstable instructor float '+s.n);
      if(ownerPage(ref)!==ownerPage(f))throw Error('First-reference page for '+s.n+': '+ownerPage(ref)+' vs '+ownerPage(f));
      out.push({number:s.n,id:f.id,page:ownerPage(f),corner:f.dataset.floatCorner,side:s.side,
        widthPt:inchRound(fr.width/pt),topPt:inchRound((fr.top-box.top)/pt),heightPt:inchRound(s.h/pt)});
    }
    return out;
  }
  function duePage(node){
    const s=active.get(Number(node.dataset.reservedFirstRef));
    return s && starts.has(s.scope) ? starts.get(s.scope)+s.offset : null;
  }
  return {enter,pageSpace,laneSpace,place,duePage,fitPrecessionIntro,precessionFlow};
}


// Reconstruct the single source paragraph for semantic checks across physical pages.
function sourceReadingOrder(chapter) {
  const copy=chapter.cloneNode(true),intro=copy.querySelector('[aria-owns="spinning-top-explanation-continuation"]');
  const tail=copy.querySelector('#spinning-top-explanation-continuation');
  if(!intro||!tail)throw Error('Missing spinning-top paragraph continuation');
  intro.append(tail);
  return copy;
}
