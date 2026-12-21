const fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const {chromium}=require('playwright');
const n=Number(process.argv[2]),pass=process.argv[3]||'pass1';
const group='volume-two-column-chapter9-pilot-03';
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
 await page.goto(origin+'/runs/'+run+'/chapter.html');await page.evaluate(()=>MathJax.startup.promise);await page.evaluate(()=>document.fonts.ready);
 await page.emulateMedia({media:'print'});
 await page.addStyleTag({content:fs.readFileSync(path.join(__dirname,"styles","layout.css"),'utf8').replaceAll('#chapter-14', '#chapter-'+n)+fs.readFileSync(path.join(path.join(__dirname,"pagination"),'layout.css'),'utf8')});
 await page.addScriptTag({path:path.join(path.join(__dirname,"pagination"),'paginate-chapter6-edge.js')});
 await page.addStyleTag({content:'[data-layout-calculation=display]{display:block;margin:4pt 0 3pt;text-align:left;} .chapter-end-links a{overflow-wrap:anywhere}'});
 await page.addStyleTag({content:'.math-source:not([data-body-math]) mjx-container[jax="SVG"] :is(use,path)[data-c]:not(.coa-keep-ink *) {stroke:none}'});
 const targets=await page.evaluate(()=>[...document.querySelectorAll('main .chapter[id],main .chapter [id]')].map(e=>e.id));

 const match3865=fs.readFileSync(path.join(out,'chapter.html'),'utf8').match(/data-math="3865"[^>]*>(<math\b[\s\S]*?<\/math>)/);
 const flattened3865=await page.evaluate(async(xml)=>{
   const m=new DOMParser().parseFromString(xml,'application/xml').documentElement, ns=m.namespaceURI;
   const ordered=[...m.querySelectorAll('mtd')].flatMap(td=>[...td.children]);
   if(m.querySelectorAll('mtr').length!==4||ordered.filter(n=>n.localName==='mo'&&n.textContent==='=').length!==4)throw Error('Force chain source changed');
   const q=document.createElementNS(ns,'math');q.setAttribute('display','block');const row=document.createElementNS(ns,'mrow');q.append(row);
   ordered.forEach(n=>row.append(n.cloneNode(true)));
   const svg=await MathJax.mathml2svgPromise(new XMLSerializer().serializeToString(q),{display:true});
   const e=document.querySelector('.math-source[data-math="3865"]');
   e.querySelector(':scope > mjx-container').replaceWith(svg);
   return {terms:ordered.length,equals:4,pts:svg.querySelector('svg').getBoundingClientRect().width*.75};
 },match3865[1]);

 await page.addScriptTag({path:path.join(base,'workflow','inline-square-bracket-seams.js')});
 const bracketSeams=await page.evaluate(()=>{const b=document.querySelector('main'), before=b.textContent, hits=bindInlineSquareBracketSeams(b), punctuation=bindInlineMathTrailingPunctuation(b);if(b.textContent!==before)throw Error('Bracket seam text changed');return {hits,punctuation};});

 const m3989=fs.readFileSync(path.join(out,'chapter.html'),'utf8').match(/data-math="3989"[^>]*>(<math\b[\s\S]*?<\/math>)/);
 await page.evaluate(async xml=>{
   const m=new DOMParser().parseFromString(xml,'application/xml').documentElement, ns=m.namespaceURI;
   const rows=[...m.querySelectorAll('mtr')], before=m.textContent.replace(/\s/g,'');
   if(rows.length!==2)throw Error('Unexpected momentum display');
   const table=rows[0].parentElement;table.setAttribute('columnspacing','0.25em 0.25em');
   for(const r of rows){
     const term=[...r.firstElementChild.children], i=term.findIndex(n=>n.localName==='mo'&&n.textContent==='=');
     if(i<1)throw Error('Missing momentum equals');
     r.replaceChildren();
     [term.slice(0,i),[term[i]],term.slice(i+1)].forEach((nodes,k)=>{
       const td=document.createElementNS(ns,'mtd'); td.setAttribute('columnalign',['right','center','left'][k]); td.append(...nodes); r.append(td);
     });
   }
   if(m.textContent.replace(/\s/g,'')!==before)throw Error('Momentum equation text changed');
   m.setAttribute('display','block');
   const svg=await MathJax.mathml2svgPromise(new XMLSerializer().serializeToString(m),{display:true});
   document.querySelector('.math-source[data-math="3989"] > mjx-container').replaceWith(svg);
 },m3989[1]);
 const m4020=fs.readFileSync(path.join(out,'chapter.html'),'utf8').match(/data-math="4020"[^>]*>(<math\b[\s\S]*?<\/math>)/);
 const speed4020=await page.evaluate(async xml=>{
   const m=new DOMParser().parseFromString(xml,'application/xml').documentElement, ns=m.namespaceURI;
   const rows=[...m.querySelectorAll('mtr')],n=(tag,t)=>{const q=document.createElementNS(ns,tag);if(t)q.textContent=t;return q;};
   const symbol=[...rows[0].firstElementChild.children], first=[...rows[0].children].flatMap(c=>[...c.children]);
   const build=async(nodes)=>{const q=n('math'),r=n('mrow');q.setAttribute('display','block');r.append(...nodes.map(x=>x.cloneNode(true)));q.append(r);return MathJax.mathml2svgPromise(new XMLSerializer().serializeToString(q),{display:true});};
   const final=[...symbol,n('mo','='),n('mn','9.25'),n('mspace'),n('mtext','m/s'),n('mo','≈'),n('mn','33.3'),n('mspace'),n('mtext','km/h'),n('mo','.')];for(const x of final)if(x.localName==='mspace')x.setAttribute('width','.2em');
   const t=document.createElement('template');t.id='speed4020';t.content.append(await build(first),await build(final));document.body.append(t);
   return Math.hypot(1200/4200*16.67,3000/4200*11.1);
 },m4020[1]);
 const m4040=fs.readFileSync(path.join(out,'chapter.html'),'utf8').match(/data-math="4040"[^>]*>(<math\b[\s\S]*?<\/math>)/);
 await page.evaluate(async xml=>{
   const m=new DOMParser().parseFromString(xml,'application/xml').documentElement;
   const t=document.createElement('template');t.id='force4040-inline';
   for(const n of [m.querySelector('msubsup'),[...m.firstElementChild.children].find(e=>e.localName==='mi'&&e.textContent==='j')]){
     const q=m.cloneNode(false);q.append(n.cloneNode(true));
     t.content.append(await MathJax.mathml2svgPromise(new XMLSerializer().serializeToString(q),{display:false}));
   }
   document.body.append(t);
 },m4040[1]);
 await page.evaluate(async ()=>{
 const t=document.createElement('template');t.id='salt-bond-l';t.content.append(await MathJax.mathml2svgPromise('<math xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mo>=</mo><mi>L</mi></mrow></math>',{display:false}));document.body.append(t);
 });
 const math4093=fs.readFileSync(path.join(out,'chapter.html'),'utf8').match(/data-math="4093"[^>]*>(<math\b[\s\S]*?<\/math>)/);
 const saltVectors=await page.evaluate(async xml=>{
 const m=new DOMParser().parseFromString(xml,'application/xml').documentElement, ns=m.namespaceURI, nx=(tag,t)=>{const x=document.createElementNS(ns,tag);if(t)x.textContent=t;return x;};
 const rows=[...m.querySelectorAll('mtr')], ids=[];
 const expected={2:'i',3:'ij',6:'ik',7:'ijk',8:'jk'};
 for(const [i,r] of rows.entries()){
  const td=r.firstElementChild,j=i+1;ids.push(td.firstElementChild.lastElementChild.textContent);
  if(!expected[j])continue;
  const basis=[...td.children].filter(e=>e.localName==='mstyle'&&e.querySelector('mover > mo')?.textContent==='^');
  const coefficients=[...td.children].filter(e=>e.localName==='mrow'&&e.textContent.includes('2.36'));
  if(coefficients.length!==expected[j].length||basis.slice(-coefficients.length).map(e=>e.querySelector('mover > mi').textContent).join('')!==expected[j])throw Error('Incorrect salt axes '+j);
  if(j===2){td.append(nx('mo','='),nx('mi','L'),basis.at(-1).cloneNode(true));}
  else coefficients.forEach(e=>e.replaceWith(nx('mi','L')));
 }
 if(ids.join('')!=='12345678')throw Error('Salt vector source rows missing');
 m.setAttribute('display','block');
 const t=document.createElement('template');t.id='salt-vector-4093';t.content.append(await MathJax.mathml2svgPromise(new XMLSerializer().serializeToString(m),{display:true}));document.body.append(t);
 return rows.map(r=>r.textContent.trim());
 },math4093[1]);
 await page.evaluate(async ()=>{
  const ns='http://www.w3.org/1998/Math/MathML', render=(m,display=true)=>MathJax.mathml2svgPromise('<math xmlns="'+ns+'"'+(display?' display="block"':'')+'><mrow>'+m+'</mrow></math>',{display});
  const scalar=a=>'<msub><mi>r</mi><mrow><mtext>CM,</mtext><mi>'+a+'</mi></mrow></msub>';
  const f='<mfrac><mn>1</mn><mi>M</mi></mfrac><mstyle displaystyle="true"><munderover><mo>∑</mo><mrow><mi>j</mi><mo>=</mo><mn>1</mn></mrow><mn>8</mn></munderover></mstyle><msub><mi>m</mi><mi>j</mi></msub>';
  const coord='<msub><mrow><mo>(</mo><msub><mover accent="true"><mi>r</mi><mo stretchy="false">→</mo></mover><mi>j</mi></msub><mo>)</mo></mrow><mi>x</mi></msub>';
  const groups={x:[2,3,6,7],y:[3,4,7,8],z:[5,6,7,8]};
  const g='<mtable columnalign="right left" columnspacing=".25em" rowspacing=".38em">'+Object.entries(groups).map(([a,ions])=>'<mtr><mtd>'+scalar(a)+'</mtd><mtd><mo>=</mo><mfrac><mi>L</mi><mi>M</mi></mfrac><mo>(</mo>'+ions.map(j=>'<msub><mi>m</mi><mn>'+j+'</mn></msub>').join('<mo>+</mo>')+'<mo>)</mo></mtd></mtr>').join('')+'</mtable>';
  const sci=(n,p,unit)=>'<mn>'+n+'</mn><mo>×</mo><msup><mn>10</mn><mrow><mo>−</mo><mn>'+p+'</mn></mrow></msup><mspace width=".2em"/><mtext>'+unit+'</mtext>';
  const rhs='<mfrac><mi>L</mi><mn>2</mn></mfrac><mo>=</mo>'+sci('1.18',10,'m')+'<mo>.</mo>';
  const items=[[scalar('x')+'<mo>=</mo>'+f+coord+'<mo>.</mo>',true],[g,true],[sci('19.402',26,'kg'),false],['<mi>M</mi><mo>=</mo>'+sci('38.804',26,'kg'),false],[scalar('x')+'<mo>=</mo>'+rhs,true],[scalar('y'),false],[scalar('z'),false]];
  const t=document.createElement('template');t.id='salt-x-math';for(const [m,d] of items)t.content.append(await render(m,d));document.body.append(t);
 });
 const pCMraw=[4127,4128].map(key=>fs.readFileSync(path.join(out,'chapter.html'),'utf8').match(new RegExp('data-math="'+key+'"[^>]*>(<math\\b[\\s\\S]*?<\\/math>)'))[1]);
 const revisedPCM=await page.evaluate(async xml=>{
   const t=document.createElement('template');t.id='com-force-37-corrected';const output=[];
   for(const [i,x] of xml.entries()){
    const m=new DOMParser().parseFromString(x,'application/xml').documentElement, frac=m.querySelector('mfrac'), p=frac.firstElementChild.querySelector('msub');
    if(frac.firstElementChild.firstElementChild.textContent!=='d'||frac.lastElementChild.textContent!=='dt'||p.lastElementChild.textContent!==(i===0?'j':'CM'))throw Error('Original p37 momentum derivative source unexpected');
    if(i===0)frac.replaceWith(p);
    else frac.after(p);
    m.setAttribute('display','block');
    output.push(m.textContent);t.content.append(await MathJax.mathml2svgPromise(new XMLSerializer().serializeToString(m),{display:true}));
   }
   document.body.append(t);return output;
 },pCMraw);
 const raw4182=fs.readFileSync(path.join(out,'chapter.html'),'utf8').match(/data-math="4182"[^>]*>(<math\b[\s\S]*?<\/math>)/);
 const alt4182=await page.evaluate(async xml=>{
 const m=new DOMParser().parseFromString(xml,'application/xml').documentElement, n=(x)=>document.createElementNS(m.namespaceURI,x);
 const rows=[...m.querySelectorAll('mtr')], cells=[...rows[2].children], content=m.textContent.replace(/\s/g,'');
 const first=m.cloneNode(true);first.querySelectorAll('mtr')[2].remove();
 const second=m.cloneNode(false), tab=n('mtable');tab.setAttribute('columnalign','left');tab.setAttribute('rowspacing','.36em');second.append(tab);
 const make=nodes=>{const tr=n('mtr'),td=n('mtd');td.append(...nodes.map(v=>v.cloneNode(true)));tr.append(td);tab.append(tr);};
 make([...cells[0].children]);const indent=n('mspace');indent.setAttribute('width','1.4em');make([indent,...cells[1].children,...cells[2].children]);
 if((first.textContent+second.textContent).replace(/\s/g,'')!==content)throw Error('Math4182 split changed source symbols');
 const coords=[],t=document.createElement('template');t.id='gravity-4182-ready';document.body.append(t);
 for(const q of [first,second]){q.setAttribute('display','block');const j=await MathJax.mathml2svgPromise(new XMLSerializer().serializeToString(q),{display:true});j.style.cssText='position:absolute;visibility:hidden;display:block;width:max-content;';document.querySelector('[data-math="4182"]').append(j);
 const svg=j.querySelector('svg'),p=e=>[e.getBoundingClientRect().width*.75,e.getBoundingClientRect().height*.75];coords.push({size:p(svg),rows:[...svg.querySelectorAll('[data-mml-node="mtr"]')].map(p)});j.removeAttribute('style');t.content.append(j);}
 return {coords,math:[first.textContent.trim(),second.textContent.trim()]};
 },raw4182[1]);
 const q66xml=[4254,4255].map(key=>fs.readFileSync(path.join(out,'chapter.html'),'utf8').match(new RegExp('data-math="'+key+'"[^>]*>(<math\\b[\\s\\S]*?<\\/math>)'))[1]);
 const q66rows=await page.evaluate(async xml=>{
 const ms=xml.map(x=>new DOMParser().parseFromString(x,'application/xml').documentElement);
 const m=ms[0].cloneNode(false), n=t=>document.createElementNS(m.namespaceURI,t), table=n('mtable');
 m.setAttribute('display','block');table.setAttribute('columnalign','right left right left');table.setAttribute('columnspacing','.24em .8em .24em');table.setAttribute('rowspacing','.42em');m.append(table);
 const rows=[];
 for(const a of ms){
  const text=a.textContent.replace(/\s/g,''), seq=[...a.firstElementChild.children], eq=seq.map((x,i)=>x.localName==='mo'&&x.textContent==='='?i:-1).filter(x=>x>=0), com=seq.findIndex(x=>x.localName==='mo'&&x.textContent===',');
  if(eq.length!==2||!(eq[0]<com&&com<eq[1]))throw Error('Q66 unexpected coordinate-pair math');
  const r=n('mtr');
  for(const c of [seq.slice(0,eq[0]),seq.slice(eq[0],com+1),seq.slice(com+1,eq[1]),seq.slice(eq[1])]){
   const td=n('mtd');for(const x of c){if(x.localName==='mtext'&&/^(sin|cos)$/.test(x.textContent)){const sp=n('mspace');sp.setAttribute('width','.15em');td.append(sp);}
   td.append(x.cloneNode(true));}r.append(td);
  }
  if(r.textContent.replace(/\s/g,'')!==text)throw Error('Q66 symbols changed');
  rows.push(text);table.append(r);
 }
 const t=document.createElement('template');t.id='q66-aligned-math';t.content.append(await MathJax.mathml2svgPromise(new XMLSerializer().serializeToString(m),{display:true}));document.body.append(t);return rows;
 },q66xml);
 const eq3967src=fs.readFileSync(path.join(out,'chapter.html'),'utf8').match(/data-math="3967"[^>]*>(<math\b[\s\S]*?<\/math>)/);
 const eq3967=await page.evaluate(async(xml)=>{
   const m=new DOMParser().parseFromString(xml,'application/xml').documentElement,ns=m.namespaceURI,rows=[...m.querySelectorAll('mtr')];
   if(rows.length!==3||rows.some(r=>[...r.querySelectorAll('mo')].filter(o=>o.textContent==='=').length!==1))throw Error('Deuteron source unexpected');
   const q=document.createElementNS(ns,'math');q.setAttribute('display','block');
   const outer=document.createElementNS(ns,'mtable');outer.setAttribute('rowspacing','.45em');q.append(outer);
   const cell=()=>{const r=document.createElementNS(ns,'mtr'),d=document.createElementNS(ns,'mtd');r.append(d);outer.append(r);return d;};
   const first=document.createElementNS(ns,'mtable');first.append(...rows.slice(0,2).map(r=>r.cloneNode(true)));cell().append(first);

   const third=rows[2].cloneNode(true), cells=[...third.children];
   const lhs=[...cells[2].children].map(n=>n.cloneNode(true)), rhs=cells[0].firstElementChild.cloneNode(true);
   const unit=lhs.at(-1);if(unit.textContent.endsWith('.'))unit.textContent=unit.textContent.slice(0,-1);
   const period=document.createElementNS(ns,'mo');period.textContent='.';
   cells[0].replaceChildren(...lhs);cells[2].replaceChildren(rhs,period);
   first.append(third);
   const svg=await MathJax.mathml2svgPromise(new XMLSerializer().serializeToString(q),{display:true});
   // Defer replacement until after fixed page pagination to keep earlier/later proofs stable.
   const target=document.createElement('template');target.id='deuteron-one-column-trial';target.content.append(svg);document.body.append(target);
   return {originalRows:rows.length,mathWidthInfo:true};
 },eq3967src[1]);

 const report=await page.evaluate((sizes)=>{
   const ch=document.querySelector('.book-group.chapter');const ref=[],spans=[],equations=[];
   if(sizes.fitPlates)ch.dataset.fitPlates='true';
   if(sizes.repeatHeaders)ch.dataset.repeatHeaders='true';
   const originalNodes=selector=>[...ch.querySelectorAll(selector)].filter(e=>!e.closest('[data-print-repeat],[data-chapter-contents]'));
   const textSnapshot=()=>{

     const copy=ch.cloneNode(true);for(const node of copy.querySelectorAll('[data-print-repeat],[data-chapter-contents]'))node.remove();
     const keep99=copy.querySelector("[data-f99audit]");if(keep99)keep99.after(copy.querySelector(".full-band #"+keep99.dataset.f99audit));const pin8=copy.querySelector("[data-f911pin]");if(pin8)pin8.after(copy.querySelector("#"+pin8.dataset.f911pin));const backfill13=copy.querySelector("[data-backfill13-anchor]");if(backfill13)backfill13.after(copy.querySelector("[data-backfill13-moved]"));const s14=copy.querySelector("[data-strategy14-anchor]");if(s14)s14.after(copy.querySelector("[data-strategy14-moved]"));const ballPin=copy.querySelector("[data-ball17pin]");if(ballPin)ballPin.after(copy.querySelector("#"+ballPin.dataset.ball17pin));copy.querySelector('.math-source[data-math="3967"]')?.remove();const oldspeed=document.querySelector('#speed4020-original');if(oldspeed){copy.querySelector('#m58322--fs-id1167133545800')?.replaceWith(oldspeed.content.firstElementChild.cloneNode(true));copy.querySelectorAll('[data-speed4020add]').forEach(x=>x.remove());}const oldForce=document.querySelector('#force4040-original');if(oldForce){copy.querySelector('#m58323--fs-id1167131456933')?.replaceWith(...[...oldForce.content.children].map(x=>x.cloneNode(true)));}const oldInt=document.querySelector('#force-int-original');if(oldInt){copy.querySelector('[id="'+oldInt.dataset.lead+'"]')?.replaceWith(...[...oldInt.content.children].map(x=>x.cloneNode(true)));}const saltAdded=copy.querySelector('[data-bond-length-open]');if(saltAdded)saltAdded.replaceWith('.');const oldSaltVector=document.querySelector('#salt-vector-old');if(oldSaltVector)copy.querySelector('[data-math="4093"]')?.replaceWith(oldSaltVector.content.firstElementChild.cloneNode(true));const xOriginal=document.querySelector('#salt-x-original');if(xOriginal){[...xOriginal.content.children].forEach(n=>copy.querySelector('#'+n.id)?.replaceWith(n.cloneNode(true)));copy.querySelectorAll('[data-salt-xnew]').forEach(x=>x.remove());}const pcmSave=document.querySelector('#com-force-37-original');if(pcmSave){for(const n of pcmSave.content.children)copy.querySelector('[data-math="'+n.dataset.math+'"]')?.replaceWith(n.cloneNode(true));}const gsave=document.querySelector('#gravity-4182-original');if(gsave){copy.querySelector('#m58324--fs-id1167133612598')?.replaceWith(gsave.content.firstElementChild.cloneNode(true));copy.querySelectorAll('[data-gravity-continuation]').forEach(x=>x.remove());}const oq37=document.querySelector('#q37-original-opening');if(oq37){copy.querySelector('#m58320--fs-id1167131583925')?.replaceWith(oq37.content.firstElementChild.cloneNode(true));copy.querySelectorAll('[data-q37-new-figtext]').forEach(x=>x.remove());}const q66saved=document.querySelector('#q66-old-prompt');if(q66saved){copy.querySelector('#m58323--fs-id1167134886046')?.replaceWith(q66saved.content.firstElementChild.cloneNode(true));copy.querySelectorAll('[data-q66-display]').forEach(e=>e.remove());}return copy.textContent.replace(/\s+/g,'');
   };


   const proseFlow=[];
   const before=textSnapshot(),originalIds=[...ch.querySelectorAll('[id]')].map(e=>e.id);
   for(const a of ch.querySelectorAll('a[href^="#"]')){
     const id=a.getAttribute('href').slice(1);
     if(!document.getElementById(id)){ref.push(id);a.href=id==='m58617'?'https://openstax.org/books/university-physics-volume-1/pages/d-astronomical-data':'https://volume-reference.invalid/'+encodeURIComponent(id);}
   }
   for(const {anchor,width,height} of sizes.images){
     const media=document.getElementById(anchor),im=media.querySelector('img');
     if(!im||!im.complete||!im.naturalWidth)throw Error(anchor);
     im.style.width=width+'pt';
     const fig=im.closest('figure'),ex=im.closest('.exercise');
     if(!fig)media.classList.add('picture');
     const available=ex?223:im.closest('.example,.note')?238:251;
     const label=fig?.querySelector('figcaption strong')?.textContent.trim();
     if(label==='Figure 9.14'){fig.classList.add('wide','side-caption');im.style.width='390pt';fig.style.setProperty('--art-width','390pt');fig.dataset.fixedPlacement='true';fig.style.alignItems='start';fig.querySelector('figcaption').style.cssText+=';align-self:start;text-align:left';} else if(label==='Figure 9.1'){fig.classList.add('wide');fig.dataset.fixedPlacement='true';}
     else {im.style.width=Math.min(width,available)+'pt';if(ex)ex.style.breakInside='avoid';}
   }
   for(const wrap of ch.querySelectorAll('.table-wrap')){
     if(wrap.querySelector('tr')?.children.length>=2||wrap.closest('.chapter-review'))wrap.classList.add('wide');
   }
   // Use the wide measure before considering any math scaling.
   for(const mj of ch.querySelectorAll('mjx-container')){
     if(mj.closest('table,.wide'))continue;
     const natural=mj.querySelector('svg').getBoundingClientRect().width;
     const limit=(mj.closest('.exercise')?285:mj.closest('.example,.note')?295:321)-(mj.closest('.equation')?.querySelector('.equation-number')?47:0)-(mj.closest('li')?28:0);
     if(natural<=limit || (mj.closest('.math-source').dataset.math==='3293' && natural<288))continue;
     const owner=mj.closest('.equation,.para,li,.definition');
     if(!owner)continue;
     (owner.closest('.exercise')||owner).classList.add('wide');
     equations.push({key:mj.closest('.math-source').dataset.math,width:natural});
   }
const review=ch.querySelector('.chapter-review > h2'); if(review?.textContent.trim()!=='Chapter Review')throw Error('No chapter review');review.classList.add('wide');review.dataset.sectionPageStart='review';
   for(const h of ch.querySelectorAll(':scope > .module > h2'))if(/^9\.[1-7]\s/.test(h.textContent.trim())){h.classList.add('wide');h.dataset.sectionModuleId=h.parentElement.id;h.dataset.sectionPageStart=h.textContent.trim().split(/\s+/)[0];}
   for(const key of ch.querySelectorAll('.chapter-key-terms,.key-equations,.chapter-end-links'))key.classList.add('wide'); for(const list of ch.querySelectorAll('.glossary-alphabetical'))list.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:21pt;align-items:start'; const links=ch.querySelector('.chapter-end-links'); if(links){links.style.columnCount='2'; links.querySelector('h2').style.columnSpan='all';}
   for(const key of ch.querySelectorAll('.key-equations > .table-wrap'))key.classList.remove('wide');
   for(const f of ch.querySelectorAll('figure'))if(!f.classList.contains('wide')){f.style.breakInside='avoid';const cap=f.querySelector('figcaption'); if(cap)cap.style.textAlign='left';}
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
   const shortCheckAudit=[];
   for(const short of [...ch.children]){
     const check=short.querySelector('.note.check-understanding');
     const prev=short.previousElementSibling, band=prev?.lastElementChild;
     if(!check||short.textContent.replace(/\s+/g,'')!==check.textContent.replace(/\s+/g,'')||!band?.matches('.column-band'))continue;
     const vm=check.closest('.module[id]'), parent=check.parentElement, next=check.nextSibling;
     const to=vm&&band.querySelector('.module[id="'+vm.id+'"]');
     if(!to)continue;
     const saved=band.getAttribute('style'), b=band.getBoundingClientRect();
     band.style.columnFill='auto';band.style.height=(prev.getBoundingClientRect().top+946-b.top)+'px';
     to.append(check);
     const sample=document.createRange();sample.selectNodeContents(band);
     const box=band.getBoundingClientRect(), outside=[...sample.getClientRects()].filter(r=>r.right>box.right+1||r.bottom>box.bottom+1);
     const same=[...short.querySelectorAll('[id]')].every(e=>[...ch.querySelectorAll('[id]')].some(x=>!short.contains(x)&&x.id===e.id));
     if(outside.length||!same){
       parent.insertBefore(check,next);
       if(saved===null)band.removeAttribute('style');else band.setAttribute('style',saved);
       shortCheckAudit.push({check:check.querySelector('h3')?.textContent,fits:false,outside:outside.length,same});
     }else{
       short.remove();shortCheckAudit.push({check:check.querySelector('h3')?.textContent,fits:true});
     }
   }
   const finalExerciseTrial={};
   {
     const last=ch.lastElementChild, prev=last.previousElementSibling;
     const ex=last.querySelector('.exercise[data-number]');
     const old=ex?.parentElement, next=ex?.nextSibling;
     const b=prev?.lastElementChild;
     const host=b?.querySelector('.section.review-challenge');
     if(ex&&host&&b.classList.contains('column-band')&&last.textContent.trim()===ex.textContent.trim()){
       const style=b.getAttribute('style'), prior=b.getBoundingClientRect();
       b.style.columnFill='auto';b.style.height=(prev.getBoundingClientRect().top+946-prior.top)+'px';
       host.append(ex);
       const box=b.getBoundingClientRect(), r=document.createRange();
       r.selectNodeContents(b);
       const badNow=()=>[...r.getClientRects()].some(v=>v.right>box.right+1||v.bottom>box.bottom+1);
       const lastArt=ex.querySelector('img'),priorArts=[...host.querySelectorAll('.exercise[data-number="117"] img')],arts=[...priorArts,lastArt].filter(Boolean);
       const artStyles=arts.map(im=>[im.getAttribute('style'),im.getBoundingClientRect().width]);
       let bad=badNow();
       for(const factor of [.99,.98,.97,.96,.95,.94]){
         if(!bad||!lastArt||!priorArts.length)break;
         arts.forEach((im,j)=>im.style.width=(artStyles[j][1]*factor)+'px');
         bad=badNow();
         if(!bad)finalExerciseTrial.artScale=factor;
       }
       if(bad)arts.forEach((im,j)=>{const css=artStyles[j][0];if(css===null)im.removeAttribute('style');else im.setAttribute('style',css);});
       finalExerciseTrial.last=ex.dataset.number;
       if(!bad&&[...last.querySelectorAll('[id]')].every(e=>[...ch.querySelectorAll('[id]')].some(v=>!last.contains(v)&&e.id===v.id))){
         last.remove();finalExerciseTrial.placed=true;
       }else{
         old.insertBefore(ex,next);
         if(style===null)b.removeAttribute('style');else b.setAttribute('style',style);
         finalExerciseTrial.placed=false;
       }
     }
   }
   const exerciseAudit=[];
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
   if(!host) {done('not a natural two-column band');continue;}
   if(figure.closest('.example,.exercise,.note')) {done('protected example/prompt/note context');continue;}
   const band=rect(host), middle=band.left+(band.width+gap)/2, rem=pg.top+extent-band.top;
   row.column=box.left>=middle-epsilon?'right':'left';
   if(box.top-band.top<16||pg.top+extent-box.bottom<18){done('already at band top or page bottom');continue;}
   if(applied||row.column!=='right'||host!==page.lastElementChild){done('no safe right-column top move');continue;}
   const para=figure.previousElementSibling;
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
   reserve.style.cssText='display:block;break-before:column;height:'+(box.height+9)+'px';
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


 const rangesFor=e=>{const r=document.createRange();r.selectNodeContents(e);return [...r.getClientRects()];};
 const pg=[...ch.children];
 const opening=[];

 {
   const p=pg[1],p3=pg[2],band=p.querySelector(':scope>.column-band'),next=p3.querySelector(':scope>.column-band');
   const left=band.querySelector(':scope>.module'), tail=next.querySelector(':scope>.module');
   const figs=['_Momentum','_Supertank','_Molecules'].map(id=>p.querySelector('figure[id$="'+id+'"]')||p3.querySelector('figure[id$="'+id+'"]'));
   if(figs.some(f=>!f)||!left||!tail||!p3.nextElementSibling?.querySelector('[data-section-page-start="9.2"]'))throw Error('Opening anchors');
   for(const node of [...tail.childNodes])left.append(node);
   for(const e of [...next.children].filter(e=>e!==tail)) { if(e.textContent.trim()||e.querySelector('img'))throw Error('Substantive next module'); band.append(e); }
   p3.remove();
   const ow=band.getBoundingClientRect().width, col=(ow-28)*.535, rc=ow-28-col;
   band.style.cssText='column-count:1;column-gap:0;height:auto;position:relative';
   left.style.width=col+'px';
   const B=band.getBoundingClientRect(), ceiling=p.getBoundingClientRect().top+945-B.top;
   const measured=[];
   const art=[.62,.82,.60];
   let top=0;
   for (const [i,f] of figs.entries()){
     f.style.cssText+=';position:absolute;left:'+(col+28)+'px;top:'+top+'px;width:'+rc+'px;margin:0';
     const im=f.querySelector('img'),base=im.getBoundingClientRect().width;
     im.style.cssText+=';width:'+Math.min(rc,art[i]*(ow-28)/2)+'px;margin-left:auto;margin-right:auto';
     const h=f.getBoundingClientRect().height;
     measured.push({widthPt:im.getBoundingClientRect().width*.75,height:h});
     top+=h+10;
   }
   const leftHeight=left.getBoundingClientRect().height, end=Math.max(top-4,leftHeight+9);
   band.style.minHeight=end+'px';
   const outside=rangesFor(band).filter(q=>q.width>1&&q.height>.5&&(q.right>B.right+1.5||q.bottom>B.top+end+1)).map(q=>[q.left,q.top,q.right,q.bottom]); if(end>ceiling||outside.length)throw Error('Opening did not fit '+JSON.stringify({ceiling,leftHeight,end,top,measured,band:[B.left,B.top,B.right,B.bottom],outside:outside.slice(0,10)}));
   opening.push({page:2,adjustments:measured,leftHeight,ceiling});
 }

 const solutionFlow={};
 {
 const xs=[...ch.querySelectorAll('.example[id="m58319--fs-id1167131159147"]')];
 const lead=xs.find(x=>x.querySelector('[id$="1167131204196"]')),tail=xs.find(x=>x.querySelector('[id$="1167131181025"]'));
 const p=lead.closest('.layout-page'), b=lead.closest('.column-band'), h=tail.querySelector('[id$="1167131181025"]');
 if(p.nextElementSibling!==tail.closest('.layout-page'))throw Error('Example 9.2 pagination');
 const ol=h.nextElementSibling, li=ol.firstElementChild, bounds=b.getBoundingClientRect();
 b.style.columnFill='auto';b.style.height=Math.floor(p.getBoundingClientRect().top+943-bounds.top)+'px';
 const attempts=[];
 for(const key of ['1167131182200','1167131216391','1167131453234','1167134535785','1167131437308']){
   const eq=li.querySelector('[id$="'+key+'"]');
   if(!eq||eq.parentElement!==li)throw Error('Equation anchor '+key);
   const r=document.createRange();r.setStart(li,0);r.setEndAfter(eq);
   const prefix=r.extractContents(),ol2=ol.cloneNode(false),li2=li.cloneNode(false);
   li2.append(prefix);ol2.append(li2);lead.append(h,ol2);
   const hb=h.getBoundingClientRect(),lb=li2.getBoundingClientRect(),box=b.getBoundingClientRect();
   const right=hb.left>box.left+box.width/2&&lb.left>box.left+box.width/2;
   const bad=rangesFor(b).filter(v=>v.width>1&&v.height>.5&&(v.right>box.right+1.2||v.bottom>box.bottom+1));
   attempts.push({key,right,bad:bad.length,hY:hb.top-box.top,liH:lb.height});
   if(right&&!bad.length){
     ol.removeAttribute('id');li.removeAttribute('id');li.style.listStyleType='none';solutionFlow.through=key;break;
   }
   tail.prepend(h);li.prepend(...li2.childNodes);ol2.remove();
 }
 solutionFlow.attempts=attempts;
 if(!solutionFlow.through)throw Error('No safe Solution fit '+JSON.stringify(solutionFlow));
 }

 const p1=pg[0], intro=p1.querySelector(':scope>.column-band:last-child');
 const sections=[...ch.querySelectorAll('h2[data-section-module-id]')];
 if(!intro||sections.length!==7)throw Error('Chapter contents anchors missing');
 const proseIntro=document.createElement('div');proseIntro.append(...intro.childNodes);
 const guide=document.createElement('nav');guide.setAttribute('aria-label','In This Chapter');guide.dataset.chapterContents='true';guide.style.cssText='padding:9pt 11pt 7pt;margin:0;box-sizing:border-box;background:#f1f4f5;border-block:0.65pt solid #a2b1b6;color:#163a50';
 const label=document.createElement('strong');label.textContent='In This Chapter';label.style.cssText='display:block;font-family:Arial,sans-serif;font-size:12pt;margin:0 0 6pt';guide.append(label);
 const ul=document.createElement('ul');ul.style.cssText='list-style:none;padding:0;margin:0';
 for(const [id,txt] of [...sections.map(h=>[h.id,h.textContent.replace(/\s+/g,' ').trim()]),[review.id,'Chapter Review and Exercises']]){
   const li=document.createElement('li');li.style.cssText='margin:0 0 4pt';
   const a=document.createElement('a');a.href='#'+id;a.textContent=txt;li.append(a);ul.append(li);
 }
 ul.lastElementChild.style.marginBottom='0';
 guide.append(ul);intro.append(proseIntro,guide);
 intro.style.cssText='display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);column-gap:21pt;align-items:start;column-count:auto;height:auto';
 if(p1.getBoundingClientRect().height>945||rangesFor(intro).some(q=>q.width>1&&q.right>intro.getBoundingClientRect().right+1))throw Error('Chapter contents did not fit');
  const leftFirst=[];
 for(const [index,p] of [...ch.children].entries()){
 if(index<2)continue;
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
     const pieces=rangesFor(band);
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
         if(i.length!==j.length||j.some((r,n)=>Math.abs(r.left-i[n].left)>1||Math.abs(r.top-i[n].top)>1)||rangesFor(band).some(r=>r.right>w.right+1))band.style.height=oldHeight;
      }
    }
    if(!fit){if(old===null)band.removeAttribute('style');else band.setAttribute('style',old);}
    leftFirst.push({p:index+1,mode:fit?'auto':'fallback',growth:Math.round(band.getBoundingClientRect().height-natural)});
  }
 }
   
 const livePg=ch.children[2], liveBand=livePg.querySelector('.column-band');
 const liveF=[...livePg.querySelectorAll('figure')].filter(f=>/^Figure 9\.[56]$/.test(f.querySelector('figcaption strong')?.textContent.trim()));
 if(liveF.length!==2||!liveBand||liveF.some(f=>!liveBand.contains(f)))throw Error('p3 figure stack anchors');
 const liveW=liveF.map(f=>f.querySelector('img').getBoundingClientRect().width*.75), ids=liveF.map(f=>f.id);
 const frag=(from,to)=>{const r=document.createRange();r.selectNodeContents(liveBand);if(from)r.setStartBefore(from);if(to)r.setEndBefore(to);let x=r.cloneContents();for(let p=r.commonAncestorContainer;p!==liveBand;p=p.parentElement){const z=p.cloneNode(false);z.append(x);x=z;}return x;};
 const lastOriginal=[...liveBand.querySelectorAll('.para')].find(e=>e.textContent.trim().startsWith('Equation 9.2 and Equation 9.3 together'));
