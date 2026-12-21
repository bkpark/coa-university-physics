const sections = ["m58340","m58341","m58342","m58343"];
const compact = value => value.textContent.replace(/\s+/gu," ").trim();
const boxPt = el => el.getBoundingClientRect().width * .75;
const inchRound = v => Math.round(v * 100) / 100;
const ownerPage = el => Number(el?.closest(".layout-page")?.dataset.page) || null;

function figureStyles(ch,info) {
  const artworkWidths=new Map([[13,224],[14,159.5],[16,153.6],[17,238.5],[18,251.5*.70],[22,251.5*.80]]);
  const plates=new Map([[1,481],[2,347],[3,354],[20,363]]);
  for(const [i,f] of [...ch.querySelectorAll('figure')].entries()){
    const n=i+1, example=f.closest('.example'), im=f.querySelector('img');
    f.dataset.number=n; f.dataset.flowMode=plates.has(n)?'span':example?'worked':'corner';
    if(plates.has(n)){
      f.classList.add('wide');
      if(n!==1){ f.classList.add('side-caption','pilot-side-caption'); f.style.setProperty('--art-width',plates.get(n)+'pt'); }
    }
    im.style.width=(plates.get(n) || artworkWidths.get(n) || (example ? 238.5 : 251.5))+'pt';
  }
  // These scale factors use the unscaled widths in Review 01.
  const problemScale=new Map([[41,.88],[43,.85],[70,.85],[80,.90],[81,.90]]);
  for(const row of info.images){
    const parent=document.getElementById(row.anchor), im=parent?.querySelector('img');
    if(!im)throw Error('Source image missing '+row.anchor);
    if(!im.closest('figure')){
      const problem=Number(im.closest('.exercise')?.dataset.number);
      parent.classList.add('picture');
      const width=problem===26 ? 126.5 : Math.min(row.width,224)*(problemScale.get(problem)||1);
      im.style.width=width+'pt';
    }
  }
  const exercise=ch.querySelector('.chapter-review .exercise[data-number="26"]');
  const prompt=exercise.querySelector('.problem > .para'), media=exercise.querySelector('.picture');
  const parts=prompt.textContent.split('shown below');
  if(parts.length!==2||prompt.childNodes.length!==1||!media)throw Error('Q26 source structure changed');
  const figure=document.createElement('figure'), caption=document.createElement('figcaption'), ref=document.createElement('a');
  figure.id='chapter-12-figure-P26';figure.dataset.problemFigure='26';
  caption.textContent='Figure 12.P26';ref.href='#'+figure.id;ref.textContent=caption.textContent;
  prompt.replaceChildren(parts[0]+'shown in ',ref,parts[1]);
  media.classList.remove('picture');figure.append(media,caption);exercise.after(figure);
  // The door prompt reads best intact. The pillar photograph supplies its prompt’s geometry.
  for (const n of [16,19]) {
    const fig=ch.querySelector('figure[data-number="'+n+'"]'), example=fig.closest('.example');
    const [heading,prompt]=example.children;
    if(heading.tagName!=='H3'||fig.previousElementSibling!==prompt)throw Error('Worked photograph prompt '+n);
    const packet=document.createElement('div');packet.className='pilot-keep';
    heading.before(packet);packet.append(heading,prompt);
    if(n===19)packet.append(fig);
  }
  const material=ch.querySelector('#m58342--fs-id1163713086230');
  material.classList.add('wide');material.querySelectorAll('thead th').forEach(th=>th.scope='col');
  const trial=ch.querySelector('#m58343--fs-id1163713268841');
  trial.classList.add('problem-table-float');
  trial.querySelectorAll('thead th').forEach(th=>th.scope='col');
}

