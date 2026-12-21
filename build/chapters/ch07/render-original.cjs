const fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const {chromium}=require('playwright');
const n=Number(process.argv[2]),pass=process.argv[3]||'pass1';
const group=process.env.COA_PROOF_RUN||'volume-two-column-review-01';
if(!/^volume-two-column-[a-z0-9-]+$/.test(group))throw Error('Invalid run folder');
const run=group+'/ch'+String(n).padStart(2,'0');
if(!Number.isInteger(n)||n<1||n>17||n===14)throw Error('Expected a new chapter number');
if(!/^pass\d+$/.test(pass))throw Error('Expected run and pass names');
const base=path.resolve(process.env.COA_SOURCE_VECTOR_BUILD),out=path.join(base,'runs',run);
const info=JSON.parse(fs.readFileSync(path.join(out,'input.json'),'utf8'));
const file=path.join(process.env.COA_LEGACY_OUTPUT,pass+'.pdf');if(fs.existsSync(file))throw Error('PDF exists');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const f=path.resolve(base,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!f.startsWith(base+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.COA_CHROME});
 try{
 const page=await browser.newPage({viewport:{width:699,height:1000}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(origin+'/runs/'+run+'/chapter.html');await page.evaluate(()=>MathJax.startup.promise);await page.evaluate(()=>document.fonts.ready);
 await page.emulateMedia({media:'print'});
 await page.addStyleTag({content:fs.readFileSync(path.join(__dirname,'styles','layout.css'),'utf8').replaceAll('#chapter-14', '#chapter-'+n)+fs.readFileSync(path.join(__dirname,'pagination','layout.css'),'utf8')});
 await page.addScriptTag({path:path.join(__dirname,'pagination','paginate-chapter6-edge.js')});
 await page.addStyleTag({content:'[data-layout-calculation=display]{display:block;margin:4pt 0 3pt;text-align:left;} .chapter-end-links a{overflow-wrap:anywhere}'});
 await page.addStyleTag({content:'.math-source:not([data-body-math]) mjx-container[jax="SVG"] :is(use,path)[data-c]:not(.coa-keep-ink *) {stroke:none}'});
 await page.evaluate(()=>{const h=document.querySelector('.chapter-review > h2');if(!h||h.id)throw Error('Unexpected review anchor');h.id='chapter-7-review'; for(const title of document.querySelectorAll('.chapter > .module > h2')){const m=title.textContent.trim().match(/^7[.]([1-4])[ ]/);if(m&&!title.id)title.id='chapter-7-section-'+m[1];}});
 const targets=await page.evaluate(()=>[...document.querySelectorAll('main .chapter[id],main .chapter [id]')].map(e=>e.id));
 const report=await page.evaluate((sizes)=>{
   const ch=document.querySelector('.book-group.chapter');const ref=[],spans=[],equations=[];
   if(sizes.fitPlates)ch.dataset.fitPlates='true';
   if(sizes.repeatHeaders)ch.dataset.repeatHeaders='true';
   const originalNodes=selector=>[...ch.querySelectorAll(selector)].filter(e=>!e.closest('[data-print-repeat]'));
   const textSnapshot=()=>{
     if(!ch.querySelector('[data-print-repeat],[data-chapter-contents]'))return ch.textContent.replace(/\s+/g,'');
     const copy=ch.cloneNode(true);for(const node of copy.querySelectorAll('[data-print-repeat],[data-chapter-contents]'))node.remove();
     return copy.textContent.replace(/\s+/g,'');
   };
const tf=ch.querySelector('img[src*="07_02_Train"]').closest('figure'), ts=ch.querySelector('#m58308--fs-id1165038031612');
 if(!tf||!ts||tf.parentElement!==ts.parentElement)throw Error('Train placement anchor');
 ts.before(tf);

const flow7=[];
 function reflowAboveFigure(anchor,heading){
   const f=ch.querySelector('#'+anchor), next=f?.nextElementSibling;
   if(!next||!next.matches('.para')||!next.textContent.trim().startsWith(heading))throw Error('Figure reflow anchor '+anchor);
   f.before(next);flow7.push(anchor);
 }
 reflowAboveFigure('m58719--CNX_UPhysics_07_01_Work','We choose to express the dot product');

 reflowAboveFigure('m58719--CNX_UPhysics_07_01_Mower','Figure 7.3(b) shows a person holding a briefcase');
 reflowAboveFigure('m58719--CNX_UPhysics_07_01_Mower','In Figure 7.3(c)');
 ch.querySelector('#m58719--CNX_UPhysics_07_01_Mower').dataset.figurePlacement='top-right-flow';
 ch.querySelector('#m58719--CNX_UPhysics_07_01_Spring').dataset.figurePlacement='top-right';
 reflowAboveFigure('m58719--CNX_UPhysics_07_01_Shelf','Strategy');
 reflowAboveFigure('m58719--CNX_UPhysics_07_01_VarForce','Strategy');

 reflowAboveFigure('m58309--CNX_UPhysics_07_03_HorsePull','According to this theorem');
 reflowAboveFigure('m58309--CNX_UPhysics_07_03_Ex2','Strategy');
 reflowAboveFigure('m58310--CNX_UPhysics_07_04_Pullup','Strategy');
 reflowAboveFigure('m58310--CNX_UPhysics_07_04_Ex2','Strategy');

   const preview=ch.querySelector('[data-review-preview]');if(!preview?.complete||preview.naturalWidth!==600)throw Error('PhET preview did not load');
   const before=textSnapshot(),originalIds=[...ch.querySelectorAll('[id]')].map(e=>e.id);
   for(const a of ch.querySelectorAll('a[href^="#"]')){
     const id=a.getAttribute('href').slice(1);
     if(!document.getElementById(id)){ref.push(id);a.href='https://volume-reference.invalid/'+encodeURIComponent(id);}
   }
   for(const {anchor,width,height} of sizes.images){
     const media=document.getElementById(anchor),im=media.querySelector('img');
     if(!im||!im.complete||!im.naturalWidth)throw Error(anchor);
     im.style.width=width+'pt';
     const fig=im.closest('figure'),ex=im.closest('.exercise');
     if(!fig)media.classList.add('picture');
     const available=ex?223:im.closest('.example,.note')?238:251;
     const label=fig?.querySelector('figcaption strong')?.textContent.trim();
     if(label==='Figure 7.2'){im.style.width=Math.min(width,251)*.92+'pt';}else if(label==='Figure 7.10'){fig.classList.add('wide','side-caption');fig.style.setProperty('--art-width','374pt');im.style.width='374pt';fig.dataset.fixedPlacement='true';} else if(label==='Figure 7.1'){fig.classList.add('wide');fig.dataset.fixedPlacement='true';}
     else {im.style.width=Math.min(width,available)+'pt';if(ex)ex.style.breakInside='avoid';}
   }
   for(const wrap of ch.querySelectorAll('.table-wrap')){
     if(wrap.querySelector('tr')?.children.length>=2||wrap.closest('.chapter-review'))wrap.classList.add('wide');
   }
   // Use the wide measure before considering any math scaling.
   for(const mj of ch.querySelectorAll('mjx-container')){
     if(mj.closest('table,.wide'))continue;
     const natural=mj.querySelector('svg').getBoundingClientRect().width;
     const limit=(mj.closest('.exercise')?285:mj.closest('.example,.note:not(.equation-callout)')?295:321)-(mj.closest('.equation')?.querySelector('.equation-number')?47:0)-(mj.closest('li')?28:0);
     if(natural<=limit || (mj.closest('.math-source').dataset.math==='3293' && natural<288))continue;
     const owner=mj.closest('.equation,.para,li,.definition');
     if(!owner)continue;
     (owner.closest('.exercise')||owner).classList.add('wide');
     equations.push({key:mj.closest('.math-source').dataset.math,width:natural});
   }
const review=ch.querySelector('.chapter-review > h2'); if(review?.textContent.trim()!=='Chapter Review')throw Error('No chapter review');review.classList.add('wide');review.dataset.sectionPageStart='review';
   for(const h of ch.querySelectorAll(':scope > .module > h2'))if(/^7\.[1-4]\s/.test(h.textContent.trim())){h.classList.add('wide');h.dataset.sectionModuleId=h.parentElement.id;h.dataset.sectionPageStart=h.textContent.trim().split(/\s+/)[0];}
   for(const key of ch.querySelectorAll('.chapter-key-terms,.key-equations,.chapter-end-links'))key.classList.add('wide'); for(const list of ch.querySelectorAll('.glossary-alphabetical'))list.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:21pt;align-items:start';
   for(const key of ch.querySelectorAll('.key-equations > .table-wrap'))key.classList.remove('wide');
   for(const f of ch.querySelectorAll('figure'))if(!f.classList.contains('wide')){f.style.breakInside='avoid';const cap=f.querySelector('figcaption'); if(cap)cap.style.textAlign='left';}
   for(const f of ch.querySelectorAll('.exercise figure')) {
     const cap=f.querySelector('figcaption'), label=cap?.querySelector('strong')?.textContent.trim();
     if(/^Figure\s+\d+\.P\d+$/i.test(label||'') && cap.textContent.trim()===label && f.dataset.captionAlign!=='left'){
       cap.style.textAlign='center'; f.dataset.problemFigureLabel='true';
     }
   }
   for(const h of ch.querySelectorAll('.example > h3')){
    const first=h.nextElementSibling;
    if(!first?.matches('.para'))continue;
    if(first.textContent.trim()===first.querySelector('h4')?.textContent.trim()&&first.nextElementSibling?.matches('.para')){
     const k=document.createElement('div');k.className='keep-solution-start';k.style.cssText='display:inline-block;width:100%;vertical-align:top;break-inside:avoid';const prompt=first.nextElementSibling;h.before(k);k.append(h,first,prompt);
    }else{
     const k=document.createElement('div');k.className='keep-solution-start';k.style.cssText='display:inline-block;width:100%;vertical-align:top;break-inside:avoid';h.before(k);k.append(h,first);
    }
   }
   for(const title of ch.querySelectorAll('.para > h4')){
    if(title.parentElement.textContent.trim()!==title.textContent.trim()||!title.parentElement.nextElementSibling)continue;
    title.parentElement.dataset.keepHeading='1';title.parentElement.style.breakAfter='avoid';
   }
   for(const e of ch.querySelectorAll('.equation:not(.wide)')){
    const l=e.previousElementSibling;
    if(!l?.matches('.para')||l.closest('.wide')||!/[,:]$|\b(?:yields?|gives?|becomes?|obtain|find)\s*$/i.test(l.textContent.trim())||l.textContent.length>520)continue;
    const k=document.createElement('div');k.className='keep-solution-start';k.style.cssText='display:inline-block;width:100%;break-inside:avoid;vertical-align:top';l.before(k);k.append(l,e);
   }

   for(const el of ch.querySelectorAll('.wide')){
     const prev=el.previousElementSibling;
     if(prev?.matches('h2,h3,h4'))prev.classList.add('wide');
   }
   // Keep ordered steps stable when a wide equation divides a list across bands.
   [...ch.querySelectorAll('li')].forEach((li,i)=>{
     li.dataset.printItem=i;
     if(li.parentElement.tagName==='OL')li.value=[...li.parentElement.children].indexOf(li)+(li.parentElement.start||1);
   });
   for(const ex of ch.querySelectorAll('.exercise'))if(ex.textContent.length>1400)ex.classList.add('long-exercise');
   const bands=[], stops=[...ch.querySelectorAll('h1,:scope > .unit,.wide')].filter(el=>!el.parentElement.closest('.wide'));
   const r=document.createRange();r.setStart(ch,0);
   function prose(end){
     if(end)r.setEndBefore(end);else r.setEnd(ch,ch.childNodes.length);
     let frag=r.cloneContents();
     if(!frag.textContent.trim()&&!frag.querySelector('img,mjx-container,[id]'))return;
     for(let p=r.commonAncestorContainer;p!==ch;p=p.parentElement){
       const wrap=p.cloneNode(false);wrap.append(frag);frag=wrap;
     }
     const band=document.createElement('div');band.className='column-band';band.append(frag);bands.push(band);
   }
   for(const stop of stops){
     prose(stop);r.setStartAfter(stop);
     const block=document.createElement('div');block.className='full-band';if(stop.dataset.sectionPageStart)block.dataset.sectionPageStart=stop.dataset.sectionPageStart;
     // Retain the original containing example/note/section as shallow wrappers.
     let item=stop.cloneNode(true);
     for(let parent=stop.parentElement;parent!==ch;parent=parent.parentElement){
       const wrap=parent.cloneNode(false);wrap.append(item);item=wrap;
     }
     block.append(item);bands.push(block);
   }
   prose(null);
   ch.replaceChildren(...bands);
   for(const ex of ch.querySelectorAll('.exercise')){
     const marker=ex.querySelector(':scope > .exercise-number'),first=ex.querySelector('.problem > .para');
     if(marker?.textContent.trim()&&first){first.prepend(marker);marker.classList.add('in-text-number');}
   }
   const reviewSrc=[...ch.children].find(p=>p.querySelector('.exercise[data-number="6"]')).cloneNode(true);
   paginateChapter(ch);
const printed=[...ch.children];
 const displayed=(q)=>[...ch.querySelectorAll('.exercise[data-number="'+q+'"]')].find(e=>e.id);
 const findIn=(q,src)=>[...src.querySelectorAll('.exercise[data-number="'+q+'"]')].find(e=>e.id);
 const firstCarrier=displayed(6).closest('.layout-page'),lastCarrier=ch.querySelector('.chapter-end-links').closest('.layout-page');
 const tail=printed.slice(printed.indexOf(firstCarrier),printed.indexOf(lastCarrier)),begin=findIn(6,reviewSrc);
 const splitStart=displayed(6);
 const prefixRange=document.createRange();prefixRange.selectNodeContents(splitStart.closest('.column-band'));prefixRange.setEndBefore(splitStart);
 const leftPrelude=prefixRange.cloneContents(); const retainedPrefix=false; const markerBefore=firstCarrier;
 if(!leftPrelude.textContent.trim())throw Error('Missing Q6 / chapter review prelude');


 const lastn=Number(lastCarrier.querySelector('.exercise').dataset.number),end=findIn(lastn,reviewSrc);
 const related=[...reviewSrc.querySelectorAll('.exercise[id]')].filter(e=>(begin.compareDocumentPosition(e)&4)&&(e.compareDocumentPosition(end)&4));
 const atBoundary=e=>{
  const section=e.closest('.section');if(!section||section.querySelector('.exercise[id]')!==e)return e;
  let k=section;while(k.previousElementSibling?.matches('h2,h3,h4'))k=k.previousElementSibling;return k;
 };
 const cuts=[begin,...related.map(atBoundary),end];
 const clone=(a,b)=>{
  const r=document.createRange();r.selectNodeContents(reviewSrc);r.setStartBefore(cuts[a]);r.setEndBefore(cuts[b]);let part=r.cloneContents();
  for(let q=r.commonAncestorContainer;q!==reviewSrc;q=q.parentElement){const v=q.cloneNode(false);v.append(part);part=v;}
  return part;
 };
 const exerciseMeasures=[], exerciseAudit=[]; let next=0;
 const pairedCuts=new Set(cuts.flatMap((e,i)=>(e.matches('.exercise')?e:e.querySelector('.exercise'))?.querySelector('[data-figure-placement="same-page-right"]')?[i+1]:[]));
 if(pairedCuts.size!==2)throw Error('Numbered same-page problem figure cuts missing');
 const q39=reviewSrc.querySelector('.exercise[data-number="39"] img');
 if(!q39)throw Error('No Q39 figure');
 if(sizes.q39Scale<1)q39.style.width=(parseFloat(q39.style.width)*sizes.q39Scale)+'pt';
 while(next<cuts.length-1){
  const np=document.createElement('div');np.className='layout-page';
  const band=document.createElement('div');band.className='full-band';band.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:21pt;align-items:start';
  for(let i=0;i<2;i++){const c=document.createElement('div');c.className='physical-flow-col';c.style.minWidth='0';band.append(c);}
  np.append(band); markerBefore.before(np);
  const record=[];
  const headingLimit=709.5;
  band.style.position='relative';
  let reserved=0, split=false, pairedNumber=null;
  function mount(col,start,end){
   col.replaceChildren(...(start===0?[leftPrelude.cloneNode(true)]:[]),clone(start,end));
   const f=col.querySelector('[data-figure-placement="same-page-right"]');
   if(f && col===band.firstElementChild){
    f.style.cssText+=';position:absolute;top:0;right:0;margin:0;width:calc((100% - 21pt)/2)';
    const a=f.querySelector('img'); a.style.maxWidth='100%';
    if(f.id.endsWith('p30'))a.style.width=(parseFloat(a.style.width)*.953)+'pt'; if(f.id.endsWith('p6'))a.style.width=(parseFloat(a.style.width)*sizes.q6Scale)+'pt';
   }
   if(reserved && col===band.lastElementChild)col.style.paddingTop=reserved+'pt';
  }
  for(const col of band.children){
   if(next===cuts.length-1)break;
   let best=next;
   for(let i=next+1;i<cuts.length;i++){
    mount(col,next,i);if(col.querySelector('.exercise[data-number="35"],.exercise[data-number="39"],.exercise[data-number="10"],.exercise[data-number="11"],.exercise[data-number="28"]')){const ids=[...col.querySelectorAll('.exercise[id]')].map(q=>+q.dataset.number);if(ids.length<9) exerciseMeasures.push([ids,col.getBoundingClientRect().height*.75]);}if(col.getBoundingClientRect().height*.75>headingLimit)break;best=i;
    if(col===band.firstElementChild && pairedCuts.has(i) && col.querySelector('[data-figure-placement=same-page-right][id$=p6]'))break;
   }
   if(best===next)throw Error('Unfit exercise '+next);
   mount(col,next,best);
   const splitFig=col.querySelector('[data-figure-placement="same-page-right"]');
   if(splitFig&&col===band.firstElementChild){
    reserved=splitFig.getBoundingClientRect().height*.75+6;
    split=true; pairedNumber=+splitFig.closest(".exercise").dataset.number;
    const expected=band.lastElementChild.getBoundingClientRect();
    if(Math.abs(expected.left-splitFig.getBoundingClientRect().left)>1)throw Error('Q30 figure does not occupy right column');
   }
   record.push([...col.querySelectorAll('.exercise[id]')].map(e=>Number(e.dataset.number)));next=best;
  }
  exerciseAudit.push(record);if(split && !record.flat().includes(pairedNumber+1))throw Error('Expected continuing exercise beside or beneath same-page illustration '+pairedNumber);
 }
 tail.forEach(p=>{if(!(retainedPrefix&&p===firstCarrier))p.remove();});
 const bookendPull=[];
 const preceding=lastCarrier.previousElementSibling;
 const endCol=preceding?.querySelector('.physical-flow-col:last-child');
 const startCarry=[...lastCarrier.querySelectorAll('.exercise[id]')];
 for(const exercise of startCarry){
   const owner=exercise.closest('.section.review-challenge');
   let destination=owner&&endCol?.querySelector('.section.review-challenge'); if(owner&&endCol&&!destination&&!endCol.textContent.trim()){destination=owner.cloneNode(false);destination.removeAttribute('id');endCol.append(destination);}
   if(!destination||destination.querySelector('[data-number="'+exercise.dataset.number+'"]'))break;
   const oldParent=exercise.parentElement,after=exercise.nextSibling;
   destination.append(exercise);
   if(endCol.getBoundingClientRect().height*.75>709.5){
     oldParent.insertBefore(exercise,after);break;
   }
   bookendPull.push([+exercise.dataset.number,endCol.getBoundingClientRect().height*.75]);
 }

 const finalLinksTrial={};
 const linkNote=lastCarrier.querySelector('.chapter-end-links');
 if(linkNote&&endCol&&!lastCarrier.querySelector('.exercise[id]')){
   const holder=linkNote.parentElement, next=linkNote.nextSibling;
   const oldHeight=endCol.getBoundingClientRect().height*.75;
   endCol.append(linkNote);
   const need=endCol.getBoundingClientRect().height*.75;
   Object.assign(finalLinksTrial,{rightBefore:oldHeight,rightWithLinks:need,capacity:709.5});
   if(need<=709.5){
     const oldIds=[...lastCarrier.querySelectorAll('[id]')];
     if(!lastCarrier.textContent.trim()&&oldIds.every(e=>[...ch.querySelectorAll('[id]')].some(x=>!lastCarrier.contains(x)&&x.id===e.id))){
       lastCarrier.remove();finalLinksTrial.placed=true;
     }else holder.insertBefore(linkNote,next);
   }else holder.insertBefore(linkNote,next);
 }
const orphan=lastCarrier.previousElementSibling;
 const firstLast=lastCarrier.querySelector('.column-band');
 if(orphan&&!tail.includes(orphan)&&firstLast){
  const lastSet=[...orphan.querySelectorAll('.exercise[id]')];
  if(lastSet.length===1){
   let child=lastSet[0], wrapper=firstLast.querySelector('.exercise[id]').parentElement;
   wrapper.prepend(child);
   if(firstLast.getBoundingClientRect().height*.75+lastCarrier.querySelector('.chapter-end-links').closest('.full-band').getBoundingClientRect().height*.75<=708){orphan.remove();}
   else orphan.querySelector('.physical-flow-col').append(child);
  }
 }

 // Remove only empty decorated boxes whose substantive counterpart retains their anchor.
 const emptyPaint=[];
 for(const m of [...ch.querySelectorAll('.example,.note,.exercise,.objectives')]){
  if(m.textContent.trim()||m.querySelector('img,mjx-container,table,svg'))continue;
  const good=[m,...m.querySelectorAll('[id]')].filter(x=>x.id).every(x=>[...ch.querySelectorAll('[id]')].some(z=>z!==x&&z.id===x.id&&!m.contains(z)&&z.textContent.trim()));
  if(good){emptyPaint.push(m.id);m.remove();}
 }

for(const np of [...ch.children]){
 const nx=np.nextElementSibling;
 if(!nx?.querySelector('[data-section-page-start]')||np.children.length!==1||!np.firstElementChild.matches('.column-band'))continue;
 const b=np.firstElementChild;
 if(b.getBoundingClientRect().height*.75>360)continue;
 b.style.columnFill='auto';b.style.height='710pt';
 const r=document.createRange();r.selectNodeContents(b);const box=b.getBoundingClientRect();
 if([...r.getClientRects()].some(x=>x.right>box.right+1||x.bottom>box.bottom+1)){b.style.removeProperty('height');b.style.removeProperty('column-fill');}
}

// Conservative rendered-page default: preserve natural text order while lifting a
// right-column figure that interrupts a paragraph continued from the left.
function applyAutomaticFigureCorners(ch) {
 const audit=[], extent=946, gap=28, epsilon=1;
 const rect=e=>e.getBoundingClientRect();
 const ranges=(e)=>{const r=document.createRange();r.selectNodeContents(e);return [...r.getClientRects()];};
 function rollback(el,css){if(css===null)el.removeAttribute('style');else el.setAttribute('style',css);}
 for(const page of ch.children) {
  const pn=[...ch.children].indexOf(page)+1;
  let applied=false;
  for(const figure of page.querySelectorAll('figure')) {
   const cap=figure.querySelector('figcaption'), art=figure.querySelector('img');
   if(!cap||!art)continue;
   const host=figure.closest('.column-band'), box=rect(figure), pg=rect(page), pixel=rect(art);
   const row={page:pn,figure:cap.querySelector('strong')?.textContent.trim(),id:figure.id,artTop:Math.round(pixel.top-pg.top),artHeight:Math.round(pixel.height),status:''};
   audit.push(row);
   const done=s=>row.status=s;
   if(figure.hasAttribute('data-fixed-placement')||figure.dataset.figurePlacement==='inline') {done('explicit fixed/inline');continue;}
   if(figure.id.includes('_Mower'))row.shape=[...figure.parentElement.children].map(e=>[e.tagName,e.className,e.id,e.textContent.trim().slice(0,40),[...e.children].map(f=>[f.tagName,f.className,f.textContent.trim().slice(0,30)])]); if(!host) {done('not a natural two-column band');continue;}
   if(figure.closest('.example,.exercise,.note')) {done('protected example/prompt/note context');continue;}
   const band=rect(host), middle=band.left+(band.width+gap)/2, rem=pg.top+extent-band.top;
   row.column=box.left>=middle-epsilon?'right':'left';
   if(figure.dataset.figurePlacement==='top-right-flow' && row.column==='right' && host===page.lastElementChild) {
     const neighbor=figure.nextElementSibling;
     if(neighbor?.matches('.example')&&neighbor.firstElementChild?.matches('.keep-solution-start')) {
       const isHeading=(e,name)=>e?.querySelector('h4')?.textContent.trim()===name;
       const candidates=[...neighbor.children].slice(1).filter(e=>isHeading(e,'Strategy')||isHeading(e,'Solution')).reverse();
       for(const cutBlock of candidates) {
         const prevS=host.getAttribute('style'),figS=figure.getAttribute('style');
         const after=neighbor.cloneNode(false);after.removeAttribute('id');
         while(neighbor.lastElementChild!==cutBlock.previousElementSibling) {
           const piece=neighbor.lastElementChild;
           after.prepend(piece);
           if(piece===cutBlock)break;
         }
         const hold=document.createElement('span');hold.setAttribute('aria-hidden','true');
         hold.style.cssText='display:block;break-before:column;height:'+(box.height+11)+'px';
         neighbor.after(hold,after);
         host.style.position='relative';host.style.columnFill='auto';host.style.height=rem+'px';
         figure.style.cssText+=';position:absolute;top:0;right:0;width:calc((100% - 21pt)/2);box-sizing:border-box;';
         const hr=rect(host),fr=rect(figure),nr=rect(neighbor),ar=rect(after),rr=rect(hold);
         const overflow=ranges(host).some(r=>r.right>hr.right+epsilon||r.bottom>hr.bottom+epsilon);
         if(!overflow&&nr.right<middle&&ar.left>=middle-epsilon&&ar.top>=fr.bottom&&Math.abs(fr.left-rr.left)<1.1) {
           const nextPage=page.nextElementSibling;
           const tail=nextPage && [...nextPage.querySelectorAll('.example[id]')].find(e=>e.id===neighbor.id);
           const nextTail=tail&&nextPage.nextElementSibling&&[...nextPage.nextElementSibling.querySelectorAll('.example[id]')].some(e=>e.id===neighbor.id);
           if(tail&&!nextTail&&tail.querySelectorAll('h3').length===0) {
             const moved=[...tail.childNodes];
             after.append(...moved);
             const remainder=ranges(host).some(r=>r.right>hr.right+epsilon||r.bottom>hr.bottom+epsilon);
             if(remainder)tail.append(...moved);
             else {
               const donor=tail.closest('.column-band');
               tail.remove();row.pulledExampleTail=true;row.tailCut=after.getBoundingClientRect().bottom-pg.top;
               if(donor && donor===nextPage.lastElementChild){
                 const donorStyle=donor.getAttribute('style'),db=rect(donor);
                 donor.style.columnFill='auto';
                 donor.style.height=(rect(nextPage).top+extent-db.top)+'px';
                 const dbox=rect(donor);
                 const fits=()=>!ranges(donor).some(x=>x.right>dbox.right+epsilon||x.bottom>dbox.bottom+epsilon);
                 if(!fits())rollback(donor,donorStyle);
                 else {
                   row.donorLeftFirst=true;
                   const choices=[...donor.querySelectorAll('.example[id]')],receiver=choices.at(-1);
                   const np=nextPage.nextElementSibling;
                   const rest=receiver&&np&&[...np.querySelectorAll('.example[id]')].find(e=>e.id===receiver.id);
                   if(rest&&!rest.querySelector('h3')){
                     const ns=[...rest.children], groups=[];
                     for(const e of ns) {
                       if(!groups.length||e.matches('.para:has(h4)'))groups.push([]);
                       groups.at(-1).push(e);
                     }
                     row.donorPull=[];
                     for(const group of groups){
                       const next=group.at(-1).nextSibling;
                       receiver.append(...group);
                       if(!fits()){for(const e of group)rest.insertBefore(e,next);break;}
                       row.donorPull.push(group[0].querySelector('h4')?.textContent.trim()||group[0].textContent.trim().slice(0,40));
                     }
                     if(!rest.textContent.trim())rest.remove();
                   }
                 }
               }
             }
           }
           done('top right; following blocks filled left');row.boundary=cutBlock.querySelector('h4')?.textContent.trim();row.afterY=Math.round(rect(art).top-pg.top);
           break;
         }
         rollback(host,prevS);rollback(figure,figS);while(after.firstChild)neighbor.append(after.firstChild);
         hold.remove();after.remove();
       }
       if(row.boundary){applied=true;continue;}
     }
   }
   if(box.top-band.top<16||pg.top+extent-box.bottom<18){done('already at band top or page bottom');continue;}
   if(applied||row.column!=='right'||host!==page.lastElementChild){done('no safe right-column top move');continue;}
   if(figure.dataset.figurePlacement==='top-right'&&figure.previousElementSibling?.matches('.equation-callout')&&figure.nextElementSibling?.matches('.para')) {
     const eq=figure.previousElementSibling, nr=figure.nextElementSibling;
     const prevS=host.getAttribute('style'),figS=figure.getAttribute('style');
     const spacer=document.createElement('span');spacer.setAttribute('aria-hidden','true');spacer.style.cssText='display:block;break-before:column;height:'+(box.height+9)+'px';
     nr.before(spacer);
     host.style.position='relative';host.style.columnFill='auto';host.style.height=rem+'px';
     figure.style.cssText+=';position:absolute;top:0;right:0;width:calc((100% - 21pt)/2);box-sizing:border-box;';
     const saved=eq.getAttribute('style');eq.style.marginBlock='2pt'; const er=rect(eq),hr=rect(host),sr=rect(spacer),fr=rect(figure),nx=rect(nr);
     const bad=ranges(host).some(r=>r.right>hr.right+epsilon||r.bottom>hr.bottom+epsilon);
     row.equationLeftTrial={box:[er.x,er.y-hr.y,er.width,er.height],spacer:[sr.x,sr.y-hr.y],body:[hr.width,hr.height],bad};
     if(!bad&&er.right<middle&&Math.abs(fr.left-sr.left)<1.1&&nx.left>=middle-epsilon&&nx.top>=fr.bottom){
       row.afterY=Math.round(rect(art).top-pg.top);done('top right; preceding lead-in and display left');applied=true;continue;
     }
     rollback(host,prevS);rollback(figure,figS);rollback(eq,saved);spacer.remove();
     const parent=figure.parentElement, previous=[...parent.childNodes];
     const orig=parent.getAttribute('style');
     const l=document.createElement('div'),r=document.createElement('div');
     const following=previous.slice(previous.indexOf(figure)+1);
     parent.style.cssText='position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:21pt;align-items:start;';
     host.style.cssText='column-count:1;columns:1;column-fill:auto;';
     parent.replaceChildren(l,figure,r);
     l.append(...previous.slice(0,previous.indexOf(figure)));r.append(...following);
     figure.style.cssText+=';position:absolute;top:0;right:0;width:calc((100% - 21pt)/2);box-sizing:border-box;';
     r.style.paddingTop=rect(figure).height+11+'px';
     const mx=rect(parent).top+rem, gl=rect(l), gr=rect(r);
     row.physicalTrial={left:gl.height*.75,right:gr.height*.75,usable:rem*.75,delta:(gl.bottom-mx)*.75};
     if(gl.bottom<=mx+1&&gr.bottom<=mx+1){
       const npage=page.nextElementSibling;
       const apara=npage&&[...npage.querySelectorAll('.para[id]')].find(e=>e.textContent.trim().startsWith('Another interesting thing to notice about'));
       if(apara){
         const aParent=apara.parentElement,mark=apara.nextSibling;
         r.append(apara);
         if(rect(r).bottom<=mx+1){
           row.springBackfill={complete:true,room:(mx-rect(r).bottom)*.75};
           const nextBand=aParent.closest('.column-band'), endPage=npage.nextElementSibling;
           if(nextBand&&endPage && nextBand===npage.lastElementChild&&endPage.querySelector('.note.check-understanding')){
             const oldStyle=nextBand.getAttribute('style'),nh=rect(nextBand);
             nextBand.style.columnFill='auto';
             nextBand.style.height=(rect(npage).top+extent-nh.top)+'px';
             const cap=rect(nextBand), fit=()=>!ranges(nextBand).some(v=>v.right>cap.right+epsilon||v.bottom>cap.bottom+epsilon);
             if(fit()) {
               const e5=[...nextBand.querySelectorAll('.example[id]')].at(-1);
               const et=e5&&[...endPage.querySelectorAll('.example[id]')].find(e=>e.id===e5.id);
               if(et&&!et.querySelector('h3')){
                 const kids=[...et.childNodes];
                 e5.append(...kids);
                 if(!fit())et.append(...kids);
                 else {
                   et.remove();
                   row.springBackfill.significancePulled=true;
                   const check=endPage.querySelector('.note.check-understanding'), parent=check.parentElement, next=check.nextSibling;
                   e5.after(check);
                   if(!fit())parent.insertBefore(check,next);
                   else row.springBackfill.checkPulled=true;
                   if(!endPage.textContent.trim()&&!endPage.querySelector('img,mjx-container,[id]')){
                     endPage.remove();row.springBackfill.pageRemoved=true;
                   } else if(!endPage.textContent.trim()&&!endPage.querySelector('img,mjx-container')){
                     const retained=[...endPage.querySelectorAll('[id]')].every(e=>[...ch.querySelectorAll('[id]')].some(x=>!endPage.contains(x)&&x.id===e.id));
                     if(retained){endPage.remove();row.springBackfill.pageRemoved=true;}
                   }
                 }
               }
               row.springBackfill.exTitleX=[...nextBand.querySelectorAll('.example h3')].at(-1)?.getBoundingClientRect().x;
             } else rollback(nextBand,oldStyle);
           }
         }else {
           aParent.insertBefore(apara,mark);
           const walker=document.createTreeWalker(apara,NodeFilter.SHOW_TEXT);let aNode;
           while((aNode=walker.nextNode())&&!aNode.data.includes('Recall that, in general,')){}
           if(aNode){
             const k=aNode.data.indexOf('Recall that, in general,');
             const range=document.createRange();range.setStart(apara,0);range.setEnd(aNode,k);
             const extract=range.extractContents(),piece=apara.cloneNode(false);
             piece.append(extract);apara.removeAttribute('id');r.append(piece);
             if(rect(r).bottom>mx+1)throw Error('Expected introductory sentence to fit beneath spring figure');
             row.springBackfill={complete:false,room:(mx-rect(r).bottom)*.75};
           }
         }
       }
       row.afterY=Math.round(rect(art).top-pg.top);done('top right; preceding lead-in and display left in explicit columns');applied=true;continue;
     }
     parent.replaceChildren(...previous);rollback(parent,orig);rollback(host,prevS);rollback(figure,figS);

   }
   let para=figure.previousElementSibling; 
   if(figure.dataset.figurePlacement==='top-right' && para?.matches('.keep-solution-start,.equation-callout'))para=para.previousElementSibling;
   if(!para?.matches('.para')||para.closest('.example,.exercise,.note')){done('no immediately preceding eligible paragraph');continue;}
   const right=ranges(para).filter(r=>r.left>=middle-epsilon&&r.height>1);
   const left=ranges(para).filter(r=>r.right<middle&&r.height>1);
   if(!right.length||!left.length||Math.min(...right.map(r=>r.top))-band.top>21){done('no left-to-right continuation at top');continue;}
   if(/\b(?:above|below|preceding figure|following figure)\b/i.test(para.textContent)){done('positional wording: review');continue;}
   const targetY=Math.min(...right.map(r=>r.top));
   let tn, cut=-1;
   const walker=document.createTreeWalker(para,NodeFilter.SHOW_TEXT);
   const sub=document.createRange();
   seek: while((tn=walker.nextNode())) {
    if(tn.parentElement.closest('a,mjx-container,math,svg,sup,sub'))continue;
    for(let off=0;off<tn.length;off++){
     if(!/\S/.test(tn.data[off]) || (off>0&&/\S/.test(tn.data[off-1])))continue;
     sub.setStart(tn,off);sub.setEnd(tn,off+1);
     const r=sub.getBoundingClientRect();
     if(r.left>=middle-epsilon&&Math.abs(r.top-targetY)<4&&r.left-middle<6){cut=off;break seek;}
    }
   }
   if(cut<0){done('no safe word boundary at right-column start');continue;}
   const prevS=host.getAttribute('style'), figS=figure.getAttribute('style');
   const tail=tn.splitText(cut), parent=tail.parentNode;
   const reserve=document.createElement('span');reserve.setAttribute('aria-hidden','true');
   reserve.style.cssText='display:block;break-before:column;height:'+(box.height+(figure.querySelector('img[src*="_01_Work"]')?16:9))+'px';
   parent.insertBefore(reserve,tail);
   host.style.position='relative';host.style.columnFill='auto';host.style.height=rem+'px';
   figure.style.cssText+=';position:absolute;top:0;right:0;width:calc((100% - 21pt)/2);box-sizing:border-box;';
   const rr=rect(reserve), fr=rect(figure), hr=rect(host);
   const overflow=ranges(host).some(r=>r.right>hr.right+epsilon||r.bottom>hr.bottom+epsilon);
   const overlap=ranges(para).some(r=>r.width>1&&r.left>=middle-epsilon&&r.top<fr.bottom+epsilon&&r.bottom>fr.top&&r.top!==rr.top);
   if(overflow||overlap||Math.abs(fr.left-rr.left)>epsilon||Math.abs(fr.top-rr.top)>8||rr.bottom-fr.bottom<1) {
    rollback(host,prevS);rollback(figure,figS);reserve.remove();parent.normalize();
    done('trial not retained: fit/overlap guard');continue;
   }
   row.beforeY=Math.round(box.top-pg.top);row.afterY=Math.round(rect(art).top-pg.top);row.continuationTop=Math.round(rr.bottom-pg.top);
   done('automatic top right');applied=true;
  }
 }
 return audit;
}
 const cornerProof=applyAutomaticFigureCorners(ch);
 const significanceFlow={};
 const eid='m58719--fs-id1165039051160';
 const [e3,e3tail]=[...ch.querySelectorAll('.example#'+eid)];
 const spara=e3tail?.querySelector('.para[id="m58719--fs-id1165035677373"]');
 function ample(b) {
   const p=b.closest('.layout-page');const saved=b.getAttribute('style');
   const g=b.getBoundingClientRect();
   b.style.columnFill='auto';b.style.height=(p.getBoundingClientRect().top+946-g.top)+'px';
   const box=b.getBoundingClientRect();
   const fits=()=>{
     const rr=document.createRange();rr.selectNodeContents(b);
     return ![...rr.getClientRects()].some(x=>x.right>box.right+1||x.bottom>box.bottom+1);
   };
   return {fits,restore:()=>{if(saved===null)b.removeAttribute('style');else b.setAttribute('style',saved)}};
 }
 if(e3&&spara) {
   const old=spara.parentElement, anchor=spara.nextSibling, band=e3.closest('.column-band'), measure=ample(band);
   e3.append(spara);
   if(measure.fits()) {significanceFlow.s3='all';old.remove();}
   else {
     old.insertBefore(spara,anchor);
     const cuts=['Positive work is done against gravity','Unlike friction or other dissipative forces','The total work done by gravity is zero','Gravity does zero work'];
     for(const phrase of cuts){
       const tw=document.createTreeWalker(spara,NodeFilter.SHOW_TEXT);
       let t;while((t=tw.nextNode())&&!t.data.includes(phrase)){}
       if(!t)continue;
       const rg=document.createRange();rg.setStart(spara,0);rg.setEnd(t,t.data.indexOf(phrase));
       const part=spara.cloneNode(false);
       part.append(rg.cloneContents());e3.append(part);
       if(measure.fits()){
         rg.deleteContents();spara.removeAttribute('id');
         significanceFlow.s3='before '+phrase;break;
       }
       part.remove();
     }
     if(!significanceFlow.s3)measure.restore();
   }
 }
 const k4='m58719--fs-id1165039284876';
 const [e4,e4tail]=[...ch.querySelectorAll('.example#'+k4)];
 if(e4&&e4tail) {
   const band=e4.closest('.column-band'), measure=ample(band);
   const lead=e4.querySelector('.para[id="m58719--fs-id1165038990923"]');
   const old=e4tail.firstElementChild;
   const sign=[...e4tail.children].find(x=>x.querySelector('h4')?.textContent.trim()==='Significance');
   if(lead&&old&&sign){
     const extra=[];for(let x=old;x&&x!==sign;x=x.nextElementSibling)extra.push(x);
     e4.append(...extra);
     if(measure.fits()){
       significanceFlow.s4='complete Solution';
       e4.append(sign);
       if(measure.fits()){significanceFlow.s4+=' and Significance';e4tail.remove();}
       else e4tail.append(sign);
     }else {
       for(const x of extra)e4tail.insertBefore(x,sign);
       e4tail.prepend(lead);significanceFlow.s4='lead-in kept with equation on next page';
     }
   }
 }


 const graphPlacement={};
 {
 const graph=ch.querySelector('figure[id$="_Sum-Area"]'), spring=ch.querySelector('figure[id$="_Spring"]');
 const spread=spring?.parentElement, left=spring?.previousElementSibling,right=spring?.nextElementSibling;
 const pg=spring?.closest('.layout-page'), gpage=graph?.closest('.layout-page');
 const original=right&&[...right.querySelectorAll('.para')].find(p=>p.textContent.trim().startsWith('Another interesting thing'));
 const notice=original?.previousElementSibling;
 if(graph&&notice&&pg?.nextElementSibling===gpage&&spread.style.display==='grid'){
   const maxBottom=pg.getBoundingClientRect().top+946;
   const maxWidth=left.getBoundingClientRect().width;
   const end=left.querySelector('.equation-callout');const y=(end||left).getBoundingClientRect().bottom-spread.getBoundingClientRect().top+6;
   const continuation=document.createElement('div');
   continuation.style.cssText='position:absolute;left:0;top:'+y+'px;width:'+maxWidth+'px;';
   right.before(continuation);
   const graphParent=graph.parentElement, graphBefore=graph.nextSibling, graphStyle=graph.getAttribute('style');
   const textNodes=document.createTreeWalker(original,NodeFilter.SHOW_TEXT);
   const candidate=['The magnitude of one','In Equation','Recall that, in general,'];
   const specs=[];
   let n;
   while((n=textNodes.nextNode())) {
     const content=n.data;
     for(const mark of candidate){
       let k=content.indexOf(mark);
       if(k<0&&mark==='In Equation'&&content.trimEnd().endsWith('. In'))k=content.lastIndexOf('In');
       if(k>=0)specs.push([mark,n,k]);
     }
   }
   const startParent=notice.parentElement;
   for(const [name,node,offset] of specs.reverse()){
     const cut=document.createRange();cut.setStart(original,0);cut.setEnd(node,offset);
     const prefix=original.cloneNode(false);prefix.removeAttribute('id');prefix.append(cut.cloneContents());
     continuation.replaceChildren(notice,prefix);
     const inverse=document.createRange();inverse.setStart(node,offset);inverse.setEnd(original,original.childNodes.length);
     const tail=original.cloneNode(false);tail.removeAttribute('id');tail.append(inverse.cloneContents());
     original.replaceWith(tail);right.append(graph);
     graph.style.marginTop='6pt';
     const lEnd=continuation.getBoundingClientRect().bottom, rEnd=right.getBoundingClientRect().bottom;
     graphPlacement[name]=[(maxBottom-lEnd)*.75,(maxBottom-rEnd)*.75,'y',y,'width',maxWidth,'left raw',continuation.getBoundingClientRect().height,'prefix',prefix.textContent.trim().slice(-85),'l bottom',left.getBoundingClientRect().bottom-maxBottom,'spread',spread.getBoundingClientRect().top-maxBottom];
     if(lEnd<=maxBottom-2&&rEnd<=maxBottom-2){
       const slack=maxBottom-rEnd-1;
       graph.style.marginTop=(6+slack*.75)+'pt';
       prefix.id=original.id;graphPlacement.chosen=name;break;
     }
     tail.replaceWith(original);startParent.prepend(notice);
     graphParent.insertBefore(graph,graphBefore);
     if(graphStyle===null)graph.removeAttribute('style');else graph.setAttribute('style',graphStyle);
     continuation.replaceChildren();
   }
   if(!graphPlacement.chosen)continuation.remove();
 }
 }

 const op=ch.querySelector('.layout-page'), bandIntro=op.querySelector(':scope > .column-band:last-child');
 const sections=[...ch.querySelectorAll('h2[data-section-module-id]')].filter(e=>/^7\.[1-4]$/.test(e.dataset.sectionPageStart));
 if(!bandIntro||sections.length!==4)throw Error('Chapter contents anchors missing');
 const introContents=[...sections.map(h=>h.id),review.id];
 const guide=document.createElement('nav');guide.setAttribute('aria-label','In This Chapter');guide.dataset.chapterContents='true';guide.style.cssText='break-before:column;break-inside:avoid;padding:9pt 11pt 7pt;margin:0;box-sizing:border-box;background:#f1f4f5;border-block:0.65pt solid #a2b1b6;color:#163a50';
 const guideLabel=document.createElement('strong');guideLabel.textContent='In This Chapter';guideLabel.style.cssText='display:block;font-family:Arial,sans-serif;font-size:12pt;margin:0 0 6pt';guide.append(guideLabel);
 const ul=document.createElement('ul');ul.style.cssText='list-style:none;padding:0;margin:0';
 for(const h of sections){
   const li=document.createElement('li');li.style.cssText='margin:0 0 4pt;break-inside:avoid';
   const a=document.createElement('a');a.href='#'+h.id;a.textContent=h.textContent.replace(/\s+/g,' ').trim();li.append(a);ul.append(li);
 }
 const endItem=document.createElement('li');endItem.style.cssText='margin:5pt 0 0;break-inside:avoid';
 const endLink=document.createElement('a');endLink.href='#'+review.id;endLink.textContent='Chapter Review and Exercises';endItem.append(endLink);ul.append(endItem);
 const introBody=document.createElement('div');introBody.append(...bandIntro.childNodes);guide.style.breakBefore='auto';guide.append(ul);bandIntro.append(introBody,guide);
 bandIntro.style.cssText='display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:21pt;align-items:start;column-count:auto;height:auto';
 const hb=bandIntro.getBoundingClientRect(), gr=guide.getBoundingClientRect();
 if(gr.left<hb.left+hb.width/2||gr.bottom>hb.bottom+1||hb.bottom>op.getBoundingClientRect().top+945||bandIntro.scrollWidth>Math.ceil(hb.width)+1)throw Error('Chapter contents geometry '+JSON.stringify({hb:hb.toJSON(),gr:gr.toJSON(),scroll:bandIntro.scrollWidth, html:bandIntro.innerHTML.slice(0,370), css:bandIntro.style.cssText, kids:[...op.children].map(x=>[x.className,x.getBoundingClientRect().height])}));


 const leftAudit=[];
 for(const [i,pg] of [...ch.children].entries()){
   const limit=pg.getBoundingClientRect().top+945;
   for(const [j,band] of [...pg.children].entries()){
     if(!band.matches('.column-band')||getComputedStyle(band).columnCount!=='2'||getComputedStyle(band).columnFill==='auto'||band.clientHeight===0)continue;
     const old=band.getAttribute('style');
     const box=band.getBoundingClientRect();
     const hasFollower=!!band.nextElementSibling;
     const w=document.createTreeWalker(band,NodeFilter.SHOW_TEXT), texts=[];let z;
     while((z=w.nextNode()))if(z.data.trim()&&!z.parentElement.closest('svg,math,style'))texts.push(z);
     const r=document.createRange();
     const geometry=()=>texts.map(z=>{r.selectNodeContents(z);return [...r.getClientRects()].filter(q=>q.width>1).map(q=>[Math.round(q.x*10)/10,Math.round((q.y-box.top)*10)/10]);});
     const first=geometry();
     band.style.columnFill='auto';
     band.style.height=(hasFollower?Math.ceil(box.height):Math.max(Math.ceil(box.height),Math.floor(limit-box.top)))+'px';
     const second=geometry(), bandRect=band.getBoundingClientRect();
     const media=[...band.querySelectorAll('img,mjx-container svg')].map(x=>x.getBoundingClientRect());
     const invalid=second.flat().some(([x,y])=>x>box.right+1||y>bandRect.height+1)||media.some(q=>q.left<box.left-1||q.right>box.right+1||q.bottom>bandRect.bottom+1);
     const changed=JSON.stringify(first)!==JSON.stringify(second);
     const nRight=a=>a.flat().filter(([x])=>x>=box.left+box.width/2).length;
     if(changed)leftAudit.push({page:i+1,band:j+1,following:hasFollower,invalid,remaining:Math.round(limit-box.bottom),height:Math.round(box.height),rightBefore:nRight(first),rightAfter:nRight(second),lead:band.textContent.trim().slice(0,100),art:band.querySelectorAll('img').length,absolute:band.querySelectorAll('[style*="position: absolute"]').length});
     const keep=changed&&!invalid&&!hasFollower&&[13,14,17].includes(i+1);
     if(!keep){if(old===null)band.removeAttribute('style');else band.setAttribute('style',old);}
   }
 }

   const pageHeights=[...ch.children].map(p=>Math.round(p.getBoundingClientRect().height*.75));
   const seen=new Set();
   for(const e of ch.querySelectorAll('[id]')){
     if(seen.has(e.id))e.removeAttribute('id');else seen.add(e.id);
   }
   const listItems=new Set();
   for(const li of ch.querySelectorAll('li')){
     if(listItems.has(li.dataset.printItem))li.style.listStyleType='none';
     listItems.add(li.dataset.printItem);
   }
   const after=textSnapshot();if(before!==after){const idx=[...before].findIndex((v,i)=>v!==after[i]);throw Error('Reading-order text changed at '+idx+' BEFORE '+before.slice(idx-70,idx+280)+' AFTER '+after.slice(idx-70,idx+280));}
   const missing=originalIds.filter(id=>!document.getElementById(id));
   if(missing.length)throw Error('Lost IDs '+missing);
   const spill=[];
   for(const mj of ch.querySelectorAll('mjx-container')){
     const svg=mj.querySelector('svg').getBoundingClientRect(), host=mj.closest('.column-band,.full-band');
     const box=host.getBoundingClientRect(),half=(box.width-28)/2,inColumn=host.matches('.column-band');
     let right=box.right,left=box.left;
     if(inColumn){if((svg.left+svg.right)/2<(box.left+box.right)/2)right=left+half;else left=right-half;}
     const number=mj.closest('.equation')?.querySelector('.equation-number')?.getBoundingClientRect();
     if(svg.left<left-1||svg.right>right+1||(number&&svg.right>number.left-2))
       spill.push({key:mj.closest('.math-source')?.dataset.math,left:svg.left-left,right:svg.right-right,number:number?svg.right-number.left:null});
   }
   return {leftAudit,introContents,cornerProof,significanceFlow,graphPlacement,flow7,exerciseAudit,bookendPull,finalLinksTrial,exerciseMeasures,emptyPaint,pageHeights,sectionStarts:[...ch.querySelectorAll('[data-section-page-start].full-band')].map(e=>[e.dataset.sectionPageStart,[...ch.children].indexOf(e.closest('.layout-page'))+1,e===e.closest('.layout-page').firstElementChild]),repeatedHeaders:ch.querySelectorAll('[data-print-repeat]').length,textAndOrderIdentical:true,originalIds:originalIds.length,spill,images:ch.querySelectorAll('img').length,math:originalNodes('.math-source').length,rendered:originalNodes('mjx-container').length,errorMath:ch.querySelectorAll('[data-mml-node="merror"]').length,exercises:[...ch.querySelectorAll('.exercise')].map(e=>[e.id,e.dataset.number]),ref,spans,equations};
 },{...info,fitPlates:true,repeatHeaders:true,q39Scale:Number(process.env.COA_Q39_SCALE||.895),q6Scale:Number(process.env.COA_Q6_SCALE||1)});
 if(errors.length||report.errorMath||report.images!==info.images.length+1||report.math!==report.rendered||report.exercises.filter(e=>e[0]).length!==info.exercises.length)throw Error(JSON.stringify({errors,images:report.images,math:report.math,rendered:report.rendered,errorMath:report.errorMath,ex:report.exercises.length}));
 const pdfOptions={format:'Letter',preferCSSPageSize:true,printBackground:true,tagged:true,outline:true,displayHeaderFooter:true,headerTemplate:'<div></div>',footerTemplate:'<div style="font-family:Arial;font-size:8px;color:#555;width:100%;text-align:center;">University Physics Volume 1 · Chapter '+n+' · <span class="pageNumber"></span></div>'};
 await page.pdf({...pdfOptions,path:file});
 // Chromium exports only destinations that receive a link. A separate locator print
 // resolves deep links arriving from the rest of the volume, without adding pages
 // or link objects to the reader's chapter preview.
 await page.evaluate(ids=>{
   const index=document.createElement('div');index.style.cssText='break-before:page;font:7pt Arial';
   for(const id of ids){const a=document.createElement('a');a.href='#'+id;a.textContent=id+' ';index.append(a);}
   document.body.append(index);
 },targets);
 await page.pdf({...pdfOptions,path:path.join(process.env.COA_LEGACY_OUTPUT,pass+'-locations.pdf')});
 fs.writeFileSync(path.join(process.env.COA_LEGACY_OUTPUT,pass+'-render.json'),JSON.stringify(report,null,2));
 console.log('chapter',n,'pages',report.pageHeights.length,'spills',JSON.stringify(report.spill),'images/math/spans',report.images,report.math,report.spans.length,report.equations.length);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});



