const wFinal=document.createTreeWalker(lastOriginal,NodeFilter.SHOW_TEXT);let tFinal;
while(tFinal=wFinal.nextNode())if(tFinal.data.includes('(integral) of all'))break;
if(!tFinal)throw Error('p3 continuation clause missing');
const p3r=document.createRange();p3r.selectNodeContents(lastOriginal);p3r.setStart(tFinal,tFinal.data.indexOf('(integral) of all'));
const p3tail=lastOriginal.cloneNode(false);p3tail.removeAttribute('id');p3tail.append(p3r.extractContents());lastOriginal.after(p3tail);
 const candidates=[...liveBand.querySelectorAll('.para,.equation,.note')].filter(e=>!e.parentElement.closest('.note,.objectives,figure')&&!e.matches('.equation')).reverse();
 let winning;
 for(const cut of [null,...candidates]){
  const grid=document.createElement('div');grid.className='full-band page3-figure-stack';grid.style.cssText='position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:21pt;align-items:start;';
  const cols=[frag(null,cut),cut?frag(cut,null):document.createDocumentFragment()].map(x=>{const e=document.createElement('div');e.style.minWidth='0';e.append(x);return e;});grid.append(...cols);liveBand.before(grid);
  let off=0;const placements=[];
  ids.forEach((id,i)=>{const f=grid.querySelector('[id="'+id+'"]'), art=f.querySelector('img');art.style.width=(liveW[i]*[.8,.7][i])+'pt'; f.style.cssText+=';position:absolute;right:0;top:'+off+'px;width:calc((100% - 21pt) / 2);margin:0;break-before:auto;';f.querySelector('figcaption').style.textAlign='left';const g=f.getBoundingClientRect(), a=art.getBoundingClientRect();placements.push([g.top-grid.getBoundingClientRect().top,g.height,a.width*.75]);off+=g.height+10;});
  const shim=document.createElement('div');shim.setAttribute('aria-hidden','true');shim.style.height=off+'px';cols[1].prepend(shim);
  const top=livePg.getBoundingClientRect().top,g=grid.getBoundingClientRect(),overflow=rangesFor(grid).some(q=>q.width>1&&(q.right>g.right+2||q.bottom>top+945));
  if(!overflow&&grid.textContent.replace(/\s+/g,'')===liveBand.textContent.replace(/\s+/g,'')){winning={cut:cut?.textContent.trim().slice(0,100)||"all left",placements,baseline:liveW,columnBottoms:cols.map(c=>c.getBoundingClientRect().bottom-top)};liveBand.remove();break;}
  grid.remove();
 }
 if(!winning)throw Error('Could not fit p3 figure stack');  const trialRight=livePg.querySelector('.page3-figure-stack').lastElementChild;
 const p4=ch.children[3], p4Lead=[...p4.querySelectorAll('.para')].find(e=>e.textContent.trim().startsWith('To calculate the impulse using Equation 9.3'));
 const p4Host=p4Lead?.parentElement;
 if(!p4Host)throw Error('p4 flow start missing');
 const pw=document.createTreeWalker(p4Lead,NodeFilter.SHOW_TEXT);let pt;
 while(pt=pw.nextNode())if(pt.data.includes('However, a result from calculus'))break;
 if(!pt)throw Error('Recall boundary missing');
 const pr=document.createRange();pr.selectNodeContents(p4Lead);pr.setStart(pt,pt.data.indexOf('However, a result from calculus'));
 const p4rest=p4Lead.cloneNode(false);p4rest.removeAttribute('id');p4rest.append(pr.extractContents());p4Lead.after(p4rest);
 const p4seq=[...p4Host.children].slice([...p4Host.children].indexOf(p4Lead));
 const testGrid=livePg.querySelector('.page3-figure-stack');
 let bestCount=0,tempCount=0;
 for(const n of p4seq){
   if(!n.matches('.para,.equation,.keep-solution-start,.note.equation-callout'))break;
   trialRight.append(n);tempCount++;const orig=n.getAttribute("style");n.dataset.testMargin=orig??"-"; for(const z of [n,...n.querySelectorAll(".equation,.para")]){const c=getComputedStyle(z);z.style.marginTop=Math.max(0,parseFloat(c.marginTop)-3)+"px";z.style.marginBottom=Math.max(0,parseFloat(c.marginBottom)-3)+"px";}
   const pg=livePg.getBoundingClientRect(), g=testGrid.getBoundingClientRect();
   if(rangesFor(testGrid).some(q=>q.width>1&&(q.right>g.right+2||q.bottom>pg.top+945)))break;
   const next=p4seq[tempCount];
   const t=n.textContent.trim();
   if((n.matches('.equation,.keep-solution-start,.note.equation-callout')&&!next?.textContent.trim().startsWith('where'))||(n.matches('.para')&&!next?.matches('.equation')&&!/[:,]$/.test(t)))bestCount=tempCount;
 }
 for(let i=tempCount-1;i>=bestCount;i--){const e=p4seq[i];const old=e.dataset.testMargin;if(old==="-")e.removeAttribute("style");else e.setAttribute("style",old); p4Host.insertBefore(e,p4seq[i+1]||null);}
 if(!bestCount)throw Error('No clean p4 backfill fits '+JSON.stringify({winning,tempCount,seq:p4seq.map(n=>[n.className,n.textContent.trim().slice(0,80)])}));
 const p4Borders=rangesFor(p4).filter(q=>q.width>1).map(q=>q.bottom-p4.getBoundingClientRect().top);if(Math.max(...p4Borders)>946)throw Error('p4 overflow');
 winning.backfill=p4seq.slice(0,bestCount).map(n=>[n.className,n.textContent.trim().slice(0,90)]);
 console.log('F95 F96 '+JSON.stringify(winning));

 
const p4band=p4.querySelector('.column-band');
const f97=p4.querySelector('#m58319--CNX_UPhysics_09_02_MeteorCrater')||[...p4.querySelectorAll('figure')].find(f=>f.querySelector('figcaption strong')?.textContent.trim()==='Figure 9.7');
const strat=[...p4.querySelectorAll('h4,h5')].find(h=>h.textContent.trim()==='Strategy');
if(!p4band||!f97||!strat)throw Error('p4 trial missing '+JSON.stringify([!!p4band,!!f97,!!strat]));
const range4=(band,from,to)=>{const r=document.createRange();r.selectNodeContents(band);if(from)r.setStartBefore(from);if(to)r.setEndBefore(to);let x=r.cloneContents();for(let p=r.commonAncestorContainer;p!==band;p=p.parentElement){const z=p.cloneNode(false);z.append(x);x=z;}return x;};
const grid4=document.createElement('div');grid4.className='full-band p4-crater-grid';grid4.style.cssText='position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:21pt;align-items:start;';
const strat4=strat.parentElement.matches('.para')?strat.parentElement:strat;const split4=strat4.nextElementSibling;
const c4=[range4(p4band,null,split4),range4(p4band,split4,null)].map(x=>{const e=document.createElement('div');e.style.minWidth='0';e.append(x);return e;});grid4.append(...c4);p4band.before(grid4);
const f4=grid4.querySelector('[id="'+f97.id+'"]'), r4=c4[1];f4.style.cssText+=';position:absolute;right:0;top:0;width:calc((100% - 21pt) / 2);margin:0;break-before:auto;';f4.querySelector('figcaption').style.textAlign='left';
const shim4=document.createElement('div');shim4.setAttribute('aria-hidden','true');shim4.style.height=Math.ceil(f4.getBoundingClientRect().bottom-grid4.getBoundingClientRect().top+11)+'px';r4.prepend(shim4);
const okay4=()=>{const g=grid4.getBoundingClientRect(), p=p4.getBoundingClientRect();return !rangesFor(grid4).some(q=>q.width>1&&(q.right>g.right+2||q.bottom>p.top+945));};
if(!okay4()||grid4.textContent.replace(/\s+/g,'')!==p4band.textContent.replace(/\s+/g,''))throw Error('p4 base trial failed');
p4band.remove();
const p5=ch.children[4], p5band=p5.querySelector('.column-band'), sol5=[...p5.querySelectorAll('h4,h5')].find(e=>e.textContent.trim()==='Solution');
const solution5=sol5?.parentElement;
const first5=solution5?.matches('.para')?solution5:sol5;
const base5=first5.parentElement;
const list5=[...base5.children].slice([...base5.children].indexOf(first5));
const p4audit={left:c4[0].getBoundingClientRect().height,right:r4.getBoundingClientRect().height, rightRoom:p4.getBoundingClientRect().top+945-r4.getBoundingClientRect().bottom, p5:list5.slice(0,12).map(n=>[n.tagName,n.className,n.id,n.textContent.trim().slice(0,65),!!n.querySelector('img')]),p5band:!!p5band};

 
const target4=split4.id&&r4.querySelector('[id="'+split4.id+'"]')?.closest('.example')||r4.querySelector('.example');
if(!target4||!r4.contains(target4))throw Error('p4 right example missing');
let p4keep=0,p4insert=0;
for(const n of list5){
 if(!n.matches('.para,.media,.equation,.keep-solution-start'))break;
 target4.append(n);p4insert++;
 if(!okay4())break;
 if(p4insert>=2&&!list5[p4insert]?.matches('.equation,.media'))p4keep=p4insert;
}
for(let j=p4insert-1;j>=p4keep;j--)base5.insertBefore(list5[j],list5[j+1]||null);
if(!p4keep)throw Error('p4 solution and its inline art do not fit '+JSON.stringify({p4audit,p4insert,geometry:list5.slice(0,2).map(e=>e.getBoundingClientRect().height)}));
p4audit.moved=list5.slice(0,p4keep).map(n=>[n.className,n.textContent.trim().slice(0,90)]);
p4audit.remainder=list5[p4keep].textContent.trim().slice(0,90);