function addInteractive(ch,links,ids){
  const end=document.createElement('div');end.className='section chapter-end-links';
  const header=document.createElement('h2');header.textContent='Links';end.append(header);
  for(const [i,item] of links.entries()){
    const a=ch.querySelector('a[href="'+item.original+'"]');
    if(!a || !a.closest('.media-2'))throw Error('Missing interactive '+item.original);
    a.href=item.url;a.setAttribute('aria-label',item.title);
    const id='chapter-12-link-'+(i+1);ids.push(id);
    const marker=document.createElement('sup');marker.className='chapter-link-marker';
    const ref=document.createElement('a');ref.href='#'+id;ref.setAttribute('aria-label','Chapter link '+(i+1));ref.textContent='['+(i+1)+']';marker.append(ref);a.after(marker);
    const launch=document.createElement('div');launch.className='para interactive-launch';
    const visible=document.createElement('a');visible.href=item.url;visible.textContent='Open '+item.title;launch.append(visible);
    a.closest('.media-2').append(launch);
    const row=document.createElement('div');row.id=id;row.className='para';
    const print=document.createElement('a');print.href=item.url;print.textContent=item.url;row.append((i+1)+'. '+item.title,document.createElement('br'),print);end.append(row);
  }
  ch.querySelector('.chapter-review').append(end);
}

function safeOperators(math) {
  if(math.querySelectorAll("mtr").length>1) return [];
  const atoms=[], containers=new Set(["math","mtable","mtr","mtd","mrow","mstyle"]);
  function visit(n){if(containers.has(n.localName)) [...n.children].forEach(visit);else atoms.push(n);}
  visit(math);
  let depth=0; const counts=new Map(), relevant=[];
  for(let i=0;i<atoms.length;i++){
    const e=atoms[i];if(e.localName!=="mo")continue;
    const t=e.textContent.trim(),occ=(counts.get(t)||0)+1;counts.set(t,occ);
    if(["(","[","{"].includes(t)) { depth++; continue; }
    if([")","]","}"].includes(t)) {depth--;continue;}
    if(depth!==0 || i===0 || i===atoms.length-1)continue;
    if(t==="=" && occ>1 || ["+","−","-","⇒","→"].includes(t) && atoms[i-1].localName!=="mo") relevant.push(t+occ);
  }
  return relevant;
}

async function setMath(ch,raw) {
  const records=[],tries=[],host=document.createElement("div");
  host.style.cssText="position:absolute;visibility:hidden;left:-10000px;width:251.5pt";
  const spans=[];
  for(const eq of ch.querySelectorAll(".math-source")) {
    if(eq.closest("table"))continue;
    const display=eq.closest(".equation"),block=display||eq.closest(".para,li"),key=eq.dataset.math, rendered=eq.querySelector("mjx-container > svg");
    const allotted=251.5-(eq.closest(".example,.note")?13:0)-(eq.closest("li")?22:0)-(display?.querySelector(".equation-number")?39:0)-2;
    const width=boxPt(rendered);
    if(!display && width<=allotted)continue;
    const rec={key,width:inchRound(width),limit:inchRound(allotted),mode:"column",lines:1};
    if(display?.classList.contains("hydraulic-calculation")) {
      rec.mode="multiline"; rec.lines=eq.querySelectorAll('mjx-assistive-mml mtr').length;
      if(rec.lines!==3 || width>allotted)throw Error("Hydraulic solution grid "+key);
    }
    records.push(rec);
    if(width<=allotted)continue;
    const original=raw.querySelector('[data-math="'+key+'"] math');
    const localGrid=columnGrid(original,key);
    if(localGrid){
      const node=eq.cloneNode(false);node.append(localGrid);host.append(node);
      tries.push({rec,cut:["source rows"],node,eq,unit:eq.parentElement,mark:null,customRows:localGrid.querySelectorAll("mtr").length});
    }
    const cuts=safeOperators(original);
    const variants=[];
    for(let k=1;k<=Math.min(cuts.length,4);k++) {
      function choose(at,ls) {
        if(ls.length===k){variants.push(ls);return;}
        for(let i=at;i<cuts.length;i++)choose(i+1,[...ls,cuts[i]]);
      } choose(0,[]);
    }
    for(const cut of variants.slice(0,100)) {
      if(!original.querySelector("mo") || !original.textContent.includes("="))continue;
      let grid;
      const unit=eq.parentElement, mark=unit.hasAttribute("data-inline-math-punctuation") && eq.nextSibling?.nodeType===3 ? eq.nextSibling:null;
      try{grid=lineTable(original,cut,mark);}catch{continue;}
      const node=eq.cloneNode(false);node.append(grid);host.append(node);
      tries.push({rec,cut,node,eq,mark,unit});
    }
    spans.push({rec,block,eq});
  }
  ch.append(host);
  if(tries.length) await MathJax.typesetPromise([host]);
  for(const {rec,block,eq} of spans) {
    rec.measuredColumnGrid=tries.filter(t=>t.rec===rec && t.customRows).map(t=>inchRound(boxPt(t.node.querySelector("mjx-container > svg"))));
    const usable=tries.filter(t=>t.rec===rec && boxPt(t.node.querySelector("mjx-container > svg"))<=rec.limit)
      .sort((a,b)=>a.cut.length-b.cut.length || a.cut.filter(x=>!x.startsWith("=")).length-b.cut.filter(x=>!x.startsWith("=")).length || boxPt(a.node.querySelector("svg"))-boxPt(b.node.querySelector("svg")));
    if(usable.length){
      const t=usable[0];eq.querySelector("mjx-container > svg").replaceWith(t.node.querySelector("mjx-container > svg").cloneNode(true));
      rec.mode="multiline";rec.lines=t.customRows || t.cut.length+1;rec.cuts=t.cut;
      if(!eq.closest(".equation")) {
        const wrapper=t.mark?t.unit:eq; wrapper.style.display="block";wrapper.style.width="fit-content";wrapper.style.margin="4pt auto";
        if(t.mark) {placePunctuation(t.unit,eq,t.mark);t.unit.style.display="block";}
      }
    }else {block.classList.add("wide");rec.mode="span";}
  }
  MathJax.typesetClear([host]);host.remove();
  return records;
}

