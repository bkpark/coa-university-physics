function auditFloatCorners(ch,placements) {
  const findings=[];
  const number=n=>"Figure 10."+n;
  const floatNumbers=new Set(placements.map(p=>p.number));
  if(floatNumbers.size!==24 || floatNumbers.has(10)) findings.push("Unexpected standalone and worked-example float inventory");
  for(const page of ch.querySelectorAll(".layout-page")) {
    if(page.getBoundingClientRect().height * .75 > 714.5)
      findings.push("Page "+page.dataset.page+" exceeds the print area");
    for(const column of page.querySelectorAll(".print-column:has(.corner-float-slot)")) {
      const slots=[...column.querySelectorAll(".corner-float-slot")];
      const tops=slots.filter(s=>s.dataset.floatEdge==="top");
      const bottoms=slots.filter(s=>s.dataset.floatEdge==="bottom");
      const rect=s=>s.querySelector("figure").getBoundingClientRect();
      const allowedTop=Math.max(-Infinity,...tops.map(s=>rect(s).bottom));
      const allowedBottom=Math.min(Infinity,...bottoms.map(s=>rect(s).top));
      const check=b=>{if(b.width>1 && b.height>1 && (b.top<allowedTop-1 || b.bottom>allowedBottom+1))
        findings.push("Body ink outside its reserved flow on page "+page.dataset.page);};
      const tree=document.createTreeWalker(column,NodeFilter.SHOW_TEXT);
      const range=document.createRange();
      for(let node=tree.nextNode();node;node=tree.nextNode()) {
        if(!node.textContent.trim() || node.parentElement.closest("figure,[data-table-lane],svg,math,.math-source,style,script")) continue;
        range.selectNodeContents(node);
        for(const b of range.getClientRects()) check(b);
      }
      for(const svg of column.querySelectorAll("mjx-container > svg")) if(!svg.closest("figure,[data-table-lane]")) check(svg.getBoundingClientRect());
    }
  }
  for(const rec of placements) {
    const figure=ch.querySelector('[data-figure-number="'+rec.number+'"] > figure');
    const callout=ch.querySelector('a[href="#'+CSS.escape(figure.id)+'"]');
    const pg=figure.closest(".layout-page"),box=pg.getBoundingClientRect();
    const first=callout?.getClientRects()[0];
    rec.firstReferencePage=Number(callout?.closest(".layout-page")?.dataset.page);
    if(first) {
      rec.firstReferenceSide=(first.x-box.x)*.75>251.5?"right":"left";
      rec.firstReferenceTopPt=Math.round((first.top-box.top)*75)/100;
    }
    const adjacentDiagram=rec.number===7 && rec.firstReferencePage===4 && rec.page===5 && rec.side==="left" && rec.edge==="top";
    if((rec.firstReferencePage!==rec.page && !adjacentDiagram) || rec.float!==rec.side)
      findings.push(number(rec.number)+" lost its reference proximity or native float");
    if(rec.edge==="bottom" && (rec.bottomClearancePt<3.9 || rec.bottomClearancePt>rec.shellClearancePt+6))
      findings.push(number(rec.number)+" missed the lower corner");
    if(rec.edge==="top" && rec.number!==24 && rec.topPt-rec.columnTopPt>12.5)
      findings.push(number(rec.number)+" missed the upper corner");
    if(rec.number===5 && (rec.side!=="right" || rec.edge!=="top") ||
       rec.number===6 && (rec.side!=="left" || rec.edge!=="top")) findings.push(number(rec.number)+" missed its requested corner");
  }
  if(findings.length) throw Error("Figure corner geometry: "+[...new Set(findings)].join("; "));
}

// Float complete figure/caption blocks at the edges of their natural printed column.
// Grid rows allocate the page-level slots. The source-order children remain in the
// DOM for the tagged reader. Each original figure is a native full-measure float.
function keepAngularVelocityReference(ch) {
  const p=ch.querySelector("#m58326--fs-id1167134759067");
  const link=p?.querySelector('a[href="#m58326--CNX_UPhysics_10_01_AngVelVec"]');
  const end=link?.nextSibling;
  if(end?.nodeType!==Node.TEXT_NODE || !end.data.startsWith(". ")) throw Error("Unexpected Figure 10.6 introduction");
  const range=document.createRange();
  range.setStart(p,0); range.setEnd(end,1);
  const sentence=document.createElement("span");
  sentence.dataset.noSplit="";
  range.surroundContents(sentence);
}