const f98=ch.querySelector('#m58319--CNX_UPhysics_09_02_ImpGraph'), p6=f98?.closest('.layout-page'), band5=p5.querySelector('.column-band'), link98=p5.querySelector('a[href$="_ImpGraph"]');
if(!f98||!p6||!band5||!link98)throw Error('F98 wide anchors');
const w5=p5.getBoundingClientRect().width, p5top=p5.getBoundingClientRect().top;
p5.style.position='relative';
const wide5=document.createElement('div');wide5.className='full-band';wide5.style.cssText='position:absolute;left:0;width:100%;margin:0;';
f98.classList.add('side-caption');f98.style.setProperty('--art-width',w5*.7+'px');f98.style.alignItems='start';
f98.querySelector('img').style.width=w5*.7+'px';
f98.querySelector('figcaption').style.cssText='text-align:left;margin:0;align-self:start;max-width:none;';
wide5.append(f98);p5.append(wide5);
const figH=wide5.getBoundingClientRect().height, topWide=940-figH;
wide5.style.top=topWide+'px';
band5.style.columnFill='auto';band5.style.height=(topWide-8)+'px';
const bw=band5.getBoundingClientRect(), over5=()=>rangesFor(band5).filter(q=>q.width>1&&(q.right>bw.right+2||q.bottom>p5top+topWide-4));
const compressed5=[...band5.querySelectorAll('.equation,.para')].map(n=>[n,parseFloat(getComputedStyle(n).marginTop),parseFloat(getComputedStyle(n).marginBottom)]);
let tighten5=0;
for(const t of [2,3,4,5,6]){if(!over5().length)break;for(const [n,mt,mb] of compressed5){const k=n.matches('.equation')?t:Math.min(t,3);n.style.marginTop=Math.max(1,mt-k)+'px';n.style.marginBottom=Math.max(1,mb-k)+'px';}tighten5=t;}
const details5={tighten5,art:w5*.7*.75,figH, topWide,link:[link98.getBoundingClientRect().left,link98.getBoundingClientRect().top-p5top],over:over5().length,inkMath:rangesFor(band5).filter(q=>q.width>1).length};
if(over5().length)throw Error('F98 wide diagnostic '+JSON.stringify(details5));

 
const f99=[...p6.querySelectorAll('figure')].find(f=>f.querySelector('figcaption strong')?.textContent.trim()==='Figure 9.9'), p7=p6.nextElementSibling, band6=f99?.closest('.column-band'), band7=p7.querySelector('.column-band');
if(!f99||!band6||!band7)throw Error('F99 anchors');
const im99=f99.querySelector('img'), p6W=p6.getBoundingClientRect().width, p6top=p6.getBoundingClientRect().top;
p6.style.position='relative';
const wide6=document.createElement('div');wide6.className='full-band';wide6.style.cssText='position:absolute;left:0;width:100%;margin:0;';
const keep99=document.createElement('span');keep99.dataset.f99audit=f99.id;f99.before(keep99);
f99.classList.add('side-caption');f99.style.setProperty('--art-width',p6W*.7+'px');f99.style.alignItems='start';im99.style.width=p6W*.7+'px';
f99.querySelector('figcaption').style.cssText='text-align:left;margin:0;align-self:start;max-width:none;';
wide6.append(f99);p6.append(wide6);
const raw99=wide6.getBoundingClientRect().height, top99=940-raw99;wide6.style.top=top99+'px';
band6.style.columnFill='auto';band6.style.height=(top99-8)+'px';
const bb6=band6.getBoundingClientRect(), rangeRects6=()=>rangesFor(band6).filter(q=>q.width>1&&(q.right>bb6.right+2||q.bottom>p6top+top99-4));
const detail99={art:p6W*.7*.75,height:raw99,top99,over:rangeRects6().length,parts:[...band6.querySelectorAll('.para,.equation,h4,h5,ol')].filter(n=>!n.parentElement.closest('ol,.para')).map(n=>[n.className,n.id,n.textContent.trim().slice(0,65),[...n.getClientRects()].map(r=>[Math.round(r.left),Math.round(r.top-p6top),Math.round(r.height)])])};
if(rangeRects6().length)throw Error('F99 wide diagnostic '+JSON.stringify(detail99));

 
const fromA=p7.querySelector('li[data-print-item="8"]'), destA=band6.querySelector('li[data-print-item="8"]');
if(!fromA?.textContent.trim().startsWith('Remembering that')||!destA?.textContent.includes('87.8'))throw Error('A2 item anchors');
const nodesA=[...fromA.childNodes], eqA=fromA.querySelector('.equation'), prefixA=nodesA.slice(0,nodesA.indexOf(eqA)+1);
for(const e of band6.querySelectorAll("ol"))e.style.breakInside="auto";const bandA=[...band6.querySelectorAll('.para,.equation'),eqA].map(n=>[n,n.getAttribute('style'),parseFloat(getComputedStyle(n).marginTop),parseFloat(getComputedStyle(n).marginBottom)]);
const restoreA=()=>{fromA.append(...nodesA);for(const [n,old] of bandA)if(old===null)n.removeAttribute('style');else n.setAttribute('style',old);};
const markerA=document.createElement('div');markerA.style.display='contents';destA.append(markerA);
for(const how of ['all','equation']){
 markerA.append(...(how==='all'?nodesA:prefixA));
 for(let t=0;t<=10;t++){
 if(t)for(const [n,old,mt,mb] of bandA){const k=n.matches('.equation')?t:Math.min(t,4);n.style.marginTop=Math.max(1,mt-k)+'px';n.style.marginBottom=Math.max(1,mb-k)+'px';}
 (detail99.trials??=[]).push([how,t,rangeRects6().map(q=>[Math.round(q.x),Math.round(q.top-p6top),Math.round(q.width)]).slice(0,8)]); if(!rangeRects6().length){detail99.fitA=how;detail99.compactA=t;break;}
 }
 if(detail99.fitA)break;
 restoreA();
}
if(!detail99.fitA)markerA.remove();
if(detail99.fitA==='all')fromA.remove();


const f910=[...p7.querySelectorAll('figure')].find(f=>f.querySelector('figcaption strong')?.textContent.trim()==='Figure 9.10'), pb7=f910?.closest('.column-band'), p8=p7.nextElementSibling, pb8=p8.querySelector('.column-band');
if(!pb7||!pb8||!p7.querySelector('a[href$="'+f910.id+'"]'))throw Error('F910 anchors');
const fc=(band,from,to)=>{const r=document.createRange();r.selectNodeContents(band);if(from)r.setStartBefore(from);if(to)r.setEndBefore(to);let x=r.cloneContents();for(let e=r.commonAncestorContainer;e!==band;e=e.parentElement){const n=e.cloneNode(false);n.append(x);x=n;}return x;};
const candidates7=[null,...[...pb7.querySelectorAll('.para,li,.note')].filter(e=>!e.parentElement.closest('figure,.note,.para'))].reverse();
candidates7.unshift(candidates7.pop());
let trial7;
for(const cut of candidates7){
 const grid=document.createElement('div');grid.className='full-band p7-impulse-grid';grid.style.cssText='position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:21pt;align-items:start;';
 const cols=[fc(pb7,null,cut),cut?fc(pb7,cut,null):document.createDocumentFragment()].map(x=>{const e=document.createElement('div');e.style.minWidth='0';e.append(x);return e;});grid.append(...cols);pb7.before(grid);
 const f=grid.querySelector('[id="'+f910.id+'"]');f.style.cssText+=';position:absolute;right:0;top:0;width:calc((100% - 21pt) / 2);margin:0;break-before:auto;';f.querySelector('figcaption').style.textAlign='left';
 const shim=document.createElement('div');shim.setAttribute('aria-hidden','true');shim.style.height=Math.ceil(f.getBoundingClientRect().height+10)+'px';cols[1].prepend(shim);
 const fit=()=>{const g=grid.getBoundingClientRect(), top=p7.getBoundingClientRect().top;return !rangesFor(grid).some(q=>q.width>1&&(q.right>g.right+2||q.bottom>top+945));};
 if(fit()&&grid.textContent.replace(/\s+/g,'')===pb7.textContent.replace(/\s+/g,'')){pb7.remove();trial7={cut:cut?.textContent.trim().slice(0,80)||'all left',l:cols[0].getBoundingClientRect().height,r:cols[1].getBoundingClientRect().height,p8:[...pb8.querySelectorAll('li,.para,.equation,.note,h4')].filter(n=>!n.parentElement.closest('li,.note,.para')).slice(0,10).map(n=>[n.tagName,n.className,n.id,n.textContent.trim().slice(0,100)])};break;}grid.remove();
}
if(!trial7)throw Error('F910 no fit');

 
const p7g=p7.querySelector('.p7-impulse-grid'), p7l=p7g.firstElementChild,p7r=p7g.lastElementChild;
const nextI=[...pb8.querySelectorAll('li')].find(e=>e.textContent.trim().startsWith('An impulse does not cause momentum'));
const nextP=pb8.querySelector('#m58319--fs-id1167134539319'), nextN=pb8.querySelector('#m58319--fs-id1167131184010');
const source8=[...pb8.querySelectorAll('.example')].find(e=>e.textContent.includes('Moving the Enterprise'));
const p7fit=()=>{const g=p7g.getBoundingClientRect(),top=p7.getBoundingClientRect().top;return !rangesFor(p7g).some(q=>q.width>1&&(q.right>g.right+2||q.bottom>top+945));};
const firstI=[...p7l.querySelectorAll('li')].find(e=>e.textContent.trim().startsWith('Impulse is a vector quantity'));
if(!nextI||!nextP||!nextN||!source8||!firstI)throw Error('F910 list and notes anchors');
const sequence8=[nextI,nextP,nextN,source8];
let placed8=0, side8='';
if(trial7.cut==='all left'){const test=nextI.cloneNode(true);firstI.after(test);if(p7fit()){nextI.remove();side8='left';placed8=1;}else test.remove();}
let best8;
for(let e=placed8;e<3;e++){
 const next=sequence8[e+1], from=sequence8[placed8], group=document.createElement('div');group.append(fc(pb8,from,next));p7r.append(group);
 if(p7fit()){best8={n:e+1,next};}
 group.remove();
}
if(best8){const prev=sequence8[placed8];p7r.append(fc(pb8,prev,best8.next));pb8.replaceChildren(fc(pb8,best8.next,null));placed8=best8.n;}
trial7.p8Moved=placed8;trial7.secondListItem=side8|| (placed8?'right':'p8');


const ent8=pb8.querySelector('#m58319--CNX_UPhysics_09_02_Enterprise'), ex8=ent8?.closest('.example');
const st8=[...ex8.querySelectorAll('.para')].find(n=>n.querySelector('h4,h5')?.textContent.trim()==='Strategy');
const so8=[...ex8.querySelectorAll('.para')].find(n=>n.querySelector('h4,h5')?.textContent.trim()==='Solution');
if(!st8||!so8)throw Error('F911 example cut anchors');
const pin8=document.createElement('span');pin8.dataset.f911pin=ent8.id;ent8.before(pin8);
const keepMarkers8=[...ex8.children];let chosenEnt;
for(const cut of [ent8,st8,so8]){
 const sample=document.createElement('div');sample.append(fc(pb8,null,cut));
 sample.querySelector('[id="'+ent8.id+'"]')?.remove();
 p7r.append(sample);if(p7fit())chosenEnt=cut;sample.remove();
}
if(chosenEnt){const m=fc(pb8,null,chosenEnt);m.querySelector?.('[id="'+ent8.id+'"]')?.remove();p7r.append(m);pb8.replaceChildren(fc(pb8,chosenEnt,null));}
const liveEnt=pb8.querySelector('[id="'+ent8.id+'"]');
if(liveEnt)liveEnt.remove();
const art8=ent8.cloneNode(true);
art8.style.breakBefore='auto';art8.style.marginTop='0';art8.querySelector('figcaption').style.textAlign='left';
pb8.prepend(art8);
const p8b=pb8.getBoundingClientRect(), p8top=p8.getBoundingClientRect().top, f8rect=art8.getBoundingClientRect();
if(Math.abs(p8b.left-f8rect.left)>2||f8rect.top-p8top>10||rangesFor(pb8).some(q=>q.width>1&&(q.right>p8b.right+2||q.bottom>p8top+945)))throw Error('F911 not safely top-left');
trial7.enterprise={moved:chosenEnt?.textContent.trim().slice(0,40)||null,refPage:p7.querySelector('a[href$="_Enterprise"]')?7:8,f8y:f8rect.top-p8top};


const p9=p8.nextElementSibling, pb9=p9.querySelector('.column-band'), ex9=[...pb9.querySelectorAll('.example')].find(e=>e.textContent.includes('The iPhone Drop'));
const fig12=[...pb9.querySelectorAll('figure')].find(f=>f.querySelector('figcaption strong')?.textContent.trim()==='Figure 9.12');
const ref12=pb9.querySelector('a[href$="'+fig12?.id+'"]');
const cy1=[...pb8.querySelectorAll('.note')].find(e=>e.textContent.includes('the inertial dampeners are offline'));
if(!ex9||!fig12||!ref12||!cy1)throw Error('p8 ex9.4 anchors');
const next9=[...ex9.querySelectorAll('.para,.equation,h4,h5,figure')].filter(n=>!n.parentElement.closest('.para,figure,.equation'));
const report8={b8:pb8.getAttribute('style'),items:next9.slice(0,35).map(e=>[e.id,e.className,e.textContent.trim().slice(0,90),e.contains(ref12),e.parentElement.className])};


const ppw=pb8.getBoundingClientRect(), ppTop=p8.getBoundingClientRect().top;
const refBlock12=ref12.closest('.para');
const solving9=ex9.querySelector('#m58319--fs-id1167131425959')?.closest('.keep-solution-start');
const cuts9=[refBlock12,ex9.querySelector('#m58319--fs-id1167131226904'),ex9.querySelector('#m58319--fs-id1167131328545'),ex9.querySelector('#m58319--fs-id1167134960361'),ex9.querySelector('#m58319--fs-id1167131334256'),solving9].filter(Boolean);
const fits9=()=>!rangesFor(pb8).some(q=>q.width>1&&(q.right>ppw.right+2||q.bottom>ppTop+945));
let cut9, taken9;
const only9=ex9.querySelector('#m58319--fs-id1167131334256');
const baseSpacing8=[...pb8.querySelectorAll('.para,.equation,figure,.note')].map(e=>[e,e.getAttribute('style'),parseFloat(getComputedStyle(e).marginTop),parseFloat(getComputedStyle(e).marginBottom)]);
const restore8=()=>{for(const [e,o] of baseSpacing8){if(o===null)e.removeAttribute('style');else e.setAttribute('style',o);}};
for(const k of [0,1,2,3,4,5]){
 const trial=document.createElement('div');trial.append(fc(pb9,null,only9));pb8.append(trial);
 const mt=[...trial.querySelectorAll('.para,.equation,.keep-solution-start,h4')].map(e=>[e,null,parseFloat(getComputedStyle(e).marginTop),parseFloat(getComputedStyle(e).marginBottom)]);
 if(k)for(const [e,o,t,b] of [...baseSpacing8,...mt]){e.style.marginTop=Math.max(1,t-k)+'px';e.style.marginBottom=Math.max(1,b-k)+'px';}
 const ok=fits9();(report8.tests??=[]).push([k,ok,trial.getBoundingClientRect().height]);
 if(ok){cut9=only9;taken9=trial;report8.compact=k;break;}
 trial.remove();restore8();
}
if(!cut9){cut9=solving9;taken9=document.createElement('div');taken9.append(fc(pb9,null,cut9));pb8.append(taken9);}
const resid9=fc(pb9,cut9,null);pb9.replaceChildren(resid9);
if(!fits9()||p8.querySelector('a[href$="'+fig12.id+'"]'))throw Error('9.4 final fit guard');
report8.moved=[...pb8.querySelectorAll('.example')].at(-1).textContent.trim().slice(-365);
report8.cut=cut9.textContent.trim().slice(0,135);
report8.p9first=p9.textContent.trim().slice(0,270);


const phone=pb9.querySelector('#m58319--CNX_UPhysics_09_02_iphone');
if(!phone)throw Error('p9 float anchor');
const trims=[null,...[...pb9.querySelectorAll('.para')].filter(e=>!e.parentElement.closest('.para,.note,figure,li')&&!e.closest('.keep-solution-start')&&!(e.previousElementSibling?.matches('h4,h5'))).reverse()];
let p9float;
for(const cut of trims){
 const grid=document.createElement('div');grid.className='full-band p9-phone-grid';grid.style.cssText='position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:21pt;align-items:start;';
 const cols=[fc(pb9,null,cut),cut?fc(pb9,cut,null):document.createDocumentFragment()].map(x=>{const e=document.createElement('div');e.style.minWidth='0';e.append(x);return e;});grid.append(...cols);pb9.before(grid);
 const fig=grid.querySelector('[id="'+phone.id+'"]');fig.style.cssText+=';position:absolute;right:0;top:0;width:calc((100% - 21pt) / 2);margin:0;break-before:auto;';fig.querySelector('figcaption').style.textAlign='left';
 const shim=document.createElement('div');shim.setAttribute('aria-hidden','true');shim.style.height=Math.ceil(fig.getBoundingClientRect().height+10)+'px';cols[1].prepend(shim);
 const g=grid.getBoundingClientRect(), top=p9.getBoundingClientRect().top;
 const ok=!rangesFor(grid).some(q=>q.width>1&&(q.right>g.right+2||q.bottom>top+945));
 if(ok&&grid.textContent.replace(/\s+/g,'')===pb9.textContent.replace(/\s+/g,'')){
 const lead=grid.querySelector('#m58319--fs-id1167131399398'), ref=grid.querySelector('a[href$="'+phone.id+'"]');
 p9float={cut:cut?.textContent.trim().slice(0,95)||'all left',leadLeft:cols[0].contains(lead),refLeft:cols[0].contains(ref),fY:fig.getBoundingClientRect().top-top};
 pb9.remove();break;}
 grid.remove();
}
if(!p9float)throw Error('Could not place phone float');


const p10=p9.nextElementSibling, b10=p10.querySelector('.column-band'), grids9=p9.querySelector('.p9-phone-grid');
const energy10=[...b10.querySelectorAll('.para')].find(e=>e.textContent.trim().startsWith('First, define the zero of potential energy'));
const mom10=[...b10.querySelectorAll('h3,h4')].find(e=>e.textContent.trim()==='Momentum and Force');
if(!energy10||!mom10||!grids9)throw Error('p10 energy backfill anchors');
const l9=grids9.firstElementChild,r9=grids9.lastElementChild;
const f9geom=grids9.getBoundingClientRect(), p9max=p9.getBoundingClientRect().top+945;
const clean9=()=>!rangesFor(grids9).some(q=>q.width>1&&(q.bottom>p9max||q.right>f9geom.right+2));
const cut10=[...b10.querySelectorAll('.para,.note,.keep-solution-start,h3,h4')].filter(e=>(energy10.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING)&&(!e.parentElement.closest('.note,.para,.keep-solution-start'))&&((e.compareDocumentPosition(mom10)&Node.DOCUMENT_POSITION_FOLLOWING)||e===mom10)&&(!e.textContent.trim().startsWith('Defining'))).reverse();
function find10(col,start,choices){for(const c of choices){const frag=fc(b10,start,c),wrap=document.createElement('div');wrap.append(frag);col.append(wrap); if(col===r9){for(const e of wrap.querySelectorAll(".para,.equation")){const cs=getComputedStyle(e);e.style.marginTop=Math.max(1,parseFloat(cs.marginTop)-2)+"px";e.style.marginBottom=Math.max(1,parseFloat(cs.marginBottom)-2)+"px";}} const ok=clean9();wrap.remove();if(ok)return c;}}
const leftEnd10=find10(l9,null,cut10);
if(leftEnd10)l9.append(fc(b10,null,leftEnd10));
for(const e of r9.querySelectorAll(".para,.equation")){const c=getComputedStyle(e);e.style.marginTop=Math.max(1,parseFloat(c.marginTop)-2)+"px";e.style.marginBottom=Math.max(1,parseFloat(c.marginBottom)-2)+"px";} const rightEnd10=find10(r9,leftEnd10||null,cut10.filter(e=>!leftEnd10||(leftEnd10.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING)));
if(!rightEnd10&&!leftEnd10)throw Error('No p10 backfill fits');
if(rightEnd10){const rightfrag=fc(b10,leftEnd10||null,rightEnd10);const w=document.createElement("div");w.append(rightfrag);r9.append(w);for(const e of w.querySelectorAll(".para,.equation")){const cs=getComputedStyle(e);e.style.marginTop=Math.max(1,parseFloat(cs.marginTop)-2)+"px";e.style.marginBottom=Math.max(1,parseFloat(cs.marginBottom)-2)+"px";}}
const stop10=rightEnd10||leftEnd10,resid10=fc(b10,stop10,null);b10.replaceChildren(resid10);
if(!clean9())throw Error('p10 final backfill overflow');
p9float.backfill={leftBreak:leftEnd10?.textContent.trim().slice(0,95),nextPage:stop10.textContent.trim().slice(0,140),cutOptions:cut10.map(e=>e.textContent.trim().slice(0,70))};