function finishFloats(ch) {
  const notes=[];
  for(const p of ch.querySelectorAll(".layout-page")){
    for(const lane of p.querySelectorAll(".print-column")){
      const figures=[...lane.querySelectorAll('figure[data-flow-mode="corner"],.key-table-float')];
      if(!figures.length)continue;
      const row=lane.parentElement,side=lane===row.firstElementChild?"left":"right";
      const rect=lane.getBoundingClientRect();
      // A zero-width position anchor retains each tag in source order. The float
      // spacer reserves its full rectangular measure in the column's actual flow.
      const selectedTop=[],selectedBottom=[];
      for(const f of figures) {
        const fb=f.getBoundingClientRect(),mid=(fb.top+fb.bottom)/2;
        const opening=!!lane.querySelector('[data-page-start] h2, .objectives') && side==="left";
        const top=!opening && (f.dataset.number==="25" || mid < (rect.top+rect.bottom)/2 || f.matches(".key-table-float")) && !selectedBottom.length;
        (top?selectedTop:selectedBottom).push(f);
      }
      const heightBefore=p.getBoundingClientRect().height;
      const newBoxes=[];
      function apply(f,top){
        const rect=f.getBoundingClientRect(),cs=getComputedStyle(f);
        const spacer=document.createElement("div");spacer.className="float-reservation";
        spacer.setAttribute("aria-hidden","true");
        spacer.style.cssText="float:left;clear:both;width:100%;height:"+(rect.height+parseFloat(cs.marginTop)+parseFloat(cs.marginBottom))+"px";
        const area=document.createElement("div");area.className="page-float-plane";
        area.style.cssText="position:absolute;left:0;top:0;width:100%;display:flow-root";
        newBoxes.push({f,area,spacer,rect,mt:parseFloat(cs.marginTop),style:f.getAttribute("style")||""});
        f.dataset.floatCorner=(top?"top-":"bottom-")+side;
        f.before(area);area.append(f);
        f.style.cssText+=";width:100%;margin:0;clear:both";
        f.style.setProperty("float",side,"important");
        return spacer;
      }
      const top=selectedTop.map(f=>apply(f,true)), bottom=selectedBottom.map(f=>apply(f,false));
      lane.style.position="relative";lane.prepend(...top);lane.append(...bottom);
      function locate() {
        for(const {area,spacer,mt} of newBoxes){
          area.style.top=(spacer.getBoundingClientRect().top-lane.getBoundingClientRect().top+mt)+"px";
        }
      }
      locate();
      // Preserve the page fit. Margin collapse at the old anchor may recover
      // less than the two exterior margins used by a standalone reservation.
      if(p.getBoundingClientRect().height>714*96/72+.25) {
        for(const {spacer,rect} of newBoxes)spacer.style.height=(rect.height+4)+"px";
        for(const entry of newBoxes)entry.mt=2;
        locate();
      }
      for(const {f,spacer} of newBoxes){
        if(p.getBoundingClientRect().height>714*96/72+.25) {
          // Keep a native float at the original source boundary on a full page.
          for(const entry of newBoxes) {
            entry.spacer.remove();entry.area.replaceWith(entry.f);entry.f.setAttribute("style",entry.style);
            entry.f.style.cssFloat="left";entry.f.style.width="100%";entry.f.style.clear="both";
            entry.f.dataset.floatCorner="near-reference-"+side;
          }
          break;
        }
        if(Math.abs(spacer.getBoundingClientRect().width-lane.getBoundingClientRect().width)>1)throw Error("Float reservation width");
      }
      for(const f of figures) notes.push({id:f.id,number:Number(f.dataset.number)||null,page:ownerPage(f),corner:f.dataset.floatCorner});
    }
  }
  return notes;
}

