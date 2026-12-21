// Preserve the native LI label and the original Formula object. The zero-size
// baseline probe measures the actual first line before and after adjustment.
function firstRowListMath(ch) {
  const result=[];
  for (const li of ch.querySelectorAll('ol > li, ul > li')) {
    const root=li.querySelector('.math-source'), svg=root?.querySelector('mjx-container > svg');
    if (!svg) continue;
    const prior=document.createRange(); prior.setStart(li,0); prior.setEndBefore(root);
    const prefix=prior.cloneContents();
    if(prefix.textContent.trim() || prefix.querySelector('img,figure,table,.math-source')) continue;
    const painted=[...svg.querySelectorAll('[data-painted-math-row]')];
    const rows=painted.length ? painted : [...svg.querySelectorAll('g[data-mml-node="mtr"]')];
    if(rows.length<2) continue;
    const probe=document.createElement('span');
    probe.style.cssText='display:inline-block;width:0;height:0;padding:0;margin:0;border:0;vertical-align:baseline';
    const pen=root.closest('[data-inline-math-punctuation]') || root;
    const alreadyTop=pen!==root && getComputedStyle(pen).verticalAlign==='top';
    const originalHeight=li.getBoundingClientRect().height;
    li.prepend(probe);
    const baseline=()=>probe.getBoundingClientRect().top;
    const first=()=>rows[0].getScreenCTM().f;
    const initial=(baseline()-first())*.75;
    if(initial>2 && !alreadyTop) {
      root.style.verticalAlign='baseline';
      root.style.verticalAlign=(first()-baseline())+'px';
      const punctuation=root.parentElement.matches('[data-inline-math-punctuation]') && root.nextElementSibling;
      if(punctuation && getComputedStyle(punctuation).position==='absolute') {
        const mark=probe.cloneNode(false);punctuation.append(mark);
        const delta=rows.at(-1).getScreenCTM().f-mark.getBoundingClientRect().top;
        punctuation.style.top=(parseFloat(punctuation.style.top)+delta)+'px';mark.remove();
      }
    }
    const residual=(baseline()-first())*.75;
    if(Math.abs(residual)>2 && !alreadyTop) throw Error('First row marker alignment '+root.dataset.math+' '+initial+' '+residual);
    probe.remove();
    const growth=li.getBoundingClientRect().height-originalHeight;
    // Retain the measured line box of a complete math-only item when the
    // adjustment changes only its sub-two-point inline descender allowance.
    // The following single-line calculation then keeps its original position.
    if(!alreadyTop && growth>0 && growth<2.7) {
      const tail=document.createRange();tail.selectNodeContents(li);tail.setStartAfter(pen);
      if(!tail.toString().trim()) {
        li.style.boxSizing='border-box';li.style.height=originalHeight+'px';
      }
    }
    result.push({key:root.dataset.math,beforePt:initial,afterPt:residual,rows:rows.length,
      mode:alreadyTop?'existing top alignment':'first-row baseline',heightChangePt:growth*.75});
  }
  return result;
}

// Record painted baseline positions on the finished page. The PDF check matches
// these against the baselines of the actual printed native list characters.
function recordListMathPages(ch, records) {
  for(const rec of [...records, {key:'4344',mode:'single-line control'}]) {
    const root=ch.querySelector('[data-math="'+rec.key+'"]'),li=root.closest('li');
    const svg=root.querySelector('mjx-container > svg'), pg=li.closest('.layout-page');
    const first=svg.querySelector('[data-painted-math-row],g[data-mml-node="mtr"]') ||
      svg.querySelector('g[data-mml-node="math"]');
    const b=pg.getBoundingClientRect(), c=li.getBoundingClientRect();
    rec.page=Number(pg.dataset.page);
    rec.firstRowFromPaperTopPt=37+(first.getScreenCTM().f-b.top)*.75;
    rec.bodyFromPaperLeftPt=44+(c.left-b.left)*.75;
    if(rec.mode==='single-line control') records.push(rec);
  }
}

