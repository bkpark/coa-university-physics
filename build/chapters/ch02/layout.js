function addPrintLinks(ch, info, ids) {
  const entries=info.printLinks||[];
  if(!entries.length)return;
  const end=document.createElement("div");end.className="section chapter-end-links";
  const header=document.createElement("h2");header.textContent="Links";header.id=ch.id+"-print-links";
  end.append(header);ids.push(header.id);
  for(const [i,item] of entries.entries()){
    const a=[...ch.querySelectorAll('.media-2 a[href]')].find(e=>e.getAttribute('href')===item.href);
    if(!a)throw Error('Missing interactive source link: '+item.href);
    const target=item.target||item.href;
    a.href=target;
    const key=header.id+'-'+(i+1);ids.push(key);
    const note=a.closest('.media-2');note.classList.add('pilot-keep');
    const marker=document.createElement('sup');marker.className='chapter-link-marker';
    const jump=document.createElement('a');jump.href='#'+key;jump.textContent='['+(i+1)+']';jump.setAttribute('aria-label','Printed link '+(i+1));marker.append(jump);
    if(a.textContent.trim()===item.href) {
      a.dataset.sourceLinkText=a.textContent;a.textContent='Open '+item.title;a.classList.add('interactive-original-launch');
      a.after(marker);
    } else {
      a.after(marker);
    }
    const row=document.createElement('div');row.className='para';row.id=key;
    const url=document.createElement('a');url.href=target;url.textContent=target;
    row.append((i+1)+'. '+item.title,document.createElement('br'),url);end.append(row);
  }
  ch.querySelector('.chapter-review').append(end);
}

function addInteractive(ch,links,ids){
  const end=document.createElement('div');end.className='section chapter-end-links';
  const header=document.createElement('h2');header.textContent='Links';end.append(header);
  for(const [i,item] of links.entries()){
    const a=ch.querySelector('a[href="'+item.original+'"]');
    if(!a || !a.closest('.media-2'))throw Error('Missing interactive '+item.original);
    a.href=item.url;a.setAttribute('aria-label',item.title);
    const standalone=a.textContent.trim()===item.original;
    if(standalone){
      a.dataset.sourceLinkText=a.textContent;
      a.textContent='Open '+item.title;
      a.classList.add('interactive-original-launch');
    }
    const id='chapter-2-link-'+(i+1);ids.push(id);
    const marker=document.createElement('sup');marker.className='chapter-link-marker';
    const ref=document.createElement('a');ref.href='#'+id;ref.setAttribute('aria-label','Chapter link '+(i+1));ref.textContent='['+(i+1)+']';marker.append(ref);a.after(marker);
    if(!standalone){
      const launch=document.createElement('div');launch.className='para interactive-launch';
      const visible=document.createElement('a');visible.href=item.url;visible.textContent='Open '+item.title;launch.append(visible);
      const note=a.closest('.media-2'), paragraph=a.closest('.para,p');
      if([...note.querySelectorAll('a')].some(link=>link.hasAttribute('data-source-link-text')||link.textContent.trim()===link.getAttribute('href')) && paragraph)paragraph.after(launch);
      else note.append(launch);
    }
    a.closest('.media-2').classList.add('controls-preview');
    if (item.title === 'Normal Modes') a.closest('.media-2').classList.add('wide');
    const preview=document.createElement('div');preview.className='coa-interactive-preview';
    const imageLink=document.createElement('a');imageLink.href=item.url;
    imageLink.setAttribute('aria-label','Open '+item.title+' simulation');
    const thumb=document.createElement('img');thumb.src='media/'+item.image;thumb.alt=item.alt;
    imageLink.append(thumb);
    const credit=document.createElement('p');credit.className='preview-credit';
    const license=document.createElement('a');license.href='https://creativecommons.org/licenses/by/4.0/';license.textContent='CC BY 4.0';
    credit.append(item.title+' '+item.release+'. Simulation by PhET Interactive Simulations, University of Colorado Boulder. Cropped views, ',license,'.');
    preview.append(imageLink,credit);a.closest('.media-2').append(preview);
    const row=document.createElement('div');row.id=id;row.className='para';
    const print=document.createElement('a');print.href=item.url;
    // Keep the simulation slug intact so copy/paste retains its literal hyphen.
    const slash=item.url.lastIndexOf('/')+1, name=document.createElement('span');
    name.style.whiteSpace='nowrap';name.textContent=item.url.slice(slash);
    print.append(item.url.slice(0,slash),document.createElement('wbr'),name);
    row.append((i+1)+'. '+item.title,document.createElement('br'),print);end.append(row);
  }
  ch.querySelector('.chapter-review').append(end);
}

