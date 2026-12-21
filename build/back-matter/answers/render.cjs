// Local-only print workflow adapted from Introduction to Physics's Playwright pattern.
const fs=require('fs'), path=require('path'), http=require('http'), crypto=require('crypto');
const {chromium}=require('playwright');
const base=path.resolve(process.env.COA_SOURCE_VECTOR_BUILD);
const run=process.argv[2];
if(!run || !/^[a-zA-Z0-9_-]+$/.test(run)) throw Error('Usage: node render.cjs NEW_RUN_NAME');
const out=path.resolve(process.env.COA_BOOKEND_OUTPUT);
const preview=true;
const pdf=path.join(out,preview?'university-physics-volume-1-preview.pdf':'university-physics-volume-1-baseline.pdf');
if(fs.existsSync(pdf)||fs.existsSync(path.join(out,'browser-audit.json'))) throw Error('Render output exists; use a new build run.');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const u=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(u==='/runs/'+run+'/book.html'){
   res.setHeader('Content-Type','text/html; charset=utf-8');return fs.createReadStream(path.join(__dirname,'book.html')).pipe(res);
 }
 const file=path.resolve(base,'.'+u.replace(/^\/runs\/scientific-spacing-bookends-01\/input\//,'/runs/chapter-14-sizing-001/input/'));
 if(!file.startsWith(base+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
 res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
let browser;
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`;
 browser=await chromium.launch({headless:true,executablePath:process.env.COA_CHROME,args:['--js-flags=--max-old-space-size=8192']});
 const context=await browser.newContext({viewport:{width:920,height:1200},deviceScaleFactor:1});
 const external=[];
 await context.route('**/*',r=>{
  const u=r.request().url();if(!u.startsWith(origin+'/')&&!u.startsWith('data:')){external.push(u);return r.abort();}return r.continue();
 });
 const page=await context.newPage();page.setDefaultTimeout(120000);
 const errors=[],consoleErrors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text());});
 await page.goto(`${origin}/runs/${run}/book.html`,{waitUntil:'load',timeout:120000});
 console.log('Loaded local HTML; waiting for MathJax.');
 await page.evaluate(()=>MathJax.startup.promise);
 await page.evaluate(()=>document.fonts.ready);
 await page.emulateMedia({media:'print'});
 const before=await page.evaluate(()=>({
  math:document.querySelectorAll('.math-source').length,
  svgMath:document.querySelectorAll('mjx-container').length,
  mathErrors:[...document.querySelectorAll('mjx-merror,[data-mml-node="merror"]')].map(e=>({key:e.closest('.math-source')?.dataset.math,text:e.textContent})),
  brokenImages:[...document.images].filter(x=>!x.complete||!x.naturalWidth).map(x=>x.getAttribute('src')),
  duplicateIds:[...document.querySelectorAll('[id]')].map(x=>x.id).filter((x,i,a)=>a.indexOf(x)!==i),
  missingLinks:[...document.querySelectorAll('a[href^="#"]')].filter(x=>!document.getElementById(x.getAttribute('href').slice(1))&&!window.vectorAuditSkippedAnchors.includes(x.getAttribute('href').slice(1))).map(x=>x.getAttribute('href')),
  exerciseLabels:[...document.querySelectorAll('.exercise')].map(x=>({id:x.id,number:x.dataset.number})),
  figures:document.querySelectorAll('figure').length,images:document.images.length
 }));
 console.log(JSON.stringify({math:before.math,svgMath:before.svgMath,mathErrors:before.mathErrors,brokenImages:before.brokenImages.length,missingLinks:before.missingLinks.length}));
 if(before.math!==before.svgMath||before.mathErrors.length||before.brokenImages.length||before.duplicateIds.length||before.missingLinks.length||errors.length)throw Error('Content/browser audit failed: '+JSON.stringify(before));
 // Reflow only: fit wide vector math within available print width; never alter MathML.
 const fitted=await page.evaluate(()=>{
  const result=[];
  for(const e of document.querySelectorAll('mjx-container')){
   let limit=e.closest('td,th,.equation-body,.exercise-body,.para,.answer,.note')||document.querySelector('main');
   const width=limit.getBoundingClientRect().width-8;
   const own=e.getBoundingClientRect().width;
   if(own>width && width>0){const ratio=width/own; e.style.fontSize=(ratio*100)+'%';result.push({key:e.closest('.math-source').dataset.math,scale:ratio});}
  }
  return result;
 });
 const overflow=await page.evaluate(()=>{
  const edge=document.querySelector('main').getBoundingClientRect();
  return [...document.querySelectorAll('img,table,mjx-container')].filter(e=>{const r=e.getBoundingClientRect();return r.right>edge.right+2||r.left<edge.left-2;}).map(e=>({tag:e.tagName,id:e.closest('[id]')?.id,key:e.closest('.math-source')?.dataset.math,width:e.getBoundingClientRect().width}));
 });
 const audit={browser:browser.version(),playwright:require('playwright/package.json').version,node:process.version,
  chrome_path:process.env.COA_CHROME,renderer:'MathJax 3.2.2 SVG; raw source MathML',
  external_requests:external,errors,console_errors:consoleErrors,...before,math_fit_adjustments:fitted,overflow};
 fs.writeFileSync(path.join(out,'browser-audit.json'),JSON.stringify(audit,null,2)+'\n',{flag:'wx'});
 if(overflow.length)throw Error('Bookend print-width overflow: '+JSON.stringify(overflow.slice(0,20)));
 // Resolve chapter-bound links in the proof of the bookends. Their temporary targets are on an excluded locator page.
 const math=await page.evaluate(()=>{
   const xml=[...document.querySelectorAll('.math-source')].map(node=>{
     const m=node.querySelector('mjx-assistive-mml math');
     const svg=node.querySelector('mjx-container > svg');
     if(!svg||!m)throw Error('Missing bookend formula '+node.dataset.math);
     svg.removeAttribute('aria-hidden');svg.setAttribute('role','img');svg.setAttribute('aria-label','CoA math '+node.dataset.math);
     return {key:node.dataset.math,xml:new XMLSerializer().serializeToString(m)};
   });
   const locator=document.createElement('div');locator.style.cssText='break-before:page;position:relative';locator.textContent='Temporary chapter destinations';
   const ids=new Set([...document.querySelectorAll('a[href^="#"]')].map(a=>decodeURIComponent(a.hash.slice(1))).filter(id=>!document.getElementById(id)));
   for(const id of ids){const el=document.createElement('span');el.id=id;el.style.cssText='position:absolute;top:25px;left:0';el.textContent='.';locator.append(el);}
   document.body.append(locator);return xml;
 });
 fs.writeFileSync(path.join(out,'math.json'),JSON.stringify(math));
 const liveEquation=await page.evaluate(()=>{
 const p=document.getElementById('m58618--fs-id1171241118332'),rect=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height,right:b.right,bottom:b.bottom}};
 const parts=[...p.childNodes].filter(n=>n.nodeType===1||n.textContent.trim()).map(n=>{if(n.nodeType===1)return rect(n.querySelector('svg')||n);const a=document.createRange();a.selectNodeContents(n);return rect(a)});
 const b=rect(p),s=p.querySelector('[data-math="8179"] svg'),math=s.querySelector('[data-mml-node="mstyle"]');
 if(parts.length!==4||!math||Math.max(...parts.map(i=>i.y))>Math.min(...parts.map(i=>i.bottom))||parts.at(-1).right>b.right+.5)throw Error('Quadratic line fit failed '+JSON.stringify(parts));
 return {paragraph:b,parts,formula:s.outerHTML.slice(0,250),mathStyle:math.outerHTML.slice(0,200)};
 });fs.writeFileSync(path.join(out,'quadratic-fit.json'),JSON.stringify(liveEquation,null,2));
 const sineFit=await page.evaluate(()=>{
   const box=document.querySelector('[data-math="8210"]'),svg=box.querySelector('svg'),row=box.closest('li'),frac=svg.querySelectorAll('[data-mml-node="mfrac"]');
   const label=document.createRange();label.selectNodeContents(row.firstChild);
   const t=label.getBoundingClientRect(),s=svg.getBoundingClientRect(),r=row.getBoundingClientRect();
   if(frac.length!==3||!svg.querySelector('[data-mml-node="mstyle"]')||s.right>r.right+.5||s.y>t.bottom||t.y>s.bottom)throw Error('Law of Sines fit failed');
   return {fractions:frac.length,right:s.right,availableRight:r.right,height:s.height,sharesLabelLine:true};
 });fs.writeFileSync(path.join(out,'sine-fit.json'),JSON.stringify(sineFit,null,2));
 console.log('Printing tagged bookends.');
 await page.pdf({path:pdf,format:'Letter',preferCSSPageSize:true,printBackground:true,displayHeaderFooter:true,
  headerTemplate:'<div></div>',footerTemplate:'<div style="font-family:Arial;font-size:8px;width:100%;text-align:center;color:#555">University Physics Volume 1 · '+(preview?'Authoring preview':'Local baseline')+' · <span class="pageNumber"></span></div>',tagged:true,outline:true,timeout:0});
 const digest=crypto.createHash('sha256').update(fs.readFileSync(pdf)).digest('hex');
 fs.writeFileSync(path.join(out,'pdf-sha256.txt'),digest+'  '+path.basename(pdf)+'\n',{flag:'wx'});
 console.log(JSON.stringify({pdf,bytes:fs.statSync(pdf).size,sha256:digest}));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();server.close();});