function floatStandaloneFigures(ch, tableFloats) {
  const top = new Set([2,5,6,7,15,23,24,27,28,33,37]);
  // These example and section introductions now begin partway down their
  // natural column. Float below that prose and leave the reading order intact.
  // Table 10.4 owns the upper right corner on the flywheel reference page.
  const bottom = new Set([3,4,8,11,14,17,18,25,26,32,35,39]);
  const pageHeight = 714 * 96 / 72;
  const css = document.createElement("style");
  css.textContent = `
    .corner-float-layout {display:grid; grid-template-columns:minmax(0,1fr); align-content:start; row-gap:4pt}
    .corner-stream,.corner-float-slot {display:flow-root; min-width:0}
    .corner-stream > :first-child {margin-top:0}
    .corner-stream > :last-child {margin-bottom:0}
    #chapter-10 .corner-float-slot > figure {display:block; width:100%; margin:0; clear:both; box-sizing:border-box}
    #chapter-10 .corner-float-slot.left > figure {float:left}
    #chapter-10 .corner-float-slot.right > figure {float:right}
  `;
  document.head.append(css);
  const groups = new Map(), placements=[];
  for (const figure of ch.querySelectorAll("figure")) {
    const number=Number(figure.querySelector("figcaption strong")?.textContent.trim().split(".").pop());
    if (figure.hasAttribute('data-figure-lane') || !top.has(number) && !bottom.has(number)) continue;
    // A measured page flip can bind an example prompt to its figure during
    // pagination. Once their column is settled, expose both original nodes to
    // the example's corner layout, keeping the prompt and the float on that page.
    const packet=figure.parentElement;
    if ((packet.matches(".pilot-keep.figure-prompt") && packet.parentElement.matches(".example")) || packet.matches(".torque-definition-figure"))
      packet.replaceWith(...packet.childNodes);
    const column=figure.closest(".print-column"), owner=figure.parentElement;
    if (!column || !owner.matches(".section,.example")) throw Error("Unexpected column float owner for Figure 10."+number);
    if (!groups.has(owner)) groups.set(owner,new Map());
    groups.get(owner).set(figure,{number,edge:top.has(number)?"top":"bottom"});
  }
  for (const [owner,figures] of groups) {
    const region=document.createElement("div");
    region.className="corner-float-layout";
    const column=owner.closest(".print-column"), page=owner.closest(".layout-page");
    const side=column.previousElementSibling?"right":"left";
    const rows=[];
    let chunk=null;
    for (const node of Array.from(owner.childNodes)) {
      const spec=figures.get(node);
      if (spec) {
        const slot=document.createElement("div");
        slot.className="corner-float-slot "+side;
        slot.dataset.floatEdge=spec.edge;
        slot.dataset.figureNumber=String(spec.number);
        slot.append(node); region.append(slot);
        rows.push({row:slot,order:spec.edge==="top"?0:2});
        placements.push({...spec,slot,figure:node,page,column,side});
        chunk=null;
      } else {
        if (!chunk) {
          chunk=document.createElement("div");
          chunk.className="corner-stream";
          region.append(chunk); rows.push({row:chunk,order:1});
        }
        chunk.append(node);
      }
    }
    for (const {row} of rows) if (!row.firstElementChild && !row.textContent.trim()) row.style.display="none";
    const visible=rows.filter(r=>r.row.style.display!=="none").sort((a,b)=>a.order-b.order);
    visible.forEach(({row},i)=>row.style.gridRow=String(i+1));
    owner.append(region);
  }
  for (const p of placements.filter(v=>v.edge==="bottom")) {
    tableFloats?.shareFigureCorner(p);
    // Let body flow above an eligible bottom block. Reserve the open space
    // measured on this page and leave the established 5 pt figure end margin.
    const lower=p.page.getBoundingClientRect().top+pageHeight-5*96/72;
    const laneBottom=p.column.getBoundingClientRect().bottom;
    const figureBottom=p.figure.getBoundingClientRect().bottom;
    p.shellClearance=Math.max(0,laneBottom-figureBottom);
    const available=Math.min(lower-figureBottom,lower+5*96/72-laneBottom);
    if(available>0) p.slot.style.marginTop=available+"px";
  }
  const points=x=>Math.round(x*75)/100;
  return placements.map(p=>{
    const b=p.figure.getBoundingClientRect(),page=p.page.getBoundingClientRect(),column=p.column.getBoundingClientRect();
    return {number:p.number,page:Number(p.page.dataset.page),side:p.side,edge:p.edge,
      widthPt:points(b.width),topPt:points(b.top-page.top),bottomClearancePt:points(pageHeight+page.top-b.bottom),
      shellClearancePt:points(p.shellClearance||0),columnTopPt:points(column.top-page.top),float:getComputedStyle(p.figure).float};
  });
}
