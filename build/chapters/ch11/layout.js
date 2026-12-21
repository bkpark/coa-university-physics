const chr11 = {
  intro:"m58334", sections:["m58335","m58336","m58337","m58338"],
  reference:"https://openstax.org/books/university-physics-volume-1/pages/10-4-moment-of-inertia-and-rotational-kinetic-energy#CNX_UPhysics_10_04_RotInertia",
  torque:"https://phet.colorado.edu/sims/cheerpj/rotation/latest/rotation.html?simulation=torque"
};
const compact = value => value.textContent.replace(/\s+/gu," ").trim();
const boxPt = el => el.getBoundingClientRect().width * .75;
const inchRound = v => Math.round(v * 100) / 100;
const ownerPage = el => Number(el?.closest(".layout-page")?.dataset.page) || null;

function addInteractive(ch) {
  const notes = [...ch.querySelectorAll(".media-2")];
  if(notes.length !== 2) throw Error("Interactive source mismatch");
  function link(href,label) {
    const a = document.createElement("a");
    a.href = href;
    if(label) a.textContent = label;
    return a;
  }
  const sim = notes[0], video = notes[1];
  const launches = [[sim,chr11.torque,"Launch Torque"],[video,video.querySelector("a[data-kind]").href,"Watch Gyroscopic Precession"]];
  for(const [note,url,label] of launches) {
    const p=document.createElement("div");
    p.className="para interactive-launch";p.append(link(url,label));note.append(p);
  }
  const group=document.createElement("div");
  group.className="coa-interactive-preview";
  const image=new Image();
  image.src="media/phet-torque-intro-andrew-model-crop.png";
  image.alt="Model view from the Intro tab of Torque 1.13. A ladybug and a beetle ride at different distances from the center of a rotating disk. Green velocity arrows are tangent to their paths and magenta acceleration arrows point inward. A brake touches the rim.";
  const a=link(chr11.torque);a.append(image);
  const credit=document.createElement("div");credit.className="preview-credit";
  credit.textContent="PhET Interactive Simulations, University of Colorado Boulder (phet.colorado.edu). Executable available under CC BY 3.0 US. Ladybug by lalolalo. Bug Buddy by valessiobrito.";
  const caption=document.createElement("div");caption.className="preview-caption";
  caption.textContent="Intro tab of Torque 1.13, with velocity and acceleration vectors displayed.";
  group.append(a,caption,credit);sim.append(group);
  return image.decode();
}