const sections = ["m58277", "m58278", "m58279", "m58280"];
const compact = value => value.textContent.replace(/\s+/gu," ").trim();
const boxPt = el => el.getBoundingClientRect().width * .75;
const inchRound = v => Math.round(v * 100) / 100;
const ownerPage = el => Number(el?.closest(".layout-page")?.dataset.page) || null;

function figureStyles(ch,info) {
  const sizes = new Map(info.images.map(x=>[x.anchor,x]));
  for (const [i,figure] of [...ch.querySelectorAll("figure:not([data-local-diagram])")].entries()){
    const n=i+1,worked=figure.closest(".example,.note"),review=figure.closest(".chapter-review");
    const image=figure.querySelector("img");
    if(!image)throw Error("Figure has no artwork "+figure.id);
    const measure=worked?238.5:review?227.5:251.5;
    const old=sizes.get(image.closest(".media[id]")?.id)||{};
    const ratio=image.naturalWidth/image.naturalHeight;
    const wide=n===1||old.width>measure*1.12 && ![16,18,21,22].includes(n) && !worked && !review;
    const width=wide?Math.min(old.width||435,484,420*ratio):
      /(?:photo|photograph)/i.test(image.alt) && measure/ratio<414 ? measure : Math.min(old.width||measure,measure,425*ratio);
    figure.dataset.number=n;
    figure.dataset.flowMode=wide?"span":worked||review?"worked":"corner";
    image.style.width=width+"pt";
    if(wide)figure.classList.add("wide");
    if(n===3 || n===9 || n===20 || n===32) {
      figure.classList.remove("wide");
      image.style.width=measure+"pt";
    }
    if (n === 12 || n === 15) image.style.width = (n === 12 ? 480.96 : 238.5) * 0.90 + "pt";
    if (n === 13) image.style.width = "490pt";
    if (n === 28) image.style.width = (238.5 * 0.8) + "pt";
    if ([14,16,17,19,24,29,31].includes(n)) {
      const artwork = n === 31 ? 524 * 0.60 : n === 29 ? 404.73 * 0.8 : n === 24 ? 524 * 0.8 : n === 14 ? 350 : 524 * 0.65;
      image.style.width = artwork + "pt";
      figure.classList.add("side-caption", "pilot-side-caption");
      figure.style.setProperty("--art-width", artwork + "pt");
    }
    if(n===5 || n===7 || n===11) {
      // Scale the artwork, leaving the remaining printable width for the caption.
      const artWidth=(n===5 ? 369.54 : n===7 ? 436.99 : 481)*0.9;
      image.style.width=artWidth+"pt";
      figure.classList.add("side-caption","pilot-side-caption");
      figure.style.setProperty("--art-width",artWidth+"pt");
    }
  }
  for(const item of info.images){
    const media=document.getElementById(item.anchor),image=media?.querySelector("img");
    if(!image)throw Error("Missing source artwork "+item.anchor);
    if(!image.closest("figure")){media.classList.add("picture");image.style.width=Math.min(223,item.width)+"pt";}
  }
  const q62Art = ch.querySelector("#m58280--fs-id1167131282537 img");
  q62Art.style.width = (parseFloat(q62Art.style.width) * 0.95) + "pt";
  for(const wrap of ch.querySelectorAll(".module .table-wrap")){
    const table=wrap.querySelector("table");
    if(!table)continue;
    // Table structures with more than two populated columns need a full-width measure.
    const columns=Math.max(...[...table.rows].map(r=>[...r.cells].reduce((a,c)=>a+c.colSpan,0)));
    if(columns>2)wrap.classList.add("wide");
    else if(wrap.id && !wrap.closest(".example,.note"))wrap.classList.add("key-table-float");
  }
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
    let allotted=251.5-(eq.closest(".exercise-body")?24:0)-(eq.closest(".example,.note")?13:0)-(eq.closest("li")?22:0)-(display?.querySelector(".equation-number")?39:0)-2;
    if (key === '806') {
      // The 39pt generic fixed allowance exceeds the width of this printed number.
      const number = display.querySelector('.equation-number');
      const gap = parseFloat(getComputedStyle(display).columnGap) || 0;
      allotted = 238.5 - boxPt(number) - gap * .75 - 2;
    }
    // Use the side-caption measure for its five-vector sum, including trailing punctuation.
    if (key === "370" && eq.closest("figure[data-number='11'] figcaption")) allotted = 77;
    const width=boxPt(rendered);
    if(!display && width<=allotted)continue;
    const rec={key,width:inchRound(width),limit:inchRound(allotted),mode:"column",lines:1};
    records.push(rec);
    if(width<=allotted)continue;
    const original=raw.querySelector('[data-math="'+key+'"] math');
    // In aligned equality tables the middle cell contains only an equals sign.
    // A normal relation space on each side preserves the original row alignment
    // and can keep the grid in its worked-example column at full size.
    const table = original.querySelector(':scope > mtable');
    const relationTable = table && [...table.children].every(row =>
      row.children.length === 3 && row.children[1].textContent.trim() === '=');
    const localGrid = relationTable ? original.cloneNode(true) : null;
    if (localGrid) localGrid.querySelector('mtable').setAttribute('columnspacing', '0.28em');
    if(localGrid){
      const node=eq.cloneNode(false);node.append(localGrid);host.append(node);
      tries.push({rec,cut:["source rows"],node,eq,unit:eq.parentElement,mark:null,customRows:localGrid.querySelectorAll("mtr").length});
    }
    if (key==="344") {
      const grid=original.cloneNode(true), table=grid.querySelector("mtable");
      table.setAttribute("columnspacing","0.3em");
      const row=table.children[1], rhs=row.lastElementChild;
      const third=[...rhs.children].find(n=>n.localName==="mn" && n.textContent==="3");
      const nextTerm=third?.previousElementSibling?.previousElementSibling;
      if (nextTerm?.textContent!=="+") throw Error("Unexpected D3 term in Example 2.1");
      const continuation=row.cloneNode(false), label=row.firstElementChild.cloneNode(false);
      const values=rhs.cloneNode(false);
      const indent=document.createElementNS(grid.namespaceURI,"mspace");
      indent.setAttribute("width","1em"); values.append(indent);
      for(let term=nextTerm;term;) {
        const following=term.nextElementSibling;values.append(term);term=following;
      }
      continuation.append(label,values);row.after(continuation);
      const node=eq.cloneNode(false);node.append(grid);host.append(node);
      tries.push({rec,cut:["before D3"],node,eq,unit:eq.parentElement,mark:null,customRows:table.children.length});
    }
    if (key === '559' || key === '560') {
      const grid = original.cloneNode(false), outer = mathElement('mtable');
      outer.setAttribute('columnalign','left');
      outer.setAttribute('rowspacing','0.35em');
      const terms = [...original.firstElementChild.children];
      const split = terms.findIndex(t => t.textContent === String.fromCodePoint(0x21d2));
      if (split !== 2 || !terms[0].querySelector('mtable')) throw Error('Unexpected coordinate result '+key);
      for (const segment of [terms.slice(0,1), terms.slice(split)]) {
        const row = mathElement('mtr'), cell = mathElement('mtd');
        cell.append(...segment.map(t=>t.cloneNode(true))); row.append(cell); outer.append(row);
      }
      grid.append(outer);
      const node=eq.cloneNode(false);node.append(grid);host.append(node);
      tries.push({rec,cut:['coordinate result below'],node,eq,unit:eq.parentElement,mark:null,customRows:3});
    }
    const cuts=safeOperators(original);
    const variants=[];
    for(let k=1;k<=Math.min(cuts.length,4);k++) {
      function choose(at,ls) {
        if(ls.length===k){variants.push(ls);return;}
        for(let i=at;i<cuts.length;i++)choose(i+1,[...ls,cuts[i]]);
      } choose(0,[]);
    }
    if (!display && !original.querySelector("mtr") && [...original.querySelectorAll("mo")].some(e=>e.textContent.trim()==="=")) {
      variants.push(["=1after"]);
    }
    for(const cut of (key === '587' ? [['=2','=3']] : variants.slice(0,100))) {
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
      const figures=[...lane.querySelectorAll('figure[data-flow-mode="corner"],.key-table-float:not([data-flow-mode="reserved"])')];
      if(!figures.length)continue;
      const row=lane.parentElement,side=lane===row.firstElementChild?"left":"right";
      const rect=lane.getBoundingClientRect();
      // A zero-width position anchor retains each tag in source order. The float
      // spacer reserves its full rectangular measure in the column's actual flow.
      const selectedTop=[],selectedBottom=[];
      for(const f of figures) {
        const fb=f.getBoundingClientRect(),mid=(fb.top+fb.bottom)/2;
        const opening=!!lane.querySelector('[data-page-start] h2, .objectives') && side==="left";
        const top=!opening && (mid < (rect.top+rect.bottom)/2 || f.matches(".key-table-float")) && !selectedBottom.length;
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
      const space=right.querySelector('.worked-float-space'), scope=anchor.closest('.example')||row.firstElementChild;
      const ref=scope.querySelector('a[href="#'+CSS.escape(block.id)+'"]') || (block.dataset.proseAnchor && scope.querySelector('#'+CSS.escape(block.dataset.proseAnchor)));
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
    const inner=block.matches("figure")?[block.querySelector("img"),block.querySelector("figcaption")] : block.matches(".check-understanding") ? [...block.children] : [block.querySelector("table")];
    for(const e of inner){const c=e.getBoundingClientRect();
      if(c.left<b.left-1 || c.right>b.right+1 || c.top<b.top-1 || c.bottom>b.bottom+1)throw Error("Split float or caption "+item.id);}
    results.push({id:item.id,native,width:inchRound(b.width*.75),page:item.page});
  }
  return results;
}

function semanticText(root) {
  const c=root.cloneNode(true);
  c.querySelectorAll("nav[data-chapter-contents],.interactive-launch,.coa-interactive-preview,.chapter-link-marker,[aria-hidden=true]:not(svg)").forEach(e=>e.remove());
  for(const e of c.querySelectorAll("[data-source-link-text]")) e.textContent=e.dataset.sourceLinkText;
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
  for(const page of pages){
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
  const ch=document.getElementById("chapter-2");
  const raw=new DOMParser().parseFromString(await(await fetch("chapter.html")).text(),"text/html").getElementById(ch.id);
  const ids=[ch.id,...[...raw.querySelectorAll("[id]")].map(e=>e.id),"chapter-2-review","chapter-2-key-equations-title","chapter-2-key-equations-float"];
  const originals=[...raw.querySelectorAll(".math-source")].map(e=>({key:e.dataset.math,xml:new XMLSerializer().serializeToString(e.querySelector("math"))}));
  const review=prepareReview(ch);
  // const externalSections={m58360:'15-introduction',m58374:'17-introduction'};
  if(info.interactiveLinks.length) addInteractive(ch,info.interactiveLinks,ids);
  addPrintLinks(ch,info,ids);
  const simulation = ch.querySelector('a[href="https://phet.colorado.edu/en/simulations/vector-addition"]');
  const preview = document.createElement("div");
  preview.className = "coa-interactive-preview";
  const launch = document.createElement("a");
  launch.href = simulation.href;
  const thumbnail = document.createElement("img");
  thumbnail.src = "media/phet-vector-addition-1.0.0-controls.png";
  thumbnail.alt = "Two perpendicular vectors of magnitude 12.0 meet head to tail, one pointing right and one up. Their resultant points diagonally up and right and has magnitude 17.0.";
  thumbnail.style.cssText = "height:auto;display:block";
  launch.append(thumbnail);
  const credit = document.createElement("p");
  credit.className = "preview-credit";
  const license = document.createElement("a");
  license.href = "https://creativecommons.org/licenses/by/4.0/";
  license.textContent = "CC BY 4.0";
  credit.append("Vector Addition 1.0.0, PhET Interactive Simulations, University of Colorado Boulder. Cropped, ", license, ".");
  preview.append(launch,credit);
  simulation.closest(".media-2").classList.add("vector-preview-box");
  const callout = simulation.closest(".media-2");
  const invitation = document.createElement("div");
  invitation.className = "vector-invitation";
  invitation.append(...callout.childNodes);
  callout.append(invitation, preview);
  await Promise.all([...ch.querySelectorAll('.coa-interactive-preview img')].map(image=>image.decode()));
  for(const link of ch.querySelectorAll('a[href^="#"]')) {
    const id=link.hash.slice(1);
    if(document.getElementById(id))continue;
    if(!info.externalTargets[id])throw Error("Unresolved incoming textbook reference "+id);
    link.href=info.externalTargets[id];
  }
  bindInlineSquareBracketSeams(ch);bindClosingPunctuation(ch);const unitKeeps=bindPrintQuantities(ch);
  const endMatter=ch.querySelector('.chapter-review');
  const originalReview=semanticText(endMatter);
  figureStyles(ch,info);
  if(semanticText(endMatter)!==originalReview)throw Error('Chapter review content changed');
  const printGrids = await (await fetch('section24-print-math.json')).json();
  const changedMath = [];
  for (const [key, xml] of Object.entries(printGrids)) {
    const holder = ch.querySelector('[data-math="'+key+'"]');
    MathJax.typesetClear([holder]);
    holder.replaceChildren(document.importNode(new DOMParser().parseFromString(xml,'application/xml').documentElement,true));
    changedMath.push(holder);
  }
  await MathJax.typesetPromise(changedMath);
  const records=await setMath(ch,raw);
  const imageAlts=[...ch.querySelectorAll("img")].map(e=>e.alt);
  const sourceSequence={images:[...ch.querySelectorAll("img")].map(e=>e.getAttribute("src")),figures:[...ch.querySelectorAll("figure")].map(e=>e.id),exercises:[...ch.querySelectorAll(".exercise[id]")].map(e=>e.id)};
  const mathOrder=[...ch.querySelectorAll(".math-source")].map(e=>e.dataset.math);
  const items=new Map(originals.map(r=>[r.key,r]));
  if(items.size!==info.math||mathOrder.length!==info.math)throw Error("Source formulas missing");
  const mathRecords=mathOrder.map(k=>items.get(k));
  coaStampExampleRules(ch);
  const tracked=sections.map(moduleId=>[moduleId,[...ch.querySelectorAll('#'+moduleId+' .para,#'+moduleId+' p')].map((node,i)=>{
    node.dataset.paragraphModule=moduleId;node.dataset.sectionParagraph=String(i);
    return node.textContent;
  })]);
  paginateChapter(ch);

  const standaloneFloats=finishFloats(ch);
  positionChapterPlates(ch);
  const facingFigures=[...ch.querySelectorAll('.worked-float-plane > figure')].map(f=>({id:f.id,page:ownerPage(f)}));
  const reviewPlates=[...ch.querySelectorAll('.review-span-plane > [data-float-corner]')].map(f=>({id:f.id,page:ownerPage(f)}));
  const floatAudit=auditReservations(ch,[...standaloneFloats,...facingFigures,...reviewPlates]);
  const paragraphAudits=Object.fromEntries(tracked.map(([id,originals])=>[id,auditSectionParagraphs(chapterInReadingOrder(ch),originals,id)]));

  const continuation=coaAuditExampleRules(ch,true);
  const logical=chapterInReadingOrder(ch);
  for(const [name,q] of Object.entries({images:"img",figures:"figure",exercises:".exercise[id]"})){
    const order=[...logical.querySelectorAll(q)].map(e=>name==="images"?e.getAttribute("src"):e.id);
    if(JSON.stringify(order)!==JSON.stringify(sourceSequence[name]))throw Error(name+" order or inventory changed");
  }
  if(ch.querySelector('[data-mml-node="merror"]') || [...logical.querySelectorAll(".math-source")].map(e=>e.dataset.math).join()!==mathOrder.join())throw Error("Math order/parse failure");
  const missing=ids.filter(id=>!document.getElementById(id)); if(missing.length)throw Error("Missing IDs "+missing);
  const headings=[...logical.querySelectorAll("h1,h2,h3,h4,h5,h6")].map(compact);
  const geometric=[],pages=[...ch.querySelectorAll(".layout-page")],positions={};
  const rbox=(el,page)=>{const r=el.getBoundingClientRect(),b=page.getBoundingClientRect();return [r.x-b.x,r.y-b.y,r.width,r.height].map(x=>inchRound(x*.75));};
  for(const id of ids){const e=document.getElementById(id),p=e.closest(".layout-page");if(p)positions[id]={page:ownerPage(e),box:rbox(e,p)};}
  const figs=[...ch.querySelectorAll("figure:not([data-problem-figure],[data-local-diagram])")].map(f=>{
    const p=f.closest(".layout-page"),ref=ch.querySelector('a[href="#'+CSS.escape(f.id)+'"]');
    return {number:Number(f.dataset.number),id:f.id,page:ownerPage(f),referencePage:ownerPage(ref),mode:f.dataset.floatCorner||f.dataset.flowMode,box:rbox(f,p),art:rbox(f.querySelector("img"),p),caption:rbox(f.querySelector("figcaption"),p)};
  });
  const folios=pages.map(p=>{
    const texts=[...p.querySelectorAll("h1,h2,h3,h4")].map(compact);
    const defects=[];
    for(const el of p.querySelectorAll("img,mjx-container > svg,table,figure,.equation-number")){
      const facing=el.closest(".worked-float-anchor");
      const plane=el.closest('.review-span-plane');
      const corner=plane?.firstElementChild.dataset.floatCorner;
      const b=plane ? (corner.endsWith('-left')?p.querySelector('.print-column'):corner.endsWith('-right')?p.querySelector('.column-row > :last-child'):p) :
        facing?facing.closest(".column-row").lastElementChild:el.closest(".print-column,.full-band"),r=rbox(el,p);
      if(!b||!r[2]||!r[3])continue;
      const lane=rbox(b,p), eq=el.matches("svg")&&el.closest(".equation"), num=eq?.querySelector?.(".equation-number");
      if(r[0]<lane[0]-1.1 || r[0]+r[2]>lane[0]+lane[2]+1.1 || r[1]<-1 || r[1]+r[3]>715 || (num&&el.getBoundingClientRect().right>num.getBoundingClientRect().left-1))
        defects.push({page:ownerPage(el),kind:el.tagName,key:el.closest(".math-source")?.dataset.math||el.closest("[id]")?.id,box:r,lane});
    }
    for(const svg of p.querySelectorAll(".instructor-key-table td mjx-container > svg")) {
      const cell=svg.closest("td").getBoundingClientRect(), ink=svg.getBoundingClientRect();
      if(ink.left<cell.left-1 || ink.right>cell.right+1)
        defects.push({page:ownerPage(svg),kind:"key-equation-cell",key:svg.closest(".math-source")?.dataset.math});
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
  const candidates=[...ch.querySelectorAll(".media-2[id]")].map(e=>({id:e.id,page:ownerPage(e),targets:[...e.querySelectorAll("a")].map(a=>a.getAttribute("href"))}));
  const keyTables=[...ch.querySelectorAll(".instructor-key-table table")];
  for(const source of raw.querySelectorAll(":scope > .module")){
    const actual=[...logical.querySelectorAll('[data-print-module="'+source.id+'"]')].map(semanticText).join("");
    const expected=semanticText(source);
    if(actual!==expected)throw Error("Teaching text, math or artwork changed in "+source.id);
  }
  const leafSequence=[...logical.querySelectorAll("img,.math-source,figcaption,caption,table,tr,th,td,h1,h2,h3,h4,h5,h6")].filter(e=>!e.closest("[data-print-repeat]")).map(e=>{
    if(e.matches(".math-source"))return "M:"+e.dataset.math;
    if(e.matches("img"))return "I:"+e.alt.replace(/\s+/g," ").trim();
    return ["FIGCAPTION","CAPTION"].includes(e.tagName)?"CAPTION":e.tagName;
  });
  for(const rec of records){const e=ch.querySelector('[data-math="'+rec.key+'"]');rec.page=ownerPage(e);rec.finalWidth=inchRound(boxPt(e.querySelector("mjx-container > svg")));}
  return {unitKeeps,paragraphAudits,physicalGaps,gapFlags,pages:pages.length,ids,mathRecords,imageAlts,headings,sourceSequence,leafSequence,sectionStarts,standaloneFloats,floatAudit,figures:figs,equations:records,interactives:candidates,review,continuation,folios,positions,tables:[...ch.querySelectorAll("table")].map(t=>({page:ownerPage(t),box:rbox(t,t.closest(".layout-page")),rows:t.rows.length,cellPresence:[...t.rows].map(row=>[...row.cells].map(c=>Boolean(c.textContent.trim()||c.querySelector("img,.math-source")))),cols:[...t.rows[0].cells].map(c=>inchRound(boxPt(c)))})),keyTable:{rows:keyTables.reduce((n,t)=>n+t.rows.length,0),page:ownerPage(keyTables[0]),segments:keyTables.map(t=>({page:ownerPage(t),rows:t.rows.length,cols:[...t.rows[0].cells].map(c=>inchRound(boxPt(c)))}))},geometric};
}
