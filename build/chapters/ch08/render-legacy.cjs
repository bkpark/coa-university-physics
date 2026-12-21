const fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const {chromium}=require('playwright');
const n=Number(process.argv[2]),pass=process.argv[3]||'pass1';
const group='volume-two-column-chapter8-review-06';
if(!/^volume-two-column-[a-z0-9-]+$/.test(group))throw Error('Invalid run folder');
const run=group+'/ch'+String(n).padStart(2,'0');
if(!Number.isInteger(n)||n<1||n>17||n===14)throw Error('Expected a new chapter number');
if(!/^pass\d+$/.test(pass))throw Error('Expected run and pass names');
const base=path.resolve(process.env.COA_LEGACY_ROOT),out=path.join(base,'runs',run);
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
 await page.goto(origin+'/runs/'+run+'/chapter-revised-q77-math.html');await page.evaluate(()=>MathJax.startup.promise);await page.evaluate(()=>document.fonts.ready);
 await page.emulateMedia({media:'print'});
 await page.addStyleTag({content:fs.readFileSync(path.join(__dirname,"styles","layout.css"),'utf8').replaceAll('#chapter-14', '#chapter-'+n)+fs.readFileSync(path.join(path.join(__dirname,"pagination"),'layout.css'),'utf8')});
 await page.addScriptTag({path:path.join(path.join(__dirname,"pagination"),'paginate-chapter6-edge.js')});
 await page.addStyleTag({content:'[data-layout-calculation=display]{display:block;margin:4pt 0 3pt;text-align:left;} .chapter-end-links a{overflow-wrap:anywhere}'});
 await page.addStyleTag({content:'.math-source:not([data-body-math]) mjx-container[jax="SVG"] :is(use,path)[data-c]:not(.coa-keep-ink *) {stroke:none}'});
 await page.evaluate(()=>{const h=document.querySelector('.chapter-review > h2'); if(!h||h.id||document.getElementById('chapter-8-review'))throw Error('Unexpected review anchor'); h.id='chapter-8-review';});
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
const tableIntro=ch.querySelector('#m58312--fs-id1165039078790');
   const table=ch.querySelector('#m58312--fs-id1165036086155')?.closest('.table-wrap');
   if(!tableIntro||!table||tableIntro.parentElement!==table.parentElement)throw Error('Table 8.1 anchors');
   const tablePlate=document.createElement('div');tablePlate.className='wide';tablePlate.dataset.sectionPageStart='table8.1';
   const tableContent=document.createElement('div');tableContent.className='exemplar-single-page';
   tableIntro.before(tablePlate);tablePlate.append(tableContent);tableContent.append(tableIntro,table);
   for(const el of ch.querySelectorAll('.interactive-link:has(.coa-interactive-preview)'))el.style.breakInside='avoid';
   const tail=ch.querySelector('.chapter-end-links');tail.style.columnCount='2';tail.querySelector('h2').style.columnSpan='all';tail.querySelector('#chapter-8-link-1 a').style.overflowWrap='anywhere';
    const ef=ch.querySelector('figure[id$="_EnerForms"]');
 const intro=ef.parentElement.querySelector('.para:has(a[href$="_EnerForms"])');
 if(!intro||intro.parentElement!==ef.parentElement)throw Error('Missing Figure 8.13 introduction');
 intro.after(ef);
 const q11=ch.querySelector('.exercise[data-number="11"]'), q11media=q11.querySelector('.media'), q11p=q11.querySelector('.para');
 if(!q11p.innerHTML.includes('(see below)'))throw Error('Q11 source changed');
 q11p.innerHTML=q11p.innerHTML.replace('(see below)','(see <a href="#'+q11media.id+'">Figure 8.P11</a>)');
 const q11fig=document.createElement('figure');q11fig.dataset.q11figure='true';q11fig.dataset.fixedPlacement='true';
 q11media.before(q11fig);q11fig.append(q11media);
 const q11cap=document.createElement('figcaption');q11cap.innerHTML='<strong>Figure 8.P11</strong>';q11fig.append(q11cap);
 const q64=ch.querySelector('.exercise[data-number="64"]'), q64media=q64.querySelector('.media'), q64p=q64.querySelector('.para');
 if(!q64p.innerHTML.includes('(see the following figure)'))throw Error('Q64 source changed');
 q64p.innerHTML=q64p.innerHTML.replace('(see the following figure)','(see <a href="#'+q64media.id+'">Figure 8.P64</a>)');
 const q64fig=document.createElement('figure');q64fig.dataset.q64figure='true';q64fig.dataset.fixedPlacement='true';
 q64media.before(q64fig);q64fig.append(q64media);
 const q64cap=document.createElement('figcaption');q64cap.innerHTML='<strong>Figure 8.P64</strong>';q64fig.append(q64cap);
 const q72=ch.querySelector('.exercise[data-number="72"]'), q72media=q72.querySelector('.media'), q72p=q72.querySelector('.para');
 if(!q72p.innerHTML.includes('(See below.)'))throw Error('Q72 source changed');
 q72p.innerHTML=q72p.innerHTML.replace('(See below.)','(See <a href="#'+q72media.id+'">Figure 8.P72</a>.)');
 const q72fig=document.createElement('figure');q72fig.dataset.q72figure='true';q72fig.dataset.fixedPlacement='true';
 q72media.before(q72fig);q72fig.append(q72media);
 const q72cap=document.createElement('figcaption');q72cap.innerHTML='<strong>Figure 8.P72</strong>';q72fig.append(q72cap);
 const allowed=ch.querySelector('#m58315--fs-id1165037980287'), well=ch.querySelector('figure[id$="_PE2blWell"]');
 if(well.nextElementSibling!==allowed)throw Error('Example 8.10 order changed');
 well.before(allowed, ch.querySelector("#m58315--fs-id1165037037267"));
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
     if(label==='Figure 8.2'||label==='Figure 8.3'||label==='Figure 8.13'||label==='Figure 8.14'){fig.classList.add('wide','side-caption');im.style.width='376pt';fig.style.setProperty('--art-width','376pt');fig.dataset.fixedPlacement='true';fig.style.alignItems='start';fig.querySelector('figcaption').style.cssText+=';align-self:start;text-align:left';} else if(label==='Figure 8.12'){fig.classList.add('wide');im.style.width='370pt';fig.dataset.fixedPlacement='true';} else if(label==='Figure 8.1'){fig.classList.add('wide');fig.dataset.fixedPlacement='true';}
     else {im.style.width=Math.min(width,available)+'pt';if(ex)ex.style.breakInside='avoid';}
   }
   for(const wrap of ch.querySelectorAll('.table-wrap')){
     if(wrap.querySelector('tr')?.children.length>=2||wrap.closest('.chapter-review'))wrap.classList.add('wide');
   }
   // Use the wide measure before considering any math scaling.
   for(const mj of ch.querySelectorAll('mjx-container')){
     if(mj.closest('table,.wide'))continue;
     const natural=mj.querySelector('svg').getBoundingClientRect().width;
     if(mj.closest(".math-source").dataset.math==="3559")spans.push({key:"3559",natural}); const limit=(mj.closest('.exercise')?285:mj.closest('.example,.note:not(.equation-callout)')?295:321)-(mj.closest('.equation')?.querySelector('.equation-number')?47:0)-(mj.closest('li')?28:0);
     if(mj.closest(".math-source").dataset.math==="3632" && natural<330){mj.closest(".equation-body").style.paddingInline="0";mj.style.position="relative";mj.style.left="-5px";continue;} if(natural<=limit || (mj.closest('.math-source').dataset.math==='3293' && natural<288))continue;
     const owner=mj.closest('.equation,.para,li,.definition');
     if(!owner)continue;
     (owner.closest('.exercise')||owner).classList.add('wide');
     equations.push({key:mj.closest('.math-source').dataset.math,width:natural});
   }