function figureStyles(ch,info) {
  const figures=[...ch.querySelectorAll("figure")];
  // The two-column treatments protect fine linework and multistage comparisons.
  const wide = new Map([[1,481],[3,360],[12,408],[22,365]]);
  const below = new Set([1,22]);
  const artWidth = new Map([[7,164.7],[9,226.35],[10,220.6],[17,251.5],[18,190.8],[19,177],[20,251.5],[21,226.35]]);
  figures.forEach((f,i)=>{
    const n=i+1,im=f.querySelector("img"),example=f.closest(".example"),inList=!!f.closest(".example li");
    const inner=inList?215:example?238.5:251.5;
    const w=wide.get(n) || artWidth.get(n) || inner;
    f.dataset.number=n;f.dataset.flowMode=wide.has(n)?"span":example?"worked":"corner";
    if(!info.screenOnly && reviewedWorkedFloats.has(n)) f.dataset.reviewWorkedFloat="true";
    if(wide.has(n)) f.classList.add("wide");
    if(wide.has(n) && !below.has(n)) {
      f.classList.add("pilot-side-caption","side-caption");f.style.setProperty("--art-width",w+"pt");
    }
    f.style.maxWidth="100%";im.style.width=w+"pt";
  });
  for(const row of info.images){
    const parent=ch.querySelector("#"+CSS.escape(row.anchor)),image=parent?.querySelector("img");
    if(!image) throw Error("Missing source art "+row.anchor);
    if(!image.closest("figure")) {
      parent.classList.add("picture");
      const exercise=Number(parent.closest(".exercise")?.dataset.number);
      const scale=({32:.80,57:.95,58:.90,77:.875,97:.70})[exercise] || 1;
      image.style.width=(Math.min(row.width,222)*scale)+"pt";
    }
  }
  // Preserve the previously reviewed three-particle working and its velocity diagram.
  const fig=figures[10], prompt=fig.previousElementSibling,strategy=fig.nextElementSibling;
  if(!prompt.classList.contains("example-prompt-proof") || !strategy.querySelector("h4")) throw Error("Three-particle example source mismatch");
  prompt.classList.remove("wide");fig.classList.remove("wide");prompt.classList.add("pilot-keep");
  // The next two diagrams share a page. Preserve the first reference on that
  // page while letting both columns fill independently above the lower plate.
  const precession=figures[20],intro=precession.previousElementSibling;
  if(!intro.querySelector('a[href="#'+precession.id+'"]')) throw Error('Precession reference');
  intro.dataset.reservedFirstRef='21';
  const disk=figures[17], collision=disk.closest('.example');
  const withPrompt=document.createElement('div');
  withPrompt.className='pilot-keep';
  const [heading,prompt18]=collision.children;
  if(disk.previousElementSibling!==prompt18 || heading.tagName!=='H3') throw Error('Collision prompt mismatch');
  heading.before(withPrompt);withPrompt.append(heading,prompt18,disk);
  return figures;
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
    records.push(rec);
    if(width<=allotted)continue;
    if(key==="5117" && width<=237) {
      block.style.marginLeft="-22pt";block.style.width="calc(100% + 22pt)";
      block.dataset.listMarginFit="22";rec.mode="list inset reclaimed";continue;
    }
    const original=raw.querySelector('[data-math="'+key+'"] math');
    const cuts=safeOperators(original);
    const variants=[];
    for(let k=1;k<=Math.min(cuts.length,4);k++) {
      function choose(at,ls) {
        if(ls.length===k){variants.push(ls);return;}
        for(let i=at;i<cuts.length;i++)choose(i+1,[...ls,cuts[i]]);
      } choose(0,[]);
    }
    if(["5110","5112","5114"].includes(key)) {variants.length=0;variants.push([",1after"]);}
    if(key==="5184") {variants.length=0;variants.push(["⇒1"],["⇒1","=3"]);}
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
    const usable=tries.filter(t=>t.rec===rec && boxPt(t.node.querySelector("mjx-container > svg"))<=rec.limit)
      .sort((a,b)=>a.cut.length-b.cut.length || a.cut.filter(x=>!x.startsWith("=")).length-b.cut.filter(x=>!x.startsWith("=")).length || boxPt(a.node.querySelector("svg"))-boxPt(b.node.querySelector("svg")));
    if(usable.length){
      const t=usable[0];eq.querySelector("mjx-container > svg").replaceWith(t.node.querySelector("mjx-container > svg").cloneNode(true));
      rec.mode="multiline";rec.lines=t.cut.length+1;rec.cuts=t.cut;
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
        const top=!opening && (mid < (rect.top+rect.bottom)/2 || f.dataset.number==="15" || f.matches(".key-table-float")) && !selectedBottom.length;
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
    if(!["left","right"].includes(native) || Math.abs(b.width*.75-(item.side==="both"?524:251.5))>1)throw Error("Missing full-column native float "+item.id+" "+native);
    const collides=r=>Math.min(r.right,b.right)-Math.max(r.left,b.left)>1.55 && Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>1.55;
    const walker=document.createTreeWalker(page,NodeFilter.SHOW_TEXT);
    for(let t=walker.nextNode();t;t=walker.nextNode()) {
      if(block.contains(t)||!t.textContent.trim()||t.parentElement.closest("math,svg,mjx-container,[aria-hidden=true]"))continue;
      const range=document.createRange(),s=t.textContent;
      range.setStart(t,s.search(/\S/u));range.setEnd(t,s.trimEnd().length);
      if([...range.getClientRects()].some(collides))throw Error("Body text beside float "+item.id+" on page "+item.page+" "+s.slice(0,100));
    }
    for(const e of page.querySelectorAll("img,mjx-container > svg,table"))if(!block.contains(e)&&collides(e.getBoundingClientRect()))throw Error("Artwork or equation collides with "+item.id);
    const inner=block.matches("figure")?[block.querySelector("img"),block.querySelector("figcaption")]:[block.querySelector("table")];
    for(const e of inner){const c=e.getBoundingClientRect();
      if(c.left<b.left-1 || c.right>b.right+1 || c.top<b.top-1 || c.bottom>b.bottom+1)throw Error("Split float or caption "+item.id);}
    results.push({id:item.id,native,width:inchRound(b.width*.75),page:item.page});
  }
  return results;
}