function auditReservations(ch, entries) {
  const results=[];
  for(const item of entries) {
    const block=document.getElementById(item.id),page=block.closest(".layout-page");
    const b=block.getBoundingClientRect(),native=getComputedStyle(block).cssFloat;
    const anchor=block.closest('.worked-float-anchor');
    const plate=block.closest('.review-span-plane');
    const expected=plate ? boxPt(plate) : anchor ? boxPt(anchor) : 251.5;
    if(anchor) {
      const row=anchor.closest('.column-row'), right=row.lastElementChild;
      const space=right.querySelector('.worked-float-space'), ref=(block.dataset.problemFigure?row.firstElementChild:anchor.closest('.example')).querySelector('a[href="#'+CSS.escape(block.id)+'"]');
      if(!space || space.dataset.reservesId!==block.id || !ref || !row.firstElementChild.contains(ref) ||
         !(ref.compareDocumentPosition(block)&Node.DOCUMENT_POSITION_FOLLOWING) ||
         Math.abs(boxPt(space)-251.5)>0.1 || b.top<space.getBoundingClientRect().top-1 ||
         b.bottom>space.getBoundingClientRect().bottom+1)throw Error('Worked float reservation or reference '+item.id);
    }
    if(!["left","right"].includes(native) || Math.abs(b.width*.75-expected)>1)throw Error("Missing full-column native float "+item.id+" "+native);
    const collides=r=>Math.min(r.right,b.right)-Math.max(r.left,b.left)>1.55 && Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>1.55;
    const walker=document.createTreeWalker(page,NodeFilter.SHOW_TEXT);
    for(let t=walker.nextNode();t;t=walker.nextNode()) {
      if(block.contains(t)||!t.textContent.trim()||t.parentElement.closest("math,svg,mjx-container,[aria-hidden=true]"))continue;
      const range=document.createRange(),s=t.textContent;
      range.setStart(t,s.search(/\S/u));range.setEnd(t,s.trimEnd().length);
      if([...range.getClientRects()].some(collides))throw Error("Body text beside float "+item.id+" on page "+item.page+" "+s.slice(0,100));
    }
    for(const e of page.querySelectorAll("img,mjx-container > svg,table"))if(!block.contains(e)&&collides(e.getBoundingClientRect()))throw Error("Artwork or equation collides with "+item.id);
    for(const shell of page.querySelectorAll(".note,.example,.objectives")){
      if(shell.contains(block) || block.contains(shell)) continue;
      const r=shell.getBoundingClientRect(), cs=getComputedStyle(shell);
      if(parseFloat(cs.borderLeftWidth)>0 && r.left>=b.left-1 && r.left<b.right-1 &&
         Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>2) throw Error("Rule through figure "+item.id);
    }
    const inner=block.matches("figure")?[block.querySelector("img"),block.querySelector("figcaption")]:[block.querySelector("table")];
    for(const e of inner){const c=e.getBoundingClientRect();
      if(c.left<b.left-1 || c.right>b.right+1 || c.top<b.top-1 || c.bottom>b.bottom+1)throw Error("Split float or caption "+item.id);}
    results.push({id:item.id,native,width:inchRound(b.width*.75),page:item.page});
  }
  return results;
}

