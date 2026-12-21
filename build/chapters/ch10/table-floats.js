// Reserve page-float areas before flowing the body. Keep each original table at
// its logical source position for Chrome's tagged PDF and named destinations.
function planTableFloats(preflight) {
  const pt = 96 / 72;
  const pageHeight = 714 * pt;
  const clearance = 6 * pt;
  const width = preflight.querySelector('.print-column').getBoundingClientRect().width;
  const compact = el => el.textContent.replace(/\s+/g, ' ').trim();
  const positions = {
    '10.1':['right', 'top'], mapping:['right', 'bottom'],
    '10.2':['right', 'top'], '10.3':['right', 'top'], '10.4':['right', 'top'],
    '10.5':['left', 'bottom'], '10.6':['left', 'bottom'], '10.7':['left', 'bottom']
  };
  const plan = new Map();
  const pageRules=[...document.styleSheets].flatMap(sheet=>[...sheet.cssRules]).filter(rule=>rule.type===CSSRule.PAGE_RULE);
  const margins=pageRules.at(-1)?.style;
  const gauge=document.createElement('div');
  gauge.style.cssText='position:absolute;visibility:hidden;margin:0';
  gauge.style.marginLeft=margins?.marginLeft;
  gauge.style.marginTop=margins?.marginTop;
  preflight.append(gauge);
  const pageInset={left:parseFloat(getComputedStyle(gauge).marginLeft),top:parseFloat(getComputedStyle(gauge).marginTop)};
  gauge.remove();
  const instructor=instructorFigurePlan(preflight,pageInset);
  if(!(pageInset.left>0 && pageInset.top>0)) throw Error('Missing print page margins for table destinations');
  const style = document.createElement('style');
  style.textContent = `
    .table-source-anchor {display:block; position:relative; height:0; margin:0; padding:0}
    .table-float-area {position:absolute; display:flow-root; width:251.5pt; z-index:1}
    #chapter-10 .page-table-float {width:100%; box-sizing:border-box; margin:0; clear:both; break-inside:avoid}
    #chapter-10 .page-table-float > table {margin:0; width:100%}
  `;
  document.head.append(style);
  const reference = (ch, wrap) => ch.querySelector('a[href="#'+CSS.escape(wrap.id)+'"]');
  for (const wrap of preflight.querySelectorAll('.table-wrap[id]')) {
    if (wrap.closest('.full-band')) continue;
    const label = wrap.querySelector('caption')?.textContent.match(/Table\s+(10\.\d+)/)?.[1] || 'mapping';
    if (!positions[label]) throw Error('Unclassified one-column table '+wrap.id);
    const ref = reference(preflight, wrap) || wrap.previousElementSibling;
    if (!ref) throw Error('Missing introduction to table '+label);
    const [side, edge] = positions[label];
    const probe = document.createElement('div');
    probe.className = 'table-float-area';
    probe.style.width = width+'px';
    const sample = wrap.cloneNode(true);
    sample.classList.add('page-table-float');
    sample.style.cssFloat = side;
    probe.append(sample);
    wrap.after(probe);
    const height = probe.getBoundingClientRect().height;
    probe.remove();
    if (height<20 || height>pageHeight) throw Error('Unusable table height '+label);
    const section=wrap.closest('[data-print-module]').dataset.printModule;
    const sectionStart=preflight.querySelector('[data-print-module="'+CSS.escape(section)+'"]').closest('.layout-page');
    const offsetInSection=Number(ref.closest('.layout-page').dataset.page)-Number(sectionStart.dataset.page);
    plan.set(wrap.id, {id:wrap.id, label, side, edge, height, section, offsetInSection,
      refId:ref.closest('[id]').id, caption:wrap.querySelector('caption')?.textContent.trim() || ''});
  }
  if (plan.size !== Object.keys(positions).length) throw Error('Unexpected table inventory');
  // These are real page-area exclusions: they reduce the budget of just one
  // column during packet fitting. The marker has zero height in the body.
  // Reserve the worked diagram on its prompt's page, preserving its source
  // position after all three questions for the accessibility tree.
  const id='m58329--CNX_UPhysics_10_04_SysPart';
  const diagram=preflight.querySelector('#'+CSS.escape(id));
  const rect=diagram.getBoundingClientRect(), lane=diagram.closest('.print-column').getBoundingClientRect();
  const section=diagram.closest('[data-print-module]').dataset.printModule;
  const opening=preflight.querySelector('[data-print-module="'+CSS.escape(section)+'"]').closest('.layout-page');
  const washer={id,section,side:'left',edge:'bottom',width:rect.width,height:rect.height,inset:rect.left-lane.left,
    offsetInSection:Number(reference(preflight,diagram).closest('.layout-page').dataset.page)-Number(opening.dataset.page)};
  let activeSection, openingPage;
  function enterSection(section, pageNumber) {
    if (section && section!==activeSection) {activeSection=section; openingPage=pageNumber;}
  }
  function reserve(page, left, right) {
    const pageNumber=Number(page.dataset.page);
    instructor.reserve(page,left,right,activeSection,openingPage);
    for (const [side, lane] of [['left',left],['right',right]]) {
      const items = [...plan.values(),washer].filter(t => t.section===activeSection &&
        t.offsetInSection===pageNumber-openingPage && t.side===side);
      for (const edge of ['top','bottom']) {
        const group = items.filter(t=>t.edge===edge);
        if (!group.length) continue;
        const total = clearance + group.reduce((h,t)=>h+t.height+clearance, 0);
        lane.style[edge==='top'?'paddingTop':'paddingBottom'] = total+'px';
        let offset = edge==='top' ? clearance : pageHeight-total+clearance;
        for (const t of group) {
          t.page=pageNumber;
          t.lane=lane;
          t.offset=offset;
          offset+=t.height+clearance;
        }
        if (edge==='bottom') page.style.minHeight=pageHeight+'px';
      }
    }
  }
  function shareFigureCorner(figure) {
    const t=[...plan.values()].find(t=>t.label==='mapping');
    if(figure.number!==14 || figure.column!==t.lane) return;
    // Keep the diagram at the foot. Move the existing table reservation
    // from below to immediately above the real picture, in the same lane.
    figure.slot.style.paddingTop=figure.column.style.paddingBottom;
    figure.column.style.paddingBottom='';
    t.followingFigure=figure.figure;
  }
  function sourceAnchor(wrap) {
    const special=instructor.anchor(wrap);
    if(special)return special;
    if (wrap.id===washer.id) {
      const anchor=document.createElement('div'), area=document.createElement('div');
      anchor.className='table-source-anchor';
      area.className='reserved-washer'; area.dataset.figureNumber='19';
      area.style.cssText='position:absolute;display:flow-root;width:'+washer.width+'px';
      wrap.dataset.figureLane=washer.side;
      wrap.style.setProperty('float',washer.side,'important');
      wrap.style.width='100%'; wrap.style.margin='0'; wrap.style.boxSizing='border-box';
      area.append(wrap); anchor.append(area);
      return anchor;
    }
    const t=plan.get(wrap.id);
    if (!t) return null;
    const anchor=document.createElement('div');
    anchor.className='table-source-anchor';
    const area=document.createElement('div');
    area.className='table-float-area';
    wrap.classList.add('page-table-float');
    wrap.dataset.tableLane=t.side;
    wrap.style.cssFloat=t.side;
    area.append(wrap); anchor.append(area);
    return anchor;
  }
  function placeWasher(ch) {
    const f=washer, figure=ch.querySelector('#'+CSS.escape(f.id));
    const area=figure.parentElement, anchor=area.parentElement;
    const page=f.lane.closest('.layout-page'), pg=page.getBoundingClientRect(), lane=f.lane.getBoundingClientRect();
    if(figure.closest('.layout-page')!==page || reference(ch,figure).closest('.layout-page')!==page)
      throw Error('Washer diagram and complete worked prompt must occupy the same page');
    const origin=anchor.getBoundingClientRect();
    area.style.left=(lane.left+f.inset-origin.left)+'px';
    area.style.top=(pg.top+f.offset-origin.top)+'px';
    const box=figure.getBoundingClientRect(), points=n=>Math.round(n*75)/100;
    if(Math.abs(box.width-f.width)>1 || Math.abs(box.height-f.height)>1 || Math.abs(box.top-pg.top-f.offset)>1)
      throw Error('Washer diagram changed dimensions or left its reserved slot');
    return {id:f.id,number:19,page:f.page,side:f.side,edge:f.edge,float:getComputedStyle(figure).cssFloat,
      widthPt:points(box.width),columnTopPt:points(lane.top-pg.top),topPt:points(box.top-pg.top),
      bottomClearancePt:points(pg.top+pageHeight-box.bottom),shellClearancePt:0,
      destinationFromPageTopPt:[pageInset.left+box.left-pg.left,pageInset.top+box.top-pg.top].map(points)};
  }
  function placeAndCheck(ch) {
    const results=[];
    const round=value=>Math.round(value * 75)/100;
    const slots=[];
    for (const t of plan.values()) {
      const wrap=ch.querySelector('#'+CSS.escape(t.id));
      const area=wrap?.closest('.table-float-area'), anchor=area?.parentElement;
      const page=wrap?.closest('.layout-page'), target=t.lane?.closest('.layout-page');
      if (!area || !target?.isConnected || target!==page || !t.lane.querySelector('[data-print-module="'+CSS.escape(t.section)+'"]') && !page.querySelector('[data-print-module="'+CSS.escape(t.section)+'"]'))
        throw Error('Table '+t.label+' cannot reach its reference page '+t.page+' from logical page '+page?.dataset.page);
      const origin=anchor.getBoundingClientRect(), lane=t.lane.getBoundingClientRect(), pg=page.getBoundingClientRect();
      if (t.followingFigure) t.offset=t.followingFigure.getBoundingClientRect().top-pg.top-clearance-t.height;
      area.style.left=(lane.left-origin.left)+'px';
      area.style.top=(pg.top+t.offset-origin.top)+'px';
      const box=wrap.getBoundingClientRect(), table=wrap.querySelector('table'), grid=table.getBoundingClientRect();
      const ref=reference(ch,wrap) || ch.querySelector('#'+CSS.escape(t.refId));
      if (getComputedStyle(wrap).cssFloat!==t.side || Math.abs(box.width-lane.width)>1 ||
          Math.abs(grid.width-lane.width)>1 || Math.abs(box.left-lane.left)>1 ||
          Math.abs(box.top-pg.top-t.offset)>1 || Math.abs(box.height-t.height)>1 ||
          ref?.closest('.layout-page')!==page || anchor.getBoundingClientRect().height!==0)
        throw Error('Invalid float or first reference for '+t.label);
      slots.push({box,wrap,page,label:t.label});
      const refRange=document.createRange();
      refRange.selectNodeContents(ref);
      const refBox=t.label==='mapping' ? [...refRange.getClientRects()].at(-1) : ref.getClientRects()[0];
      results.push({id:t.id,label:t.label,caption:t.caption,section:t.section,page:t.page,side:t.side,edge:t.edge,
        boxPt:[box.left-pg.left,box.top-pg.top,box.width,box.height].map(round),
        destinationFromPageTopPt:[pageInset.left+box.left-pg.left,pageInset.top+box.top-pg.top].map(round),
        gridPt:[grid.left-pg.left,grid.top-pg.top,grid.width,grid.height].map(round),
        sourceSide:anchor.closest('.print-column')===t.lane?t.side:(t.side==='left'?'right':'left'),
        anchorHeightPt:round(anchor.getBoundingClientRect().height),nativeFloat:getComputedStyle(wrap).cssFloat,
        refSide:refBox.x-pg.x>width?'right':'left',refTopPt:round(refBox.top-pg.top),
        rows:table.rows.length,captionText:table.caption?compact(table.caption):null});
    }
    const overlaps=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 &&
      Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
    for (const {box,wrap,page,label} of slots) {
      const check=(r,what)=>{if(r.width>1 && r.height>1 && overlaps(box,r)) throw Error('Table '+label+' overlaps '+what+' on p. '+page.dataset.page);};
      for (const other of slots) if (other.page===page && other.wrap!==wrap) check(other.box,'table '+other.label);
      const range=document.createRange(), walker=document.createTreeWalker(page,NodeFilter.SHOW_TEXT);
      for(let n=walker.nextNode();n;n=walker.nextNode()) {
        if(!n.textContent.trim() || n.parentElement.closest('.page-table-float,math,svg,mjx-container,script,style')) continue;
        range.selectNodeContents(n);
        for(const r of range.getClientRects()) check(r,'body text');
      }
      for(const node of page.querySelectorAll('figure,img,mjx-container > svg')) {
        if(!node.closest('.page-table-float')) check(node.getBoundingClientRect(),node.tagName);
      }
    }
    return results;
  }
  return {sourceAnchor,enterSection,reserve,placeAndCheck,placeWasher,shareFigureCorner,instructor,laneFor:id=>(instructor.specs.get(id)||(id===washer.id?washer:plan.get(id))).lane};
}