function semanticText(root) {
  const c=root.cloneNode(true);
  c.querySelectorAll("nav[data-chapter-contents],.interactive-launch,.coa-interactive-preview,[aria-hidden=true]:not(svg)").forEach(e=>e.remove());
  for(const e of c.querySelectorAll(".math-source"))e.replaceWith(document.createTextNode("{M"+e.dataset.math+"}"));
  for(const e of c.querySelectorAll("img"))e.replaceWith(document.createTextNode("{I"+e.getAttribute("src")+"}"));
  return c.textContent.replace(/\s+/gu,"");
}

async function layoutForPrint(info) {
  const ch=document.getElementById("chapter-11");
  const raw=new DOMParser().parseFromString(await(await fetch("chapter.html")).text(),"text/html").getElementById(ch.id);
  const ids=[ch.id,...[...raw.querySelectorAll("[id]")].map(e=>e.id),"chapter-11-review","chapter-11-key-equations-title","chapter-11-key-equations-float"];
  const originals=[...raw.querySelectorAll(".math-source")].map(e=>({key:e.dataset.math,xml:new XMLSerializer().serializeToString(e.querySelector("math"))}));
  const review=prepareReview(ch);
  for(const a of ch.querySelectorAll('a[href^="#"]')){
    const id=a.hash.slice(1);if(document.getElementById(id))continue;
    if(id==="m58325")a.href="https://openstax.org/books/university-physics-volume-1/pages/10-introduction";
    else if(id==="m58329--CNX_UPhysics_10_04_RotInertia")a.href=chr11.reference;
    else throw Error("Unresolved cross reference "+id);
  }
  await addInteractive(ch);
  bindInlineSquareBracketSeams(ch);bindInlineMathTrailingPunctuation(ch);
  figureStyles(ch,info);
  const q77=ch.querySelector('.exercise[data-number="77"]');
  const diagram=q77.querySelector('.picture'), label=document.createElement('figcaption');
  const stem=q77.querySelector('.problem > .para'),word=[...stem.childNodes].find(n=>n.nodeType===3 && n.textContent.includes('As shown below'));
  if(!word || !diagram)throw Error('Expected Q77 source');
  const [before,after]=word.textContent.split('As shown below');
  const link=document.createElement('a');link.href='#figure-11-P77';link.textContent='Figure 11.P77';
  word.replaceWith(before+'As shown in ',link,after);
  const pf=document.createElement('figure');pf.id='figure-11-P77';pf.dataset.problemFigure='77';pf.dataset.number='77';pf.dataset.flowMode='corner';
  label.textContent='Figure 11.P77';label.style.textAlign='center';
  diagram.classList.remove('picture');q77.after(pf);pf.append(diagram,label);ids.push(pf.id);
  const challenge=ch.querySelector(".review-challenge h2"); if(challenge)challenge.dataset.pageStart="true";
  const records=await setMath(ch,raw);
  const imageAlts=[...ch.querySelectorAll("img")].map(e=>e.alt);
  const sourceSequence={images:[...ch.querySelectorAll("img")].map(e=>e.getAttribute("src")),figures:[...ch.querySelectorAll("figure")].map(e=>e.id),exercises:[...ch.querySelectorAll(".exercise[id]")].map(e=>e.id)};
  const mathOrder=[...ch.querySelectorAll(".math-source")].map(e=>e.dataset.math);
  const items=new Map(originals.map(r=>[r.key,r]));
  if(items.size!==339||mathOrder.length!==339)throw Error("Source formulas missing");
  const mathRecords=mathOrder.map(k=>items.get(k));
  coaStampExampleRules(ch);
  if (!info.screenOnly) ch.dataset.reviewFlow="true";
  const instructorPlan=prepareInstructorFloats(ch);
  const heights=paginateChapter(ch,instructorPlan);
  const standaloneFloats=finishFloats(ch);
  const instructorFloats=instructorPlan.place();
  standaloneFloats.push(...instructorFloats);
  positionWorkedFloats(ch);
  for (const f of ch.querySelectorAll(".worked-float-plane > figure"))
    standaloneFloats.push({id:f.id,number:Number(f.dataset.number),page:ownerPage(f),corner:f.dataset.floatCorner});
  const floatAudit=auditReservations(ch,standaloneFloats);
  const continuation=coaAuditExampleRules(ch,true);
  for(const [name,q] of Object.entries({images:"img",figures:"figure",exercises:".exercise[id]"})){
    const order=[...ch.querySelectorAll(q)].map(e=>name==="images"?e.getAttribute("src"):e.id);
    if(JSON.stringify(order)!==JSON.stringify(sourceSequence[name]))throw Error(name+" order or inventory changed");
  }
  const logicalChapter=sourceReadingOrder(ch);
  if(ch.querySelector('[data-mml-node="merror"]') || [...logicalChapter.querySelectorAll(".math-source")].map(e=>e.dataset.math).join()!==mathOrder.join())throw Error("Math order/parse failure");
  const missing=ids.filter(id=>!document.getElementById(id)); if(missing.length)throw Error("Missing IDs "+missing);
  const headings=[...ch.querySelectorAll("h1,h2,h3,h4,h5,h6")].map(compact);
  const geometric=[],pages=[...ch.querySelectorAll(".layout-page")],positions={};
  const rbox=(el,page)=>{const r=el.getBoundingClientRect(),b=page.getBoundingClientRect();return [r.x-b.x,r.y-b.y,r.width,r.height].map(x=>inchRound(x*.75));};
  for(const id of ids){const e=document.getElementById(id),p=e.closest(".layout-page");if(p)positions[id]={page:ownerPage(e),box:rbox(e,p)};}
  const figs=[...ch.querySelectorAll("figure")].map(f=>{
    const p=f.closest(".layout-page"),ref=ch.querySelector('a[href="#'+CSS.escape(f.id)+'"]');
    return {number:Number(f.dataset.number),id:f.id,page:ownerPage(f),referencePage:ownerPage(ref),mode:f.dataset.floatCorner||f.dataset.flowMode,box:rbox(f,p),art:rbox(f.querySelector("img"),p),caption:rbox(f.querySelector("figcaption"),p)};
  });
  const folios=pages.map(p=>{
    const texts=[...p.querySelectorAll("h1,h2,h3,h4")].map(compact);
    const defects=[];
    for(const el of p.querySelectorAll("img,mjx-container > svg,table,figure,.equation-number")){
      const b=physicalLane(el),r=rbox(el,p);
      if(!b||!r[2]||!r[3])continue;
      const lane=rbox(b,p), eq=el.matches("svg")&&el.closest(".equation"), num=eq?.querySelector?.(".equation-number");
      if(r[0]<lane[0]-1.1 || r[0]+r[2]>lane[0]+lane[2]+1.1 || r[1]<-1 || r[1]+r[3]>715 || (num&&el.getBoundingClientRect().right>num.getBoundingClientRect().left-1))
        defects.push({page:ownerPage(el),kind:el.tagName,key:el.closest(".math-source")?.dataset.math||el.closest("[id]")?.id,box:r,lane});
    }
    geometric.push(...defects);
    return {page:Number(p.dataset.page),height:inchRound(p.getBoundingClientRect().height*.75),headings:texts,rows:[...p.children].map(e=>e.matches(".full-band")?[inchRound(e.getBoundingClientRect().height*.75)]:[...e.children].map(c=>inchRound(c.getBoundingClientRect().height*.75)))};
  });
  const sectionStarts=chr11.sections.map(id=>{const e=document.getElementById(id),h=e.querySelector("h2"),p=h.closest(".layout-page");return {id,title:compact(h),page:ownerPage(h),box:rbox(h,p)};});
  for(const s of sectionStarts){const p=pages[s.page-1];if(s.box[0]>1||s.box[1]>25||[...p.querySelectorAll("[data-print-module]")].some(e=>e.dataset.printModule!==s.id))throw Error("Section boundary "+s.title);}
  const candidates=[...ch.querySelectorAll(".media-2[id]")].map(e=>({id:e.id,page:ownerPage(e),targets:[...e.querySelectorAll("a")].map(a=>a.getAttribute("href"))}));
  const table=ch.querySelector("table");
  const problemArt=[...ch.querySelectorAll('.exercise img,figure[data-problem-figure] img')].map(im=>{
    const e=im.closest('.exercise,figure'),p=e.closest('.layout-page');
    return {number:Number(e.dataset.number),page:ownerPage(im),box:rbox(im,p)};
  });
  const tableMeasures=[...ch.querySelectorAll('table')].map(t=>{
    const p=t.closest('.layout-page');return {page:ownerPage(t),box:rbox(t,p),rows:[...t.rows].map(tr=>[...tr.cells].map(td=>rbox(td,p)[2]))};
  });
  for(const source of raw.querySelectorAll(":scope > .module")){
    const actual=[...logicalChapter.querySelectorAll('[data-print-module="'+source.id+'"]')].map(semanticText).join("");
    const expected=semanticText(source);
    if(actual!==expected)throw Error("Teaching text, math or artwork changed in "+source.id);
  }
  const leafSequence=[...logicalChapter.querySelectorAll("img,.math-source,figcaption,table,tr,th,td,h1,h2,h3,h4,h5,h6")].map(e=>{
    if(e.matches(".math-source"))return "M:"+e.dataset.math;
    if(e.matches("img"))return "I:"+e.alt.replace(/\s+/g," ").trim();
    return e.tagName==="FIGCAPTION"?"CAPTION":e.tagName;
  });
  for(const rec of records){const e=ch.querySelector('[data-math="'+rec.key+'"]');rec.page=ownerPage(e);rec.finalWidth=inchRound(boxPt(e.querySelector("mjx-container > svg")));}
  const meteor=ch.querySelector('[data-math="5086"] mjx-container > svg'),mp=meteor.closest('.layout-page');
  const mrows=[...meteor.querySelectorAll('[data-mml-node="mtr"]')];
  const firstLetter=mrows[0].querySelector('[data-mml-node="mi"] use');
  const equalities=mrows.flatMap(row=>[...row.querySelectorAll('use[data-c="3D"]')]);
  const dot=mrows[5].querySelector('use[data-c="22C5"],use[data-c="B7"]');
  if(!firstLetter || equalities.length!==4 || !dot)throw Error('Meteor equation glyph structure');
  const equalXs=equalities.map(e=>rbox(e,mp)[0]),letter=rbox(firstLetter,mp);
  const meteorGeometry={page:ownerPage(meteor),widthPt:rbox(meteor,mp)[2],
    equalsXs:equalXs,baseLToEqualsPt:inchRound(equalXs[0]-letter[0]-letter[2]),
    finalDotIndentPt:inchRound(rbox(dot,mp)[0]-equalXs[0]),rows:mrows.length};
  if(Math.max(...equalXs)-Math.min(...equalXs)>.12 || meteorGeometry.finalDotIndentPt<5)throw Error('Meteor alignment or continuation indentation');
  return {precessionFlow:instructorPlan.precessionFlow,meteorGeometry,problemArt,tableMeasures,instructorFloats,workedFloatChecks:workedFloatChecks(ch),flowScan:scanColumnTails(ch),pages:pages.length,ids,mathRecords,imageAlts,headings,sourceSequence,leafSequence,sectionStarts,standaloneFloats,floatAudit,figures:figs,equations:records,interactives:candidates,review,continuation,folios,positions,tables:[],keyTable:{rows:table.rows.length,page:ownerPage(table)},geometric};
}