const p11=p10.nextElementSibling,b11=p11.querySelector('.column-band'), ex11=[...b11.querySelectorAll('.example')].find(e=>e.querySelector('.example-number')?.textContent.includes('9.5'))||b11.querySelector('.example');
const art11=ex11?.querySelector('figure img,.media img');
if(!ex11||!art11)throw Error('p10 example anchors');
const old11=art11.getBoundingClientRect().width;
art11.style.width=old11*.70+'px';
const p10G=b10.getBoundingClientRect(), p10T=p10.getBoundingClientRect().top;
const pos10=()=>!rangesFor(b10).some(q=>q.width>1&&(q.right>p10G.right+2||q.bottom>p10T+945));
const stops11=[...b11.querySelectorAll('.example,.para,.keep-solution-start,.note,h3,h4')].filter(e=>(ex11.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING)&&!e.parentElement.closest('.note,.para,figure,.keep-solution-start')&&!e.matches('.para')||e.matches('.para')&&e.closest('.example')===ex11&&!e.parentElement.closest('.para,.note,.keep-solution-start')&&!e.nextElementSibling?.matches('.equation')).reverse();
const shave11=root=>{for(const n of root.querySelectorAll(".example .para,.example .equation,.example figure")){const st=getComputedStyle(n);n.style.marginTop=Math.max(1,parseFloat(st.marginTop)-2)+"px";n.style.marginBottom=Math.max(1,parseFloat(st.marginBottom)-2)+"px";}};let pick11;
for(const c of stops11){
 const x=document.createElement('div');x.append(fc(b11,null,c));b10.append(x);
 const ok=!!x.querySelector('img')&&pos10();x.remove();if(ok){pick11=c;break;}
}
if(!pick11)throw Error('Ex9.5 with inline art did not fit');
const prompt11=fc(b11,null,pick11),rest11=fc(b11,pick11,null);const wrap11=document.createElement("div");wrap11.append(prompt11);b10.append(wrap11);b11.replaceChildren(rest11);
if(!pos10())throw Error('Ex9.5 final placement overflow');
const got11=[...p10.querySelectorAll('.example')].at(-1), im11=got11.querySelector('img'), following11=p11.textContent.trim();
const ex95={old:old11*.75,actual:im11.getBoundingClientRect().width*.75,last:got11.textContent.trim().slice(-250),next:following11.slice(0,150)};


const p12=ch.children[11],p13=ch.children[12],b12=p12.querySelector('.column-band'),b13=p13.querySelector('.column-band');
const generalized13=[...b13.querySelectorAll('.para')].find(e=>e.textContent.trim().startsWith('Generalizing this result'));
const explained13=[...b13.querySelectorAll('.para')].find(e=>e.textContent.trim().startsWith('Equation 9.17 is the definition'));
const conservation13=[...b13.querySelectorAll('.note')].find(e=>e.textContent.trim().startsWith('Conservation Laws'));
if(!generalized13||!explained13||!conservation13)throw Error('p12 grammar anchors');
const logical13=document.createElement('span');logical13.dataset.backfill13Anchor='true';b13.prepend(logical13);
const p12top=p12.getBoundingClientRect().top,b12rect=b12.getBoundingClientRect();
const allow12=Math.floor(p12top+945-b12rect.top);
b12.style.columnFill='auto';b12.style.height=allow12+'px';
const good12=()=>!rangesFor(b12).some(q=>q.width>1&&(q.right>b12rect.right+2||q.bottom>p12top+945));
const data12={allow12, trials:[]};let chosen12,block12;
const spaces12=[...b12.querySelectorAll('.para,.equation')].map(e=>[e,e.getAttribute('style'),parseFloat(getComputedStyle(e).marginTop),parseFloat(getComputedStyle(e).marginBottom)]);
function restore12(){for(const [e,o] of spaces12)if(o===null)e.removeAttribute('style');else e.setAttribute('style',o);}
const require13=[...b13.querySelectorAll('h3,h4')].find(e=>e.textContent.trim().startsWith('Requirements for Momentum Conservation'));
for(const c of [require13,conservation13,explained13].filter(Boolean)){
 for(const k of [0,1,2,3,4]){
  const wrap=document.createElement('div');wrap.dataset.backfill13Moved='true';wrap.append(fc(b13,generalized13.closest('.keep-solution-start')||generalized13,c));b12.append(wrap);
  const added=[...wrap.querySelectorAll('.para,.equation')].map(e=>[e,null,parseFloat(getComputedStyle(e).marginTop),parseFloat(getComputedStyle(e).marginBottom)]);
  if(k)for(const [e,o,t,b] of [...spaces12,...added]){e.style.marginTop=Math.max(1,t-k)+'px';e.style.marginBottom=Math.max(1,b-k)+'px';}
  const okay=good12();data12.trials.push([c.textContent.trim().slice(0,50),k,okay]);if(okay){chosen12=c;block12=wrap;data12.compact=k;break;}wrap.remove();restore12();
 }
 if(chosen12)break;
}
if(!chosen12)throw Error('No p12 fit '+JSON.stringify(data12));
const tail13=fc(b13,chosen12,null);
b13.replaceChildren(logical13,tail13);
if(!good12())throw Error('p12 guard');
data12.moved=block12.textContent.trim().slice(0,260);data12.next=chosen12.textContent.trim().slice(0,120);


const bill13=p13.querySelector('figure[id$="_Billiard"]')||[...p13.querySelectorAll('figure')].find(f=>f.querySelector('figcaption strong')?.textContent.trim()==='Figure 9.14');
const oldBill13=bill13?.closest('.full-band');
if(!oldBill13||b13.previousElementSibling!==oldBill13)throw Error('Fig9.14 top-left anchors');
const f13base=b13.getBoundingClientRect(), w13=(f13base.width-28)/2;
bill13.classList.remove('wide','side-caption');bill13.style.cssText='break-inside:avoid;margin-top:0;text-align:center;';
const label13=bill13.querySelector('figcaption');label13.style.cssText='text-align:left;margin-right:0;margin-left:0;max-width:none;';
bill13.querySelector('img').style.width=w13+'px';b13.prepend(bill13);oldBill13.remove();
b13.style.columnFill='auto';b13.style.height='945px';
const info13={w:bill13.querySelector('img').getBoundingClientRect().width*.75,x:bill13.getBoundingClientRect().left-f13base.left,top:bill13.getBoundingClientRect().top-p13.getBoundingClientRect().top};
const overflow13=rangesFor(b13).filter(q=>q.width>1&&(q.right>f13base.right+2||q.bottom>p13.getBoundingClientRect().top+945));
if(overflow13.length||info13.x>1||info13.top>1)throw Error('Fig9.14 placement '+JSON.stringify([info13,overflow13.length]));
data12.bill13=info13;


const p14=p13.nextElementSibling,b14=p14.querySelector('.column-band'), car14=[...b14.querySelectorAll('figure')].find(f=>f.querySelector('figcaption strong')?.textContent.trim()==='Figure 9.15');
if(!car14)throw Error('Fig9.15 anchor');
const theRef14=b14.querySelector('a[href$="'+car14.id+'"]'), afterCar14=[...b14.querySelectorAll('.note')].find(e=>e.textContent.trim().startsWith('Problem-Solving Strategy'));
if(!theRef14||!afterCar14)throw Error('Fig9.15 first mention/continuation anchors');
const q13=p13.getBoundingClientRect(), m13=b13.getBoundingClientRect(), right13=m13.left+(m13.width+28)/2;
p13.style.position='relative';
const start13=fc(b14,null,afterCar14), box14=document.createElement('div');box14.append(start13);b13.append(box14);
const cf=box14.querySelector('[id="'+car14.id+'"]'), image14=cf.querySelector('img');
const width14=car14.querySelector('img').getBoundingClientRect().width;
cf.style.cssText+=';position:absolute;left:'+(right13-q13.left)+'px;width:'+(m13.width-28)/2+'px;margin:0;break-before:auto;';
cf.querySelector('figcaption').style.textAlign='left';
let status14,geo14=[];
const spaces14=[...box14.querySelectorAll('.para,.note,.equation'),...b13.querySelectorAll('.para,.equation')].filter((n,i,a)=>a.indexOf(n)===i).map(e=>[e,e.getAttribute('style'),parseFloat(getComputedStyle(e).marginTop),parseFloat(getComputedStyle(e).marginBottom)]);
const hasL=()=>b13.getBoundingClientRect().right;
for(const scale of [1,.9,.85]){
 image14.style.width=width14*scale+'px';
 const H=cf.getBoundingClientRect().height, limit=940-H;
 cf.style.top=limit+'px';
 for(const k of [0,1,2,3,4]){
  for(const [n,o,t,b] of spaces14){if(o===null)n.removeAttribute('style');else n.setAttribute('style',o);if(k){n.style.marginTop=Math.max(1,t-k)+'px';n.style.marginBottom=Math.max(1,b-k)+'px';}}
  const r=document.createRange(), rr=[];const walk=document.createTreeWalker(b13,NodeFilter.SHOW_TEXT);let n;
  while(n=walk.nextNode())if(n.data.trim()&&!n.parentElement.closest('figure,mjx-container,svg')){r.selectNodeContents(n);rr.push(...r.getClientRects());}
  const math=[...b13.querySelectorAll('mjx-container')].filter(e=>!e.closest('figure')).map(e=>e.getBoundingClientRect());
  const all=[...rr,...math].filter(a=>a.width>1);
  const rightEnd=Math.max(...all.filter(a=>a.left>=right13-2).map(a=>a.bottom-q13.top));
  const extra=all.filter(a=>a.right>hasL()+1).length;
  geo14.push([scale,k,limit,rightEnd,extra]);
  if(!extra&&rightEnd<=limit-6){status14={scale,k,limit,rightEnd,width:image14.getBoundingClientRect().width*.75};break;}
 }
 if(status14)break;
}
if(status14){
 const tail14=fc(b14,afterCar14,null);b14.replaceChildren(tail14);
 data12.car14={...status14,firstPage:13,after:p14.textContent.trim().slice(0,120)};
}else {
 for(const [n,o] of spaces14)if(o===null)n.removeAttribute('style');else n.setAttribute('style',o);
 box14.remove();p13.style.removeProperty('position');
 data12.car14={noFit:true,geo14};
}


if(!status14){
 const meaning14=[...b14.querySelectorAll('h3,h4,.note')].find(e=>e.textContent.trim().startsWith('The Meaning of'));
 if(!meaning14)throw Error('Meaning of System anchor');
 const moveLaw14=fc(b14,null,meaning14),tailLaw14=fc(b14,meaning14,null),movedLaw14=document.createElement('div');movedLaw14.append(moveLaw14);b13.append(movedLaw14);
 if(rangesFor(b13).some(q=>q.width>1&&(q.right>m13.right+2||q.bottom>p13.getBoundingClientRect().top+945)))throw Error('Law backfill no fit');
 b14.replaceChildren(tailLaw14);
 data12.car14.fallback={before:p13.textContent.trim().slice(-270),after:p14.textContent.trim().slice(0,180)};
}


const lawBox14=[...b14.querySelectorAll('.note.problem-solving')].find(e=>e.textContent.includes('Conservation of Momentum'));
if(!lawBox14)throw Error('p13 strategy box anchor');
const seam14=document.createElement('span');seam14.dataset.strategy14Anchor='true';lawBox14.before(seam14);lawBox14.dataset.strategy14Moved='true';
b13.append(lawBox14);
const box13view=lawBox14.getBoundingClientRect(), page13view=p13.getBoundingClientRect(), bound13=b13.getBoundingClientRect();
if(box13view.left<bound13.left+bound13.width/2 || box13view.bottom>page13view.top+945 || [...lawBox14.getClientRects()].length!==1)throw Error('p13 strategy box overflow');
const newCar14=p14.querySelector('[id="'+car14.id+'"]');
const carRefPara14=p14.querySelector('a[href$="'+car14.id+'"]')?.closest('.para');
if(!newCar14||!carRefPara14||carRefPara14.nextElementSibling!==newCar14||getComputedStyle(newCar14).position==='absolute')throw Error('p14 preserve inline car');
data12.strategy13={boxHeight:box13view.height*.75,roomAfter:(page13view.top+945-box13view.bottom)*.75,p14Start:p14.textContent.trim().slice(0,105),p14Last:p14.textContent.trim().slice(-130)};


const p15=p14.nextElementSibling,b15=p15.querySelector('.column-band');
const cart15=[...b15.querySelectorAll('.example')].find(e=>e.textContent.trim().startsWith('Defining the system to be the two carts'));
const bounce15=[...b15.querySelectorAll('.example')].find(e=>e.textContent.includes('A Bouncing Superball'));
const check15=[...b15.querySelectorAll('.note')].find(e=>e.textContent.trim().startsWith('Check Your Understanding 9.3'));
const strategy15=[...bounce15.querySelectorAll('.para')].find(e=>e.querySelector('h4,h5')?.textContent.trim()==='Strategy');
if(!cart15||!bounce15||!check15||!strategy15)throw Error('p14 carts anchors');
const page14T=p14.getBoundingClientRect().top,b14G=b14.getBoundingClientRect();
b14.style.columnFill='auto';b14.style.height=Math.floor(945-(b14G.top-page14T))+'px';
const fit14=()=>!rangesFor(b14).some(q=>q.width>1&&(q.right>b14G.right+2||q.bottom>page14T+945));
let end15;
const steps15=[...cart15.querySelectorAll('.para,.keep-solution-start')].filter(e=>!e.parentElement.closest('.para,.keep-solution-start,.note')&&!e.nextElementSibling?.matches('.equation')).reverse();
for(const cutoff of [strategy15,bounce15,check15,...steps15]){
 const test=document.createElement('div');test.append(fc(b15,null,cutoff));b14.append(test);const ok=fit14();test.remove();if(ok){end15=cutoff;break;}
}
if(!end15)throw Error('No carts backfill');
const front15=fc(b15,null,end15),remain15=fc(b15,end15,null);b14.append(front15);b15.replaceChildren(remain15);
const fig16=[...b14.querySelectorAll('figure')].find(f=>f.querySelector('figcaption strong')?.textContent.trim()==='Figure 9.16');
const first16=b14.querySelector('a[href$="'+fig16?.id+'"]');
if(!fit14()||!fig16||!first16||fig16.getBoundingClientRect().left>=b14G.left+b14G.width/2||first16.getBoundingClientRect().left>=b14G.left+b14G.width/2)throw Error('Fig9.16 left guard');
data12.carts14={figY:fig16.getBoundingClientRect().top-page14T,cut:end15.textContent.trim().slice(0,130),p14Last:p14.textContent.trim().slice(-280)};


const p16=p15.nextElementSibling,b16=p16.querySelector('.column-band'),ball17=[...b15.querySelectorAll('figure')].find(f=>f.querySelector('figcaption strong')?.textContent.trim()==='Figure 9.17');
if(!b16||!ball17)throw Error('Fig9.17 flow anchors');
const pin17=document.createElement('span');pin17.dataset.ball17pin=ball17.id;ball17.before(pin17);
const pg15=p15.getBoundingClientRect(), width17=pg15.width*.7;
p15.style.position='relative';const wb17=document.createElement('div');wb17.className='full-band';wb17.style.cssText='position:absolute;left:0;width:100%;margin:0;';
ball17.classList.add('side-caption');ball17.style.setProperty('--art-width',width17+'px');ball17.style.alignItems='start';ball17.querySelector('img').style.width=width17+'px';
ball17.querySelector('figcaption').style.cssText='text-align:left;margin:0;align-self:start;max-width:none;';
wb17.append(ball17);p15.append(wb17);
const top17=940-wb17.getBoundingClientRect().height;wb17.style.top=top17+'px';
const bb17=b15.getBoundingClientRect();
b15.style.columnFill='auto';b15.style.height=Math.floor(top17-(bb17.top-pg15.top)-8)+'px';
const fit17=()=>!rangesFor(b15).some(q=>q.width>1&&(q.right>bb17.right+2||q.bottom>pg15.top+top17-4));

const wt17=document.createTreeWalker(b16,NodeFilter.SHOW_TEXT), candidatesText17=['The ball’s change of momentum is','The ball\u2019s change of momentum is',"The ball's change of momentum is",'Its velocity just before it hits the floor','We want the velocity just before it hits','Thus the ball has a momentum of','We don’t have an easy way','Before the bounce, the ball starts'];let txt17;
const pins17=[];
while(txt17=wt17.nextNode()) for(const k of candidatesText17){
 const j=txt17.data.indexOf(k);if(j>=0&&!txt17.parentElement.closest('mjx-container,svg'))pins17.push([txt17,j,k]);}
for(const [n,j,k] of pins17){if(!n.parentElement)continue;const end=n.splitText(j),mark=document.createElement('span');mark.dataset.ballCut=k;end.before(mark);}

const cut17=[...b16.querySelectorAll('.para,.keep-solution-start,.note,li,h2,h3,h4,[data-ball-cut]')].filter(e=>!e.parentElement.closest('.para,.note,.keep-solution-start')&&!e.previousElementSibling?.matches('h3,h4,h5')&&!e.closest('.exercise')).reverse();
let chosen17;
for(const c of cut17){const test=document.createElement('div');test.append(fc(b16,null,c));b15.append(test);const ok=fit17();test.remove();if(ok&&(c.textContent.trim()||c.dataset.ballCut)){chosen17=c;break;}}
if(!chosen17)throw Error('Fig9.17 no clean solution continuation');
const prefix17=fc(b16,null,chosen17), suffix17=fc(b16,chosen17,null);
const brought17=document.createElement('div');brought17.dataset.ball17brought='true';brought17.append(prefix17);
b15.append(brought17);b16.replaceChildren(suffix17);
const first17=p15.querySelector('a[href$="'+ball17.id+'"]');
if(!fit17()||!first17||first17.getBoundingClientRect().bottom>pg15.top+top17-4)throw Error('Fig9.17 placement guard');
data12.ball17={width:width17*.75,y:top17*.75,last:p15.querySelector('.column-band').textContent.trim().slice(-220),next:p16.textContent.trim().slice(0,170)};


const p17=p16.nextElementSibling,b17=p17.querySelector('.column-band');
const cyu94=[...p17.querySelectorAll('.note')].find(n=>n.textContent.trim().startsWith('Check Your Understanding 9.4'));
if(!b17||!cyu94||!b17.contains(cyu94)||b17.textContent.trim().indexOf(cyu94.textContent.trim())!==0)throw Error('CYU9.4 start missing');
const q16=p16.getBoundingClientRect(), b16G=b16.getBoundingClientRect();
b16.style.columnFill='auto';b16.style.height=Math.floor(q16.top+945-b16G.top)+'px';
b16.append(cyu94);
const cy=cyu94.getBoundingClientRect();
if([...cyu94.getClientRects()].length!==1||cy.bottom>q16.top+945||rangesFor(b16).some(q=>q.width>1&&(q.right>b16G.right+2||q.bottom>q16.top+945))||p16.textContent.includes('Example 9.8'))throw Error('CYU9.4 no clean fit');
data12.cyu94={h:cy.height*.75, y:(cy.top-q16.top)*.75,p17:p17.textContent.trim().slice(0,180)};


const ex98=[...b17.querySelectorAll('.example')].find(e=>e.textContent.includes('Ice Hockey 1'));
const f98a=ex98?.querySelector('figure');
const st98=[...ex98.querySelectorAll('.para')].find(e=>e.querySelector('h4,h5')?.textContent.trim()==='Strategy');
if(!st98||!f98a)throw Error('Ex9.8 opener anchors');
const snap96=b16.getBoundingClientRect(), pageMax=q16.top+945;
const temp98=document.createElement('div');temp98.append(fc(b17,null,f98a));
const width98=(snap96.width-28)/2;
const cleanHeight=document.createElement('div');cleanHeight.style.cssText='position:absolute;top:0;left:0;visibility:hidden;width:'+width98+'px;';cleanHeight.append(temp98.cloneNode(true));b16.after(cleanHeight);
const needed98=cleanHeight.getBoundingClientRect().height;cleanHeight.remove();
const room98=pageMax-cy.bottom;
b16.append(temp98);
const fit98=!rangesFor(b16).some(q=>q.width>1&&(q.right>snap96.right+2||q.bottom>pageMax));
data12.ex98={fit98,needed:needed98*.75,room:room98*.75,short:(needed98-room98)*.75,figure:f98a.querySelector('img').getBoundingClientRect().width*.75};
if(fit98){const resid98=fc(b17,f98a,null);b17.replaceChildren(resid98);}
else throw Error("Authorized Ex9.8 prompt did not fit");


const p18=p17.nextElementSibling,b18=p18.querySelector('.column-band'), philae18=[...p18.querySelectorAll('figure')].find(f=>f.querySelector('figcaption strong')?.textContent.trim()==='Figure 9.19'), ex99=philae18?.closest('.example');
const st99=[...ex99.querySelectorAll('.para')].find(e=>e.querySelector('h4,h5')?.textContent.trim()==='Strategy');
const data99=[...ex99.querySelectorAll('.para')].find(e=>e.textContent.trim().startsWith('Let’s define upward')||e.textContent.trim().startsWith("Let's define upward"));
if(!st99||!data99||!b18)throw Error('Philae data anchors');
const q17=p17.getBoundingClientRect(), bw17=b17.getBoundingClientRect();
b17.style.columnFill='auto';b17.style.height=Math.floor(q17.top+945-bw17.top)+'px';
const fitp17=()=>!rangesFor(b17).some(q=>q.width>1&&(q.right>bw17.right+2||q.bottom>q17.top+945));
const body17=[...p17.querySelectorAll('li,.para,h3,h4,h5,figcaption')].flatMap(e=>rangesFor(e));
const right17=bw17.left+(bw17.width+28)/2,rightMax17=Math.max(...body17.filter(e=>e.width>1&&e.left>=right17-2).map(e=>e.bottom)), gap17=q17.top+945-rightMax17;

const native99=[...b17.querySelectorAll('.example')].find(e=>e.textContent.includes('Landing of'));
if(!native99)throw Error('Philae same-example wrapper');
function place99(c){
 const frag=fc(b18,null,c), ex=frag.querySelector('.example');if(!ex)throw Error('Philae prefix wrapper');
 const kids=[...ex.childNodes]; native99.append(...kids);return kids;
}
const trial99=[];let chosen99;
for(const c of [st99,data99]){
 const nodes=place99(c), ok=fitp17();
 trial99.push([c.textContent.trim().slice(0,60),ok]);
 if(ok){chosen99=c;break;}
 nodes.forEach(n=>n.remove());
}
if(chosen99){const b=fc(b18,chosen99,null);b18.replaceChildren(b);}

if(!fitp17())throw Error('Philae final overflow');
data12.philae99={room:gap17*.75,trial99,stop:p18.textContent.trim().slice(0,140),last:b17.textContent.trim().slice(-280)};


const p20=ch.children[19], p21=ch.children[20], eq20=p20.querySelector('#m58321--fs-id1167134655858'), eqBand=eq20?.closest('.full-band'), first20=eqBand?.previousElementSibling, tail20=eqBand?.nextElementSibling;
if(!eq20||!first20?.matches('.column-band')||!tail20?.matches('.column-band'))throw Error('Deuteron band anchors');
const m20=eq20.querySelector('.math-source'), new20=document.querySelector('#deuteron-one-column-trial').content.firstElementChild.cloneNode(true);
m20.querySelector(':scope > mjx-container').replaceWith(new20);
eq20.classList.remove('wide');eq20.style.breakBefore='avoid';
const left20=[...first20.querySelectorAll('.para')].find(e=>e.textContent.trim()==='The masses divide out:');
const sig20=[...tail20.querySelectorAll('.para')].find(e=>e.querySelector('h4')?.textContent.trim()==='Significance');
const tailEx=tail20.querySelector('.example[id="m58321--fs-id1167134715532"]')||[...tail20.querySelectorAll('.example')].find(x=>x.textContent.includes('Ice Hockey 2'));
const parent20=left20?.parentElement;
if(!parent20||!sig20||!tailEx)throw Error('Deuteron text anchors');
parent20.append(eq20,...[...sig20.parentElement.children]);