// Allocate the actual printed area before either column is filled. Keep the
// image and caption at their original point in the tagged source sequence.
function instructorFigurePlan(preflight,pageInset) {
  const select=n=>[...preflight.querySelectorAll('figure')].find(f=>f.querySelector('figcaption strong')?.textContent.trim()==='Figure 10.'+n);
  const specs=new Map();
  for(const [number,side,edge] of [[31,'both','bottom'],[37,'right','top'],[39,'right','bottom']]){
    const fig=select(number),r=fig.getBoundingClientRect(),section=fig.closest('[data-print-module]').dataset.printModule;
    specs.set(fig.id,{id:fig.id,number,side,edge,section,width:r.width,height:r.height});
  }
  const scale=96/72, gap=5*scale, limit=714*scale;
  function reserve(page,left,right,section,first) {
    if(Number(page.dataset.page)!==first)return;
    for(const spec of specs.values()){
      if(spec.section!==section) continue;
      spec.lane=spec.side==='both'?page:right;
      for(const lane of spec.side==='both'?[left,right]:[right]){
        const key=spec.edge==='top'?'paddingTop':'paddingBottom';
        if(parseFloat(lane.style[key])) throw Error('Overlapping pre-existing reservation: '+spec.id);
        lane.style[key]=(spec.height+2*gap)+'px';
      }
      if(spec.edge==='bottom')page.style.minHeight=limit+'px';
    }
  }
  function anchor(fig){
    const spec=specs.get(fig.id); if(!spec)return null;
    const a=document.createElement('div'),plane=document.createElement('div');
    a.className='table-source-anchor instructor-source-anchor';
    plane.dataset.figureNumber=String(spec.number);
    plane.className=spec.side==='both'?'instructor-figure-plane full-band':'instructor-figure-plane';
    plane.style.cssText='position:absolute;display:flow-root;width:'+spec.width+'px';
    fig.dataset.figureLane=spec.side;
    fig.style.setProperty('float',spec.side==='both'?'left':spec.side,'important');
    fig.style.width='100%';fig.style.margin='0';
    plane.append(fig);a.append(plane);return a;
  }
  function place(ch) {
    const records=[], pt=x=>Math.round(x*75)/100;
    for(const s of specs.values()){
      const f=document.getElementById(s.id),plane=f.parentElement,a=plane.parentElement;
      const page=f.closest('.layout-page'), ref=ch.querySelector('a[href="#'+CSS.escape(s.id)+'"]');
      if(!s.lane?.isConnected || ref.closest('.layout-page')!==page || (s.side==='both'?s.lane:s.lane.closest('.layout-page'))!==page)
        throw Error('Figure lost its same-page reference: '+s.number);
      const pg=page.getBoundingClientRect(),lane=s.lane.getBoundingClientRect(),origin=a.getBoundingClientRect();
      const y=s.edge==='top'?gap:limit-gap-s.height;
      plane.style.left=(lane.left-origin.left)+'px';plane.style.top=(pg.top+y-origin.top)+'px';
      const b=f.getBoundingClientRect();
      if(Math.abs(b.width-s.width)>1||Math.abs(b.height-s.height)>1||Math.abs(b.top-pg.top-y)>1||Math.abs(b.left-lane.left)>1)
        throw Error('Reservation differs from measured diagram '+s.number+' '+[b.width,s.width,b.height,s.height]);
      records.push({id:s.id,number:s.number,side:s.side,edge:s.edge,page:Number(page.dataset.page),
        float:getComputedStyle(f).cssFloat,widthPt:pt(b.width),topPt:pt(b.top-pg.top),columnTopPt:0,
        bottomClearancePt:pt(pg.top+limit-b.bottom),shellClearancePt:0,
        destinationFromPageTopPt:[pageInset.left+b.left-pg.left,pageInset.top+b.top-pg.top].map(pt)});
    }
    return records;
  }
  return {specs,anchor,reserve,place};
}

function keepTorqueDefinition(ch) {
  const fig=ch.querySelector('#m58331--CNX_UPhysics_10_06_3DTorque');
  const note=fig.previousElementSibling;
  if(!note.matches('.note') || !note.querySelector('a[href="#'+fig.id+'"]')) throw Error('Missing boxed torque definition');
  const pair=document.createElement('div');
  pair.className='pilot-keep torque-definition-figure';
  note.before(pair);pair.append(note,fig);
}