const review=ch.querySelector('.chapter-review > h2'); if(review?.textContent.trim()!=='Chapter Review')throw Error('No chapter review');review.classList.add('wide');review.dataset.sectionPageStart='review';
   for(const h of ch.querySelectorAll(':scope > .module > h2'))if(/^8\.[1-5]\s/.test(h.textContent.trim())){h.classList.add('wide');h.dataset.sectionModuleId=h.parentElement.id;h.dataset.sectionPageStart=h.textContent.trim().split(/\s+/)[0];}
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
   paginateChapter(ch);
 const exerciseAudit=[]; const cornerReview={};   {
     const a=ch.querySelector('figure[id$="_VertM-S"]'), b=ch.querySelector('figure[id$="_Bungee"]');
     const host=a.closest('.column-band'),pg=a.closest('.layout-page');
     if(host===b.closest('.column-band') && host===pg.lastElementChild){
       const t=document.createTreeWalker(host,NodeFilter.SHOW_TEXT);let n;
       while((n=t.nextNode())&&!n.data.includes('potential energy. Note that this choice is arbitrary')){}
       if(n){
         const offset=n.data.indexOf('potential energy. Note that this choice is arbitrary');
         const range=document.createRange();range.selectNodeContents(host);range.setEnd(n,offset);const lf=range.cloneContents();
         range.selectNodeContents(host);range.setStart(n,offset);const rt=range.cloneContents();
         const old=[...host.childNodes],saved=host.getAttribute('style');
         host.style.cssText='position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:21pt;align-items:start;column-count:1';
         const L=document.createElement('div'),R=document.createElement('div');L.append(lf);R.append(rt);
         host.replaceChildren(L,R);
         const A=L.querySelector('figure[id$="_VertM-S"]'),B=R.querySelector('figure[id$="_Bungee"]');
         if(A&&B){
           for(const [f,c,side] of [[A,L,'left'],[B,R,'right']]){
             f.style.cssText+=';position:absolute;top:0;'+side+':0;width:calc((100% - 21pt)/2);box-sizing:border-box;';
             c.style.paddingTop=f.getBoundingClientRect().height+13+'px';
           }
           const rl=L.getBoundingClientRect(),rr=R.getBoundingClientRect(),top=pg.getBoundingClientRect().top;
           const space=946;cornerReview.springPair={left:(rl.bottom-top)*.75,right:(rr.bottom-top)*.75,fit:Math.max(rl.bottom,rr.bottom)-top<=space};
         }
         if(!cornerReview.springPair?.fit){
           host.replaceChildren(...old);if(saved===null)host.removeAttribute('style');else host.setAttribute('style',saved);
         }
       }
     }
   }
   const rangeRects=e=>{const r=document.createRange();r.selectNodeContents(e);return [...r.getClientRects()];};
   for(const f of ch.querySelectorAll('figure[id$="_football"],figure[id$="_GrBlueHill"],figure[id$="_EnergyRes"],figure[id$="_EnerForms"]')){
     const band=f.closest('.full-band'), pg=band.closest('.layout-page');
     const a=band.previousElementSibling, z=band.nextElementSibling;
     if(a?.matches('.column-band')&&z?.matches('.column-band')){
       const saved=a.getAttribute('style'), orig=pg.getAttribute('style'), box=band.getAttribute('style');
       const y=pg.getBoundingClientRect().top, top=a.getBoundingClientRect().top, h=band.getBoundingClientRect().height, nodes=[...z.childNodes];
       pg.style.cssText='position:relative;min-height:710pt';band.style.cssText='position:absolute;left:0;right:0;bottom:0;width:100%';
       a.append(band,...nodes);z.remove();a.style.columnFill='auto';a.style.height=(y+946-top-h-10)+'px';
       const ab=a.getBoundingClientRect();
       if(rangeRects(a).some(r=>r.bottom<=ab.bottom+2&&r.right>ab.right+1)){
         a.after(band,z);z.append(...nodes);
         for(const [e,s] of [[a,saved],[pg,orig],[band,box]]){if(s===null)e.removeAttribute('style');else e.setAttribute('style',s);}
       }
     }else if(!z){pg.style.cssText='display:flex;flex-direction:column;min-height:710pt';band.style.marginTop='auto';}
   }
   const tp=ch.querySelector('[data-section-page-start="table8.1"]').closest('.layout-page');
   const prior=tp.previousElementSibling, pb=prior?.lastElementChild;
   if(pb?.matches('.column-band')&&!pb.getAttribute('style')){
     const pageTop=prior.getBoundingClientRect().top, bandTop=pb.getBoundingClientRect().top;
     pb.style.columnFill='auto';pb.style.height=(pageTop+945-bandTop)+'px';
     const b=pb.getBoundingClientRect();
     if(rangeRects(pb).some(r=>r.right>b.right+1||r.bottom>b.bottom+1))throw Error('Left-first band before Table 8.1 overflowed');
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
 const sectionTail=[...ch.querySelectorAll('.para')].find(e=>e.textContent.trim().startsWith('Since energy in an isolated system is not destroyed'));
 const endBand=sectionTail?.closest('.column-band'), endPage=endBand?.closest('.layout-page');
 if(!endBand||endPage.lastElementChild!==endBand)throw Error('Section 8.5 final prose band not found');
 endBand.style.columnFill='auto';
 const endTop=endBand.getBoundingClientRect().top, pageTop=endPage.getBoundingClientRect().top;
 endBand.style.height=(pageTop+945-endTop)+'px';
 const box=endBand.getBoundingClientRect();
 if(rangeRects(endBand).some(r=>r.right>box.right+1||r.bottom>box.bottom+1))throw Error('Left-first section 8.5 overflowed');
 const f11=ch.querySelector('[data-q11figure]'), q11out=f11.closest('.exercise'), host11=f11.closest('.column-band'), pg11=f11.closest('.layout-page');
 const fid={}; let chosen=false;
 for(const n of [14,13,12]){
   const item=host11.querySelector('.exercise[data-number="'+n+'"]');
   if(!item)continue;
   const old=host11.getAttribute('style'), of=f11.getAttribute('style');
   const space=document.createElement('div');space.setAttribute('aria-hidden','true');
   host11.style.cssText+=';position:relative;column-fill:auto;';
   f11.style.cssText+=';position:absolute;top:0;right:0;width:calc((100% - 21pt)/2);box-sizing:border-box;text-align:center;margin:0';
   const needed=f11.getBoundingClientRect().height+12;
   space.style.cssText='break-before:column;min-height:'+needed+'px;'; item.before(space);
   host11.style.height=(pg11.getBoundingClientRect().top+945-host11.getBoundingClientRect().top)+'px';
   const r=host11.getBoundingClientRect(), right=(r.width+28)/2+r.left, sr=space.getBoundingClientRect(), fr=f11.getBoundingClientRect();
   const q11left=q11out.querySelector('.para').getBoundingClientRect().left<right;
   const spill=rangeRects(host11).some(t=>t.width>1&&(t.right>r.right+1||t.bottom>r.bottom+1));
   Object.assign(fid,{n, q11left, spill, offset:sr.left-right,itemLeft:item.getBoundingClientRect().left-right});
   if(q11left&&!spill&&Math.abs(sr.left-right)<2&&Math.abs(sr.top-fr.top)<3){chosen=true;break;}
   space.remove(); for(const [e,a] of [[host11,old],[f11,of]]){if(a===null)e.removeAttribute('style');else e.setAttribute('style',a);}
 }
 if(!chosen)throw Error('Q11 float did not fit: '+JSON.stringify(fid));
 const f64=ch.querySelector('[data-q64figure]'), q64out=f64.closest('.exercise'), host64=f64.closest('.column-band'), pg64=f64.closest('.layout-page');
 const art64=f64.querySelector("img"); art64.style.width=(art64.getBoundingClientRect().width*.8)+"px"; const fid64={}; let chosen64=false;
 for(const n of [65]){
   const item=host64.querySelector('.exercise[data-number="'+n+'"]');
   if(!item)continue;
   const old=host64.getAttribute('style'), of=f64.getAttribute('style');
   const space=document.createElement('div');space.setAttribute('aria-hidden','true');
   host64.style.cssText+=';position:relative;column-fill:auto;';
   f64.style.cssText+=';position:absolute;top:0;right:0;width:calc((100% - 21pt)/2);box-sizing:border-box;text-align:center;margin:0';
   const needed=f64.getBoundingClientRect().height+12;
   space.style.cssText='break-before:column;min-height:'+needed+'px;'; item.before(space);
   host64.style.height=(pg64.getBoundingClientRect().top+945-host64.getBoundingClientRect().top)+'px';
   const r=host64.getBoundingClientRect(), right=(r.width+28)/2+r.left, sr=space.getBoundingClientRect(), fr=f64.getBoundingClientRect();
   const q64left=q64out.querySelector('.para').getBoundingClientRect().left<right;
   const spill=rangeRects(host64).some(t=>t.width>1&&(t.right>r.right+1||t.bottom>r.bottom+1));
   Object.assign(fid64,{n, q64left, spill, offset:sr.left-right,itemLeft:item.getBoundingClientRect().left-right});
   if(q64left&&!spill&&Math.abs(sr.left-right)<2&&Math.abs(sr.top-fr.top)<3){chosen64=true;break;}
   space.remove(); for(const [e,a] of [[host64,old],[f64,of]]){if(a===null)e.removeAttribute('style');else e.setAttribute('style',a);}
 }
 if(!chosen64)throw Error('Q64 float did not fit: '+JSON.stringify(fid64));
 const q17=host11.querySelector('.exercise[data-number="17"]');
 const q18=ch.querySelector('.exercise[data-number="18"]');
 const fit18={};
 if(q17&&q18&&q18.closest('.layout-page')===pg11.nextElementSibling){
   const original=q18.parentNode, next18=q18.nextSibling;
   const bound=host11.getBoundingClientRect(), prior=q17.getBoundingClientRect();
   const origHeight=q18.getBoundingClientRect().height; q17.after(q18);
   const pos=q18.getBoundingClientRect(), room=bound.bottom-prior.bottom;
   const clean=pos.left>=bound.left+bound.width/2&&pos.right<=bound.right+1&&pos.bottom<=bound.bottom+1&&!rangeRects(q18).some(t=>t.right>bound.right+1||t.bottom>bound.bottom+1);
   Object.assign(fit18,{room,needed:origHeight,landedX:pos.left-bound.left,clean});
   if(!clean)original.insertBefore(q18,next18);
 }
 const q67=host64.querySelector('.exercise[data-number="67"]'), q68=ch.querySelector('.exercise[data-number="68"]'), fit68=[];
 if(q67&&q68&&q68.closest('.layout-page')===pg64.nextElementSibling){
   const original=q68.parentNode, next68=q68.nextSibling, art=q68.querySelector('img'), ow=art.getBoundingClientRect().width, old=art.getAttribute('style');
   const bound=host64.getBoundingClientRect(), prior=q67.getBoundingClientRect();
   for(const scale of [1,.95,.90,.85,.80,.79,.78,.77,.76,.75,.74,.73,.72,.71,.70]){
     art.style.width=(ow*scale)+'px';
     const needed=q68.getBoundingClientRect().height;
     q67.after(q68);
     const pos=q68.getBoundingClientRect(), room=bound.bottom-prior.bottom;
     const clean=pos.left>=bound.left+bound.width/2&&pos.right<=bound.right+1&&pos.bottom<=bound.bottom+1&&!rangeRects(q68).some(t=>t.right>bound.right+1||t.bottom>bound.bottom+1);
     fit68.push({scale,room,needed,clean});
     if(clean)break;
     original.insertBefore(q68,next68);
   }
   if(q68.parentNode===original){if(old===null)art.removeAttribute('style');else art.setAttribute('style',old);}
 }
 const f72=ch.querySelector('[data-q72figure]'), q72out=f72.closest('.exercise'), host72=f72.closest('.column-band'), pg72=f72.closest('.layout-page');
 const q73early=ch.querySelector('.exercise[data-number="73"]');
 if(!host72.contains(q73early)){
   const n=host72.querySelector('.exercise[data-number="72"]');
   if(!q73early||q73early.closest('.layout-page')!==pg72.nextElementSibling)throw Error('Unexpected position of Q73');
   n.after(q73early);
 }
 const fid72={}; let chosen72=false; const fit74=[];
 const inline72=[];
 {
   const old=host72.getAttribute('style'), fo=f72.getAttribute('style'), art=f72.querySelector('img'), ao=art.getAttribute('style'), w=art.getBoundingClientRect().width;
   host72.style.columnFill='auto';
   host72.style.height=(pg72.getBoundingClientRect().top+945-host72.getBoundingClientRect().top)+'px';
   f72.style.breakInside='avoid'; f72.style.marginTop='2px'; f72.style.marginBottom='0';
   for(let i=100;i>=65;i--){
     art.style.width=(w*i/100)+'px';
     const b=host72.getBoundingClientRect(), fr=f72.getBoundingClientRect(), split=b.left+(b.width-28)/2;
     const clean=fr.right<=split+1&&fr.bottom<=b.bottom+1&&rangeRects(f72).every(r=>r.right<=split+1&&r.bottom<=b.bottom+1);
     inline72.push({scale:i/100,clean,width:fr.width,fx:fr.left-b.left,fy:fr.top-b.top,fb:fr.bottom-b.top,split:split-b.left,bh:b.height,iw:art.getBoundingClientRect().width,qx:q72out.getBoundingClientRect().left-b.left});
     if(clean)break;
   }
   if(!inline72.at(-1).clean)for(const [e,s] of [[host72,old],[f72,fo],[art,ao]]){if(s===null)e.removeAttribute('style');else e.setAttribute('style',s);}
 }
 if(!inline72.at(-1).clean){fid72.trial=inline72;

 for(const n of [73]){
   const item=host72.querySelector('.exercise[data-number="'+n+'"]');
   if(!item)continue;
   const old=host72.getAttribute('style'), of=f72.getAttribute('style');
   const space=document.createElement('div');space.setAttribute('aria-hidden','true');
   host72.style.cssText+=';position:relative;column-fill:auto;';
   f72.style.cssText+=';position:absolute;top:0;right:0;width:calc((100% - 21pt)/2);box-sizing:border-box;text-align:center;margin:0';
   const needed=f72.getBoundingClientRect().height+12;
   space.style.cssText='break-before:column;min-height:'+needed+'px;'; item.before(space);
   host72.style.height=(pg72.getBoundingClientRect().top+945-host72.getBoundingClientRect().top)+'px';
   const r=host72.getBoundingClientRect(), right=(r.width+28)/2+r.left, sr=space.getBoundingClientRect(), fr=f72.getBoundingClientRect();
   const q72left=q72out.querySelector('.para').getBoundingClientRect().left<right;
   const spill=rangeRects(host72).some(t=>t.width>1&&(t.right>r.right+1||t.bottom>r.bottom+1));
   Object.assign(fid72,{n, q72left, spill, offset:sr.left-right,itemLeft:item.getBoundingClientRect().left-right});
   if(q72left&&!spill&&Math.abs(sr.left-right)<2&&Math.abs(sr.top-fr.top)<3){chosen72=true;break;}
   space.remove(); for(const [e,a] of [[host72,old],[f72,of]]){if(a===null)e.removeAttribute('style');else e.setAttribute('style',a);}
 }
 if(!chosen72)throw Error('Q72 float did not fit: '+JSON.stringify({fid72,page:[...ch.children].indexOf(pg72)+1,host:[...host72.querySelectorAll('.exercise')].map(e=>e.dataset.number),page73:[...ch.children].indexOf(ch.querySelector('.exercise[data-number="72"]').closest('.layout-page'))+1,all:[...ch.querySelectorAll('.exercise[data-number="73"]')].map(e=>[...ch.children].indexOf(e.closest('.layout-page'))+1)}));
 const q73=host72.querySelector('.exercise[data-number="73"]'), q74=ch.querySelector('.exercise[data-number="74"]');
 if(q73&&q74&&q74.closest('.layout-page')===pg72.nextElementSibling){
   const prev=q74.parentNode, after=q74.nextSibling, art=f72.querySelector('img'),ow=art.getBoundingClientRect().width;
   const srcStyle=art.getAttribute('style'), spacer=q73.previousElementSibling, oldSpacer=spacer.style.minHeight;
   if(spacer.getAttribute('aria-hidden')!=='true')throw Error('Missing Q72 spacer');
   for(const scale of [1,...Array.from({length:35},(_,i)=>(99-i)/100)]){
     art.style.width=(ow*scale)+'px'; spacer.style.minHeight=(f72.getBoundingClientRect().height+12)+'px';
     q73.after(q74);
     const box=host72.getBoundingClientRect(),t=q74.getBoundingClientRect(), left2=box.left+(box.width+28)/2;
     const clean=t.left>=left2-1&&t.right<=box.right+1&&t.bottom<=box.bottom+1&&!rangeRects(q74).some(r=>r.right>box.right+1||r.bottom>box.bottom+1);
     fit74.push({scale,clean, room:box.bottom-q73.getBoundingClientRect().bottom});
     if(clean)break;
     prev.insertBefore(q74,after);
   }
   if(q74.parentNode===prev){if(srcStyle===null)art.removeAttribute('style');else art.setAttribute('style',srcStyle);spacer.style.minHeight=oldSpacer;}
 }

 }else{
   Object.assign(fid72,{inline:true,trial:inline72,scale:inline72.at(-1).scale});
   const b=host72.getBoundingClientRect(), right=b.left+b.width/2;
   let after=q73early;
   for(const n of [74,75,76,77]){
     const item=ch.querySelector('.exercise[data-number="'+n+'"]');
     if(host72.contains(item)){after=item;continue;}
     if(item.closest('.layout-page')!==pg72.nextElementSibling)break;
     const orig=item.parentNode, next=item.nextSibling;
     after.after(item);
     const ir=item.getBoundingClientRect();
     const clean=ir.left>=right&&ir.right<=b.right+1&&ir.bottom<=b.bottom+1&&rangeRects(item).every(r=>r.right<=b.right+1&&r.bottom<=b.bottom+1);
     fit74.push({n,scale:1,clean});
     if(!clean){orig.insertBefore(item,next);break;}
     after=item;
   }
 }
 const jq=n=>ch.querySelector('.exercise[data-number="'+n+'"]');
 const band77=jq(77).closest('.column-band'), page77=band77.closest('.layout-page'), fit77=[];
 const old77=band77.getAttribute('style');
 const arts77=[75,76,77].filter(n=>jq(n).closest(".column-band")===band77).flatMap(n=>[...jq(n).querySelectorAll('img')]).map(i=>[i,i.getBoundingClientRect().width,i.getAttribute('style')]);
 band77.style.columnFill='auto';band77.style.height=(page77.getBoundingClientRect().top+945-band77.getBoundingClientRect().top)+'px';
 for(const scale of [1,.99,.98,.97,.96,.95,.94,.93,.92,.91,.90]){
   for(const [img,w] of arts77)img.style.width=(w*scale)+'px';
   const box=band77.getBoundingClientRect(), q=[75,76,77].map(n=>jq(n)).filter(e=>e.closest(".column-band")===band77);
   const clean=q.every(e=>e.closest('.column-band')===band77&&[...rangeRects(e)].every(r=>r.right<=box.left+(box.width-28)/2+1&&r.bottom<=box.bottom+1))&&!rangeRects(band77).some(r=>r.right>box.right+1||r.bottom>box.bottom+1);
   fit77.push({scale,clean,arts:arts77.length,page:[...ch.children].indexOf(page77)+1});
   if(clean)break;
 }
 if(!fit77.at(-1).clean){if(old77===null)band77.removeAttribute('style');else band77.setAttribute('style',old77); for(const [img,w,s] of arts77){if(s===null)img.removeAttribute('style');else img.setAttribute('style',s);}}
 const tailFill={p33:[],p34:[]};
 const p33band=jq(78).closest('.column-band'), p33root=p33band.closest('.layout-page'), p33r=p33band.getBoundingClientRect();
 let last=jq(78);
 for(const n of [79,80,81,82,83]){
   const q=jq(n), store=q.parentNode, sib=q.nextSibling;
   last.after(q);
   const r=q.getBoundingClientRect();
   const bad=r.left<p33r.left+p33r.width/2 || r.right>p33r.right+1 || r.bottom>p33r.bottom+1 || rangeRects(q).some(x=>x.right>p33r.right+1||x.bottom>p33r.bottom+1);
   if(bad){store.insertBefore(q,sib);break;}
   tailFill.p33.push(n);last=q;
 }
 const endQuestions=jq(89).closest('.column-band'), finalPg=endQuestions.closest('.layout-page');
 const linksBand=ch.querySelector('.chapter-end-links').closest('.full-band'), linksPage=linksBand.closest('.layout-page');
 if(linksPage!==finalPg && linksPage===finalPg.nextElementSibling&&linksPage.textContent.trim()===linksBand.textContent.trim()){
   const start=endQuestions.getBoundingClientRect().top, room=(finalPg.getBoundingClientRect().top+944-start)-linksBand.getBoundingClientRect().height-12;
   const saved=endQuestions.getAttribute('style');
   endQuestions.style.columnFill='auto';endQuestions.style.height=room+'px';
   const b=endQuestions.getBoundingClientRect();
   const bad=rangeRects(endQuestions).some(t=>t.right>b.right+1||t.bottom>b.bottom+1);
   tailFill.linkTrial={room,bad};
   if(!bad){finalPg.append(linksBand);tailFill.links=true;}
   else if(saved===null)endQuestions.removeAttribute('style');else endQuestions.setAttribute('style',saved);
 }
 const qEnd=jq(89).closest('.column-band').getBoundingClientRect();
 for(const n of [83,84,85,86,87,88,89])if(jq(n).closest('.layout-page')===finalPg)tailFill.p34.push([n,jq(n).querySelector('.para').getBoundingClientRect().left<(qEnd.left+qEnd.right)/2?'left':'right']);
 const target86=[...ch.querySelectorAll('.example h3')].find(n=>/^Example 8\.6\b/.test(n.textContent.trim()));
 const band86=target86?.closest('.column-band'), pg86=band86?.closest('.layout-page');
 if(!band86||pg86.lastElementChild!==band86)throw Error('Example 8.6 prose band not found');
 band86.style.columnFill='auto';
 band86.style.height=(pg86.getBoundingClientRect().top+945-band86.getBoundingClientRect().top)+'px';
 const b86=band86.getBoundingClientRect();
 if(rangeRects(band86).some(r=>r.right>b86.right+1||r.bottom>b86.bottom+1))throw Error('Left-first Example 8.6 band overflowed');
 const cornerProof=applyAutomaticFigureCorners(ch);
 const removedEmptyPages=[];
   for(const p of [...ch.children]){
     if(p.textContent.trim()||p.querySelector('img,svg'))continue;
     const peer=p.nextElementSibling||p.previousElementSibling;
     const uniq=[...p.querySelectorAll('[id]')].filter(x=>![...ch.querySelectorAll('[id]')].some(y=>!p.contains(y)&&y.id===x.id));
     if(!peer)continue;
     for(const x of uniq){const marker=document.createElement('span');marker.id=x.id;marker.style.cssText='position:absolute;width:0;height:0';peer.prepend(marker);}
     removedEmptyPages.push(uniq.map(x=>x.id));p.remove();
   }
   const preview=ch.querySelector('.coa-interactive-preview img');
   if(!preview?.complete||!preview.naturalWidth)throw Error('PhET image did not load');

 const op=ch.querySelector('.layout-page'), bandIntro=op.querySelector(':scope > .column-band:last-child');
 const sections=[...ch.querySelectorAll('h2[data-section-module-id]')].filter(e=>/^8\.[1-5]$/.test(e.dataset.sectionPageStart));
 if(!bandIntro||!bandIntro.textContent.includes('George Rhoads')||sections.length!==5)throw Error('Chapter contents anchors missing');
 const introContents=[...sections.map(h=>h.dataset.sectionModuleId),review.id];
 const guide=document.createElement('nav');guide.setAttribute('aria-label','In This Chapter');guide.dataset.chapterContents='true';guide.style.cssText='break-before:column;break-inside:avoid;padding:9pt 11pt 7pt;margin:0;box-sizing:border-box;background:#f1f4f5;border-block:0.65pt solid #a2b1b6;color:#163a50';
 const guideLabel=document.createElement('strong');guideLabel.textContent='In This Chapter';guideLabel.style.cssText='display:block;font-family:Arial,sans-serif;font-size:12pt;margin:0 0 6pt';guide.append(guideLabel);
 const ul=document.createElement('ul');ul.style.cssText='list-style:none;padding:0;margin:0';
 for(const h of sections){
   const li=document.createElement('li');li.style.cssText='margin:0 0 4pt;break-inside:avoid';
   const a=document.createElement('a');a.href='#'+h.dataset.sectionModuleId;a.textContent=h.textContent.replace(/\s+/g,' ').trim();li.append(a);ul.append(li);
 }
 const endItem=document.createElement('li');endItem.style.cssText='margin:0;break-inside:avoid';
 const endLink=document.createElement('a');endLink.href='#'+review.id;endLink.textContent='Chapter Review and Exercises';endItem.append(endLink);ul.append(endItem);
 guide.append(ul);bandIntro.append(guide);
 bandIntro.style.columnFill='auto';bandIntro.style.height=(op.getBoundingClientRect().top+945-bandIntro.getBoundingClientRect().top)+'px';
 const hb=bandIntro.getBoundingClientRect(), gr=guide.getBoundingClientRect();
 if(gr.left<hb.left+hb.width/2||gr.bottom>hb.bottom+1||rangeRects(bandIntro).some(q=>q.right>hb.right+1))throw Error('Chapter contents did not fit in right column');
 const leftFirst=[];
 for(const [index,p] of [...ch.children].entries()){
  const maxY=p.getBoundingClientRect().top+945;
  for(const band of [...p.children].filter(e=>e.matches('.column-band'))){
    const old=band.getAttribute('style');
    if(getComputedStyle(band).columnFill==='auto'){leftFirst.push({p:index+1,mode:'explicit'});continue;}
    const b=band.getBoundingClientRect(), natural=b.height;
    const following=[...p.children].slice([...p.children].indexOf(band)+1).filter(e=>getComputedStyle(e).position!=='absolute');
    const reserved=following.length ? p.getBoundingClientRect().bottom-b.bottom : 0;
    const avail=following.length ? Math.ceil(natural) : Math.max(natural,Math.floor(maxY-b.top-reserved));
    let fit=false;
    for(const add of [0,1,2,3,4,5,6,7,8,9,10,11,12]){
     band.style.columnFill='auto';band.style.height=(avail+add)+'px';
     const bb=band.getBoundingClientRect();
     if(bb.bottom>maxY-reserved+1 && add)break;
     const pieces=rangeRects(band);
     if(!pieces.some(r=>r.width>1&&(r.right>bb.right+(r.width<=4?3:1)||r.bottom>bb.bottom+1))){fit=true;break;}
    }
    if(fit && !following.length){
      const ink=()=>{
        const r=document.createRange(), w=document.createTreeWalker(band,NodeFilter.SHOW_TEXT);
        const seen=[]; let t;
        while((t=w.nextNode()))if(t.data.trim()&&!t.parentElement.closest('svg,math,style')){r.selectNodeContents(t);seen.push(...r.getClientRects());}
        for(const i of band.querySelectorAll('img,mjx-container svg'))seen.push(i.getBoundingClientRect());
        return seen.filter(q=>q.width>.5&&q.height>.5);
      };
      const w=band.getBoundingClientRect(), i=ink(), bottom=Math.max(w.top,...i.map(q=>q.bottom));
      const compact=Math.ceil(bottom-w.top+9);
      if(i.length&&w.height-compact>15){
         const oldHeight=band.style.height;band.style.height=compact+'px';
         const j=ink();
         if(i.length!==j.length||j.some((r,n)=>Math.abs(r.left-i[n].left)>1||Math.abs(r.top-i[n].top)>1)||rangeRects(band).some(r=>r.right>w.right+1))band.style.height=oldHeight;
      }
    }
    if(!fit){if(old===null)band.removeAttribute('style');else band.setAttribute('style',old);}
    leftFirst.push({p:index+1,mode:fit?'auto':'fallback',growth:Math.round(band.getBoundingClientRect().height-natural)});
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
     if(["3559","3632"].includes(mj.closest(".math-source").dataset.math))spans.push({key:mj.closest(".math-source").dataset.math,colWidth:right-left,ink:svg.width,room:right-svg.right,page:[...ch.children].indexOf(mj.closest(".layout-page"))+1}); const number=mj.closest('.equation')?.querySelector('.equation-number')?.getBoundingClientRect();
     if(svg.left<left-1||svg.right>right+1||(number&&svg.right>number.left-2))
       spill.push({key:mj.closest('.math-source')?.dataset.math,left:svg.left-left,right:svg.right-right,number:number?svg.right-number.left:null});
   }
   const f13=ch.querySelector('figure[id$="_EnerForms"]'); f13.querySelector('figcaption').style.marginTop='16pt'; const a13=f13.querySelector("img").getBoundingClientRect(),c13=f13.querySelector("figcaption").getBoundingClientRect(),p13=f13.closest(".layout-page"); const fig13={page:[...ch.children].indexOf(p13)+1, imageWidthPt:a13.width*.75,imageHeightPt:a13.height*.75,captionTopDiffPt:(c13.top-a13.top)*.75,pageBottomGapPt:(p13.getBoundingClientRect().bottom-f13.getBoundingClientRect().bottom)*.75}; const f14=ch.querySelector('figure[id$="_EnergyRes"]'); const fd=f=>{ const band=f.closest(".full-band"),p=f.closest(".layout-page");return {page:[...ch.children].indexOf(p)+1,prev:band.previousElementSibling?.className, next:band.nextElementSibling?.className,prevPrev:band.previousElementSibling?.previousElementSibling?.className,bottom:(p.getBoundingClientRect().bottom-f.getBoundingClientRect().bottom)*.75};}; return {leftFirst,introContents,pair:{q11:fid,q64:fid64,q18:fit18,q68:fit68,q72:fid72,q74:fit74,q77:fit77,tail:tailFill},floatTest:[fd(f13),fd(f14)],fig13,cornerProof,cornerReview,removedEmptyPages,exerciseAudit,emptyPaint,pageHeights,sectionStarts:[...ch.querySelectorAll('[data-section-page-start].full-band')].map(e=>[e.dataset.sectionPageStart,[...ch.children].indexOf(e.closest('.layout-page'))+1,e===e.closest('.layout-page').firstElementChild]),repeatedHeaders:ch.querySelectorAll('[data-print-repeat]').length,textAndOrderIdentical:true,originalIds:originalIds.length,spill,images:ch.querySelectorAll('img').length,math:originalNodes('.math-source').length,rendered:originalNodes('mjx-container').length,errorMath:ch.querySelectorAll('[data-mml-node="merror"]').length,exercises:[...ch.querySelectorAll('.exercise')].map(e=>[e.id,e.dataset.number]),ref,spans,equations};
 },{...info,fitPlates:true,repeatHeaders:true,q39Scale:Number(process.env.COA_Q39_SCALE||.895),q6Scale:Number(process.env.COA_Q6_SCALE||1)});
 if(errors.length||report.errorMath||report.images!==info.images.length+1||report.math!==report.rendered||report.exercises.filter(e=>e[0]).length!==info.exercises.length)throw Error(JSON.stringify({errors,images:report.images,math:report.math,rendered:report.rendered,errorMath:report.errorMath,ex:report.exercises.length}));
 const pdfOptions={format:'Letter',preferCSSPageSize:true,printBackground:true,tagged:true,outline:true,displayHeaderFooter:true,headerTemplate:'<div></div>',footerTemplate:'<div style="font-family:Arial;font-size:8px;color:#555;width:100%;text-align:center;">University Physics Volume 1 · Chapter '+n+' · <span class="pageNumber"></span></div>'};
 if(!process.env.COA_ORIGINAL_LAYOUT){const edits=await require('./outside.cjs')(page,307);fs.writeFileSync(path.join(process.env.COA_LEGACY_OUTPUT,'outside.json'),JSON.stringify(edits));}await page.pdf({...pdfOptions,path:file});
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



