const solution20=[...parent20.querySelectorAll('.para')].find(e=>e.querySelector('h4')?.textContent.trim()==='Solution');
const firstEq20=solution20?.nextElementSibling;
if(!firstEq20?.matches('.equation'))throw Error('Missing aligned Solution lead-in');
solution20.style.breakBefore='auto';
const wrap20=parent20.closest('.module');
wrap20.append(tailEx);eqBand.remove();tail20.remove();
const g20=first20.getBoundingClientRect(), top20=p20.getBoundingClientRect().top;
first20.style.columnFill='auto';first20.style.height=Math.floor(top20+945-g20.top)+'px';
const gmid=g20.left+g20.width/2, col20=e=>e.getBoundingClientRect().left<gmid?"left":"right";let tight20=0;for(const k of [1,2,3,4]){if(col20(firstEq20)===col20(solution20)&&!rangesFor(first20).some(x=>x.width>1&&(x.right>g20.right+2||x.bottom>top20+945)))break;for(const e of parent20.querySelectorAll(".para,.equation")){if(!e.dataset.baseMargin20){const c=getComputedStyle(e);e.dataset.baseMargin20=JSON.stringify([parseFloat(c.marginTop),parseFloat(c.marginBottom)]);}const [t,b]=JSON.parse(e.dataset.baseMargin20);e.style.marginTop=Math.max(1,t-k)+"px";e.style.marginBottom=Math.max(1,b-k)+"px";}tight20=k;} const q20=eq20.getBoundingClientRect(), svg20=new20.querySelector('svg').getBoundingClientRect();
const rects20=rangesFor(first20);
if(rects20.some(x=>x.width>1&&(x.right>g20.right+2||x.bottom>top20+945))||svg20.width>q20.width)throw Error('Deuteron one-column fit '+JSON.stringify({eq:q20.width*.75,math:svg20.width*.75,tight20,sol:col20(solution20),eqFirst:col20(firstEq20),over:rects20.filter(x=>x.width>1&&(x.right>g20.right+2||x.bottom>top20+945)).slice(0,10).map(x=>[x.x,x.top-top20,x.bottom-top20,x.width])}));
data12.deuteron={tight20, solution:col20(solution20), firstEq:col20(firstEq20), three:col20(eq20), math:svg20.width*.75,measure:q20.width*.75,lead:left20.textContent.trim(),p20Last:p20.textContent.trim().slice(-180),p21Start:p21.textContent.trim().slice(0,165)};


const puck20=[...p21.querySelectorAll('figure')].find(e=>e.querySelector('figcaption strong')?.textContent.trim()==='Figure 9.20');
const b21=puck20?.closest('.column-band'), oldPuck=puck20?.closest('.example');
const str21=[...oldPuck.querySelectorAll('.para')].find(e=>e.querySelector('h4')?.textContent.trim()==='Strategy');
const sol21=[...oldPuck.querySelectorAll('.para')].find(e=>e.querySelector('h4')?.textContent.trim()==='Solution');
if(!str21||!sol21||!b21)throw Error('Hockey 2 transfer anchors');
const fn21=()=>!rangesFor(first20).some(x=>x.width>1&&(x.right>g20.right+2||x.bottom>top20+945));
const options21=[sol21.closest('.keep-solution-start')||sol21,str21.nextElementSibling,str21].filter(Boolean);
let ok21;
for(const st of options21){
 const copies=[...fc(b21,null,st).querySelector('.example').childNodes];tailEx.append(...copies);
 if(fn21()){ok21=st;break;}copies.forEach(x=>x.remove());
}
if(ok21){const r=fc(b21,ok21,null);b21.replaceChildren(r);}
data12.deuteron.p21Start=p21.textContent.trim().slice(0,180);
data12.deuteron.hockey20={fitted:!!ok21,through:tailEx.textContent.trim().slice(-190)};


const sequential21=[];
for(const ordinal of [21,22,23]){
 const dest=ch.children[ordinal-1], src=dest.nextElementSibling, d=dest.lastElementChild, s=src.firstElementChild;
 if(!d?.matches('.column-band')||!s?.matches('.column-band'))throw Error('Missing p'+ordinal+' natural bands');
 const pageBox=dest.getBoundingClientRect(), b=d.getBoundingClientRect();
 d.style.columnFill='auto';d.style.height=Math.floor(pageBox.top+945-b.top)+'px';
 const physical=()=>!rangesFor(d).some(q=>q.width>1&&(q.right>b.right+2||q.bottom>pageBox.top+945));
 if(!physical())throw Error('Current p'+ordinal+' fails left flow');

 const promoCuts=[];
 for(const ls of s.querySelectorAll('ul')){
   if(ls.closest('.note')||!ls.matches('ul'))continue;
   const pin=document.createElement('span');pin.dataset.coherentStart='true';ls.after(pin);promoCuts.push(pin);
 }

 if(ordinal===21){const walker=document.createTreeWalker(s,NodeFilter.SHOW_TEXT), anchors=["We are asked to find the mass of the hammer","Considering the uncertainties in our estimates"];let n;
 const hits=[];while(n=walker.nextNode()){if(n.parentElement.closest('mjx-container,svg'))continue;for(const z of anchors){const i=n.data.indexOf(z);if(i>=0)hits.push([n,i]);}}
 for(const [t,i] of hits){const k=t.splitText(i),pin=document.createElement('span');pin.dataset.coherentStart='true';k.before(pin);}
 }

 function appendTrial21(w){
  const prior=[...d.querySelectorAll('.example')].at(-1), first=w.querySelector('.example');
  if(prior&&first&&prior.id&&prior.id===first.id&&w.querySelectorAll('.example').length===1){
   const moved=[...first.childNodes];prior.append(...moved);return ()=>moved.forEach(x=>x.remove());
  }
  d.append(w);return ()=>w.remove();
 }

 const opts=[...s.querySelectorAll('.para,.note,.keep-solution-start,.example,figure,h3,h4,[data-coherent-start]')].filter(n=>{
  if((!n.textContent.trim()&&!n.hasAttribute("data-coherent-start"))||n.parentElement.closest('.para,.note,.keep-solution-start,figure')||n.previousElementSibling?.matches('h3,h4,h5'))return false;
  if(n.matches('h3,h4')&&n.parentElement.matches('.example,.para'))return false;
  if(n.matches('figure')&&n.previousElementSibling?.querySelector('a[href$="'+n.id+'"]'))return false;
  if(n.previousElementSibling?.matches('.equation')&&/^(where|with|and|so|from which)\b/i.test(n.textContent.trim()))return false;
  return true;
 }).reverse();
 let chosen,temp;
 for(const c of opts){
  const w=document.createElement('div');w.append(fc(s,null,c));
  if(!w.textContent.trim())continue;
  const prev=[...w.querySelectorAll('.para,h3,h4,h5')].at(-1);
  if(prev?.matches('h3,h4,h5')&&w.textContent.trim().endsWith(prev.textContent.trim()))continue;
  // Do not create a stop after an equation lead-in or immediately before its display.
  if(/[:,]\s*$/.test(w.textContent.trim()))continue;
  const t=w.textContent.trim(), undo=appendTrial21(w);if(physical()){chosen=c;temp=t;break;}undo();
 }
 if(chosen){const rem=fc(s,chosen,null);s.replaceChildren(rem);}
 const firstEx=dest.querySelector('.example');
 sequential21.push({p:ordinal,recovered:temp?.slice(0,100)||null,tail:dest.textContent.trim().slice(-135),next:src.textContent.trim().slice(0,135),start:dest.textContent.trim().slice(0,90)});
}

const p26=ch.children[25], p27=p26.nextElementSibling, old26=p26.querySelector('.column-band'), old27=p27.querySelector('.column-band');
const f26=old26.querySelector('#m58322--CNX_UPhysics_09_05_CarTruck'), f26box=f26.getBoundingClientRect(), pb26=p26.getBoundingClientRect();
const cuts26=[...f26.parentElement.children].slice([...f26.parentElement.children].indexOf(f26)+1).filter(e=>e.matches('.para') && (!e.querySelector('h4')||!e.previousElementSibling?.matches('h4'))).reverse();
const lim26=pb26.top+945;
let placed26;const tries26=[], probes26=[];
for(const cut of cuts26){
 const g=document.createElement('div');g.className='full-band p26-car-float';g.style.cssText='position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:21pt;align-items:start';
 const part=[fc(old26,null,cut),fc(old26,cut,null)].map(f=>{const d=document.createElement('div');d.style.minWidth='0';d.append(f);return d;});g.append(...part);old26.before(g);
 const art=g.querySelector('#'+f26.id);art.style.cssText+=';position:absolute;left:'+(f26box.left-pb26.left)+'px;top:0;width:'+f26box.width+'px;margin:0;break-before:auto;';
 const shim=document.createElement('div');shim.setAttribute('aria-hidden','true');shim.style.height=Math.ceil(art.getBoundingClientRect().height+10)+'px';part[1].prepend(shim); 
 const fit=()=>{const b=g.getBoundingClientRect();return !rangesFor(g).some(q=>q.width>1&&(q.right>b.right+2||q.bottom>lim26));};
 const ee=part[1].querySelector('.example');if(ee){ee.style.paddingTop='0';ee.style.marginTop='0';}
 const eleft=part[0].querySelector('.example');if(eleft){eleft.style.paddingBottom='0';eleft.style.marginBottom='0';} const ink=col=>Math.max(...rangesFor(col).filter(q=>q.width>1).map(q=>(q.bottom-pb26.top)*.75));
 tries26.push([cut.textContent.trim().slice(0,65),ink(part[0]),ink(part[1])]);
 if(!fit()||g.textContent.replace(/\s/g,'')!==old26.textContent.replace(/\s/g,'')){g.remove();continue;}
 old26.remove();
 const opts=[...old27.querySelectorAll('.para,figure,.note,.example,h3')].filter(e=>!e.parentElement.closest('.para,.note,figure')&&!e.previousElementSibling?.matches('h3,h4,h5')&&!(e.previousElementSibling?.matches('.equation')&&/^(where|and|so|with)\b/i.test(e.textContent.trim()))).reverse();
 let moved=''; let figArt26=null; const fig24old=[...old27.querySelectorAll('figure')].find(e=>e.querySelector('figcaption strong')?.textContent.trim()==='Figure 9.24');const fig24w=fig24old.querySelector('img').getBoundingClientRect().width;
 for(const opt of opts){
   const f=fc(old27,null,opt), probe=document.createElement('div');probe.append(f);
   if(!probe.textContent.trim()||/[:,]\s*$/.test(probe.textContent.trim()))continue;
   const exRight=part[1].querySelector('.example'), nextEx=probe.querySelector('.example');
   const movedNodes=exRight&&nextEx&&exRight.id===nextEx.id&&probe.querySelectorAll('.example').length===1?[...nextEx.childNodes]:null;
   if(movedNodes)exRight.append(...movedNodes);else part[1].append(probe);
   const trialArt=part[1].querySelector('#'+fig24old.id)?.querySelector('img');
   if(trialArt){trialArt.style.width=fig24w*.72+'px';figArt26=trialArt.getBoundingClientRect().width*.75;}
   probes26.push([opt.textContent.trim().slice(0,110),ink(part[1])]);
   if(fit()){moved=(movedNodes?movedNodes.map(e=>e.textContent).join(''):probe.textContent).trim();old27.replaceChildren(fc(old27,opt,null));break;}
   if(movedNodes)movedNodes.forEach(e=>e.remove());else probe.remove();
 }
 placed26={tries26,probes26,figArt26,figOriginal:fig24w*.75,cut:cut.textContent.trim().slice(0,135),moved:moved.slice(0,220),end:part[1].textContent.trim().slice(-180),p27:old27.textContent.trim().slice(0,170), leftBottom:(part[0].getBoundingClientRect().bottom-pb26.top)*.75,rightBottom:(part[1].getBoundingClientRect().bottom-pb26.top)*.75};
 break;
}
if(!placed26)throw Error('p26 top right float no feasible split');
data12.float26=placed26;
 const e27=p27.querySelector('#m58322--fs-id1167133545800'), wide27=e27.closest('.full-band'), b27=wide27.previousElementSibling, tail27=wide27.nextElementSibling, src27=e27.querySelector('.math-source');
 const e27shape=e27.cloneNode(true), repl27=document.querySelector('#speed4020').content;
 const target27=[...b27.querySelectorAll('.example')].at(-1);
 if(!target27||!tail27?.matches('.column-band'))throw Error('p27 structural anchor');
 const snap27=document.createElement('template');snap27.id='speed4020-original';snap27.content.append(e27shape);document.body.append(snap27);
 e27.classList.remove('wide');src27.replaceChildren(repl27.firstElementChild.cloneNode(true));
 const lead27=document.createElement('div');lead27.className='para';lead27.dataset.speed4020add='true';lead27.textContent='Plugging in the car’s mass (1200 kg) and speed (16.67 m/s) and the truck’s mass (3000 kg) and speed (11.1 m/s) gives';
 const result27=e27.cloneNode(false);result27.removeAttribute('id');result27.dataset.speed4020add='true';
 const body27=document.createElement('div');body27.className='equation-body math-source';body27.append(repl27.lastElementChild.cloneNode(true));result27.append(body27);
 target27.append(e27,lead27,result27);
 const md27=b27.querySelector('.module'), tm27=tail27.querySelector('.module');if(!md27||!tm27)throw Error('p27 module');
 const tx27=tm27.querySelector('.example');
 if(tx27?.id===target27.id){target27.append(...tx27.childNodes);tx27.remove();}
 md27.append(...tm27.childNodes);wide27.remove();tail27.remove();
 b27.style.columnFill='auto';b27.style.height='945px';
 const bounds27=b27.getBoundingClientRect(), pageb27=p27.getBoundingClientRect();
 const spill27=rangesFor(b27).filter(q=>q.width>1&&(q.right>bounds27.right+2||q.bottom>pageb27.top+945));
 if(spill27.length)throw Error('p27 single-column reflow '+JSON.stringify(spill27.slice(0,4)));
 data12.speed27={widths:[e27,result27].map(e=>e.querySelector('svg').getBoundingClientRect().width*.75), rightStarts:[...b27.querySelectorAll('.para,.note,.example')].filter(e=>[...e.getClientRects()].some(b=>b.left>bounds27.left+bounds27.width/2)).slice(0,4).map(e=>e.textContent.trim().slice(0,110)),next:p27.nextElementSibling.textContent.trim().slice(0,140)};
 const p28=p27.nextElementSibling, src28=p28.querySelector('.column-band');
 const ex27=[...b27.querySelectorAll('.example')].at(-1), ex28=src28.querySelector('.example');
 if(ex27.id!==ex28.id)throw Error('p28 shared scuba example mismatch');
 const f25=ex28.querySelector('figure'), cut28=[...ex28.children].filter(e=>f25.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING).filter(e=>e.matches('.para,.keep-solution-start')&&!e.previousElementSibling?.matches('h3,h4,h5')&&(!(e.previousElementSibling?.matches('.equation'))||!/^(where|and|with)\b/i.test(e.textContent.trim()))).reverse();
 const reportFit28=[];let got28;
 for(const c of cut28){
   const probe=document.createElement('div');probe.append(fc(src28,null,c));
   const x=probe.querySelector('.example');
   if(!x?.querySelector('figure')||/[:,]\s*$/.test(x.textContent.trim()))continue;
   const added=[...x.childNodes];ex27.append(...added);
   const ok=!rangesFor(b27).some(q=>q.width>1&&(q.right>bounds27.right+2||q.bottom>pageb27.top+945));
   reportFit28.push({cut:c.textContent.trim().slice(0,90),max:(Math.max(...rangesFor(b27).filter(q=>q.width>1).map(q=>q.bottom))-pageb27.top)*.75,rightSpill:rangesFor(b27).some(q=>q.width>1&&q.right>bounds27.right+2),sol:[...ex27.querySelectorAll('.equation')].filter(q=>+q.querySelector('.math-source')?.dataset.math>=4024).map(q=>[q.querySelector('svg').getBoundingClientRect().width*.75,q.querySelector('svg').getBoundingClientRect().height*.75])});
   if(ok){got28=added.map(e=>e.textContent).join('').trim();src28.replaceChildren(fc(src28,c,null));break;}
   added.forEach(e=>e.remove());
 }
 if(!got28)throw Error('Fig9.25 and full caption did not fit');
 data12.scuba27={reportFit28,moved:got28,last:ex27.textContent.trim().slice(-210),next:p28.textContent.trim().slice(0,170),figWidth:ex27.querySelector('img').getBoundingClientRect().width*.75};