function semanticText(root) {
  const c=root.cloneNode(true);
  c.querySelectorAll("nav[data-chapter-contents],.interactive-launch,.coa-interactive-preview,.chapter-link-marker,[aria-hidden=true]:not(svg)").forEach(e=>e.remove());
  for(const e of c.querySelectorAll(".math-source"))e.replaceWith(document.createTextNode("{M"+e.dataset.math+"}"));
  for(const e of c.querySelectorAll("img"))e.replaceWith(document.createTextNode("{I"+e.getAttribute("src")+"}"));
  return c.textContent.replace(/\s+/gu,"");
}

// Paginator fragments keep the same source paragraph. Compare the complete
// text of each paragraph, including its whitespace and inline math, in order.
function auditSectionParagraphs(ch, originals, moduleId) {
  const segments = new Map();
  for (const node of ch.querySelectorAll('[data-paragraph-module="'+moduleId+'"]')) {
    const key = Number(node.dataset.sectionParagraph);
    if (!segments.has(key)) segments.set(key, []);
    segments.get(key).push(node);
  }
  if (segments.size !== originals.length ||
      [...segments.keys()].some((key, i) => key !== i)) throw Error(moduleId+' paragraph sequence changed.');
  const continuations = [];
  originals.forEach((text, i) => {
    const nodes = segments.get(i);
    if (nodes.map(n=>n.textContent).join('') !== text) throw Error(moduleId+' paragraph '+(i+1)+' changed.');
    if (nodes.length>1) continuations.push({id:nodes[0].id, pages:nodes.map(ownerPage)});
  });
  return {paragraphs:originals.length, continuations};
}

function inspectSectionGaps(pages) {
  const gaps=[];
  for(const page of pages.filter(p=>p.querySelector('[data-print-module="m58342"],[data-print-module="m58343"]'))){
    const sheet=page.getBoundingClientRect(), intervals=[[],[]];
    function include(rect){
      if(rect.width<1 || rect.height<1)return;
      const x=(rect.left-sheet.left)*.75, right=(rect.right-sheet.left)*.75;
      const y=Math.max(0,(rect.top-sheet.top)*.75), bottom=Math.min(714,(rect.bottom-sheet.top)*.75);
      if(bottom<=y)return;
      [[0,251.5],[272.5,524]].forEach(([l,r],side)=>{
        if(Math.min(right,r)-Math.max(x,l)>1)intervals[side].push([y,bottom]);
      });
    }
    for(const item of page.querySelectorAll('figure,table,img,.objectives,.media-2,mjx-container > svg'))include(item.getBoundingClientRect());
    const walk=document.createTreeWalker(page,NodeFilter.SHOW_TEXT);
    for(let t=walk.nextNode();t;t=walk.nextNode()){
      if(!t.textContent.trim() || t.parentElement.closest('svg,math,mjx-container,table,figure,.objectives,.media-2,[aria-hidden=true]'))continue;
      const range=document.createRange();range.setStart(t,t.data.search(/\S/u));range.setEnd(t,t.data.trimEnd().length);
      for(const rect of range.getClientRects())include(rect);
    }
    for(const [i,lane] of intervals.entries()){
      let edge=0;
      for(const [a,b] of [...lane.sort((a,b)=>a[0]-b[0]),[714,714]]){
        if(a-edge>=8*10.5*1.28)gaps.push({page:ownerPage(page),side:i?'right':'left',from:inchRound(edge),to:inchRound(a)});
        edge=Math.max(b,edge);
      }
    }
  }
  return gaps;
}