data12.end95=[...ch.children].slice(27,32).map((p,i)=>({n:28+i,bands:[...p.children].map(b=>[b.className,b.getAttribute('style'),b.dataset.sectionPageStart,b.textContent.trim().slice(0,190),b.textContent.trim().slice(-120),[...b.children].map(x=>[x.id,x.className])])}));
const p29=p28.nextElementSibling, src29=p29.querySelector('.column-band'), anchor96=p29.nextElementSibling.querySelector('[data-section-page-start="9.6"]');
const m28=src28.querySelector('.module'), m29=src29.querySelector('.module'), last28=[...m28.querySelectorAll('.example')].at(-1), first29=m29.querySelector('.example');
if(m28.id!==m29.id||last28?.id!==first29?.id||!anchor96)throw Error('p28 continuation validation');
const expect28=p28.textContent+p29.textContent;
const p28t=p28.getBoundingClientRect().top;
src28.style.height=Math.floor(p28t+945-src28.getBoundingClientRect().top)+'px';
last28.append(...first29.childNodes);first29.remove();m28.append(...m29.childNodes);m29.remove();src28.append(...src29.childNodes);
const bEnd28=src28.getBoundingClientRect();
const over28=rangesFor(src28).filter(q=>q.width>1&&(q.right>bEnd28.right+2||q.bottom>p28t+945));
if(over28.length)throw Error('p28 full end no room '+JSON.stringify(over28.slice(0,3).map(q=>[q.left-bEnd28.left,q.top-p28t,q.width,q.height])));
if(p28.textContent.replace(/\s/g,'')!==expect28.replace(/\s/g,''))throw Error('p28 text mismatch');
p29.remove();
data12.end95fit={end:p28.textContent.trim().slice(-270),next:p28.nextElementSibling.textContent.trim().slice(0,105),notes:[...p28.querySelectorAll('.note')].map(e=>e.textContent.trim().slice(0,85))};
const p29new=p28.nextElementSibling;
const fr29=p29new.querySelector('#m58323--fs-id1167134668930'), frWide=fr29.closest('.full-band'), frPrev=frWide.previousElementSibling, frNext=frWide.nextElementSibling;
const frLead=frPrev.querySelector('#m58323--fs-id1167131456933'), fText=frLead.lastChild;
if(!fText.data.trimEnd().endsWith('Let:'))throw Error('Force definition lead changed');
const frSnap=document.createElement('template');frSnap.id='force4040-original';frSnap.content.append(frLead.cloneNode(true),fr29.cloneNode(true));document.body.append(frSnap);
fText.data=fText.data.trimEnd().slice(0,-1)+' ';
const frMath=fr29.querySelector('.math-source');const frSvg=document.querySelector('#force4040-inline').content;frMath.replaceChildren(frSvg.firstElementChild.cloneNode(true));
const newJ=frMath.cloneNode(false);newJ.removeAttribute('data-math');newJ.append(frSvg.lastElementChild.cloneNode(true));
const frSpan=document.createElement('span');frSpan.id=fr29.id;frSpan.append(frMath,' be the fraction of the external force that the ',newJ,'th particle experiences.');
frLead.append(frSpan);
const pm29=frPrev.querySelector('.module'), nm29=frNext.querySelector('.module');
if(pm29.id!==nm29.id)throw Error('Unexpected force module split');
pm29.append(...nm29.childNodes);frWide.remove();frNext.remove();
const frPage=p29new.getBoundingClientRect().top;
frPrev.style.columnFill='auto';frPrev.style.height=Math.floor(frPage+945-frPrev.getBoundingClientRect().top)+'px';
const bd29=frPrev.getBoundingClientRect();
const err29=rangesFor(frPrev).some(q=>q.width>1&&(q.right>bd29.right+2||q.bottom>frPage+945));
if(err29)throw Error('p29 inline force reflow overflows');
const live30=p29new.nextElementSibling, src30=live30.firstElementChild, mod30=src30.querySelector('.module');
const ck30=[...mod30.querySelectorAll('.para,.keep-solution-start,h4')].filter(e=>!e.parentElement.closest('.para,.keep-solution-start')&&!e.previousElementSibling?.matches('h3,h4,h5')&&!(e.previousElementSibling?.matches('.equation')&&/^(where|and|with)\b/i.test(e.textContent.trim()))).reverse();
let moved30;
for(const cut of ck30){
 const probe=document.createElement('div');probe.append(fc(src30,null,cut));const m=probe.querySelector('.module');
 if(!m?.textContent.trim()||/[:,]\s*$/.test(m.textContent.trim()))continue;
 const nodes=[...m.childNodes];pm29.append(...nodes);
 if(!rangesFor(frPrev).some(q=>q.width>1&&(q.right>bd29.right+2||q.bottom>frPage+945))){
   moved30=moved30||nodes.map(x=>x.textContent).join('').trim();
   src30.replaceChildren(fc(src30,cut,null));break;
 }
 nodes.forEach(x=>x.remove());
}
if(!moved30)throw Error('p29 could not pull intact where-clause');
data12.fr29={lead:frLead.textContent.trim(),last:frPrev.textContent.trim().slice(-290),next:live30.textContent.trim().slice(0,145),moved:moved30,span:frSpan.id};
const fInt=frPrev.querySelector('#m58323--fs-id1167131428643'), introInt=fInt.previousElementSibling;
const pairInt=document.createElement('template');pairInt.id='force-int-original';pairInt.dataset.lead=introInt.id;pairInt.content.append(introInt.cloneNode(true),fInt.cloneNode(true));document.body.append(pairInt);
const groupInt=introInt.querySelector('[data-inline-math-punctuation]');if(groupInt.lastChild.data!==';'||!introInt.lastChild.data.trim().endsWith('thus:'))throw Error('Unexpected source internal force seam');
groupInt.lastChild.data=',';
introInt.lastChild.data=' that is,';
const definitionInt=document.createElement('span');definitionInt.id=fInt.id;
const repInt=fInt.querySelector('.math-source[data-math="4043"]');repInt.remove();
definitionInt.append(...fInt.childNodes);introInt.append(definitionInt);fInt.remove();
data12.internal29=introInt.textContent.trim().slice(-260);
const fig929=[...frPrev.querySelectorAll('figure')].find(f=>f.querySelector('figcaption strong')?.textContent.trim()==='Figure 9.26'), fig929rect=fig929.getBoundingClientRect();
const pro929=[...frPrev.querySelectorAll('.para')].find(p=>p.textContent.trim().startsWith('The problem before us'));
const w929=document.createTreeWalker(pro929,NodeFilter.SHOW_TEXT);let tx929;
const wordPins=[];
while(tx929=w929.nextNode()){
 if(tx929.parentElement.closest('mjx-container,svg'))continue;
 const starts=[...tx929.data.matchAll(/\S+\s*/g)].slice(1).map(x=>x.index).reverse();
 for(const i of starts){const b=tx929.splitText(i), e=document.createElement('span');e.dataset.cut929='true';b.before(e);wordPins.unshift(e);}break;
}
const tries929=[pro929.nextElementSibling,...wordPins.reverse()].filter(Boolean);
let floated929;
for(const cut of tries929){
 const g=document.createElement('div');g.className='full-band p29-cat-float';g.style.cssText='position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:21pt;align-items:start;';
 const cols=[fc(frPrev,null,cut),fc(frPrev,cut,null)].map(c=>{const d=document.createElement('div');d.style.minWidth='0';d.append(c);return d;});g.append(...cols);frPrev.before(g);
 const f=g.querySelector('#'+fig929.id);if(!f){g.remove();continue;}
 const natural=fig929rect.width, top929=frPage+945-g.getBoundingClientRect().top;
 f.style.cssText+=';position:absolute;left:0;bottom:0;width:'+natural+'px;margin:0;break-before:auto;';
 g.style.minHeight=top929+'px';
 const ff=f.getBoundingClientRect(), bottomL=Math.max(...rangesFor(cols[0]).filter(r=>r.width>1&&r.bottom<=frPage+945+1&&r.bottom<ff.top-1).map(r=>r.bottom));
 const wrapsL=[...cols[0].querySelectorAll('.module')].map(e=>e.getBoundingClientRect().bottom);
 const fit=()=>!rangesFor(cols[1]).some(r=>r.width>1&&(r.bottom>frPage+945||r.right>g.getBoundingClientRect().right+2));
 if(wrapsL.some(v=>v+8>ff.top)||!fit()||g.textContent.replace(/\s/g,'')!==frPrev.textContent.replace(/\s/g,'')){g.remove();continue;}
 const rightmod=cols[1].querySelector('.module');
 let addEq21=false; const cut21=[...src30.querySelectorAll('.para')].find(e=>e.textContent.trim().startsWith('The net force'));
 const trial=document.createElement('div');trial.append(fc(src30,null,cut21));
 const nextNodes=[...trial.querySelector('.module').childNodes];rightmod.append(...nextNodes);
 const require21=(Math.max(...rangesFor(cols[1]).filter(r=>r.width>1).map(r=>r.bottom))-frPage-.0)*.75;
 if(fit()){src30.replaceChildren(fc(src30,cut21,null));addEq21=true;}else nextNodes.forEach(e=>e.remove());
 floated929={addEq21,require21,leftTail:cols[0].textContent.trim().slice(-145),rightHead:cols[1].textContent.trim().slice(0,100),rightTail:cols[1].textContent.trim().slice(-150),next:live30.textContent.trim().slice(0,155),f:[(ff.top-frPage)*.75,(ff.bottom-frPage)*.75,ff.width*.75],leftInk:(bottomL-frPage)*.75};
 frPrev.remove();break;
}
if(!floated929)throw Error('p29 cat float no fit');
p29new.querySelectorAll('[data-cut929]').forEach(e=>e.remove());
data12.cat29=floated929;
const p31=live30.nextElementSibling, band31=p31.querySelector('.column-band'), m30=src30.querySelector('.module');
const cut31=[...band31.querySelectorAll('.para,.keep-equation-start,.keep-solution-start')].filter(q=>!q.parentElement.closest('.para,.keep-equation-start,.keep-solution-start')&&!q.previousElementSibling?.matches('h3,h4,h5')&& !/^(and thus|which follows|where)\b/i.test(q.textContent.trim())).reverse();
const base30=src30.getBoundingClientRect(), floor30=live30.getBoundingClientRect().top+945;
let pass30;
for(const c of cut31){
 const sample=document.createElement('div');sample.append(fc(band31,null,c));const mod=sample.querySelector('.module');
 if(!mod?.textContent.trim()||/[:,]\s*$/.test(mod.textContent.trim()))continue;
 const ns=[...mod.childNodes];m30.append(...ns);
 if(!rangesFor(src30).some(q=>q.width>1&&(q.bottom>floor30||q.right>base30.right+2))){
  pass30={moved:ns.map(x=>x.textContent).join('').trim(),next:c.textContent.trim().slice(0,230)};
  band31.replaceChildren(fc(band31,c,null));break;
 }
 ns.forEach(e=>e.remove());
}
if(!pass30)throw Error('p30 could not resolve dangling lead');
data12.flow30=pass30;
const p32=p31.nextElementSibling, b32=p32.querySelector('.column-band'), m31=band31.querySelector('.module');
const figure31=[...band31.querySelectorAll('figure')].find(e=>e.querySelector('figcaption strong')?.textContent.trim()==='Figure 9.27');
const fBefore=figure31.getBoundingClientRect(), page31=p31.getBoundingClientRect(), floor31=page31.top+945;
const reserve31=[...m31.querySelectorAll('[aria-hidden="true"]')].find(e=>e.style.breakBefore==='column');if(!reserve31)throw Error('No prior COM float reserve');reserve31.remove();
const starts31=[...figure31.parentElement.children].filter(e=>e===figure31||e.matches('.para')&&!/^(and thus|where)\b/i.test(e.textContent.trim())).reverse();
const options31=[...b32.querySelectorAll('.para,.note,.example,.keep-solution-start')].filter(e=>!e.parentElement.closest('.para,.note,.example,.keep-solution-start')&&!/^(and this|and thus|where)\b/i.test(e.textContent.trim())).reverse();
let got31;const tested31=[];
for(const cut of starts31){
 const g=document.createElement('div');g.className='full-band p31-com-float';g.style.cssText='position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:21pt;align-items:start;';
 const cols=[fc(band31,null,cut),fc(band31,cut,null)].map(c=>{const d=document.createElement('div');d.style.minWidth='0';d.append(c);return d;});g.append(...cols);band31.before(g);
 const f=g.querySelector('#'+figure31.id);if(!f){g.remove();continue;}
 const fr=f.getBoundingClientRect(), shim=document.createElement('div');shim.setAttribute('aria-hidden','true');shim.style.height=Math.ceil(fr.bottom-g.getBoundingClientRect().top+9)+'px';cols[1].prepend(shim);
 const fits=()=>{const r=g.getBoundingClientRect();return !rangesFor(g).some(q=>q.width>1&&(q.bottom>floor31||q.right>r.right+2));};
 const good=fits()&&g.textContent.replace(/\s/g,'')===band31.textContent.replace(/\s/g,'')&&Math.abs(fr.top-fBefore.top)<1&&Math.abs(fr.left-fBefore.left)<1;
 tested31.push([cut.textContent.trim().slice(0,60),good]);if(!good){g.remove();continue;}
 const mr=cols[1].querySelector('.module');let moved='', next=b32.textContent.trim().slice(0,150);
 for(const c of options31){
   const sample=document.createElement('div');sample.append(fc(b32,null,c));const mod=sample.querySelector('.module');
   if(!mod?.textContent.trim()||/[:,]\s*$/.test(mod.textContent.trim()))continue;
   const ns=[...mod.childNodes];mr.append(...ns);
   if(fits()){moved=ns.map(e=>e.textContent).join('').trim();next=c.textContent.trim().slice(0,160);b32.replaceChildren(fc(b32,c,null));break;}
   ns.forEach(e=>e.remove());
 }
 got31={moved,next,leftEnd:cols[0].textContent.trim().slice(-135),rightStart:mr.textContent.trim().slice(0,130),rightEnd:mr.textContent.trim().slice(-145)};
 band31.remove();break;
}
if(!got31)throw Error('Could not reflow COM page '+JSON.stringify(tested31));
data12.flow31={got31,tested31,figure:{top:(fBefore.top-page31.top)*.75,x:(fBefore.left-page31.left)*.75,w:fBefore.width*.75}};
const saltPrompt=ch.querySelector('#m58323--fs-id1167134787056'), saltLen=saltPrompt.querySelector('[data-math="4085"]');
const saltOld=saltLen.closest('[data-inline-math-punctuation]')||saltLen;
const saltG=document.createElement('span');saltG.dataset.bondLengthOpen='true';
saltG.style.cssText='display:inline-block;white-space:nowrap;vertical-align:baseline;';
const saltInline=document.createElement('span');saltInline.className='math-source';saltInline.setAttribute('data-body-math','true');saltInline.append(document.querySelector('#salt-bond-l').content.firstElementChild.cloneNode(true));
if(saltOld!==saltLen&&saltOld.lastChild.data==='.')saltOld.lastChild.remove();
else if(saltLen.nextSibling?.data.startsWith('.'))saltLen.nextSibling.deleteData(0,1);else throw Error('Salt length original punctuation absent');
saltG.append('(',saltInline,').');saltOld.after(' ',saltG);
const saltPg=saltPrompt.closest('.layout-page'), saltBd=saltPrompt.closest('.column-band'), sb=saltBd.getBoundingClientRect(), sp=saltPg.getBoundingClientRect();
if(rangesFor(saltBd).some(q=>q.width>1&&(q.right>sb.right+2||q.bottom>sp.top+947)))throw Error('Salt prompt causes spill');
data12.saltBond={page:[...ch.children].indexOf(saltPg)+1,text:saltPrompt.textContent.trim().slice(360,590),insert:saltG.textContent,style:saltG.style.whiteSpace};
const saltEq=ch.querySelector('#m58323--fs-id1167134503943'), saltW=saltEq.closest('.full-band'), sEqPg=saltPg, saltEqBounds=sEqPg.getBoundingClientRect();
const oldV=document.createElement('template');oldV.id='salt-vector-old';oldV.content.append(saltEq.querySelector('.math-source').cloneNode(true));document.body.append(oldV);
saltEq.querySelector('.math-source').replaceChildren(document.querySelector('#salt-vector-4093').content.firstElementChild.cloneNode(true));
if(saltW){
 const before=[...sEqPg.querySelectorAll(':scope > .column-band')].at(-1), moduleV=before.querySelector('.module'), exV=before.querySelector('.example'), leadV=before.querySelector('#m58323--fs-id1167131427399');
 if(!leadV||!exV||!moduleV)throw Error('Salt eight-row band placement');
 saltEq.classList.remove('wide');leadV.after(saltEq);saltW.remove();
 before.style.columnFill='auto';before.style.height=Math.floor(saltEqBounds.top+945-before.getBoundingClientRect().top)+'px';
 const bb=before.getBoundingClientRect();if(rangesFor(before).some(q=>q.width>1&&(q.right>bb.right+2||q.bottom>saltEqBounds.top+945)))throw Error('Salt rows do not fit p33');
}
const sv=saltEq.querySelector('svg'), vr=sv.getBoundingClientRect(), sr=saltEq.getBoundingClientRect();
const vectorsPage=[...ch.children].indexOf(sEqPg)+1;
if(vectorsPage!==33||vr.width>sr.width+1||vr.bottom>saltEqBounds.top+945)throw Error('Salt vector spill or wrong page '+JSON.stringify([vectorsPage,vr.width,sr.width,vr.bottom-saltEqBounds.top]));
data12.saltVectors={page:vectorsPage,width:vr.width*.75,height:vr.height*.75,available:sr.width*.75,top:(vr.top-saltEqBounds.top)*.75,bottom:(vr.bottom-saltEqBounds.top)*.75};
const xEq=ch.querySelector('#m58323--fs-id1167134920645'), xBand=xEq.closest('.full-band'), xPage=xBand.closest('.layout-page'), preX=xBand.previousElementSibling, postX=xBand.nextElementSibling;
const xPre=preX.querySelector('.module'), xPost=postX.querySelector('.module'), xLead=preX.querySelector('#m58323--fs-id1167134920642');
const xEx=xLead.closest('.example'), xExTail=xPost.querySelector('.example'), yOld=xExTail.querySelector('#m58323--fs-id1167134760156');
if(xEx.id!==xExTail.id||xPre.id!==xPost.id||!yOld)throw Error('Unexpected p34 salt substitution split');
const savedX=document.createElement('template');savedX.id='salt-x-original';savedX.content.append(xLead.cloneNode(true),xEq.cloneNode(true),yOld.cloneNode(true));document.body.append(savedX);
const xSvgs=[...document.querySelector('#salt-x-math').content.children],mathWrap=(svg)=>{const n=document.createElement('span');n.className='math-source';n.setAttribute('data-body-math','true');n.append(svg.cloneNode(true));return n;};
xLead.textContent='Calculate the center of mass one component at a time. For example, the x-component is';
xEq.classList.remove('wide');xEq.querySelector('.math-source').replaceChildren(xSvgs[0].cloneNode(true));
const xPara=(...nodes)=>{const e=document.createElement('div');e.className='para';e.dataset.saltXnew='true';e.append(...nodes);bindInlineMathTrailingPunctuation(e);return e;};
const xDisplay=i=>{const e=xEq.cloneNode(false);e.removeAttribute('id');e.dataset.saltXnew='true';const b=document.createElement('div');b.className='equation-body';b.append(mathWrap(xSvgs[i]));e.append(b);return e;};
const xExplain=xPara('From the positions listed above, each coordinate is either 0 or L. In each sum, the terms with coordinate 0 vanish. Factoring out L from the remaining terms gives');
const xAligned=xDisplay(1);
const xNumer=xPara('Each sum in parentheses contains two sodium masses and two chloride masses. Using the given masses, each sum is ',mathWrap(xSvgs[2]),', half the total mass ',mathWrap(xSvgs[3]),'. Thus');
const xResult=xDisplay(4), xOther=xPara('The same calculation gives this value for ',mathWrap(xSvgs[5]),' and ',mathWrap(xSvgs[6]),'.');
yOld.textContent='';yOld.style.display='none';
xLead.after(xEq,xExplain,xAligned,xNumer,xResult,xOther);
xEx.append(...xExTail.childNodes);xExTail.remove();xPre.append(...xPost.childNodes);xBand.remove();postX.remove();
const xpTop=xPage.getBoundingClientRect().top;
preX.style.columnFill='auto';preX.style.height=Math.floor(xpTop+945-preX.getBoundingClientRect().top)+'px';
const xpBounds=preX.getBoundingClientRect();
if(rangesFor(preX).some(r=>r.width>1&&(r.right>xpBounds.right+2||r.bottom>xpTop+945)))throw Error('Salt xyz local reflow overflow');
data12.saltX={page:[...ch.children].indexOf(xPage)+1,dims:[xEq,xAligned,xResult].map(e=>e.querySelector('svg').getBoundingClientRect().width*.75),next:xPage.nextElementSibling.textContent.trim().slice(0,120)};
const p35live=xPage.nextElementSibling;
const c35=[...p35live.querySelectorAll('.para,.note,.example,.keep-solution-start')].filter(e=>!e.parentElement.closest('.para,.note,.keep-solution-start')&&!e.previousElementSibling?.matches('h3,h4,h5')&&!/^(and thus|where|and this)\b/i.test(e.textContent.trim())).reverse();
let moved35, cand35;
for(const cut of c35){
 const probe=document.createElement('div');probe.append(fc(p35live,null,cut));
 if(!probe.textContent.trim()||/[:,]\s*$/.test(probe.textContent.trim()))continue;
 const lastPara=[...probe.querySelectorAll('.para')].at(-1);
 if(lastPara?.textContent.trim().match(/(?:gives us|gives|and thus|we have|we obtain|for which)\s*$/i)&&!lastPara.nextElementSibling?.matches('.equation'))continue;
 const lastFig=[...probe.querySelectorAll('a[href*="ThinHoop"]')].at(-1);
 if(lastFig&&!probe.querySelector('figure[id*="ThinHoop"]'))continue;
 const ns=[...probe.querySelectorAll(':scope > .column-band > .module,:scope > .full-band > .module')].flatMap(m=>[...m.childNodes]);
 if(!ns.length||!probe.querySelector('[data-math][data-body-math]')&&ns.every(n=>!n.textContent.trim()))continue;
 for(const n of ns)if(n.nodeType===1){if(n.matches('.equation'))n.classList.remove('wide');n.querySelectorAll('.equation.wide').forEach(e=>e.classList.remove('wide'));}
 xPre.append(...ns);
 if(!rangesFor(preX).some(q=>q.width>1&&(q.right>xpBounds.right+2||q.bottom>xpTop+945))){
   moved35=ns.map(e=>e.textContent).join('').trim();cand35=cut.textContent.trim().slice(0,120);p35live.replaceChildren(fc(p35live,cut,null));break;
 }
 ns.forEach(e=>e.remove());
}
if(!moved35)throw Error('No clean continuous-object content could be backfilled');
data12.fill34={movedStart:moved35.slice(0,125),movedEnd:moved35.slice(-280),p35:p35live.textContent.trim().slice(0,175),cand35};
const p36live=p35live.nextElementSibling, hb35=p35live.querySelector('.column-band'), hb36=p36live.querySelector('.column-band'), q35=p35live.getBoundingClientRect(), q36=p36live.getBoundingClientRect();
const hoopFig=p35live.querySelector('figure[id*="ThinHoop"]'), hoopCoord=p35live.querySelector('#m58323--fs-id1167134891178');
const hoopLead=p35live.querySelector('#m58323--fs-id1167134941855'), hoopEq=p36live.querySelector('#m58323--fs-id1167134941859'), hoopWide=hoopEq.closest('.full-band');
const hoopEx=hoopLead.closest('.example'), hoopNext=hb36.querySelector('.example');
if(!hoopFig||!hoopCoord||!hoopEx||!hoopNext||hoopEx.id!==hoopNext.id)throw Error('Missing hoop flow anchors');
if(hoopCoord.nextElementSibling!==hoopFig)hoopCoord.after(hoopFig);
hoopEq.classList.remove('wide');
hoopLead.after(hoopEq);hoopWide.remove();
hb35.style.columnFill='auto';hb35.style.height=Math.floor(q35.top+945-hb35.getBoundingClientRect().top)+'px';
hb36.style.columnFill='auto';hb36.style.height=Math.floor(q36.top+945-hb36.getBoundingClientRect().top)+'px';
const sectionFits=(b,top)=>{const x=b.getBoundingClientRect();return !rangesFor(b).some(r=>r.width>1&&(r.right>x.right+2||r.bottom>top+945));};
const sameCol=(a,b,base)=>{const middle=base.getBoundingClientRect().left+base.getBoundingClientRect().width/2;return (a.getBoundingClientRect().left<middle)===(b.getBoundingClientRect().left<middle);};
const andThus=p35live.querySelector('#m58323--fs-id1167131504253'), thusEq=p35live.querySelector('#m58323--fs-id1167131500883');
if(andThus?.nextElementSibling===thusEq){const keep=document.createElement('div');keep.style.breakInside='avoid';andThus.before(keep);keep.append(andThus,thusEq);}
let equationPage=35,movedHoop='';
if(!sectionFits(hb35,q35.top)||!sameCol(hoopLead,hoopEq,hb35)){
 hoopNext.prepend(hoopLead,hoopEq);equationPage=36;
 if(!sectionFits(hb35,q35.top)||!sectionFits(hb36,q36.top)||!sameCol(hoopLead,hoopEq,hb36))throw Error('Could not keep original Eq4111 with lead at normal size');
}else {
 const opts=[...hb36.querySelectorAll('.para,.note,.example,h3,h4')].filter(e=>!e.parentElement.closest('.para,.note')&&!e.previousElementSibling?.matches('h3,h4,h5')&&!/^(as expected|and thus|where|and this)\b/i.test(e.textContent.trim())).reverse();
 for(const c of opts){
  const probe=document.createElement('div');probe.append(fc(hb36,null,c));const mo=probe.querySelector('.module'), ex=mo?.querySelector('.example');
  if(!mo?.textContent.trim()||/[:,]\s*$/.test(mo.textContent.trim())||!ex||ex.id!==hoopEx.id)continue;
  const n=[...ex.childNodes], rest=[...mo.childNodes].filter(e=>e!==ex);hoopEx.append(...n);hb35.querySelector('.module').append(...rest);
  if(sectionFits(hb35,q35.top)&&sameCol(hoopLead,hoopEq,hb35)){
    movedHoop=[...n,...rest].map(e=>e.textContent).join('').trim();hb36.replaceChildren(fc(hb36,c,null));break;
  }
  [...n,...rest].forEach(e=>e.remove());
 }
}
if(!sameCol(hoopCoord,hoopFig,hb35))throw Error('Fig9.30 is not directly below its lead');
data12.hoopFit={equationPage,moved:movedHoop.slice(0,250),p35End:p35live.textContent.trim().slice(-225),p36Start:p36live.textContent.trim().slice(0,190),figTop:(hoopFig.getBoundingClientRect().top-q35.top)*.75,eqWidth:hoopEq.querySelector('svg').getBoundingClientRect().width*.75};
const dupHoop=[...hb35.querySelectorAll('.example[id="m58323--fs-id1167134891150"]')].filter(e=>!e.textContent.trim()&&!e.childElementCount);
if(dupHoop.length!==1||!hoopEx.textContent.trim())throw Error('No exact empty hoop continuation');
const shellHoop=dupHoop[0].parentElement;
if(shellHoop.id!=='m58323--fs-id1167134884095'||shellHoop.childElementCount!==1||shellHoop.textContent.trim()||!hoopEx.closest('.section[id="m58323--fs-id1167134884095"]'))throw Error('Hoop continuation deletion would remove live content/anchor');
data12.hoopEmpty={height:dupHoop[0].getBoundingClientRect().height*.75,border:getComputedStyle(dupHoop[0]).borderLeftWidth};shellHoop.remove();
const momMod=hb35.querySelector('.module'), momSec=[...momMod.querySelectorAll('.section')].find(e=>e.querySelector('h4')?.textContent.trim()==='Center of Mass and Conservation of Momentum');
const force36=[...hb36.querySelectorAll('.para,.note,.example,.keep-solution-start')].filter(e=>!e.parentElement.closest('.para,.note,.keep-solution-start')&&!e.previousElementSibling?.matches('h3,h4,h5')&&!/^(where|as a result)\b/i.test(e.textContent.trim())).reverse();
let fit35;
for(const c of force36){
 const probe=document.createElement('div');probe.append(fc(hb36,null,c));const m=probe.querySelector('.module'), sect=m?.querySelector('#'+momSec.id);
 if(!m?.textContent.trim()||!sect||sect.id!==momSec.id||/[:,]\s*$/.test(m.textContent.trim()))continue;
 const block=[...sect.childNodes],trail=[...m.childNodes].filter(e=>e!==sect&&(e.textContent.trim()||e.querySelector?.('img,svg')));
 momSec.append(...block);momMod.append(...trail);
 if(sectionFits(hb35,q35.top)){
   fit35={moved:[...block,...trail].map(e=>e.textContent).join('').trim(),next:c.textContent.trim().slice(0,175)};
   hb36.replaceChildren(fc(hb36,c,null));break;
 }
 [...block,...trail].forEach(e=>e.remove());
}
if(!fit35)throw Error('No intact p36 velocity/force pair fits p35');
data12.force35=fit35;
const p37live=p36live.nextElementSibling, ex36=[...hb36.querySelectorAll('.example')].find(e=>e.textContent.includes('Fireworks Display'));
const art37=[...p37live.querySelectorAll('figure')].find(f=>f.querySelector('figcaption strong')?.textContent.trim()==='Figure 9.31'), nextEx37=art37?.closest('.example');
if(!art37||ex36.id!==nextEx37?.id)throw Error('p36 firework anchors');
const c37=[...p37live.querySelectorAll('.para,.note,.example,.keep-solution-start,h4')].filter(e=>!e.parentElement.closest('.para,.note,.keep-solution-start')&&!e.previousElementSibling?.matches('h3,h4,h5')&&!/^(and thus|where|as a result)\b/i.test(e.textContent.trim())).reverse();
let fit36;const dbg36=[];
for(const c of c37){
 const test=document.createElement('div');test.append(fc(p37live,null,c));const ex=test.querySelector('#'+ex36.id);
 if(!ex?.querySelector('#'+art37.id)||/[:,]\s*$/.test(test.textContent.trim())){dbg36.push([c.id,false,ex?.firstElementChild?.outerHTML.slice(0,140)]);continue;}
 const md=test.querySelector('.module'), ns=[...ex.childNodes], rest=[...md.childNodes].filter(n=>n!==ex&&(n.textContent.trim()||n.querySelector?.('svg,img')));
 const mo=hb36.querySelector('.module');ex36.append(...ns);mo.append(...rest);
 const placed=p36live.querySelector('#'+art37.id), leadFull=ex36.querySelector('#m58323--fs-id1167131428064');dbg36.push([c.id,sectionFits(hb36,q36.top),placed?.previousElementSibling?.outerHTML.slice(0,100),leadFull?.id,placed&&leadFull&&sameCol(placed,leadFull,hb36)]);
 if(sectionFits(hb36,q36.top)&&placed.previousElementSibling?.contains(leadFull)&&sameCol(placed,leadFull,hb36)){
  fit36={moved:[...ns,...rest].map(e=>e.textContent).join('').trim(),next:c.textContent.trim().slice(0,180),figWidth:placed.querySelector('img').getBoundingClientRect().width*.75};
  p37live.replaceChildren(fc(p37live,c,null));break;
 }
 [...ns,...rest].forEach(n=>n.remove());
}
if(!fit36)throw Error('Full Fig9.31 not fit after prompt '+JSON.stringify(dbg36.slice(-12)));
data12.fireworks36=fit36;
const ghost36=[...hb36.querySelectorAll('.example')].find(n=>n.id===ex36.id&&!n.childElementCount&&!n.textContent.trim());
if(!ghost36||!ex36.textContent.trim())throw Error('Exact empty fireworks continuation not found');
const shell36=ghost36.parentElement;ghost36.remove();if(!shell36.textContent.trim()&&!shell36.childElementCount&&[...hb36.querySelectorAll('.section')].some(e=>e!==shell36&&e.id===shell36.id&&e.textContent.trim()))shell36.remove();
const para37=p37live.querySelector('#m58323--fs-id1167134941093'), inmath37=para37.querySelector('[data-math="4126"]'); 
const word37=document.createTreeWalker(para37,NodeFilter.SHOW_TEXT), texts37=[];let tok37;
while(tok37=word37.nextNode())if(!tok37.parentElement.closest('a,.math-source,mjx-container,svg,[data-inline-math-punctuation]'))texts37.push(tok37);
const pins37=[];
for(const t of texts37){
 const starts=[...t.data.matchAll(/\S+/g)].slice(1).map(a=>a.index).reverse();
 const ps=[];for(const i of starts){const tail=t.splitText(i);const p=document.createElement('span');p.dataset.cutFire37='true';tail.before(p);ps.unshift(p);}pins37.push(...ps);
}
const mathCut37=inmath37.closest('[data-inline-math-punctuation]')||inmath37;
const lastOptions=[mathCut37,...pins37.reverse()];
let fireSplit36;
for(const pin of lastOptions){
 const test=document.createElement('div');test.append(fc(p37live,null,pin));
 const chunk=test.querySelector('#'+para37.id);
 if(!chunk?.textContent.trim())continue;
 ex36.append(chunk);
 const tw=document.createTreeWalker(chunk,NodeFilter.SHOW_TEXT), yy=[];let c;
 while(c=tw.nextNode()){if(!c.data.trim()||c.parentElement.closest('mjx-container,svg'))continue;const r=document.createRange();r.selectNodeContents(c);for(const q of r.getClientRects())if(q.width>1&&!yy.some(z=>Math.abs(z-q.top)<3))yy.push(q.top);}
 if(yy.length>=3&&sectionFits(hb36,q36.top)){
  const remaining=fc(p37live,pin,null);
  fireSplit36={lines:yy.length,left:chunk.textContent.trim(),next:remaining.textContent.trim().slice(0,190),startsMath:pin===mathCut37};
  p37live.replaceChildren(remaining);break;
 }
 chunk.remove();
}
if(!fireSplit36)throw Error('No coherent fireworks split of three lines or more');
for(const pin of ch.querySelectorAll('[data-cut-fire37]'))pin.remove();
data12.fireSplit36=fireSplit36;
const p38tail=p37live.nextElementSibling, b37end=p37live.lastElementChild, after38=p38tail.nextElementSibling;
if(!b37end.matches('.column-band')||!after38.firstElementChild.matches('[data-section-page-start="9.7"]'))throw Error('section 9.6 end anchors');
const endText=p37live.textContent+p38tail.textContent,p37Top=p37live.getBoundingClientRect().top, b37Start=b37end.getBoundingClientRect().top;
b37end.style.columnFill='auto';b37end.style.height=Math.floor(p37Top+945-b37Start)+'px';
let back38=0;
for(const b of [...p38tail.children])for(const node of [...b.childNodes]){
 if(node.nodeType===1){
  if(node.matches('.equation.wide'))node.classList.remove('wide');
  node.querySelectorAll('.equation.wide').forEach(x=>x.classList.remove('wide'));
  const previous=[...b37end.children].at(-1);
  if(node.matches('.module')&&previous?.matches('.module')&&node.id===previous.id){
   const ns=[...node.childNodes];
   for(const n of ns){
    const live=[...previous.children].at(-1);
    if(n.nodeType===1&&n.matches('.section')&&live?.matches('.section')&&n.id===live.id){live.append(...n.childNodes);n.remove();}
    else previous.append(n);
   }
   node.remove();back38++;continue;
  }
 }
 b37end.append(node);back38++;
}
if(!sectionFits(b37end,p37Top))throw Error('Remaining section 9.6 exceeds available p37');
if(p37live.textContent.replace(/\s/g,'')!==endText.replace(/\s/g,''))throw Error('Remaining section 9.6 altered text');
p38tail.remove();
const loc37=(selector)=>[...p37live.querySelectorAll(selector)].filter(n=>n.textContent.trim());
const max37=Math.max(...rangesFor(b37end).filter(r=>r.width>1&&r.left>b37end.getBoundingClientRect().left+b37end.getBoundingClientRect().width/2).map(r=>r.bottom));
data12.end96={moved:back38,tail:p37live.textContent.trim().slice(-220),next:after38.textContent.trim().slice(0,150),rightBottom:(max37-p37Top)*.75};
const rocket=after38, rocketTail=rocket.nextElementSibling, rb=rocket.querySelector('.column-band'), rocketBody=rb.getBoundingClientRect(), rocketPg=rocket.getBoundingClientRect(), rocketFig=[...rb.querySelectorAll('figure')].find(e=>e.querySelector('figcaption strong')?.textContent.trim()==='Figure 9.32'), fp=rocketFig.getBoundingClientRect();
const rbTail=rocketTail.querySelector('.column-band');
const rocketGrid=document.createElement('div');rocketGrid.className='full-band rocket-top-right';rocketGrid.style.cssText='position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:21pt;align-items:start;';
const rocketL=document.createElement('div'), rocketR=document.createElement('div');rocketL.style.minWidth=rocketR.style.minWidth='0';rocketGrid.append(rocketL,rocketR);rb.before(rocketGrid);
rocketL.append(...rb.childNodes);rb.remove();
rocketFig.style.cssText+=';position:absolute;right:0;top:'+(fp.top-rocketBody.top)+'px;width:'+fp.width+'px;margin:0;break-before:auto;';
const rocketShim=document.createElement('div');rocketShim.setAttribute('aria-hidden','true');rocketR.append(rocketShim);rocketShim.style.height=Math.ceil(rocketFig.getBoundingClientRect().bottom-rocketGrid.getBoundingClientRect().top+9)+'px';
const rFit=()=>sectionFits(rocketGrid,rocketPg.top);
if(!rFit())throw Error('Rocket p38 base float does not fit left-first');
const tailCuts=[...rbTail.querySelectorAll('.para,.note,.example,.keep-solution-start,li,h4')].filter(e=>!e.parentElement.closest('.para,.note,.keep-solution-start,li')&&!e.previousElementSibling?.matches('h3,h4,h5')&&!/^(and thus|where|as a result)\b/i.test(e.textContent.trim())).reverse();
let rBackfill;
for(const c of tailCuts){
 const test=document.createElement('div');test.append(fc(rbTail,null,c));
 if(!test.textContent.trim()||/[:,]\s*$/.test(test.textContent.trim()))continue;
 const ns=[...test.childNodes];rocketR.append(...ns);
 if(rFit()){
  rBackfill={text:ns.map(n=>n.textContent).join('').trim(),next:c.textContent.trim().slice(0,165)};
  rbTail.replaceChildren(fc(rbTail,c,null));break;
 }
 ns.forEach(n=>n.remove());
}
data12.rocket38={rBackfill, left:rocketL.textContent.trim().slice(-180),right:rocketR.textContent.trim().slice(-195),next:rocketTail.textContent.trim().slice(0,175),fig:[(fp.left-rocketPg.left)*.75,(fp.top-rocketPg.top)*.75,fp.width*.75],ref:!!rocketL.querySelector('a[href$="'+rocketFig.id+'"]')};
const r39=rocketTail, r40=r39.nextElementSibling, rb40=r40.querySelector('.column-band'), p39top=r39.getBoundingClientRect().top;
const rocketArt2=[...rbTail.querySelectorAll('figure')].find(e=>e.querySelector('figcaption strong')?.textContent.trim()==='Figure 9.33'), rw39=rocketArt2.getBoundingClientRect().width;
const r39cuts=[...rbTail.querySelectorAll('.para,.note,.keep-solution-start')].filter(n=>!n.parentElement.closest('.para,.note,.keep-solution-start')&&!n.previousElementSibling?.matches('h3,h4,h5')).reverse();
let rocket39;
for(const c of r39cuts){
 const grid=document.createElement('div');grid.className='full-band rocket-top-left';grid.style.cssText='position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:21pt;align-items:start;';
 const sides=[fc(rbTail,null,c),fc(rbTail,c,null)].map(q=>{const d=document.createElement('div');d.style.minWidth='0';d.append(q);return d;});grid.append(...sides);rbTail.before(grid);
 const art=grid.querySelector('#'+rocketArt2.id);if(!art||!sides[0].querySelector('a[href$="'+art.id+'"]')){grid.remove();continue;}
 art.style.cssText+=';position:absolute;left:0;top:0;width:'+rw39+'px;margin:0;break-before:auto;';
 const sh=document.createElement('div');sh.setAttribute('aria-hidden','true');sides[0].prepend(sh);sh.style.height=Math.ceil(art.getBoundingClientRect().height+10)+'px';
 if(!sectionFits(grid,p39top)||grid.textContent.replace(/\s/g,'')!==rbTail.textContent.replace(/\s/g,'')){grid.remove();continue;}
 let added40='';const cuts40=[...rb40.querySelectorAll('.para,.note,.example,h4')].filter(n=>!n.parentElement.closest('.para,.note,.example')&&!n.previousElementSibling?.matches('h3,h4,h5')).reverse();
 for(const n of cuts40){
   const probe=document.createElement('div');probe.append(fc(rb40,null,n));if(!probe.textContent.trim()||/[:,]\s*$/.test(probe.textContent.trim()))continue;
   const ns=[...probe.childNodes];sides[1].append(...ns);
   if(sectionFits(grid,p39top)){added40=ns.map(g=>g.textContent).join('').trim();rb40.replaceChildren(fc(rb40,n,null));break;}ns.forEach(x=>x.remove());
 }
 rocket39={leftEnd:sides[0].textContent.trim().slice(-170),rightStart:sides[1].textContent.trim().slice(0,175),rightEnd:sides[1].textContent.trim().slice(-200),p40:r40.textContent.trim().slice(0,175),added40:added40.slice(-185),figWidth:art.querySelector('img').getBoundingClientRect().width*.75};
 rbTail.remove();break;
}
if(!rocket39)throw Error('Rocket Fig9.33 top-left trial did not fit');
data12.rocket39=rocket39;
const pcmOriginal=document.createElement('template');pcmOriginal.id='com-force-37-original';document.body.append(pcmOriginal);
const comSvg=[...document.querySelector('#com-force-37-corrected').content.children];
const corrected37=[4127,4128].map((key,i)=>{
 const m=p37live.querySelector('[data-math="'+key+'"]');
 if(!m||!m.closest('.equation'))throw Error('p37 math scope');
 pcmOriginal.content.append(m.cloneNode(true));m.replaceChildren(comSvg[i].cloneNode(true));return m.querySelector('svg').getBoundingClientRect().width*.75;
});
if(!sectionFits(b37end,p37Top))throw Error('p37 momentum derivation overflow');
data12.corrected37={widths:corrected37};
const gridC39=r39.querySelector('.rocket-top-left'), [leftC39,rightC39]=gridC39.children;
const paraC39=[...rightC39.querySelectorAll('.para')].find(e=>e.textContent.startsWith('As a consequence of the ejection'));
const eqC39=paraC39.nextElementSibling;
if(!eqC39?.matches('.equation'))throw Error('Rocket consequence equation anchor absent');
const target39=/(the final momentum of the system is)/;
const search39=document.createTreeWalker(paraC39,NodeFilter.SHOW_TEXT);let tC39, offsetC39=-1;
while(tC39=search39.nextNode()){offsetC39=tC39.data.search(target39);if(offsetC39>=0)break;}
if(offsetC39<0)throw Error('Rocket exact final-momentum phrase not found');
const rangeC39=document.createRange();rangeC39.selectNodeContents(paraC39);rangeC39.setEnd(tC39,offsetC39);
const moveC39=paraC39.cloneNode(false);moveC39.append(rangeC39.extractContents());paraC39.removeAttribute('id');
const leftSecC39=[...leftC39.querySelectorAll('.section')].at(-1);leftSecC39.append(moveC39);
const linesC39=new Set();const walkC39=document.createTreeWalker(moveC39,NodeFilter.SHOW_TEXT);let zz39;
while(zz39=walkC39.nextNode()){if(!zz39.data.trim()||zz39.parentElement.closest('mjx-container,svg'))continue;const r=document.createRange();r.selectNodeContents(zz39);for(const q of r.getClientRects())if(q.width>1)linesC39.add(Math.round(q.top));}
if(!sectionFits(gridC39,p39top)||linesC39.size!==4)throw Error('Rocket 4-line split failed: '+linesC39.size);
const strategy40=rb40.querySelector('.note.problem-solving'), copiedS40=strategy40.cloneNode(true);
rightC39.append(copiedS40); 
const measureS40=copiedS40.getBoundingClientRect().height*.75, strategyFits=sectionFits(gridC39,p39top);
if(strategyFits){strategy40.remove();}else copiedS40.remove();
const c39b=n=>(n.getBoundingClientRect().bottom-p39top)*.75;
data12.split39={leftLines:linesC39.size,left:moveC39.textContent.trim(),right:paraC39.textContent.trim(),firstEq:eqC39.textContent.trim(),leftBottom:c39b(leftC39),rightBottom:c39b(rightC39),strategyFits,measureS40,next:r40.textContent.trim().slice(0,160)};
const p41r=r40.nextElementSibling, p40Y=r40.getBoundingClientRect().top, bb40=rb40.getBoundingClientRect();
const dest40=[...rb40.querySelectorAll('.example')].at(-1), mod40=rb40.querySelector('.module');
const cuts41=[null,...[...p41r.querySelectorAll('.para,.note,.example,.keep-solution-start,li,h4')].filter(n=>!n.parentElement.closest('.para,.note,.keep-solution-start,li')&&!n.previousElementSibling?.matches('h3,h4,h5')).reverse()];
const fits41=[], depth41=(n)=>(n.getBoundingClientRect().bottom-p40Y)*.75;
for(const c of cuts41){
 const tmp=document.createElement('div');tmp.append(fc(p41r,null,c));if(!tmp.textContent.trim()||/[:,]\s*$/.test(tmp.textContent.trim()))continue;
 const root=[...tmp.querySelectorAll(':scope > .column-band > .module,:scope > .full-band > .module')], e=tmp.querySelector('#'+dest40.id);
 if(!e)continue;
 const done=e.textContent.trim().slice(-145), all=tmp.textContent.trim().slice(-180);
 const exNodes=[...e.childNodes];const exHost=e.parentElement;const other=[...exHost.childNodes].filter(x=>x!==e&&(x.textContent.trim()||x.querySelector?.('svg,img')));
 const toSection=[...dest40.parentElement.children].at(-1)===dest40? dest40.parentElement : dest40.parentElement;
 dest40.append(...exNodes);toSection.append(...other);
 const right40=bb40.left+bb40.width/2;const rr=[...rangesFor(rb40)].filter(q=>q.width>1&&q.left>right40);
 const excess=rr.filter(q=>q.right>bb40.right+2||q.bottom>p40Y+945);
 fits41.push({next:c?.textContent.trim().slice(0,115),last:all,fit:sectionFits(rb40,p40Y),end:Math.max(...rr.map(q=>(q.bottom-p40Y)*.75)),excess:excess.length,cyu:other.some(x=>x.textContent.includes('Check Your Understanding 9.14'))});
 [...exNodes,...other].forEach(n=>n.remove());
}
data12.trial40={fits41,p41:p41r.textContent.trim().slice(0,160),floor:708.75};
const gWide=[...p41r.querySelectorAll('.equation.wide')].find(x=>x.querySelectorAll('[data-mml-node="mtr"]').length===3), gSvg=gWide.querySelector('svg'), wPt=e=>e.getBoundingClientRect().width*.75;
const neighborWidth=[...gWide.closest('.layout-page').querySelectorAll('.equation:not(.wide) .equation-body')].map(wPt);
data12.wide41={key:gWide.querySelector('.math-source').dataset.math,id:gWide.id,row:[...gSvg.querySelectorAll('[data-mml-node="mtr"]')].map(wPt),box:wPt(gSvg),wideBand:gWide.closest('.full-band')?.className,columns:neighborWidth,math:gWide.textContent.trim()};
const sig41=[...p41r.querySelectorAll('.para')].find(e=>e.querySelector('h4')?.textContent.trim()==='Significance');
const carry41=document.createElement('div');carry41.append(fc(p41r,null,sig41));const sol41=carry41.querySelector('#'+dest40.id);
if(!sig41||!sol41)throw Error('Missing rocket Solution backfill');
const carry41nodes=[...sol41.childNodes];dest40.append(...carry41nodes);
if(!sectionFits(rb40,p40Y))throw Error('Approved Solution content does not fit p40');
p41r.replaceChildren(fc(p41r,sig41,null));
const grav41=p41r.querySelector('#m58324--fs-id1167133612598'), gb41=grav41.closest('.full-band'), gbPre=gb41.previousElementSibling, gbPost=gb41.nextElementSibling;
const gmPre=gbPre.querySelector('.module'), gmPost=gbPost.querySelector('.module'), gravLead=[...gmPre.querySelectorAll('.para')].at(-1);
if(!gravLead.textContent.trim().endsWith('This gives us'))throw Error('Gravity Eq lead changed');
const keepGrav=document.createElement('template');keepGrav.id='gravity-4182-original';keepGrav.content.append(grav41.cloneNode(true));document.body.append(keepGrav);
const gc=document.querySelector('#gravity-4182-ready').content.children;
grav41.classList.remove('wide');grav41.querySelector('.math-source').replaceChildren(gc[0].cloneNode(true));
const gravNext=grav41.cloneNode(false);gravNext.removeAttribute('id');gravNext.dataset.gravityContinuation='true';
const bodyG=document.createElement('div');bodyG.className='equation-body';const mathG=document.createElement('span');mathG.className='math-source';mathG.append(gc[1].cloneNode(true));bodyG.append(mathG);gravNext.append(bodyG);
const logicalKeepG=document.createElement('div');logicalKeepG.style.breakInside='avoid';gravLead.before(logicalKeepG);logicalKeepG.append(gravLead,grav41,gravNext);
for(const n of [...gmPost.childNodes]){
 const last=gmPre.lastElementChild;
 if(n.nodeType===1&&n.matches('.section')&&n.id===last?.id){last.append(...n.childNodes);n.remove();}
 else gmPre.append(n);
}
gb41.remove();gbPost.remove();
const yG=p41r.getBoundingClientRect().top;gbPre.style.columnFill='auto';gbPre.style.height=Math.floor(yG+945-gbPre.getBoundingClientRect().top)+'px';
if(!sectionFits(gbPre,yG))throw Error('Rocket single-column gravity derivation overflow after reflow');
data12.grav41={p40Tail:r40.textContent.trim().slice(-155),p41Start:p41r.textContent.trim().slice(0,170),p41Tail:p41r.textContent.trim().slice(-170),p42:p41r.nextElementSibling.textContent.trim().slice(0,145),widths:[grav41,gravNext].map(e=>e.querySelector('svg').getBoundingClientRect().width*.75)};
const p42live=p41r.nextElementSibling, terms42=p42live.querySelector('.glossary-alphabetical'), cols42=[...terms42.children], tInt42=cols42[1].firstElementChild;
if(cols42.length!==2||tInt42.id!=='m58323--fs-id1167134734001'||tInt42.querySelector('.term').textContent.trim()!=='internal force')throw Error('Unexpected glossary seam');
const origTerms42=terms42.textContent;
cols42[0].append(tInt42);
if(terms42.textContent.replace(/\s/g,'')!==origTerms42.replace(/\s/g,''))throw Error('Glossary order changed');
const base42=p42live.getBoundingClientRect();
const h42=[...cols42].map(c=>c.getBoundingClientRect().height*.75);
data12.glossary42={page:[...ch.children].indexOf(p42live)+1,lastLeft:cols42[0].lastElementChild.querySelector('.term').textContent,firstRight:cols42[1].firstElementChild.querySelector('.term').textContent,heights:h42,continuation:p42live.nextElementSibling.textContent.trim().slice(0,120)};
const p43live=p42live.nextElementSibling,row43=[...p43live.querySelectorAll('tr')].find(e=>e.firstElementChild?.textContent.trim()==='Conservation of momentum in two dimensions');
const destEq42=[...p42live.querySelectorAll('.key-equations tbody')].at(-1);
if(!row43||!destEq42)throw Error('Key Equations continuation row missing');
const srcEq43=row43.parentElement, pre43=row43.nextElementSibling, contentRow=row43.textContent;
destEq42.append(row43);
const rectEq42=row43.getBoundingClientRect(), max42=base42.top+945;
const rowFit42=rectEq42.bottom<=max42&&row43.textContent===contentRow;
if(!rowFit42)srcEq43.insertBefore(row43,pre43);
data12.key42={fit:rowFit42,height:rectEq42.height*.75,rowBottom:(rectEq42.bottom-base42.top)*.75,last:destEq42.lastElementChild.textContent.trim().slice(0,100),next:p43live.textContent.trim().slice(0,130)};
const e33=ch.querySelector('.exercise[data-number="33"][id="m58319--fs-id1167131477651"]'),e34=ch.querySelector('.exercise[data-number="34"][id="m58319--fs-id1167131584779"]');
const img33=e33.querySelector('img'),img34=e34.querySelector('img'), sw33=img33.getBoundingClientRect().width, sw34=img34.getBoundingClientRect().width;
const locQ=e=>{const p=e.closest('.layout-page'),r=p.getBoundingClientRect();return{page:[...ch.children].indexOf(p)+1,boxes:[...e.getClientRects()].map(x=>({col:x.left>=r.right-1?'outside':x.left>r.left+r.width/2?'right':'left',x:(x.left-r.left)*.75,top:(x.top-r.top)*.75,bottom:(x.bottom-r.top)*.75,width:x.width*.75}))};};
const p33base=e33.closest('.layout-page'), qbase=p33base.getBoundingClientRect(), bandQ=e33.closest('.column-band');
const beforeQ=[locQ(e33),locQ(e34)];const oldQ34=e34.parentElement, page47old=e34.closest('.layout-page');
img33.style.width=sw33*.7+'px';img34.style.width=sw34*.8+'px';
e33.after(e34);
if(!oldQ34.textContent.trim()&&!oldQ34.childElementCount&&oldQ34.id===e33.parentElement.id)oldQ34.remove();
bandQ.style.height=Math.floor(qbase.top+945-bandQ.getBoundingClientRect().top)+'px';
const locAfter=[locQ(e33),locQ(e34)], spanOK=locAfter[0].boxes.at(-1).col==='right'&&locAfter[1].boxes[0].col==='right'&&locAfter[1].boxes[0].top>=locAfter[0].boxes.at(-1).bottom&&locAfter[1].boxes.length===1&&locAfter[1].boxes[0].bottom<=708.75;
if(!spanOK||!sectionFits(bandQ,qbase.top)||page47old.querySelector('.exercise')?.dataset.number!=='35')throw Error('Staged Q33-34 geometry or Q35 preservation failed');
data12.staged3334={beforeQ,locAfter,art:[img33.getBoundingClientRect().width*.75,img34.getBoundingClientRect().width*.75],anchors:[e33.id,e34.id,img33.parentElement.id,img34.parentElement.id],next:page47old.textContent.trim().slice(0,155)};
{const q37=ch.querySelector('#m58320--fs-id1167131410700'), q36=q37.previousElementSibling, q38=q37.nextElementSibling,q37Start=q37.querySelector('#m58320--fs-id1167131583925');
const media37=q37.querySelector('.media'), image37=media37.querySelector('img'), originalArt37=image37.getBoundingClientRect().width;
const bQ37=q37.closest('.column-band'), pq37=q37.closest('.layout-page'), rectpq=pq37.getBoundingClientRect();
const orig=document.createElement('template');orig.id='q37-original-opening';orig.content.append(q37Start.cloneNode(true));document.body.append(orig);
const tw37=document.createTreeWalker(q37Start,NodeFilter.SHOW_TEXT);let originalNode37;while(originalNode37=tw37.nextNode()){if(originalNode37.data.includes('The figure below'))break;}
if(!originalNode37)throw Error('Q37 original opening absent');
const idx37='fig-ch09-p37', a37=document.createElement('a');a37.href='#'+idx37;a37.textContent='Figure 9.P37';
originalNode37.data=originalNode37.data.replace(/^The figure below/,'');originalNode37.before(a37);
const fig37=document.createElement('figure');fig37.id=idx37;fig37.style.cssText='break-inside:avoid;margin:0 0 8pt;';
const cap37=document.createElement('figcaption');cap37.dataset.q37NewFigtext='true';cap37.style.textAlign='center';const strong37=document.createElement('strong');strong37.textContent='Figure 9.P37';cap37.append(strong37);
image37.style.width=originalArt37+'px';fig37.append(media37,cap37);q37.after(fig37);
bQ37.style.columnFill='auto';bQ37.style.height=Math.floor(rectpq.top+945-bQ37.getBoundingClientRect().top)+'px';
const p48stage=pq37.nextElementSibling, oldNotes=[...p48stage.querySelectorAll('.exercise')].slice(0,2), dest47=[...pq37.querySelectorAll('.exercise')].at(-1);
if(dest47.dataset.number!=='40'||oldNotes.map(e=>e.dataset.number).join(',')!=='41,42')throw Error('Q37-Q42 anchor mismatch');
const oldSource=oldNotes[0].parentElement;dest47.after(...oldNotes);
if(!oldSource.textContent.trim()&&!oldSource.childElementCount&&oldSource.id===dest47.parentElement.id)oldSource.remove();
const check37=[q37,fig37,q38,...oldNotes].map(e=>locQ(e));
if(!sectionFits(bQ37,rectpq.top)||check37[0].boxes[0].col!=='left'||check37[0].boxes.length!==1||check37.slice(1).some(e=>e.page!==47||e.boxes.length!==1||e.boxes[0].col!=='right')||
   p48stage.querySelector('.exercise')?.dataset.number!=='43'||!p48stage.textContent.trim().startsWith('9.4 Types of Collisions'))throw Error('Staged Q37–42 geometry/continuation failed');
data12.staged3742={items:check37,actualFirst:a37.textContent,link:a37.getAttribute('href'),caption:cap37.textContent,targets:[fig37.id,media37.id,q37.id,...oldNotes.map(n=>n.id)],p48:p48stage.textContent.trim().slice(0,170)};
}
{
const Q=n=>[...ch.querySelectorAll('.exercise')].find(e=>e.dataset.number===String(n)), x47=Q(47), x52=Q(52), x53=Q(53), x44=Q(44);
const pFit48=x47.closest('.layout-page'), pOrig49=x53.closest('.layout-page'), fitB=x47.closest('.column-band'), fitRect=pFit48.getBoundingClientRect();
const oldImage53=x53.querySelector('img'), art44=x44.querySelector('img'), originalW53=oldImage53.getBoundingClientRect().width, w44=art44.getBoundingClientRect().width;
const src53=x53.closest('.review-problems'), header53=[...src53.children].find(e=>e.matches('h3'));
if(!header53?.textContent.includes('9.5'))throw Error('Q53 heading missing');
const move53=src53.cloneNode(false);move53.append(header53,x53);x52.closest('.review-problems').after(move53);
art44.style.width=w44*.88+'px';oldImage53.style.width=originalW53+'px';
fitB.style.columnFill='auto';fitB.style.height=Math.floor(fitRect.top+945-fitB.getBoundingClientRect().top)+'px';
const left=[45,46,47].map(n=>locQ(Q(n))),right=[48,49,50,51,52,53].map(n=>locQ(Q(n))), h=locQ(header53),a=locQ(oldImage53);
if(!sectionFits(fitB,fitRect.top)||left.some(o=>o.page!==48||o.boxes.length!==1||o.boxes[0].col!=='left')||[...right,h,a].some(o=>o.page!==48||o.boxes.length!==1||o.boxes[0].col!=='right')||pOrig49.querySelector('.exercise')?.dataset.number!=='54')throw Error('Approved p48 placement failed');
data12.staged48={left,right,heading:h,art:a,art44:[w44*.75,art44.getBoundingClientRect().width*.75],art53:[originalW53*.75,oldImage53.getBoundingClientRect().width*.75],p49:pOrig49.textContent.trim().slice(0,165)};
}
{
const Q=n=>[...ch.querySelectorAll('.exercise')].find(e=>e.dataset.number===String(n)), q58=Q(58), q63=Q(63);
const page49=q58.closest('.layout-page'), page50=q63.closest('.layout-page'), body49=q58.closest('.column-band'), page49Y=page49.getBoundingClientRect().top;
const q59to62=[59,60,61,62].map(Q), oldSec=q59to62[0].parentElement;q58.after(...q59to62);
if(!oldSec.textContent.trim()&&!oldSec.childElementCount&&oldSec.id===q58.parentElement.id)oldSec.remove();
body49.style.columnFill='auto';body49.style.height=Math.floor(page49Y+945-body49.getBoundingClientRect().top)+'px';
const sec63=q63.closest('.review-problems'), h63=sec63.querySelector('h3'), wrap63=sec63.cloneNode(false), im63=q63.querySelector('img'), oldWidth63=im63.getBoundingClientRect().width;
wrap63.append(h63,q63);q58.closest('.review-problems').after(wrap63);im63.style.width=oldWidth63+'px';
const left49=[54,55,56,57].map(n=>locQ(Q(n))), right49=[58,59,60,61,62,63].map(n=>locQ(Q(n))), heading49=locQ(h63);
if(!sectionFits(body49,page49Y)||left49.some(e=>e.page!==49||e.boxes.length!==1||e.boxes[0].col!=='left')||[...right49,heading49].some(e=>e.page!==49||e.boxes.length!==1||e.boxes[0].col!=='right')||page50.querySelector('.exercise')?.dataset.number!=='64')throw Error('Approved Q54–63/Q64 arrangement failed');
data12.staged49={left49,right49,heading49,artBefore:oldWidth63*.75,artNow:im63.getBoundingClientRect().width*.75,remaining:708.75-right49.at(-1).boxes[0].bottom,p50:page50.textContent.trim().slice(0,165)};
}
{
const Q=n=>[...ch.querySelectorAll('.exercise')].find(e=>e.dataset.number===String(n)), q69=Q(69), q66=Q(66);
const page50=q69.closest('.layout-page'), page51=Q(70).closest('.layout-page'), body50=q69.closest('.column-band'), py50=page50.getBoundingClientRect().top;
const to50=[70,71,72,73,74].map(Q), prev50=to50[0].parentElement;q69.after(...to50);
if(!prev50.textContent.trim()&&!prev50.childElementCount&&prev50.id===q69.parentElement.id)prev50.remove();
body50.style.columnFill='auto';body50.style.height=Math.floor(py50+945-body50.getBoundingClientRect().top)+'px';
const lead66=q66.querySelector('#m58323--fs-id1167134886046'), q66a=lead66.querySelector('[data-math="4254"]'), br66=q66a.previousElementSibling;
if(!br66?.matches('br')||!lead66.textContent.includes('and:'))throw Error('Q66 exact old newline seam absent');
const save66=document.createElement('template');save66.id='q66-old-prompt';save66.content.append(lead66.cloneNode(true));document.body.append(save66);
const strip66=document.createRange();strip66.selectNodeContents(lead66);strip66.setStartBefore(br66);strip66.deleteContents();
const box66=document.createElement('div');box66.className='equation';box66.dataset.q66Display='true';box66.style.cssText='margin:5pt 0;break-inside:avoid;';
const body66=document.createElement('div');body66.className='equation-body';const math66=document.createElement('span');math66.className='math-source';math66.setAttribute('data-math','4254');
math66.append(document.querySelector('#q66-aligned-math').content.firstElementChild.cloneNode(true));body66.append(math66);box66.append(body66);lead66.after(box66);
const l50=[64,65,66,67,68].map(n=>locQ(Q(n))), r50=[69,70,71,72,73,74].map(n=>locQ(Q(n)));
if(!sectionFits(body50,py50)||l50.some(e=>e.page!==50||e.boxes.length!==1||e.boxes[0].col!=='left')||r50.some(e=>e.page!==50||e.boxes.length!==1||e.boxes[0].col!=='right')||page51.querySelector('.exercise')?.dataset.number!=='75')throw Error('Approved p50 arrangement/continuation failed');
data12.staged50={l50,r50,p51:page51.textContent.trim().slice(0,165),mathWidth:math66.querySelector('svg').getBoundingClientRect().width*.75,remaining:708.75-r50.at(-1).boxes[0].bottom};
}
{
const Q=n=>[...ch.querySelectorAll('.exercise')].find(e=>e.dataset.number===String(n)), q76=Q(76), q81=Q(81), q82=Q(82), q83=Q(83);
const p51=q81.closest('.layout-page'), p52=q82.closest('.layout-page'), b51=q81.closest('.column-band'), p51Y=p51.getBoundingClientRect().top;
const im76=q76.querySelector('img'), old76=im76.getBoundingClientRect().width;im76.style.width=old76*.94+'px';
b51.style.columnFill='auto';b51.style.height=Math.floor(p51Y+945-b51.getBoundingClientRect().top)+'px';
const origSec82=q82.parentElement;q81.after(q82);
if(!origSec82.textContent.trim()&&!origSec82.childElementCount&&origSec82.id===q81.parentElement.id)origSec82.remove();
const sec83=q83.parentElement, h83=sec83.querySelector('h2'), leftAfter=q81.closest('.review-problems'), shove=sec83.cloneNode(false);
const exPush=[83,84,85,86,87,88,89,90].map(Q);
if(!h83||exPush.some(e=>e.parentElement!==sec83))throw Error('Q83–90 source section mismatch');
shove.append(h83,...exPush);leftAfter.after(shove);
const left=[75,76,77,78,79,80,81].map(n=>locQ(Q(n))), right=[82,83,84,85,86,87,88,89,90].map(n=>locQ(Q(n))), hd=locQ(h83);
if(!sectionFits(b51,p51Y)||left.some(e=>e.page!==51||e.boxes.length!==1||e.boxes[0].col!=='left')||[...right,hd].some(e=>e.page!==51||e.boxes.length!==1||e.boxes[0].col!=='right'))throw Error('Approved p51 exercises failed physical fit '+JSON.stringify({left,right,hd}));
if(p52.querySelector('.exercise')?.dataset.number!=='91')throw Error('Unexpected p52 exercise opening');
data12.stage51={left,right,head:hd,art:[old76*.75,im76.getBoundingClientRect().width*.75],p52:p52.textContent.trim().slice(0,160),free:708.75-right.at(-1).boxes[0].bottom};
}
{
const Q=n=>[...ch.querySelectorAll('.exercise')].find(e=>e.dataset.number===String(n)), q91=Q(91), q98=Q(98), q99=Q(99);
const p52=q91.closest('.layout-page'), p53=q99.closest('.layout-page'), b52=q91.closest('.column-band'), y52=p52.getBoundingClientRect().top;
b52.style.columnFill='auto';b52.style.height=Math.floor(y52+945-b52.getBoundingClientRect().top)+'px';
const visual52=()=>{
 const frame=b52.getBoundingClientRect(), out=r=>r.width>1&&(r.right>frame.right+2||r.bottom>y52+945);
 const elementRects=[...b52.querySelectorAll('.exercise,.para,img,mjx-container > svg,.exercise-number')].filter(e=>!e.closest('mjx-assistive-mml')).flatMap(e=>[...e.getClientRects()]);
 if(elementRects.some(out))return false;
 const w=document.createTreeWalker(b52,NodeFilter.SHOW_TEXT);let n;
 while(n=w.nextNode()){if(!n.data.trim()||n.parentElement.closest('mjx-assistive-mml,math,svg'))continue;const r=document.createRange();r.selectNodeContents(n);if([...r.getClientRects()].some(out))return false;}
 return true;
};
const moved52=[], source52=q99.parentElement;let last52=q98, exception52;
for(let n=99;n<=109;n++){
 const e=Q(n), src=e.parentElement, after=e.nextSibling, im=e.querySelector('img'), iw=im?.getBoundingClientRect().width, oldIm=im?.getAttribute('style');
 last52.after(e);if(iw)im.style.width=iw+'px';
 const z=locQ(e), fits=visual52()&&z.page===52&&z.boxes.length===1&&z.boxes[0].col==='right';
 if(!fits){src.insertBefore(e,after);if(iw){if(oldIm===null)im.removeAttribute('style');else im.setAttribute('style',oldIm);}exception52={n,z};break;}
 moved52.push([n,z]);last52=e;
}
if(!source52.textContent.trim()&&!source52.childElementCount&&source52.id===q98.parentElement.id)source52.remove();
const left52=[91,92,93,94,95,96,97,98].map(n=>[n,locQ(Q(n))]);
if(left52.some(([,e])=>e.page!==52||e.boxes.length!==1||e.boxes[0].col!=='left'))throw Error('p52 approved left layout failed');
if(!moved52.length)throw Error('no intended p52 right-column exercise fit');
const next53=p53.querySelector('.exercise');
data12.stage52={left52,moved52,exception52,opener:next53?.dataset.number,p53:p53.textContent.trim().slice(0,175),free:708.75-moved52.at(-1)[1].boxes[0].bottom};
}
{
const Q=n=>[...ch.querySelectorAll('.exercise')].find(e=>e.dataset.number===String(n)), q113=Q(113), q114=Q(114), q115=Q(115);
const p53=q113.closest('.layout-page'), p54=q114.closest('.layout-page'), col53=q113.closest('.column-band'), y53=p53.getBoundingClientRect().top, mod53=q113.closest('.review-additional-problems');
const challenge=q114.parentElement, h=challenge.querySelector('h2'), moveCh=challenge.cloneNode(false);
if(!h?.textContent.includes('Challenge Problems')||q115.parentElement!==challenge)throw Error('Unexpected Challenge Problem anchors');
moveCh.style.breakBefore='column';moveCh.append(h,q114,q115);mod53.after(moveCh);
col53.style.columnFill='auto';col53.style.height=Math.floor(y53+945-col53.getBoundingClientRect().top)+'px';
const left=[110,111,112,113].map(n=>locQ(Q(n))), right=[h,q114,q115].map(locQ);
if(!sectionFits(col53,y53)||left.some(e=>e.page!==53||e.boxes.length!==1||e.boxes[0].col!=='left')||right.some(e=>e.page!==53||e.boxes.length!==1||e.boxes[0].col!=='right'))throw Error('Challenge p53 placement failed '+JSON.stringify({left,right}));
data12.stage53={left,right,opener:p54.querySelector('.exercise')?.dataset.number,p54:p54.textContent.trim().slice(0,190),leftFree:708.75-left.at(-1).boxes[0].bottom,rightFree:708.75-right.at(-1).boxes[0].bottom};
}
{
const q116=ch.querySelector('.exercise[data-number="116"]'), p54=q116.closest('.layout-page'), y=p54.getBoundingClientRect().top;
const ex=[...p54.querySelectorAll('.exercise')], band54=q116.closest('.column-band');
band54.style.columnFill='auto';band54.style.height=Math.floor(y+945-band54.getBoundingClientRect().top)+'px';
const q117=ex[1], art117=q117.querySelector('img'), origA117=art117?.getBoundingClientRect().width;
const good54=g=>g.every(x=>x.page===54&&x.boxes.length===1&&x.boxes[0].col==='left')&&g.at(-1).boxes[0].bottom<=708.75;
let geometry=ex.map(locQ), scale117=100;
if(!good54(geometry)&&origA117){for(let ratio=99;ratio>=84;ratio--){art117.style.width=origA117*ratio/100+'px';geometry=ex.map(locQ);if(good54(geometry)){scale117=ratio;break;}}}
if(ex.map(x=>x.dataset.number).join(',')!=='116,117,118'||!good54(geometry)||p54.nextElementSibling)throw Error('Final Q116–118 arrangement invalid '+JSON.stringify({geometry,children:band54.children.length,next:p54.nextElementSibling?.className}));
const linksOnLast=[...p54.querySelectorAll('a[href]')].map(a=>[a.textContent.trim(),a.getAttribute('href')]);
data12.stage54={scale117,questions:ex.map((e,i)=>[e.dataset.number,e.id,geometry[i]]),img:[...p54.querySelectorAll('img')].map(e=>[e.getAttribute('alt'),e.getBoundingClientRect().width*.75]),linksOnLast,endMatter:!!p54.querySelector('.chapter-end-links')};
}
const figureAudit=[...ch.querySelectorAll('figure[id]')].map(f=>{const p=f.closest('.layout-page'),b=p.getBoundingClientRect(),fbox=f.getBoundingClientRect(),i=f.querySelector('img')?.getBoundingClientRect();return {id:f.id,name:f.querySelector('figcaption strong')?.textContent.trim(),page:[...ch.children].indexOf(p)+1,width:i?.width*.75,y:(fbox.top-b.top)*.75,col:fbox.left>=b.left+b.width/2?'right':'left',protected:!!f.closest('.example,.note,.exercise')};});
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
   const after=textSnapshot();if(before!==after)throw Error('Reading-order text changed at '+[...before].findIndex((v,i)=>v!==after[i]));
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
   return {sequential21,data12,ex95,p9float,report8,trial7,detail99,details5,p4audit,winning,solutionFlow,opening,leftFirst,finalExerciseTrial,figureAudit,cornerProof,proseFlow,shortCheckAudit,exerciseAudit,emptyPaint,pageHeights,sectionStarts:[...ch.querySelectorAll('[data-section-page-start].full-band')].map(e=>[e.dataset.sectionPageStart,[...ch.children].indexOf(e.closest('.layout-page'))+1,e===e.closest('.layout-page').firstElementChild]),repeatedHeaders:ch.querySelectorAll('[data-print-repeat],[data-chapter-contents]').length,textAndOrderIdentical:true,originalIds:originalIds.length,spill,images:ch.querySelectorAll('img').length,math:originalNodes('.math-source').length,rendered:originalNodes('mjx-container').length,errorMath:ch.querySelectorAll('[data-mml-node="merror"]').length,exercises:[...ch.querySelectorAll('.exercise')].map(e=>[e.id,e.dataset.number]),ref,spans,equations};
 },{...info,fitPlates:true,repeatHeaders:true});
 targets.push("fig-ch09-p37");report.q66rows=q66rows;report.speed4020=speed4020;report.saltVectors=saltVectors;report.revisedPCM=revisedPCM;report.alt4182=alt4182;report.bracketSeams=bracketSeams;report.flattened3865=flattened3865;
 if(errors.length||report.errorMath||report.images!==info.images.length||report.math!==report.rendered||report.exercises.filter(e=>e[0]).length!==info.exercises.length)throw Error(JSON.stringify({errors,images:report.images,math:report.math,rendered:report.rendered,errorMath:report.errorMath,ex:report.exercises.length}));
 const pdfOptions={format:'Letter',preferCSSPageSize:true,printBackground:true,tagged:true,outline:true,displayHeaderFooter:true,headerTemplate:'<div></div>',footerTemplate:'<div style="font-family:Arial;font-size:8px;color:#555;width:100%;text-align:center;">University Physics Volume 1 · Chapter '+n+' · <span class="pageNumber"></span></div>'};
 const edits=await require('./outside.cjs')(page,341);fs.writeFileSync(path.join(process.env.COA_LEGACY_OUTPUT,'outside.json'),JSON.stringify(edits));await page.pdf({...pdfOptions,path:file});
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































