async function layoutForPrint(info) {
  const ch=document.getElementById("chapter-12");
  const raw=new DOMParser().parseFromString(await(await fetch("chapter.html")).text(),"text/html").getElementById(ch.id);
  const ids=[ch.id,...[...raw.querySelectorAll("[id]")].map(e=>e.id),"chapter-12-review","chapter-12-key-equations-title","chapter-12-key-equations-float","chapter-12-figure-P26"];
  const originals=[...raw.querySelectorAll(".math-source")].map(e=>({key:e.dataset.math,xml:new XMLSerializer().serializeToString(e.querySelector("math"))}));
  const review=prepareReview(ch);
  for(const a of ch.querySelectorAll('a[href^="#"]')){
    const id=a.hash.slice(1);if(document.getElementById(id))continue;
    const chapters={m58294:5,m58302:6,m58317:9,m58325:10,m58624:14};
    if(!chapters[id])throw Error("Unresolved fragment "+id);
    a.href="https://openstax.org/books/university-physics-volume-1/pages/"+chapters[id]+"-introduction";
  }
  addInteractive(ch,info.interactiveLinks,ids);
  bindInlineSquareBracketSeams(ch);bindInlineMathTrailingPunctuation(ch);
  const endMatter=ch.querySelector('.chapter-review');
  const originalReview=semanticText(endMatter), originalQuestion=semanticText(endMatter.querySelector('.exercise[data-number="26"]'));
  const revisedQuestion=originalQuestion.replace('shownbelow.','showninFigure12.P26.')+'Figure12.P26';
  figureStyles(ch,info);
  if(semanticText(endMatter)!==originalReview.replace(originalQuestion,revisedQuestion))throw Error('Unintended change to chapter review text or illustration order');
  const challenge=ch.querySelector(".review-challenge h2"); if(challenge)challenge.dataset.pageStart="true";
  const records=await setMath(ch,raw);
  const imageAlts=[...ch.querySelectorAll("img")].map(e=>e.alt);
  const sourceSequence={images:[...ch.querySelectorAll("img")].map(e=>e.getAttribute("src")),figures:[...ch.querySelectorAll("figure")].map(e=>e.id),exercises:[...ch.querySelectorAll(".exercise[id]")].map(e=>e.id)};
  const mathOrder=[...ch.querySelectorAll(".math-source")].map(e=>e.dataset.math);
  const items=new Map(originals.map(r=>[r.key,r]));
  if(items.size!==346||mathOrder.length!==346)throw Error("Source formulas missing");
  const mathRecords=mathOrder.map(k=>items.get(k));
  coaStampExampleRules(ch);
  const tracked=sections.slice(1).map(moduleId=>[moduleId,[...ch.querySelectorAll('#'+moduleId+' .para,#'+moduleId+' p')].map((node,i)=>{
    node.dataset.paragraphModule=moduleId;node.dataset.sectionParagraph=String(i);
    return node.textContent;
  })]);
  paginateChapter(ch);

  const standaloneFloats=finishFloats(ch);
  const facingFigures=[...ch.querySelectorAll('.worked-float-plane > figure')].map(f=>({id:f.id,page:ownerPage(f)}));
  const reviewPlates=[...ch.querySelectorAll('.review-span-plane > [data-float-corner]')].map(f=>({id:f.id,page:ownerPage(f)}));
  const floatAudit=auditReservations(ch,[...standaloneFloats,...facingFigures,...reviewPlates]);
  const paragraphAudits=Object.fromEntries(tracked.map(([id,originals])=>[id,auditSectionParagraphs(ch,originals,id)]));
  const paragraphAudit=paragraphAudits.m58341;
  const continuation=coaAuditExampleRules(ch,true);
  for(const [name,q] of Object.entries({images:"img",figures:"figure",exercises:".exercise[id]"})){
    const order=[...ch.querySelectorAll(q)].map(e=>name==="images"?e.getAttribute("src"):e.id);
    if(JSON.stringify(order)!==JSON.stringify(sourceSequence[name]))throw Error(name+" order or inventory changed");
  }
  if(ch.querySelector('[data-mml-node="merror"]') || [...ch.querySelectorAll(".math-source")].map(e=>e.dataset.math).join()!==mathOrder.join())throw Error("Math order/parse failure");
  const missing=ids.filter(id=>!document.getElementById(id)); if(missing.length)throw Error("Missing IDs "+missing);
  const headings=[...ch.querySelectorAll("h1,h2,h3,h4,h5,h6")].map(compact);
  const geometric=[],pages=[...ch.querySelectorAll(".layout-page")],positions={};
  const rbox=(el,page)=>{const r=el.getBoundingClientRect(),b=page.getBoundingClientRect();return [r.x-b.x,r.y-b.y,r.width,r.height].map(x=>inchRound(x*.75));};
  for(const id of ids){const e=document.getElementById(id),p=e.closest(".layout-page");if(p)positions[id]={page:ownerPage(e),box:rbox(e,p)};}
  const figs=[...ch.querySelectorAll("figure:not([data-problem-figure])")].map(f=>{
    const p=f.closest(".layout-page"),ref=ch.querySelector('a[href="#'+CSS.escape(f.id)+'"]');
    return {number:Number(f.dataset.number),id:f.id,page:ownerPage(f),referencePage:ownerPage(ref),mode:f.dataset.floatCorner||f.dataset.flowMode,box:rbox(f,p),art:rbox(f.querySelector("img"),p),caption:rbox(f.querySelector("figcaption"),p)};
  });
  const folios=pages.map(p=>{
    const texts=[...p.querySelectorAll("h1,h2,h3,h4")].map(compact);
    const defects=[];
    for(const el of p.querySelectorAll("img,mjx-container > svg,table,figure,.equation-number")){
      const facing=el.closest(".worked-float-anchor");
      const plane=el.closest('.review-span-plane');
      const b=plane ? (plane.firstElementChild.dataset.floatCorner.endsWith('-left')?p.querySelector('.print-column'):p) :
        facing?facing.closest(".column-row").lastElementChild:el.closest(".print-column,.full-band"),r=rbox(el,p);
      if(!b||!r[2]||!r[3])continue;
      const lane=rbox(b,p), eq=el.matches("svg")&&el.closest(".equation"), num=eq?.querySelector?.(".equation-number");
      if(r[0]<lane[0]-1.1 || r[0]+r[2]>lane[0]+lane[2]+1.1 || r[1]<-1 || r[1]+r[3]>715 || (num&&el.getBoundingClientRect().right>num.getBoundingClientRect().left-1))
        defects.push({page:ownerPage(el),kind:el.tagName,key:el.closest(".math-source")?.dataset.math||el.closest("[id]")?.id,box:r,lane});
    }
    geometric.push(...defects);
    return {page:Number(p.dataset.page),height:inchRound(p.getBoundingClientRect().height*.75),headings:texts,rows:[...p.children].map(e=>e.matches(".full-band")?[inchRound(e.getBoundingClientRect().height*.75)]:[...e.children].map(c=>inchRound(c.getBoundingClientRect().height*.75)))};
  });
  const sectionStarts=sections.map(id=>{const e=document.getElementById(id),h=e.querySelector("h2"),p=h.closest(".layout-page");return {id,title:compact(h),page:ownerPage(h),box:rbox(h,p)};});
  for(const s of sectionStarts){const p=pages[s.page-1];if(s.box[0]>1||s.box[1]>25||[...p.querySelectorAll("[data-print-module]")].some(e=>e.dataset.printModule!==s.id))throw Error("Section boundary "+s.title);}
  const gapFlags=[];
  for(const p of pages){
    for(const strip of p.querySelectorAll(':scope > .column-row')){
      const lanes=[...strip.children],stripRect=strip.getBoundingClientRect(),pageTop=p.getBoundingClientRect().top;
      const floor=strip.nextElementSibling?stripRect.bottom:pageTop+714/0.75;
      for(const [i,lane] of lanes.entries()){
        const visible=[...lane.querySelectorAll('[data-pilot-item]:not(.worked-float-anchor *),.float-reservation,.worked-float-space')].filter(e=>e.getBoundingClientRect().height>1);
        if(!visible.length)continue;
        const last=Math.max(...visible.map(x=>x.getBoundingClientRect().bottom));
        const gap=(floor-last)*.75;
        if(gap>=107.52)gapFlags.push({page:ownerPage(p),side:i?'right':'left',gapPt:inchRound(gap)});
      }
    }
  }
  const physicalGaps=inspectSectionGaps(pages);
  const graphParts=[...ch.querySelectorAll('[data-paragraph-module="m58343"]')].filter(e=>e.dataset.sectionParagraph===document.getElementById('m58343--fs-id1163709793581').dataset.sectionParagraph)
    .map(e=>({page:ownerPage(e),box:rbox(e,e.closest('.layout-page')),text:compact(e)}));
  const problemArt=[...ch.querySelectorAll('.chapter-review img')].map(im=>{
    const f=im.closest('[data-problem-figure]'),e=im.closest('.exercise'), p=im.closest('.layout-page');
    const number=f?.dataset.problemFigure||e?.dataset.number;
    return {number:Number(number),page:ownerPage(im),src:im.getAttribute('src'),art:rbox(im,p),caption:f?rbox(f.querySelector('figcaption'),p):null};
  });
  const problemTable=ch.querySelector('.problem-table-float');
  const tableFloat={page:ownerPage(problemTable),float:getComputedStyle(problemTable).cssFloat,
    box:rbox(problemTable,problemTable.closest('.layout-page')),insetWidth:inchRound(boxPt(problemTable.closest('.problem')))};
  if(tableFloat.float!=='left'||Math.abs(tableFloat.box[2]-tableFloat.insetWidth)>1)throw Error('Problem table reservation');
  const afterTable=problemTable.nextElementSibling;
  if(afterTable.getBoundingClientRect().top<problemTable.getBoundingClientRect().bottom-1)throw Error('Problem art beside table');
  const candidates=[...ch.querySelectorAll(".media-2[id]")].map(e=>({id:e.id,page:ownerPage(e),targets:[...e.querySelectorAll("a")].map(a=>a.getAttribute("href"))}));
  const table=ch.querySelector(".instructor-key-table table");
  for(const source of raw.querySelectorAll(":scope > .module")){
    const actual=[...ch.querySelectorAll('[data-print-module="'+source.id+'"]')].map(semanticText).join("");
    const expected=semanticText(source);
    if(actual!==expected)throw Error("Teaching text, math or artwork changed in "+source.id);
  }
  const leafSequence=[...ch.querySelectorAll("img,.math-source,figcaption,caption,table,tr,th,td,h1,h2,h3,h4,h5,h6")].filter(e=>!e.closest("[data-print-repeat]")).map(e=>{
    if(e.matches(".math-source"))return "M:"+e.dataset.math;
    if(e.matches("img"))return "I:"+e.alt.replace(/\s+/g," ").trim();
    return ["FIGCAPTION","CAPTION"].includes(e.tagName)?"CAPTION":e.tagName;
  });
  for(const rec of records){const e=ch.querySelector('[data-math="'+rec.key+'"]');rec.page=ownerPage(e);rec.finalWidth=inchRound(boxPt(e.querySelector("mjx-container > svg")));}
  return {paragraphAudits,paragraphAudit,physicalGaps,graphParts,problemArt,gapFlags,tableFloat,pages:pages.length,ids,mathRecords,imageAlts,headings,sourceSequence,leafSequence,sectionStarts,standaloneFloats,floatAudit,figures:figs,equations:records,interactives:candidates,review,continuation,folios,positions,tables:[...ch.querySelectorAll("table")].map(t=>({page:ownerPage(t),box:rbox(t,t.closest(".layout-page")),rows:t.rows.length,cellPresence:[...t.rows].map(row=>[...row.cells].map(c=>Boolean(c.textContent.trim()||c.querySelector("img,.math-source")))),cols:[...t.rows[0].cells].map(c=>inchRound(boxPt(c)))})),keyTable:{rows:table.rows.length,page:ownerPage(table)},geometric};
}
