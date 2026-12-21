const fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const {chromium}=require('playwright');
const n=Number(process.argv[2]),pass=process.argv[3]||'pass1';
const group='volume-two-column-chapter6-final-candidate-14';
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
 res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream'); if(path.basename(f)==='chapter-reopened.html'){
   const source=fs.readFileSync(f,'utf8'), start=source.indexOf('What Force Acts on a Model Helicopter'), end=source.indexOf('Baggage Tractor',start);
   const win=source.slice(start,end);let hits=0;
   let fixed=win.replace(/<math\b[^>]*><mtable[^>]*columnspacing="0em"[^>]*><mtr><mtd><mrow><mover accent="true"><mi>a<\/mi>[\s\S]*?<\/math>/g,formula=>{
     if(!formula.includes('<mo>=</mo><mfrac>'))return formula;
     const hat=k=>'<mover accent="true"><mi>'+k+'</mi><mo>^</mo></mover>';
     const unit='<mspace width="0.1667em"></mspace><mtext>m/s</mtext>';
     const diff='<mrow><mrow><mo>[</mo><mrow><mo>(</mo><mrow><mn>6.00</mn>'+hat('i')+'<mo>+</mo><mn>12.00</mn>'+hat('j')+'</mrow><mo>)</mo><mo>&#x2212;</mo><mn>5.00</mn>'+hat('j')+'</mrow><mo>]</mo></mrow>'+unit+'</mrow>';
     const accel='<mrow><mo>(</mo><mrow><mn>3.00</mn>'+hat('i')+'<mo>+</mo><mn>3.50</mn>'+hat('j')+'</mrow><mo>)</mo></mrow><mspace width="0.1667em"></mspace><mtext>m/</mtext><msup><mtext>s</mtext><mn>2</mn></msup>';
     let fractions=0, lastRows=0;
     const withUnits=formula.replace(/(<mfrac>)<mrow><mo stretchy="false">\(<\/mo><mn>6\.00<\/mn>[\s\S]*?(<mrow><mn>2\.00<\/mn><mspace width="0\.2em"><\/mspace><mtext>s<\/mtext><\/mrow><\/mfrac>)/g,(_,lead,tail)=>{fractions++;return lead+diff+tail;})
       .replace(/(<mo>=<\/mo>)<mn>3\.00<\/mn>[\s\S]*?<msup><mrow><mtext>m\/s<\/mtext><\/mrow><mn>2<\/mn><\/msup>/g,(_,eq)=>{lastRows++;return eq+accel;});
     if(fractions!==1||lastRows!==1)throw Error('Expected one numeric acceleration numerator and result row');
     hits++;return withUnits.replace('columnspacing="0em"','columnspacing="0.2778em"');
   });
   if(hits!==1)throw Error('Expected one Ex6.7 acceleration alignment');
   const velocityMath='<math xmlns="http://www.w3.org/1998/Math/MathML"><mrow><mi>&#x0394;</mi><mover accent="true"><mi>v</mi><mo stretchy="false">&#x2192;</mo></mover><mo>=</mo><mrow><mo>[</mo><mrow><mo>(</mo><mrow><mn>6.00</mn><mover accent="true"><mi>i</mi><mo>^</mo></mover><mo>+</mo><mn>12.00</mn><mover accent="true"><mi>j</mi><mo>^</mo></mover></mrow><mo>)</mo><mo>&#x2212;</mo><mn>5.00</mn><mover accent="true"><mi>j</mi><mo>^</mo></mover></mrow><mo>]</mo></mrow><mspace width="0.1667em"></mspace><mtext>m/s</mtext><mo>.</mo></mrow></math>';
   let dv=0;fixed=fixed.replace(/(<span class="math-source" data-math="2721" data-body-math="true">)<math\b[\s\S]*?<\/math>(<\/span>)/g,(_,start,end)=>{dv++;return start+velocityMath+end;});
   if(dv!==1)throw Error('Expected exact Ex6.7 Strategy delta-v token');
   const point=k=>'<mover accent="true"><mi>'+k+'</mi><mo stretchy="false">&#x2192;</mo></mover>';
   const basis=k=>'<mover accent="true"><mi>'+k+'</mi><mo>^</mo></mover>';
   const two=(x,y)=>'<mrow><mo>(</mo><mrow><mn>'+x+'</mn>'+basis('i')+'<mo>+</mo><mn>'+y+'</mn>'+basis('j')+'</mrow><mo>)</mo></mrow>';
   const unitGap='<mspace width="0.1667em"></mspace>';
   const perS2='<mtext>m/</mtext><msup><mtext>s</mtext><mn>2</mn></msup>';
   const row=(lhs,rhs)=>'<mtr><mtd><mrow>'+lhs+'</mrow></mtd><mtd><mrow><mo lspace="0em" rspace="0.2778em">=</mo>'+rhs+'</mrow></mtd></mtr>';
   const fMath='<math xmlns="http://www.w3.org/1998/Math/MathML"><mtable columnalign="right left" columnspacing="0.2778em" rowspacing=".22em">'+
      row('<mo>&#x2211;</mo>'+point('F'),'<mi>m</mi>'+point('a'))+
      row('','<mrow><mo>(</mo><mn>1.50</mn>'+unitGap+'<mtext>kg</mtext><mo>)</mo></mrow><mrow><mo>(</mo>'+two('3.00','3.50')+unitGap+perS2+'<mo>)</mo></mrow>')+
      row('',two('4.50','5.25')+unitGap+'<mtext>N</mtext><mo>.</mo>')+'</mtable></math>';
   let fEdits=0;fixed=fixed.replace(/(<span class="math-source" data-math="2723" data-body-math="true">)<math\b[\s\S]*?<\/math>(<\/span>)/g,(_,open,close)=>{fEdits++;return open+fMath+close;});
   if(fEdits!==1)throw Error('Expected exact Ex6.7 net-force token');
   let combined=source.slice(0,start)+fixed+source.slice(end);
   for(const token of ['2940','2945']){
      const re=new RegExp('(<span class="math-source" data-math="'+token+'" data-body-math="true">)(<math\\b[\\s\\S]*?<\\/math>)(<\\/span>)','g');
      let seen=0;
      combined=combined.replace(re,(_,op,math,cl)=>{
        let count=0;
        math=math.replace('columnalign="left"','columnalign="right left" columnspacing="0.2778em"')
        .replace(/<mtr><mtd><mrow>(<msub><mi>v<\/mi><mtext>T<\/mtext><\/msub>)?<mo>=<\/mo>([\s\S]*?)<\/mrow><\/mtd><\/mtr>/g,(_,lhs,rhs)=>{
           count++;return '<mtr><mtd><mrow>'+(lhs||'')+'</mrow></mtd><mtd><mrow><mo lspace="0em" rspace="0.2778em">=</mo>'+rhs+'</mrow></mtd></mtr>';
        });
        if(count!==3)throw Error('Expected exactly three display rows for '+token);
        seen++;return op+math+cl;
      });
      if(seen!==1)throw Error('Expected exact equation source '+token);
   }
   res.end(combined);return;
 }
 fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.COA_CHROME});
 try{
 const page=await browser.newPage({viewport:{width:699,height:1000}});
 page.on('console',m=>console.log(m.text())); const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(origin+'/runs/'+run+'/chapter-reopened.html');await page.evaluate(()=>MathJax.startup.promise);await page.evaluate(()=>document.fonts.ready);
 await page.emulateMedia({media:'print'});
 await page.addStyleTag({content:fs.readFileSync(path.join(__dirname,"styles","layout.css"),'utf8').replaceAll('#chapter-14', '#chapter-'+n)+fs.readFileSync(path.join(path.join(__dirname,"pagination"),'layout.css'),'utf8')});
 await page.addScriptTag({path:path.join(path.join(__dirname,"pagination"),'paginate-chapter6-edge.js')});
 await page.evaluate(()=>{const h=document.querySelector('.chapter-review > h2');if(!h||h.id)throw Error('Unexpected review anchor');h.id='chapter-6-review';for(const title of document.querySelectorAll('.chapter > .module > h2')){const m=title.textContent.trim().match(/^6[.]([1-4])[ ]/);if(m&&!title.id)title.id='chapter-6-section-'+m[1];}});
 const targets=await page.evaluate(()=>[...document.querySelectorAll('main .chapter[id],main .chapter [id]')].map(e=>e.id));
 const report=await page.evaluate((sizes)=>{
   const ch=document.querySelector('.book-group.chapter');const ref=[],spans=[],equations=[];
   if(sizes.fitPlates)ch.dataset.fitPlates='true';
   if(sizes.repeatHeaders)ch.dataset.repeatHeaders='true';
   const originalNodes=selector=>[...ch.querySelectorAll(selector)].filter(e=>!e.closest('[data-print-repeat]'));
   const textSnapshot=()=>{
     const copy=ch.cloneNode(true);for(const node of copy.querySelectorAll('[data-print-repeat],[data-chapter-contents],figure[id$=_PianoHoist]'))node.remove();
     for(const node of copy.querySelectorAll('img[src*=Snowboard-Print-Column],img[src*=Sphere-FBD]'))node.closest('figure').remove();
     const sh=copy.querySelector('[data-skier-home]');if(sh)sh.replaceWith([...copy.querySelectorAll('figure')].find(f=>f.textContent.includes('The motion of the skier')).closest('.full-band'));for(const moved of copy.querySelectorAll('[data-back-across-figure]'))copy.querySelector('#'+CSS.escape(moved.dataset.backAcrossFigure)).closest('.full-band').after(moved);
     const mortar=copy.querySelector('[data-mortar-relocated]');if(mortar)copy.querySelector('#m58303--fs-id1165036778365').after(mortar); const rr612=copy.querySelector('[data-f612-resume]');if(rr612)rr612.before(copy.querySelector('[data-f612-backfill]'));const f613resume=copy.querySelector('[data-f613-resume]');if(f613resume)f613resume.after(copy.querySelector('[data-f613-backfill]'));const lm=copy.querySelector('[data-inertial-lady-home]');if(lm){copy.querySelector('#m58305--fs-id1165039399540').before(copy.querySelector('[data-inertial-lady-moved]'));lm.remove();}const m28=copy.querySelector('[data-inertial28]');if(m28)copy.querySelector('[data-fig623-float]').after(m28);for(const mark of copy.querySelectorAll('[data-inertial-figure-home]'))mark.replaceWith(copy.querySelector('#'+CSS.escape(mark.dataset.figId)));const tv=copy.querySelector('[data-terminal-logical]');if(tv)tv.replaceWith(copy.querySelector('[data-terminal-moved]'));for(const marker of copy.querySelectorAll('[data-calculus-figure-home]')){const moved=copy.querySelector('#'+CSS.escape(marker.dataset.calculusFigureHome));if(moved)marker.replaceWith(moved);else marker.remove();}const nH=copy.querySelector('[data-stack-note-home]');if(nH)nH.replaceWith(copy.querySelector('#m58304--fs-id1165038304452'));const aH=copy.querySelector('[data-stack-art-home]');if(aH)aH.replaceWith(copy.querySelector('figure[id$="_Blocks"]'));const th=copy.querySelector('[data-truckbed-home]');if(th)th.replaceWith(copy.querySelector('figure[id$="_Truckbed"]'));const hp=copy.querySelector('[data-hurricane-para-home]'); if(hp){const n=[...copy.querySelectorAll('.para')].find(e=>e.textContent.trim().startsWith('In the Northern Hemisphere, these inward winds'));if(n)hp.replaceWith(n);}const qh=copy.querySelector('[data-q30-home]');if(qh){qh.replaceWith(copy.querySelector('[data-q30-figure] .media'));copy.querySelector('[data-q30-figure]').remove();copy.querySelector('[data-q30-link]').replaceWith(document.createTextNode('here'));}for(const d of copy.querySelectorAll('[data-approved-original-tail]'))for(const t of d.childNodes)if(t.nodeType===3&&t.data.includes(d.dataset.approvedNewTail))t.data=t.data.replace(d.dataset.approvedNewTail,d.dataset.approvedOriginalTail);const q45h=copy.querySelector('[data-q45-home]');if(q45h){q45h.replaceWith(copy.querySelector('[data-q45-figure] .media'));copy.querySelector('[data-q45-figure]').remove();copy.querySelector('[data-q45-link]').remove();}const tq=copy.querySelector('[data-truck-original-math-text]');if(tq)tq.textContent=tq.dataset.truckOriginalMathText;copy.querySelector('[data-truck-inline-approved]')?.remove();const snh=copy.querySelector('[data-snow19-home]');if(snh){const sn=copy.querySelector('[data-snow19-moved]');if(sn)snh.replaceWith(sn);else snh.remove();}const a15h=copy.querySelector('[data-atomic15-home]');if(a15h)a15h.replaceWith(copy.querySelector('[data-atomic15-moved]'));const a16=copy.querySelector('[data-atomic16-moved]');if(a16)copy.querySelector('#m58304--fs-id1165038304452').after(a16);const styled616=copy.querySelector('[data-fig616-paint]');if(styled616){
       const [art15,art16,partB]=styled616.children;
       const flow=styled616.closest('.physical-flow');const partA=flow.firstElementChild.querySelector('#m58304--fs-id1165037180214').lastElementChild;
       partA.before(art15);partA.append(...partB.childNodes);copy.querySelector('#m58304--fs-id1165038304452').after(art16);styled616.remove();
     }
     const f66home=copy.querySelector("[data-f66-home]");if(f66home)f66home.replaceWith(copy.querySelector("figure[data-f66-top]"));
     const continued=copy.querySelector("[data-fig610-continuation]");if(continued){continued.after(copy.querySelector("#m58304--CNX_UPhysics_06_02_Friction"));} const resume611=copy.querySelector("[data-fig611-resume]");if(resume611)resume611.before(...copy.querySelectorAll("[data-fig611-backfill]")); const restore629=copy.querySelector("[data-fig629-restore]");if(restore629)restore629.before(copy.querySelector("[data-fig629-backfill]"));const cr=copy.querySelector('[data-centrifuge-resume]'),cl=copy.querySelector('[data-centrifuge-lead]');if(cr&&cl)cr.before(cl);const wh=copy.querySelector('[data-coriolis-wrap-home]'),wm=copy.querySelector('[data-coriolis-wrap-moved]');if(wh&&wm)wh.replaceWith(wm);for(const h of copy.querySelectorAll('[data-coriolis-back-home]')){const m=[...copy.querySelectorAll('[data-coriolis-back-moved]')].find(n=>n.dataset.coriolisBackMoved===h.dataset.coriolisBackHome);if(m)h.replaceWith(m);}return copy.textContent.replace(/\s+/g,'');
   };
   const lead=[...ch.querySelectorAll('#m58303 .para')].find(e=>e.textContent.trim().startsWith('As with most problems, we next need to identify')); const plate=lead?.previousElementSibling; if(!plate?.matches('figure')||!plate.textContent.includes('grand piano'))throw Error('Opening anchor: '+plate?.outerHTML.slice(0,180)); lead.after(plate); const graph=ch.querySelector('#m58304--CNX_UPhysics_06_02_FrictGraph'); const tableLead=graph?.nextElementSibling; if(!tableLead?.textContent.trim().startsWith('As you can see'))throw Error('Friction graph prologue missing'); graph.before(tableLead); const contacts=ch.querySelector('#m58304--CNX_UPhysics_06_02_Force'); const heat=contacts?.nextElementSibling; if(heat?.id!=='m58304--fs-id1165037157342')throw Error('Contact heat anchor missing'); const nextTopic=heat.querySelector('a[href$=Probe]');if(!nextTopic||nextTopic.textContent!=='Figure 6.16')throw Error('Probe boundary missing');const split=document.createRange();split.selectNodeContents(heat);split.setStartBefore(nextTopic);const rest=heat.cloneNode(false);rest.removeAttribute('id');rest.append(split.extractContents());heat.after(rest);contacts.before(heat); contacts.style.breakBefore='column'; const probe=ch.querySelector('#m58304--CNX_UPhysics_06_02_Probe');const activity=probe?.nextElementSibling; if(!activity?.classList.contains('note')||!activity.textContent.includes('PhET Friction simulation'))throw Error('Friction interactive not found');probe.before(activity); const sliding=ch.querySelector('#m58304--CNX_UPhysics_06_02_Blocks');const strategy=sliding?.nextElementSibling;if(strategy?.id!=='m58304--fs-id1165037883954')throw Error('Sliding strategy missing');sliding.before(strategy);sliding.style.breakBefore='column';activity.classList.add('keep-solution-start');activity.style.breakInside='avoid'; const truck=ch.querySelector('#m58304--CNX_UPhysics_06_02_Truckbed'); const intro=truck?.nextElementSibling; if(intro?.id!=='m58304--fs-id1165037150408')throw Error('Truck Strategy missing');  truck.before(intro); const tx=ch.querySelector('#m58304--fs-id1165037976059');const ty=ch.querySelector('.coordinate-y-lead');const ts=truck.nextElementSibling;
 if(!tx||!ty||!ts?.textContent.includes('Solution'))throw Error('Truck coordinate blocks missing');
 ts.style.breakAfter='avoid';tx.parentElement.style.breakInside='auto';tx.style.breakBefore='avoid';tx.style.breakAfter='auto';ty.style.breakAfter='avoid';ty.nextElementSibling.style.breakBefore='avoid';ty.nextElementSibling.after(truck);truck.style.breakBefore='column'; const snowArt=ch.querySelector('img[src*=Snowboard-Print-Column]').closest('figure');const snowStrategy=snowArt?.nextElementSibling;if(!snowStrategy?.querySelector('h4')?.textContent.includes('Strategy'))throw Error('Snow Strategy missing');const swift=document.createTreeWalker(snowStrategy,NodeFilter.SHOW_TEXT);let sn;while(sn=swift.nextNode()){if(sn.textContent.includes('In this frame, both'))break;}if(!sn)throw Error('Snow Strategy split missing');const sr=document.createRange();sr.selectNodeContents(snowStrategy);sr.setStart(sn,sn.textContent.indexOf('In this frame, both'));const snowTail=snowStrategy.cloneNode(false);snowTail.removeAttribute('id');snowTail.append(sr.extractContents());snowArt.after(snowTail);snowArt.before(snowStrategy);snowArt.style.breakBefore='column'; const centrifuge=ch.querySelector('#m58305--CNX_UPhysics_06_03_Centrifuge'); const inset=centrifuge?.previousElementSibling; if(inset?.id!=='m58305--fs-id1165038971058')throw Error('Centrifuge reference missing'); centrifuge.style.breakBefore='column'; const sled=ch.querySelector('img[src*=Bobsled]').closest('figure'); const tunnelLead=sled?.nextElementSibling; if(!tunnelLead?.textContent.includes('wind tunnel'))throw Error('wind tunnel prologue missing'); sled.before(tunnelLead); const coef=ch.querySelector('#m58306--fs-id1165035723394'); const sport=coef?.nextElementSibling; if(!sport?.textContent.trim().startsWith('Substantial research'))throw Error('Sports paragraph missing'); coef.before(sport);const suit=coef.nextElementSibling;if(!suit?.querySelector('img[src*=BodySuit]'))throw Error('Sports figure missing');coef.before(suit);suit.style.breakBefore='column'; const sphere=ch.querySelector('#m58306--CNX_UPhysics_06_04_Sphere');const intEnd=ch.querySelector('#m58306--fs-id1165036148549');if(!sphere||!intEnd||sphere.parentElement!==intEnd.parentElement)throw Error('Sphere equation anchor missing');intEnd.after(sphere);sphere.style.breakBefore='column'; const cor=ch.querySelector('img[src*=Coriolis-Print-Column]').closest('figure'); const earth=cor.nextElementSibling; if(earth?.id!=='m58305--fs-id1165039345939')throw Error('Earth paragraph missing'); const wx=document.createTreeWalker(earth,NodeFilter.SHOW_TEXT);let sent;while(sent=wx.nextNode()){if(sent.textContent.includes('As on the merry-go-round'))break;}if(!sent)throw Error('missing Earth split');const cut=sent.textContent.indexOf('As on the merry-go-round');const rg=document.createRange();rg.selectNodeContents(earth);rg.setStart(sent,cut);const earth2=earth.cloneNode(false);earth2.removeAttribute('id');earth2.append(rg.extractContents());const ww=document.createTreeWalker(earth2,NodeFilter.SHOW_TEXT);let ps;while(ps=ww.nextNode()){if(ps.textContent.includes('Because Earth'))break;}if(!ps)throw Error('Earth clause missing');const re=document.createRange();re.selectNodeContents(earth2);re.setStart(ps,ps.textContent.indexOf('Because Earth'));const earth3=earth2.cloneNode(false);earth3.append(re.extractContents());cor.before(earth,earth2);cor.after(earth3); const hurricane=ch.querySelector('#m58305--CNX_UPhysics_06_03_Hurricane');const hurricaneText=hurricane.previousElementSibling;const tw=document.createTreeWalker(hurricaneText,NodeFilter.SHOW_TEXT);let hw;while(hw=tw.nextNode()){if(hw.textContent.includes('In the Northern Hemisphere, these inward'))break;}if(!hw)throw Error('Hurricane split missing');const hr=document.createRange();hr.selectNodeContents(hurricaneText);hr.setStart(hw,hw.textContent.indexOf('In the Northern Hemisphere, these inward'));const tail=hurricaneText.cloneNode(false);tail.removeAttribute('id');tail.append(hr.extractContents());hurricane.after(tail);hurricane.style.breakBefore='column';hurricane.style.margin='3pt 0';tail.style.marginBottom='2pt'; const close=tail.nextElementSibling;if(!close?.textContent.trim().startsWith('The rotation of tropical cyclones'))throw Error('Hurricane conclusion missing');close.style.marginTop='2pt'; graph.dataset.fixedPlacement='true'; const bank=ch.querySelector('#m58305--CNX_UPhysics_06_03_BankAngle'); const lb=bank?.nextElementSibling,cr=lb?.nextElementSibling; if(!lb?.textContent.includes('ladybug')||!cr?.textContent.includes('carousel'))throw Error('Banking links missing'); bank.before(lb,cr); const tf=ch.querySelector('img[src*=StopLight-CoA-FBD-Column]').closest('figure'); const p=tf.nextElementSibling; if(p?.querySelector('h4')?.textContent.trim()!=='Strategy'||!p?.textContent.includes('The system of interest is the traffic light'))throw Error('Expected Strategy'); document.getElementById('m58303--fs-id1165036752141').after(tf); const tug=ch.querySelector('img[src*=Tugboats-CoA-FBD]').closest('figure'); const tg=tug.nextElementSibling; if(tg?.querySelector('h4')?.textContent.trim()==='Strategy' && tg.nextElementSibling?.matches('.equation'))tg.nextElementSibling.after(tug); const mf=ch.querySelector('img[src*=Mortar-CoA-FBD]').closest('figure'); const me=mf.closest('.example'); if(!me||me.parentElement!==mf.parentElement.parentElement) { if(!me||mf.parentElement!==me)throw Error('Expected Morton example anchor'); } const ms=mf.nextElementSibling; if(ms?.querySelector('h4')?.textContent.trim()!=='Strategy')throw Error('No Mortar Strategy'); ms.after(mf); const gf=ch.querySelector('#m58306--CNX_UPhysics_06_04_Geese');const gd=gf?.nextElementSibling;
 if(!gd?.matches('.note'))throw Error('Interactive anchor');gf.before(gd);

if([...ch.querySelectorAll('[data-review-preview]')].filter(e=>e.complete&&e.naturalWidth>0).length!==3)throw Error('Missing preview');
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
     // Preserve dense plates at their accepted print scale; make near-column plates fit.
     if(width>available && width<=available*1.10)im.style.width=available+'pt';
     if(height>510)im.style.width=(width*510/height)+'pt';
     const compact={ 'm58304--fs-id1165037047754':236,'m58305--fs-id1165039384035':203, 'm58303--fs-id1165037063537':223,'m58304--fs-id1165038017726':223, 'm58303--fs-id1165037262483':223,'m58303--fs-id1165036834098':223, 'm58306--fs-id1165039251933':248, 'm58304--fs-id1165037088838':235,'m58305--fs-id1165035742430':251,'m58305--fs-id1165035708348':221,'m58305--fs-id1165038998581':195, 'm58304--fs-id1165038024613':236,'m58304--fs-id1165038398408':249,'m58304--fs-id1165038012033':236,'m58305--fs-id1165035614003':237,'m58305--fs-id1165039311416':238,'m58305--fs-id1165039400156':211,'m58306--fs-id1165035758180':247, 'm58304--fs-id1165036754917':248,'m58306--fs-id1165035993058':250,'m58306--fs-id1165035683609':244,'m58306--fs-id1165039323727':249,'m58305--fs-id1165039286742':223,'m58305--fs-id1165039121255':184,'m58303--fs-id1165036963759':223,'m58306--fs-id1165035723285':223,'m58306--fs-id1165039112562':223,'m58306--fs-id1165039485639':223 }; if(compact[anchor])im.style.width=compact[anchor]+'pt'; if(ex && !fig && parseFloat(im.style.width)>223)im.style.width='223pt'; if(parseFloat(im.style.width)>available+8){
       (ex||fig||media).classList.add('wide');spans.push(anchor);
       if(ex&&!fig&&width<=350&&media.parentElement.matches('.problem')&&media.parentElement.children.length===2){
         media.parentElement.classList.add('illustrated-problem');
         media.parentElement.style.setProperty('--art-width',im.style.width);
       }
     }
   }
   for(const wrap of ch.querySelectorAll('.table-wrap')){
     if (wrap.id==='m58306--fs-id1165035723394'){const t=wrap.querySelector('table');if(!t?.querySelector('caption')?.textContent.includes('Table 6.2'))throw Error('Wrong table');wrap.classList.remove('wide');t.style.width='100%';t.querySelector('thead th:last-child').style.width='24%';continue;} if(wrap.querySelector('tr')?.children.length>=2||wrap.closest('.chapter-review'))wrap.classList.add('wide');
   }
   // Use the wide measure before considering any math scaling.
   for(const mj of ch.querySelectorAll('mjx-container')){
     if(mj.closest('table,.wide'))continue;
     const natural=mj.querySelector('svg').getBoundingClientRect().width;
     const limit=(mj.closest('.exercise')?285:mj.closest('.example,.note')?295:321)-(mj.closest('.equation')?.querySelector('.equation-number')?47:0)-(mj.closest('li')?28:0);
     if(natural<=limit)continue;
     const owner=mj.closest('.equation,.para,li,.definition');
     if(!owner)continue;
     (owner.closest('.exercise')||owner).classList.add('wide');
     equations.push({key:mj.closest('.math-source').dataset.math,width:natural});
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
      const mod=ch.querySelector('#m58303');
   const fig=(suffix)=>mod.querySelector('figure[id$="_'+suffix+'"]');
   const group=(els,classes)=>{const wrap=document.createElement('div');wrap.className=classes;els[0].before(wrap);wrap.append(...els);return wrap;};
   const size=(f,width,side=false)=>{
     const img=f.querySelector('img'), cap=f.querySelector('figcaption');
     img.style.width=width+'pt'; f.style.breakInside='avoid'; cap.style.textAlign='left';
     if(side){f.classList.add('side-caption'); f.style.setProperty('--art-width',width+'pt'); f.style.alignItems='start';cap.style.cssText='text-align:left;margin:0;align-self:start;max-width:none;';}
   };
   const scale=fig('Scale'), ex=scale.closest('.example');
   size(scale,362,true);scale.dataset.fixedPlacement='true';
   const opening=[...ex.children].slice(0,3);
   if(opening[2]!==scale)throw Error('Wrong scale grouping');
   for(const el of opening)el.classList.remove('wide');
   group(opening,'wide');
   const mortar=fig('Mortar'), mx=mortar.closest('.example');
   size(mortar,210);mortar.classList.remove('wide');
   const openingM=[...mx.children].slice(0,2);
   if(!mx.matches('.example'))throw Error('Wrong mortar grouping');
   openingM.forEach(el=>el.classList.remove('wide'));
   const openM=group(openingM,'keep-solution-start');openM.style.cssText='display:inline-block;width:100%;vertical-align:top;break-inside:avoid;'; foreach_unused: for(const f of [fig('Table'),fig('Baggage')]){size(f,229);f.classList.remove('wide','side-caption');const prev=f.previousElementSibling;if(prev?.matches('h3,h4'))prev.classList.remove('wide');}
   const traffic=mod.querySelector('img[src*="StopLight-CoA-FBD-Column"]').closest('figure');size(traffic,238);traffic.classList.remove('wide','side-caption');traffic.previousElementSibling?.classList.remove('wide'); const tf66=fig('Table');size(tf66,320,true);tf66.classList.add('wide');tf66.dataset.fixedPlacement='true'; const at=fig('Atwood');size(at,238);at.classList.remove('wide','side-caption');const paired=[], punctuation=[];
   for(const eq of mod.querySelectorAll('.equation')){
     if(eq.closest('.wide,.keep-solution-start'))continue;
     const lead=eq.previousElementSibling;
     if(!lead?.matches('.para')||lead.classList.contains('wide')||lead.querySelector('figure,.equation,ul,ol,h1,h2,h3,h4'))continue;
     const words=lead.textContent.trim().replace(/\s+/g,' ');
     if(words.length<5||words.length>230||!/(?:[:,]|\b(?:is|are|gives|becomes|have|obtain|following|yields))$/i.test(words))continue;
     const box=group([lead,eq],'keep-solution-start');
     box.style.cssText='break-inside:avoid;display:inline-block;width:100%;vertical-align:top;';
     paired.push([eq.id,words]);
   }
   for(const eq of mod.querySelectorAll('.math-source')){
     const n=eq.nextSibling,ending=n?.nodeType===3?n.textContent.match(/^([.,;:!?]+)/):null;
     if(!ending)continue;n.textContent=n.textContent.slice(ending[0].length);
     const p=document.createElement('span');p.textContent=ending[0];eq.append(p);eq.style.whiteSpace='nowrap'; punctuation.push(eq.dataset.math);
   }
   const review=ch.querySelector('.chapter-review > h2'); if(review?.textContent.trim()!=='Chapter Review')throw Error('No chapter review'); review.classList.add('wide');review.dataset.sectionPageStart='review'; const links=ch.querySelector('.chapter-end-links');links.classList.add('wide');links.style.overflowWrap='anywhere'; const sectionHeads=[...ch.querySelectorAll('h2')].filter(h=>/^\d+\.\d+\s/.test(h.textContent.trim()));
   for(const h of sectionHeads){h.classList.add('wide');h.dataset.sectionModuleId=h.closest('.module')?.id||'';h.dataset.sectionPageStart=h.textContent.trim().split(/\s+/)[0];}
   for(const title of ch.querySelectorAll('#m58304 .note > h4')){if(!/^Magnitude of (Static|Kinetic) Friction$/.test(title.textContent.trim()))continue;const pair=[title,title.nextElementSibling,title.nextElementSibling?.nextElementSibling]; if(!pair[2]?.matches('.equation'))throw Error('Friction note grammar');const k=group(pair,'keep-solution-start'); k.style.cssText='display:inline-block;break-inside:avoid;width:100%;vertical-align:top;';} for(const q of ch.querySelectorAll('.module:not(#m58303) .para')){const title=q.querySelector(':scope > h4');if(title && q.textContent.trim()===title.textContent.trim() && q.nextElementSibling?.matches('.para,.equation,ol,ul')){q.dataset.keepHeading='true';q.style.breakAfter='avoid';}} const snow=ch.querySelector('#m58304--fs-id1165037018097'); const snEq=snow?.nextElementSibling; if(snEq?.id!=='m58304--fs-id1165037077572')throw Error('Snow solution display missing');const snow2=snEq.nextElementSibling,snEq2=snow2?.nextElementSibling;if(snow2?.textContent.trim().startsWith('From the second equation')&&snEq2?.matches('.equation')){const k2=group([snow2,snEq2],'keep-solution-start');k2.style.cssText='display:inline-block;break-inside:avoid;width:100%;vertical-align:top;';}const ks=group([snow,snEq],'keep-solution-start');ks.style.cssText='display:inline-block;break-inside:avoid;width:100%;vertical-align:top;';const keys=ch.querySelector('#m58306--fs-id1165035743931'); if(keys?.querySelector(':scope > h2')?.textContent!=='Key Equations')throw Error('Key Equations heading missing');keys.classList.add('wide'); for(const term of ch.querySelectorAll('.chapter-review .definition'))term.style.breakInside='avoid'; const term=ch.querySelector('#m58306--fs-id1165039253705'), termHeading=term?.querySelector(':scope > h4'), termLead=ch.querySelector('#m58306--fs-id1165039119204');
 if(!termHeading||!termLead)throw Error('Terminal velocity anchors');
 const t0=termLead.firstChild, end='(ignoring the small buoyant force).', ta0=t0.textContent.indexOf(end);
 if(ta0<0)throw Error('Terminal velocity sentence boundary');
 const headText=t0.splitText(ta0+end.length), rem=termLead.cloneNode(false);
 rem.removeAttribute('id');
 const z=document.createRange();z.selectNodeContents(termLead);z.setStartBefore(headText);rem.append(z.extractContents());termLead.after(rem);
 const terminalIntro=group([termHeading,termLead],'keep-solution-start');
 terminalIntro.style.cssText='display:inline-block;break-inside:avoid;width:100%;vertical-align:top;';
 for(const pair of [['9111305','9421474'],['5706192','9345579'],['9317309','9269273'],['9048514','5866534']]){
   const first=ch.querySelector('#m58306--fs-id116503'+pair[0]),next=ch.querySelector('#m58306--fs-id116503'+pair[1]);
   if(!first||first.nextElementSibling!==next)throw Error('Terminal equation lead pair');
   const built=group([first,next],'keep-solution-start');built.style.cssText='display:inline-block;break-inside:avoid;width:100%;vertical-align:top;';
 }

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
     const block=document.createElement('div');block.className='full-band'; if(stop.dataset.sectionPageStart)block.dataset.sectionPageStart=stop.dataset.sectionPageStart;
     // Retain the original containing example/note/section as shallow wrappers.
     let item=stop.cloneNode(true);
     for(let parent=stop.parentElement;parent!==ch;parent=parent.parentElement){
       const wrap=parent.cloneNode(false);wrap.append(item);item=wrap;
     }
     block.append(item);bands.push(block);
   }
   prose(null);
   ch.replaceChildren(...bands); const emptyParts=[]; for(const e of ch.querySelectorAll('.example[id]')) { if((e.id.startsWith('m58303')&&e.id!=='m58303--fs-id1165038187326')||e.textContent.trim()||e.querySelector('img,mjx-container,table'))continue; const elsewhere=[...ch.querySelectorAll('.example[id]')].some(f=>f!==e&&f.id===e.id&&f.textContent.trim()); if(elsewhere||!e.id){emptyParts.push(e.id);e.remove();} }
   for(const ex of ch.querySelectorAll('.exercise')){
     const marker=ex.querySelector(':scope > .exercise-number'),first=ex.querySelector('.problem > .para');
     if(marker?.textContent.trim()&&first){first.prepend(marker);marker.classList.add('in-text-number');}
   }
  const flowSource=[...ch.children].find(x=>x.querySelector('.coordinate-y-lead'))?.cloneNode(true);
 const exerciseTailSource=[...ch.children].find(b=>b.querySelector('#m58303--fs-id1165037268006')).cloneNode(true);
 paginateChapter(ch);
 const oldPages=[...ch.children], frictionStart=oldPages.findIndex(p=>p.querySelector('.equation[id]')?.id==='m58304--fs-id1165037231750'), first=oldPages[frictionStart]?.querySelector('.equation[id]');
 if(first?.id==='m58304--fs-id1165037231750'){
 const resolve=(id)=>[...flowSource.querySelectorAll('[id]')].find(x=>x.id===id);
 const firstBody=resolve(first.id), art22=resolve('m58304--CNX_UPhysics_06_02_Truckbed'), ex14=resolve('m58304--fs-id1165037266188'), art23=flowSource.querySelector('img[src*=Snowboard-Print-Column]').closest('figure');
 if(!firstBody||!art22||!ex14||!art23)throw Error('Flow chapter slice anchors');
 const seg=(from,to)=>{
   const r=document.createRange();r.selectNodeContents(flowSource);r.setStartBefore(from);if(to)r.setEndBefore(to);
   let frag=r.cloneContents();
   for(let p=r.commonAncestorContainer;p!==flowSource;p=p.parentElement){const u=p.cloneNode(false);u.append(frag);frag=u;}
   const col=document.createElement('div');col.className='physical-flow-col';col.style.cssText='min-width:0;';col.append(frag);return col;
 };
 const makePage=(a,b,c)=>{
   const p=document.createElement('div');p.className='layout-page';const band=document.createElement('div');band.className='full-band physical-flow';band.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:21pt;align-items:start';band.append(seg(a,b),seg(b,c));p.append(band);return p;
 };
  const sig13=resolve('m58304--fs-id1165037004007');
 const snowFirst=resolve('m58304--fs-id1165037077572').closest('.keep-solution-start');
 if(!sig13||!snowFirst)throw Error('Flow stop anchors');
 snowFirst.after(art23);
 const p22=makePage(firstBody,art22,sig13), p23=makePage(sig13,art23,null);
 const s3=oldPages.findIndex(x=>x.querySelector('[data-section-page-start="6.3"]'));
 if(s3<frictionStart+2)throw Error('Flow section anchor missing');
 for(const old of oldPages.slice(frictionStart,s3))old.remove();
 oldPages[s3].before(p22,p23);
 const truckImg=p22.querySelector('img[src*=Truckbed]');
 const truckWidth=parseFloat(truckImg.style.width)||214;
 const right22=p22.querySelector('.physical-flow-col:last-child');
 for(const f of [1,.98,.96,.94]){truckImg.style.width=truckWidth*f+'pt';if(right22.getBoundingClientRect().height<=710*4/3)break;}
 if(right22.getBoundingClientRect().height>710*4/3){
  for(const q of right22.querySelectorAll('.equation')){const css=getComputedStyle(q);q.style.marginTop=Math.max(0,parseFloat(css.marginTop)-4)+'px';q.style.marginBottom=Math.max(0,parseFloat(css.marginBottom)-4)+'px';}
 }
 const newArt=p23.querySelector('img[src*=Snowboard-Print-Column]');
 const right=p23.querySelector('.physical-flow-col:last-child');
 for(const factor of [1,.97,.94,.92]){newArt.style.width=(parseFloat(art23.querySelector('img').style.width)||212)*factor+'pt';if(right.getBoundingClientRect().height<=710*4/3)break;}
 for(const p of [p22,p23])console.log('column heights',p.querySelector('.physical-flow-col:first-child').getBoundingClientRect().height*.75,p.querySelector('.physical-flow-col:last-child').getBoundingClientRect().height*.75);

 }else console.log('The Friction layout changed; preserving its newly paginated text and figures');
const localPage=(left,right)=>{
    const p=document.createElement('div');p.className='layout-page';
    const t=document.createElement('div');t.className='full-band physical-flow';t.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:21pt;align-items:start';
    for(const nodes of [left,right]){const c=document.createElement('div');c.className='physical-flow-col';c.style.minWidth='0';c.append(...nodes);t.append(c);}p.append(t);return p;
 };
 const fitsLocal=p=>[...p.querySelectorAll('.physical-flow-col')].every(x=> x.getBoundingClientRect().height <= 710 * 4/3+1);
 const truckTerminal=ch.querySelector('#m58306--CNX_UPhysics_06_04_Sphere'), motorLead=ch.querySelector('#m58306--fs-id1165036087933');
 const motorOld=motorLead.closest('.layout-page'), motorOldBand=truckTerminal.closest('.column-band'), motorEx=motorLead.closest('.example');
 const motorSol=ch.querySelector('#m58306--fs-id1165036162614'),motorNext=motorSol.closest('.layout-page'),motorNextBand=motorSol.closest('.column-band');
 const motorCut=ch.querySelector('#m58306--fs-id1165039331888');
 if(motorOld!==truckTerminal.closest('.layout-page')||motorOld.children.length!==1||motorNext!==motorOld.nextElementSibling||!motorCut)throw Error('Motor trial anchors');
 const copyPart=(band,from,to)=>{
   const r=document.createRange();r.selectNodeContents(band);if(from)r.setStartBefore(from);if(to)r.setEndBefore(to);
   let frag=r.cloneContents();
   for(let q=r.commonAncestorContainer;q!==band;q=q.parentElement){const c=q.cloneNode(false);c.append(frag);frag=c;}
   return frag;
 };
const motorTips=[];
 for(const term of ['Although this tells us','With the initial position zero','As time increases','Now from the definition']){
 const wk=document.createTreeWalker(motorNextBand,NodeFilter.SHOW_TEXT);let z;
 while(z=wk.nextNode()){const j=z.textContent.indexOf(term);if(j<0)continue;
 const t=z.splitText(j),mk=document.createElement('span');t.before(mk);motorTips.push(mk);break;}}
 motorTips.push(motorNextBand.querySelector('#m58306--fs-id1165039331888').nextElementSibling || motorCut);

 let chosenMotor=motorCut;
 const motorP=localPage([copyPart(motorOldBand,null,truckTerminal),motorEx.cloneNode(true)],[truckTerminal.cloneNode(true),copyPart(motorNextBand,motorSol,motorCut)]);
 motorOld.before(motorP);
 for(const q of motorP.querySelector('.physical-flow-col').querySelectorAll('.equation')){
   const css=getComputedStyle(q);q.style.marginTop=Math.max(0,parseFloat(css.marginTop)-3)+'px';q.style.marginBottom=Math.max(0,parseFloat(css.marginBottom)-3)+'px';
 }
  const motorR=motorP.querySelector('.physical-flow-col:last-child');
 for(const cut of motorTips){const add=copyPart(motorNextBand,motorSol,cut);while(motorR.childNodes.length>1)motorR.lastChild.remove();motorR.append(add);chosenMotor=cut;if(fitsLocal(motorP))break;}
 if(fitsLocal(motorP)){
   const mrest=copyPart(motorNextBand,chosenMotor,null);motorNextBand.replaceChildren(mrest);motorNextBand.style.columnFill='auto';motorNextBand.style.height='710pt';const mqb=motorNextBand.getBoundingClientRect(),mr=document.createRange();mr.selectNodeContents(motorNextBand);if([...mr.getClientRects()].some(e=>e.right>mqb.right+1||e.bottom>mqb.bottom+1)){motorNextBand.style.removeProperty('height');motorNextBand.style.removeProperty('column-fill');}motorOld.remove();console.log('Motorboat moved:',motorP.querySelector('.physical-flow-col:last-child').getBoundingClientRect().height*.75);
 } else {console.log('Motorboat heights unsuitable',...[...motorP.querySelectorAll('.physical-flow-col')].map(e=>e.getBoundingClientRect().height*.75));motorP.remove();}
 const qq=(n)=>[...ch.querySelectorAll('.exercise[data-number="'+n+'"]')].find(e=>e.closest('.chapter-review'));
 const q10=ch.querySelector('#m58305--fs-id1165039393190'), qpage=q10.closest('.layout-page');
 const qitems=Array.from({length:6},(_,i)=>{const k=i+9;return k===10?q10:[...ch.querySelectorAll('.exercise[data-number="'+k+'"]')].find(e=>e.id.startsWith('m58305'));});
 if(!qitems.some(e=>!e)&&qpage.children.length===1&&qitems.slice(0,4).every(e=>e.closest('.layout-page')===qpage)&&qitems.slice(4).every(e=>e.closest('.layout-page')===qpage.nextElementSibling)){
 const [a9,a10,a11,a12,a13,a14]=qitems.map(e=>e.cloneNode(true));
 const art9=a9.querySelector('img'), art10=a10.querySelector('img');
 const qp=localPage([a9,a10],[a11,a12,a13,a14]);
 qpage.before(qp);
 for(const [img,scale] of [[art9,.70],[art10,.60]]){const w=img.getBoundingClientRect().width;img.style.maxWidth=(w*scale*.75)+'pt';console.log('Q9/Q10 art before and after (pt)',w*.75,img.getBoundingClientRect().width*.75);}
 const dims=()=>[...qp.querySelectorAll('.physical-flow-col')].map(x=>Math.round(x.getBoundingClientRect().height*.75));
 const pulled=[];
 if(!fitsLocal(qp))a14.remove();else pulled.push(qitems[5]);
 if(!fitsLocal(qp))a13.remove();else pulled.push(qitems[4]);
 if(fitsLocal(qp)){for(const e of pulled)e.remove();qpage.remove();console.log('Exercise reflow',Array.from(ch.children).indexOf(qp)+1,dims(),pulled.map(e=>e.dataset.number));}
 else {console.log('Exercise reflow did not fit',dims());qp.remove();}
 }

const trimQ=(node)=>{
 for(const e of node.querySelectorAll('.exercise')){
  const c=getComputedStyle(e);e.style.marginTop=Math.max(0,parseFloat(c.marginTop)-3)+'px';e.style.marginBottom=Math.max(0,parseFloat(c.marginBottom)-3)+'px';
 }
};
const on=(p,n)=>p?.querySelector('.exercise[data-number="'+n+'"]');
 const p40old=[...ch.querySelectorAll('.exercise[data-number="14"]')].find(e=>e.id.startsWith('m58305')).closest('.layout-page'),p41old=p40old.nextElementSibling,p42old=p41old.nextElementSibling;
 const q16=on(p40old,16),q26=on(p41old,26),q29=on(p41old,29),q30=on(p42old,30);
 if(q16&&q26&&q29&&q30){
 const b40=q16.closest('.column-band'),b41=q26.closest('.column-band');
 let p40n;
 for(const k of [19,20,21,22,18,17,16]){
  const mark=on(p40old,k);
  if(!mark)continue;
  const t=localPage([copyPart(b40,null,mark)],[copyPart(b40,mark,null),copyPart(b41,null,q26)]);p40old.before(t);trimQ(t);const wi=[...t.querySelectorAll(".physical-flow-col:first-child img")].at(-1);if(wi&&!fitsLocal(t))wi.style.maxWidth=wi.getBoundingClientRect().width*.73+"pt";
  console.log("Q25 columns before Q"+k,...[...t.querySelectorAll(".physical-flow-col")].map(c=>c.getBoundingClientRect().height*.75));if(fitsLocal(t)){p40n=t;break;}t.remove();
 }
 if(!p40n){p40n=localPage([copyPart(b40,null,q16)],[copyPart(b40,q16,null),copyPart(b41,null,q26)]);p40old.before(p40n);}
 if(fitsLocal(p40n)){p40old.remove();const p41n=localPage([copyPart(b41,q26,q29)],[copyPart(b41,q29,null),q30.cloneNode(true)]);p41old.before(p41n);trimQ(p41n);
 if(fitsLocal(p41n)){p41old.remove();q30.remove();console.log('Q25 and Q30 fit');}
 else {p41n.remove();const remainder=copyPart(b41,q26,null);b41.replaceChildren(remainder);console.log('Q25 fits, Q30 not');}}
 else{console.log('Q25 fails:',...[...p40n.querySelectorAll('.physical-flow-col')].map(c=>c.getBoundingClientRect().height*.75));p40n.remove();}
 }
 const e42=[...ch.querySelectorAll('.exercise[data-number="42"]')].find(e=>e.querySelector('img')),p42p=e42.closest('.layout-page'),p43p=p42p.nextElementSibling,t43=on(p43p,43),t45=on(p43p,45);
 if(t43&&t45){
 const previous42=p42p.previousElementSibling, e38=on(p42p,38),e39=on(p42p,39),e40=on(p42p,40);
 const prevBand=previous42.querySelector('.column-band'), cut34=on(previous42,34),cut35=on(previous42,35);
 let good42=false;
 for(const mark of [e39,e40]){
  if(good42||!mark||!prevBand)continue;
  for(const tc of [cut35,on(previous42,36),on(previous42,37),cut34]){
    if(!tc)continue;
    const prevTry=localPage([copyPart(prevBand,null,tc)],[copyPart(prevBand,tc,null),copyPart(e42.closest('.column-band'),e38,mark)]);previous42.before(prevTry);trimQ(prevTry);const tall=[...prevTry.querySelectorAll(".physical-flow-col:last-child img")].sort((x,y)=>y.getBoundingClientRect().height-x.getBoundingClientRect().height)[0];if(tall&&!fitsLocal(prevTry))tall.style.maxWidth=tall.getBoundingClientRect().width*.70+"pt";
    console.log("Q42 prior columns",mark.dataset.number,tc.dataset.number,...[...prevTry.querySelectorAll(".physical-flow-col")].map(c=>c.getBoundingClientRect().height*.75));if(!fitsLocal(prevTry)){prevTry.remove();continue;}
    const np=localPage([copyPart(e42.closest('.column-band'),mark,null)],[copyPart(t43.closest('.column-band'),t43,t45)]);p42p.before(np);trimQ(np);
    const i42=np.querySelector('.exercise[data-number="42"] img'),iw=i42.getBoundingClientRect().width*.75;
    for(const f of [1,.96,.92,.88]){i42.style.maxWidth=iw*f+'pt';if(fitsLocal(np))break;}
    if(fitsLocal(np)){previous42.remove();p42p.remove();t43.remove();on(p43p,44).remove();console.log('Q42–44 and preceding questions fit',mark.dataset.number,iw,i42.getBoundingClientRect().width*.75);good42=true;break;}
    console.log("Q42 trial heights",...[...np.querySelectorAll(".physical-flow-col")].map(c=>c.getBoundingClientRect().height*.75));np.remove();prevTry.remove();
  }
 }
 if(!good42)console.log('Q42 placement deferred; clean trial did not fit');

}
const q15=[...ch.querySelectorAll('.exercise[data-number="15"]')].find(z=>z.querySelector('img'));
 const qBand=q15?.closest('.column-band'),qPage=q15?.closest('.layout-page'); if(qBand&&qPage.children.length===1){const old=qBand.getAttribute('style');const art=q15.querySelector('.picture');const oldArt=art.getAttribute('style');
 q15.querySelector('.picture').style.margin='0'; qBand.style.columnFill='auto';qBand.style.height='710pt';
 const qb=qBand.getBoundingClientRect(),qRects=document.createRange();qRects.selectNodeContents(qBand);
 if([...qRects.getClientRects()].some(a=>a.right>qb.right+1||a.bottom>qb.bottom+1)){if(old===null)qBand.removeAttribute('style');else qBand.setAttribute('style',old);if(oldArt===null)art.removeAttribute('style');else art.setAttribute('style',oldArt);}}
{const tailStart=ch.querySelector('#m58303--fs-id1165037268006'), oldTail=tailStart.closest('.layout-page');
 const lastLink=ch.querySelector('.chapter-end-links').closest('.layout-page');
 const liveTail=[...ch.children].slice([...ch.children].indexOf(oldTail),[...ch.children].indexOf(lastLink));
 const tailSrc=exerciseTailSource;
 const begin=tailSrc.querySelector('#m58303--fs-id1165037268006');const lastExercise=lastLink.querySelector('.exercise');const end=(lastExercise ? tailSrc.querySelector('#'+lastExercise.id) : null);
 if(begin&&end&&lastExercise&&liveTail[0]?.querySelector('.exercise')?.id===begin.id){
 const cutoff=(el)=>{
  const s=el.closest('.review-problems,.review-challenge-problems,.review-additional-problems,.section');
  if(s?.querySelector('.exercise')===el){const h=s.previousElementSibling;return h?.matches('h3')?h:s;}
  return el;
 };
 const tails=[...tailSrc.querySelectorAll('.exercise')].filter(e=>(begin.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING)&&(e.compareDocumentPosition(end)&Node.DOCUMENT_POSITION_FOLLOWING));
 const marks=[begin,...tails.map(cutoff),end];
 for(let i=1;i<marks.length;i++)if(!(marks[i-1].compareDocumentPosition(marks[i])&Node.DOCUMENT_POSITION_FOLLOWING))throw Error('Exercise boundary order '+i);
 const rs=(a,b)=>copyPart(tailSrc,marks[a],marks[b]);
 const measure=node=>node.getBoundingClientRect().height*.75;
 const cap=709.5;
 const compact=(node,art=false)=>{
  for(const e of node.querySelectorAll('.exercise')){
    if(!art){const m=getComputedStyle(e);e.style.marginTop=Math.max(0,parseFloat(m.marginTop)-2)+'px';e.style.marginBottom=Math.max(0,parseFloat(m.marginBottom)-2)+'px';}
  }
  if(art){const ims=[...node.querySelectorAll('img')].sort((a,b)=>b.getBoundingClientRect().height-a.getBoundingClientRect().height);
    for(const f of (node.querySelector('.exercise[data-number='+String.fromCharCode(34)+'73'+String.fromCharCode(34)+']')?[.97,.94,.90,.87,.85]:[.97,.94,.90])){const it=ims[0];if(!it)break;const w=Number(it.dataset.widthOrig)||(it.dataset.widthOrig=it.getBoundingClientRect().width);it.style.maxWidth=(w*.75*f)+'pt';if(measure(node)<=cap)break;}
  }
 };
 let at=0; const auditTail=[];
 while(at<marks.length-1){
  const pg=localPage([],[]);oldTail.before(pg);
  const audit=[];
  for(const col of pg.querySelectorAll('.physical-flow-col')){
   if(at>=marks.length-1)break;
   let best=at,bestHow='normal',target=-1;
   const nums=(z)=>z.querySelectorAll('.exercise');
   const numbers=Array.from({length:marks.length},(_,i)=>i===marks.length-1?Number(lastExercise.dataset.number):(tails[i-1]?.dataset.number||'45')*1);
   const n65=numbers.indexOf(65),n49=numbers.indexOf(49);
   if(at===0)target=n49;
   else if(at<n65&&n65-at<12)target=n65;
   const tryEnd=(i,how)=>{
    col.replaceChildren(rs(at,i)); if(how!=='normal')compact(col);if(how==='art')compact(col,true);
    if(nums(col).length===3&&numbers[at]===71&&numbers[i]===74&&how==='art')console.log('Q73 all-in after sizing',measure(col));return measure(col)<=cap;
   };
   if(target>at){for(const how of ['normal','trim','art'])if(tryEnd(target,how)){best=target;bestHow=how;break;}}
   const hard=(at===0&&best===n49)||(at<n65&&best===n65);
   if(!hard){for(let i=Math.max(at,best)+1;i<marks.length;i++){if(tryEnd(i,'normal')){best=i;bestHow='normal';continue;}if(tryEnd(i,'trim')){best=i;bestHow='trim';continue;}if(tryEnd(i,'art')){best=i;bestHow='art';continue;}break;}}
   if(best<=at)throw Error('Question too tall '+at+' '+numbers[at]);
   if(!tryEnd(best,bestHow))throw Error('Inconsistent fitting flags');
   audit.push({start:numbers[at],end:numbers[best]-1,height:measure(col),how:bestHow,fig:[...col.querySelectorAll('img[data-width-orig]')].map(i=>[i.closest('.exercise').dataset.number, Number(i.dataset.widthOrig)*.75,i.getBoundingClientRect().width*.75])});
   at=best;
  }
  auditTail.push(audit);
 }
const q130=ch.querySelector('#m58306--fs-id1165039315132'),page130=q130.closest('.layout-page'), q133=lastLink.querySelector('.exercise[data-number="133"]');
 const fig130=q130.querySelector('.exercise-figure'),left130=page130.querySelector('.physical-flow-col:first-child'),right130=page130.querySelector('.physical-flow-col:last-child');
 const art130=fig130.querySelector('img'), figCap=fig130.querySelector('figcaption');
 fig130.style.cssText='margin:0 0 8pt;padding:0;text-align:center;break-inside:avoid';
 art130.style.width='187.7pt';art130.style.maxWidth='100%';
 figCap.style.cssText='text-align:center;margin:3pt 0 0;font-size:9pt';
 right130.prepend(fig130);left130.append(q130);
 if(!fitsLocal(page130))throw Error('Q130 split fails '+measure(left130)+' '+measure(right130));
 const q132=ch.querySelector('#m58306--fs-id1165035679412'),prior132=q132.closest('.layout-page');
 if(prior132!==page130){

  right130.append(q132);if(prior132!==lastLink && !prior132.querySelector('.exercise'))prior132.remove();
 }
 if(q133){const p133=q133.cloneNode(true);right130.append(p133);
   if(fitsLocal(page130)){q133.remove();console.log('Q133 fits p53',measure(right130));}else{p133.remove();console.log('Q133 stays p54',measure(right130));}
 }

 for(const old of liveTail)old.remove();
 console.log('TAIL '+JSON.stringify(auditTail));}else console.log('Review tail has different page boundaries; leaving preflow intact');}


 const reflowAudit=[];
 {
   const section3=[...ch.children].find(p=>p.querySelector('.full-band[data-section-page-start="6.3"]'));
   const end=section3?.previousElementSibling;
   const window=[end?.previousElementSibling?.previousElementSibling,end?.previousElementSibling,end];
   if(window.every(p=>p?.children.length===1&&p.firstElementChild.matches('.column-band'))&&
      end.textContent.includes('From the second equation')&&window[0].textContent.includes('Applying Newton')){
     const src=document.createElement('div');for(const [wi,pg] of window.entries()){if(wi){const mark=document.createElement('span');mark.dataset.pageBoundary='true';src.append(mark);}src.append(...[...pg.firstElementChild.childNodes].map(x=>x.cloneNode(true)));}
     const protect='.figure,.note,.objectives,.keep-solution-start,.equation,figure,table,li';
     const candidates=[null,...[...src.querySelectorAll('[data-page-boundary],.para,.equation,figure,.keep-solution-start,.note,h4')].filter(e=>
       (e.hasAttribute('data-page-boundary')||e.textContent.trim()||e.querySelector('img,math,mjx-container'))&&!e.parentElement.closest(protect)&&
       !(e.matches('.para')&&e.previousElementSibling?.matches('h4,h5'))),null];
     let from=0;
     const next=[], expected=window.map(p=>p.textContent).join('').replace(/\s+/g,'');
     for(let page=0;page<2&&from<candidates.length-1;page++){
       const n=localPage([],[]);window[0].before(n);next.push(n);
       for(const col of n.querySelectorAll('.physical-flow-col')){
         if(from===candidates.length-1)break;
         let best=from;
         for(let j=from+1;j<candidates.length;j++){
           col.replaceChildren(copyPart(src,candidates[from],candidates[j]));
           const h=col.getBoundingClientRect().height;
           if(h>941)continue;
           best=j;
         }
         if(best===from){col.replaceChildren();break;}
         col.replaceChildren(copyPart(src,candidates[from],candidates[best]));
         from=best;
       }
     }
     const actual=next.map(p=>p.textContent).join('').replace(/\s+/g,'');
     const first=next[0]?.querySelector('.physical-flow-col');
     if(from===candidates.length-1&&actual===expected&&next.every(fitsLocal)&&first?.textContent.trim()){
       window.forEach(pg=>pg.remove());reflowAudit.push('Friction closing material: three pages repacked into '+next.length);
     }else next.forEach(pg=>pg.remove());
   }
 }
 {
   const links=ch.querySelector('.chapter-end-links');
   const own=links?.closest('.layout-page');
   const prev=own?.previousElementSibling;
   if(own?.children.length===1&&prev&&prev.textContent.trim()&&own.textContent.trim()===links.textContent.trim()){
     const full=own.firstElementChild, old=links.getAttribute('style'), h=links.querySelector('h2'), hold=h.getAttribute('style');
     links.style.columnCount='2';links.style.columnGap='21pt';links.style.marginTop='0';h.style.columnSpan='all';h.style.marginTop='0';
     prev.append(full);
     const bottom=prev.getBoundingClientRect().top+945, rects=document.createRange();rects.selectNodeContents(prev);
     if([...rects.getClientRects()].every(r=>r.width<=1||r.bottom<=bottom+1)&&full.getBoundingClientRect().bottom<=bottom+1){
       own.remove();reflowAudit.push('Two-column Links fit below the last exercises');
     }else{
       own.append(full);
       if(old===null)links.removeAttribute('style');else links.setAttribute('style',old);
       if(hold===null)h.removeAttribute('style');else h.setAttribute('style',hold);
     }
   }
 }

   const watched = '.example,.note,.objectives,.exercise';
   const semantic = 'img,figure,svg,mjx-container,math,table,iframe,video,canvas,a';
   const meaningful = el => Boolean(el.textContent.trim() || el.querySelector(semantic));
   const byId=new Map();
   for(const el of ch.querySelectorAll('[id]')) {
     if(!byId.has(el.id))byId.set(el.id,[]);
     byId.get(el.id).push(el);
   }
   const prunedPaint=[],guardFlags=[];
   for(const el of [...ch.querySelectorAll(watched)]) {
     if(!el.isConnected||meaningful(el))continue;
     const ids=[el,...el.querySelectorAll('[id]')].filter(e=>e.id);
     const represented=ids.every(e=>byId.get(e.id)?.some(a=>a!==e&&!el.contains(a)&&a.isConnected&&meaningful(a)));
     const page=[...ch.children].indexOf(el.closest('.layout-page'))+1;
     if(represented && (el.id || el.closest('.column-band,.full-band'))) {
       prunedPaint.push({page,id:el.id,klass:el.className,nestedKeys:ids.map(e=>e.id)});
       el.remove();
     } else guardFlags.push({page,id:el.id,kind:'empty unique anchor; not pruned'});
   }
   for(const el of [...ch.querySelectorAll(watched)]) {
     const style=getComputedStyle(el);
     if(style.borderLeftStyle==='none'&&style.backgroundColor==='rgba(0, 0, 0, 0)')continue;
     const range=document.createRange(), walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT), rects=[];
     for(let n=walker.nextNode();n;n=walker.nextNode()) {
       if(!n.textContent.trim())continue;
       range.selectNodeContents(n);rects.push(...range.getClientRects());
     }
     for(const node of el.querySelectorAll('img,svg,mjx-container,table,canvas,iframe,video'))rects.push(...node.getClientRects());
     const page=[...ch.children].indexOf(el.closest('.layout-page'))+1;
     for(const b of el.getClientRects())if(b.height>0&&b.height<=12 && !rects.some(r=>Math.min(r.right,b.right)>Math.max(r.left,b.left)&&Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>.5))guardFlags.push({page,id:el.id,kind:'tiny painted fragment without content geometry',heightPts:Math.round(b.height*75)/100});
   }
 const op=ch.querySelector('.layout-page'), bandIntro=op.querySelector(':scope > .column-band:last-child');
 const sections=[...ch.querySelectorAll('h2[data-section-module-id]')].filter(e=>/^6\.[1-4]$/.test(e.dataset.sectionPageStart));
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
     if(!band.matches('.column-band')||getComputedStyle(band).columnCount!=='2'||getComputedStyle(band).columnFill==='auto'||band.clientHeight===0||band.querySelector("[style*='position: absolute']")||getComputedStyle(band).display==='grid')continue;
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
     const keep=changed&&!invalid&&!hasFollower&&!band.querySelector(".interactive,.coa-interactive-preview")&&nRight(second)<nRight(first);
     if(!keep){if(old===null)band.removeAttribute('style');else band.setAttribute('style',old);}
     else leftAudit.at(-1).applied=true;
   }
 }



 const fillAudit=[];
 const pList=()=>[...ch.children];
 const nontrivial=e=>!!(e.textContent.trim()||e.querySelector('img,table,mjx-container'));
 const options=band=>{
   const protect='figure,table,li,.note,.objectives,.keep-solution-start,.equation,.exercise'; 
   return [...band.querySelectorAll('.para,.equation,.note,.example,.exercise,.keep-solution-start,h2,h3,h4')].filter(e=>{
     if(!nontrivial(e)||e.parentElement.closest(protect))return false;
     const prior=e.previousElementSibling;
     if(prior?.matches('h2,h3,h4,.exercise-number')||prior?.dataset.keepHeading)return false;
     if(e.matches('.equation')&&prior?.matches('.para')&&/[:,]\s*$/.test(prior.textContent.trim()))return false;
     if(e.matches('.para')&&e.querySelector('h4,h5')&&e.textContent.trim()===e.querySelector('h4,h5').textContent.trim())return false;
     return true;
   });
 };
 const bandFits=(page,band)=>{
   const b=band.getBoundingClientRect(), r=document.createRange(), bottom=page.getBoundingClientRect().top+945;
   r.selectNodeContents(band);
   return [...r.getClientRects()].filter(q=>q.width>1&&q.height>0)
      .every(q=>q.right<=b.right+(q.width<4?3:1)&&q.bottom<=bottom+1) &&
      [...band.querySelectorAll('img,table,mjx-container svg')].every(e=>{const q=e.getBoundingClientRect();return q.right<=b.right+1&&q.bottom<=bottom+1;});
 };
 const available=(page,band)=>{
   const b=band.getBoundingClientRect(), r=document.createRange();
   r.selectNodeContents(band);
   return page.getBoundingClientRect().top+945-Math.min(...[...r.getClientRects()].filter(q=>q.width>1&&q.height>1).map(q=>q.bottom));
 };
 const previewNote='.coa-interactive-preview';
 for(let round=0;round<2;round++){
  for(let i=1;i<pList().length-1;i++){
    const [a,d]=pList().slice(i,i+2);
    const aBand=a.lastElementChild,first=d.firstElementChild;
    if(!aBand?.matches('.column-band')||getComputedStyle(aBand).display==='grid'||aBand.querySelector('[style*="position: absolute"]'))continue;
    if(d.querySelector('.full-band[data-section-page-start]'))continue;
    const piano=first?.querySelector('figure[id$="_PianoHoist"]');
    const from=first?.matches('.column-band')?first:(i===1&&piano?first.nextElementSibling:null);
    if(!from?.matches('.column-band')||from.querySelector('[style*="position: absolute"]'))continue;
    if(available(a,aBand)<55)continue;
    if(true){
      const para=from.querySelector('.para');
      if(para&&!para.closest('.exercise,.note,.objectives,.keep-solution-start,table')&&!para.querySelector('[data-bf-cut]')){
        const phrases=['This is done in','The approach taken','If the problem is one-dimensional','If the problem is two-dimensional','As seen in previous','For example, when an object'];
        const w=document.createTreeWalker(para,NodeFilter.SHOW_TEXT);let el;const marks=[];
        while(el=w.nextNode()){
          if(el.parentElement.closest('a,strong,em,mjx-container,math,svg'))continue;
          const points=new Set();
          for(const match of el.data.matchAll(/(?<=[.!?])\s+(?=[A-Z])/g)){const pos=match.index+match[0].length;if(pos>0&&pos<el.data.length)points.add(pos);}
          if(i===1&&piano)for(const phrase of phrases){const at=el.data.indexOf(phrase);if(at>0)points.add(at);}
          for(const at of [...points].sort((a,b)=>a-b))marks.push([el,at]);
        }
        for(const [el,at] of marks.reverse()){const tail=el.splitText(at);const cut=document.createElement('span');cut.dataset.bfCut='true';tail.before(cut);}
      }
    }
    const candidates=[...options(from),...from.querySelectorAll('[data-bf-cut]')].sort((x,y)=>x.compareDocumentPosition(y)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
    if(!candidates.length)continue;
    const old=aBand.getAttribute('style');
    const current=aBand.getBoundingClientRect();
    aBand.style.columnFill='auto';
    aBand.style.height=Math.floor(a.getBoundingClientRect().top+945-current.top)+'px';
    let best=null,bestMove=null;
    for(const cut of candidates.slice(0,14)){
      const part=copyPart(from,null,cut);
      const test=document.createElement('div');test.className='backfill-fragment';test.append(part);
      const msg=test.textContent.trim();
      if(msg.length<100||test.querySelector('img,figure,table,.exercise,.note')||test.querySelector(previewNote))continue;
      aBand.append(test);
      const fit=bandFits(a,aBand);
      test.remove();
      if(fit){best=cut;bestMove=test;}
    }
    if(best&&bestMove){
       const tail=copyPart(from,best,null);
       const oldText=from.textContent.replace(/\s+/g,'');
       if(oldText!==(bestMove.textContent+tail.textContent).replace(/\s+/g,'')){if(old===null)aBand.removeAttribute('style');else aBand.setAttribute('style',old);continue;}
       aBand.append(bestMove);from.replaceChildren(tail);
       fillAudit.push([i+1,i+2,bestMove.textContent.trim().length,bestMove.textContent.trim().slice(0,80)]);
    }else {if(old===null)aBand.removeAttribute('style');else aBand.setAttribute('style',old);}
  }
 }

 for(const mark of ch.querySelectorAll('[data-bf-cut]')){const host=mark.parentNode;mark.remove();host.normalize();}

 const floatAudit=[];
 const floatTarget='m58303--CNX_UPhysics_06_01_StopLight';
 const art=ch.querySelector('figure#'+floatTarget);
 const page=art?.closest('.layout-page'), band=art?.closest('.column-band');
 const note=band?.querySelector('#m58303--fs-id1165038164630');
 if(!page||!band||!note||page.children.length!==1)throw Error('Traffic-light float anchors not found');
 {
   const cuts=[null,...options(band).filter(e=>(note.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING)&&!e.closest('#'+note.id)).reverse()];
   for(const cut of cuts){
     const candidate=localPage([copyPart(band,null,cut)],cut?[copyPart(band,cut,null)]:[]);
     page.before(candidate);
     const flow=candidate.firstElementChild, right=flow.lastElementChild, f=candidate.querySelector('#'+floatTarget);
     if(!f||candidate.textContent.replace(/\s+/g,'')!==page.textContent.replace(/\s+/g,'')){candidate.remove();continue;}
     flow.style.position='relative';
     f.style.cssText+=';position:absolute;right:0;top:0;width:calc((100% - 21pt) / 2);margin:0;break-before:auto;';
     const top=flow.getBoundingClientRect().top, fr=f.getBoundingClientRect(), shim=document.createElement('div');
     shim.setAttribute('aria-hidden','true');shim.style.height=Math.ceil(fr.bottom-top+10)+'px';
     if(right.textContent.trim())right.prepend(shim);
     const rr=right.getBoundingClientRect(), left=flow.firstElementChild.getBoundingClientRect();
     const placed=f.closest('.layout-page')===candidate&&Math.abs(fr.left-rr.left)<1&&Math.abs(fr.top-top)<1&&fr.right<=flow.getBoundingClientRect().right+1;
     const fits=placed&&fitsLocal(candidate)&&fr.bottom<=top+941&&candidate.querySelector('#'+note.id)?.closest('.physical-flow-col')===flow.firstElementChild;
     if(fits){
        if(!right.textContent.trim())flow.style.minHeight=Math.ceil(fr.bottom-top)+'px';
        floatAudit.push({page:pList().indexOf(candidate)+1,id:floatTarget,figureHeight:fr.height,left: left.height,right:rr.height,postFloatText:right.innerText.trim().slice(0,90)});

        const donor=page.nextElementSibling;
        const donorBand=donor?.firstElementChild;
        if(donor?.children.length===1&&donorBand?.matches('.column-band')){
          let best=null;
          const orig=donorBand.textContent.replace(/\s+/g,'');
          for(const take of options(donorBand).slice(0,18)){
            const part=copyPart(donorBand,null,take);const w=document.createElement('div');w.append(part);
            if(w.textContent.trim().length<35||!w.querySelector('mjx-container')||w.querySelector('figure,img,table,.note,.exercise'))continue;
            const rem=copyPart(donorBand,take,null);
            if(orig!==(w.textContent+rem.textContent).replace(/\s+/g,''))continue;
            flow.firstElementChild.append(w);
            if(fitsLocal(candidate)&&flow.firstElementChild.getBoundingClientRect().bottom<=top+940)best=[w,rem];
            w.remove();
          }

          if(best){flow.firstElementChild.append(best[0]);donorBand.replaceChildren(best[1]);floatAudit[0].fromNext=best[0].textContent.trim().slice(0,90);}
          if(!right.textContent.trim()){
            right.prepend(shim);
            const remaining=donorBand.textContent.replace(/\s+/g,'');
            let rBest=null;
            for(const stop of options(donorBand).slice(0,16)){
              const q=document.createElement('div');q.append(copyPart(donorBand,null,stop));
              if(q.textContent.trim().length<35||q.querySelector('figure,img,table,.note,.exercise')||!q.querySelector('mjx-container'))continue;
              const after=copyPart(donorBand,stop,null);
              if(remaining!==(q.textContent+after.textContent).replace(/\s+/g,''))continue;
              right.append(q);
              if(fitsLocal(candidate)&&right.getBoundingClientRect().bottom<=top+940)rBest=[q,after];
              q.remove();
            }
            if(rBest){right.append(rBest[0]);donorBand.replaceChildren(rBest[1]);floatAudit[0].underFloat=rBest[0].textContent.trim().slice(0,90);}
            else shim.remove();
          }
        }
        page.remove();
        break;
     }
     candidate.remove();
   }
   if(!floatAudit.length)throw Error('Could not fit traffic-light float without overflow');
 }


 const f610=ch.querySelector('#m58304--CNX_UPhysics_06_02_Friction'), lead610=ch.querySelector('#m58304--fs-id1165037223615');
const p610=lead610?.closest('.layout-page'), n610=f610?.closest('.layout-page'), b610=lead610?.closest('.column-band');
if(!p610||p610.nextElementSibling!==n610||!b610)throw Error('Figure 6.10 float prerequisites');
const cut610='Once an object is moving,';
const walker610=document.createTreeWalker(lead610,NodeFilter.SHOW_TEXT);let node610;
while(node610=walker610.nextNode())if(node610.data.includes(cut610))break;
if(!node610)throw Error('Figure 6.10 prose boundary');
const range610=document.createRange();range610.selectNodeContents(lead610);range610.setStart(node610,node610.data.indexOf(cut610));
const continuation610=lead610.cloneNode(false);continuation610.removeAttribute('id');continuation610.dataset.fig610Continuation='true';continuation610.append(range610.extractContents());f610.before(continuation610);
p610.style.position='relative';const place610=b610.getBoundingClientRect(), base610=p610.getBoundingClientRect();
f610.style.cssText+=';position:absolute;left:'+(place610.left-base610.left+(place610.width+28)/2)+'px;width:'+(place610.width-28)/2+'px;margin:0;break-inside:avoid;';
b610.append(f610);const height610=f610.getBoundingClientRect().height;
f610.style.top=(940-height610)+'px';
const float610=f610.getBoundingClientRect();
const leadRects610=[...lead610.getClientRects()];
const next610=ch.querySelector('#m58304--CNX_UPhysics_06_02_FrictGraph')?.getBoundingClientRect();
const cont610=continuation610.getBoundingClientRect();
console.log('F610 audit '+JSON.stringify({page:pList().indexOf(p610)+1,nextPage:pList().indexOf(n610)+1,paint:[float610.left,float610.top-base610.top,float610.bottom-base610.top],leadBottom:Math.max(...leadRects610.map(r=>r.bottom))-base610.top,caption:f610.querySelector('figcaption').textContent.length,next:[cont610.left,cont610.top-n610.getBoundingClientRect().top,next610?.top-n610.getBoundingClientRect().top]}));
if(leadRects610.some(r=>r.bottom>float610.top-5)||float610.bottom>base610.top+941||next610?.bottom>n610.getBoundingClientRect().top+945)throw Error('Figure 6.10 float geometry');

 const localReflow=[];
{
const pp=pList();
const movePaint=(pNo, wideSelector, maxCuts=18)=>{
 const left=pp[pNo-1], right=pp[pNo], dest=left.lastElementChild, src=right.children[1], wide=right.firstElementChild.querySelector(wideSelector);
 if(!wide||!dest.matches('.column-band')||!src?.matches('.column-band'))throw Error('Friction backfill missing '+pNo);
 const before=src.textContent.replace(/\s+/g,'');
 const old=dest.getAttribute('style'), h=Math.floor(left.getBoundingClientRect().top+945-dest.getBoundingClientRect().top);
 dest.style.columnFill='auto';dest.style.height=h+'px';
 let win=null;
 const c=[...options(src)].slice(0,maxCuts);
 for(const cut of c){
   const d=document.createElement('div');d.dataset.backAcrossFigure=wide.id;d.append(copyPart(src,null,cut));
   const tail=copyPart(src,cut,null);
   if(d.textContent.trim().length<90||/Solution[\s\S]*gives\s*$/.test(d.textContent.trim())||/\b(we have|we obtain|we find that|gives|following)[:,]?\s*$/i.test(d.textContent.trim())||d.querySelector('figure,table,.note,.exercise')||before!==(d.textContent+tail.textContent).replace(/\s+/g,''))continue;
   dest.append(d);const fit=bandFits(left,dest);d.remove();
   if(fit)win=[d,tail];
 }
 if(win){dest.append(win[0]);src.replaceChildren(win[1]);localReflow.push([pNo,win[0].textContent.trim().slice(0,110),win[0].textContent.trim().length]);}
 else {if(old===null)dest.removeAttribute('style');else dest.setAttribute('style',old);localReflow.push([pNo,'no clean move']);}
};
movePaint(16,'figure[id$=_KneeXRay]');
movePaint(18,'figure');
const p20=pp[19], p21=pp[20], p22=pp[21], b20=p20.firstElementChild,b21=p21.firstElementChild,b22=p22.firstElementChild;
const f15=b20.querySelector('figure[id$=_Force]'), f16=b21.querySelector('figure[id$=_Probe]'), ref16=f15?.nextElementSibling, activity21=f16?.previousElementSibling;
if(!f15||!f16||!ref16?.textContent.trim().startsWith('Figure 6.16')||!activity21?.matches('.note'))throw Error('Chapter 6 Figure 6.16 anchors');
const whole=b20.textContent.replace(/\s+/g,'');
const oldFig20=b20.querySelector('figure[id$=_Force]');
const full16=f16.cloneNode(true);
const r20=document.createRange(),w20=document.createTreeWalker(ref16,NodeFilter.SHOW_TEXT);const cuts20=[];
for(let n=w20.nextNode();n;n=w20.nextNode())if(!n.parentElement.closest('a,mjx-container,math,svg'))for(const m of n.data.matchAll(/\s+(?=\S)/g))cuts20.push([n,m.index+m[0].length]);
let best20=null;
for(const [n,ix] of cuts20){
 r20.selectNodeContents(ref16);r20.setEnd(n,ix);const lead16=ref16.cloneNode(false);lead16.append(r20.cloneContents());
 r20.selectNodeContents(ref16);r20.setStart(n,ix);const tail16=ref16.cloneNode(false);tail16.append(r20.cloneContents());
 const left=copyPart(b20,null,f15);
 const lHost=left.querySelector('#m58304--fs-id1165037180214');if(!lHost)throw Error('Missing 6.16 prologue wrapper');lHost.append(lead16);
 const right=document.createElement('div');right.dataset.fig616Paint='true';const first=f15.cloneNode(true);first.style.breakBefore='auto';
 const second=full16.cloneNode(true);second.style.breakBefore='auto';right.append(first,second,tail16);
 const trial=localPage([left],[right]);p20.before(trial);
 const [lcol,rcol]=trial.querySelectorAll('.physical-flow-col'), a=lcol.getBoundingClientRect().height,b=rcol.getBoundingClientRect().height;
 const ok=a<=945&&b<=945&&lead16.textContent.trim().length>80;
 trial.remove();
 if(ok)best20=[trial,a,b,lead16.textContent.trim().length]; 
}
if(best20){p20.replaceWith(best20[0]);f16.remove();localReflow.push([20,'Figs. 6.15 and 6.16 stacked, reference begins left',...best20.slice(1)]);}
else localReflow.push([20,'stack did not fit']);
let best=null;
if(best20){
 const source=document.createElement('div');
 source.append(...[...b21.childNodes,...b22.childNodes].map(e=>e.cloneNode(true)));
 const eqKeep='.note,figure,table,.equation,mjx-container,li,.keep-solution-start';
 const blocksImg=source.querySelector('figure[id$=_Blocks] img');
 if(!blocksImg)throw Error('Missing blocks art');
 const starterWidth=parseFloat(blocksImg.style.width)||214;
  const cuts=[null,...[...source.querySelectorAll('.para,.equation,figure,.example,h4,.note')].filter(e=>!e.parentElement.closest(eqKeep)&&!e.previousElementSibling?.matches('h4,h5')&&(e.textContent.trim()||e.querySelector('img'))),null];
 const build=(from,to)=>{const col=document.createElement('div');col.append(copyPart(source,cuts[from],cuts[to]));return col;};
 const geom=(p)=>[...p.querySelectorAll('.physical-flow-col')].map(e=>e.getBoundingClientRect().height);
 let fallback=null;
 for(const scale of [1,.96,.92,.88]){
 blocksImg.style.width=(starterWidth*scale)+"pt";
 for(let a=cuts.length-2;a>=1&&!best;a--){
   const probe=localPage([build(0,a)],[]);p21.before(probe);const [height]=geom(probe);probe.remove();
   if(height>943)continue;
   for(let b=cuts.length-2;b>a&&!best;b--){
     const pA=localPage([build(0,a)],[build(a,b)]);p21.before(pA);const [lh,rh]=geom(pA);
     if(rh>943||pA.querySelector('.physical-flow-col:first-child').querySelector('figure[id$=_Blocks]')){pA.remove();continue;}
     for(let c=cuts.length-2;c>b;c--){
       const pB=localPage([build(b,c)],[build(c,cuts.length-1)]);p22.before(pB);const [l2,r2]=geom(pB);
       if(l2<=943&&r2<=943&&((pA.textContent+pB.textContent).replace(/\s+/g,'')===source.textContent.replace(/\s+/g,''))){
          const trial=[pA,pB,lh,rh,l2,r2,scale];
          const fHere=pA.querySelector('.physical-flow-col:last-child figure[id$=_Blocks]');
          if(fHere){best=trial;break;}
          if(!fallback)fallback=[pA.cloneNode(true),pB.cloneNode(true),lh,rh,l2,r2,scale];
          pB.remove(); break;
       }
       pB.remove();
     }
     if(!best)pA.remove();
   }
 }
 if(best)break;}
 if(!best&&fallback){best=fallback;p21.before(best[0]);p22.before(best[1]);}
 if(best){p21.remove();p22.remove();localReflow.push([21,'Repacked interactive and Examples 6.12–6.13',...best.slice(2)]);}
 else localReflow.push([21,'Repack did not fit']);
}
 if(best){
   const dst=best[1].querySelector('.physical-flow-col:last-child'),from=pp[22].querySelector('.physical-flow-col:first-child');
   if(dst&&from){
     const artStop=from.querySelector('figure'), mathCuts=[artStop,...options(from)].filter(Boolean).filter(c=>!artStop||c===artStop||!!(c.compareDocumentPosition(artStop)&Node.DOCUMENT_POSITION_FOLLOWING));
     let win=null;
     const baseline=from.textContent.replace(/\s+/g,'');
     for(const cut of [...new Set(mathCuts)]){
       const front=document.createElement('div');front.append(copyPart(from,null,cut));const end=copyPart(from,cut,null);
       if(front.textContent.trim().length<100||!front.querySelector('.equation')||front.querySelector('figure,.note')||/^And for the [xy] direction,?\s*$/.test(front.textContent.trim().split('\n').at(-1))||(front.textContent+end.textContent).replace(/\s+/g,'')!==baseline)continue;
       dst.append(front);const fit=dst.getBoundingClientRect().height<=943;front.remove();
       if(fit&&(!win||front.textContent.length>win[0].textContent.length))win=[front,end];
     }
     if(win){dst.append(win[0]);from.replaceChildren(win[1]);localReflow.push([22,'Example 6.13 solution moves up, art stays on p23',win[0].textContent.trim().length]);}
   }
 }
console.log('Requested friction flow '+JSON.stringify(localReflow));
}
const f623=ch.querySelector('#m58305--CNX_UPhysics_06_03_BankAngle');
const old623=f623?.closest('.layout-page'), page623=old623?.previousElementSibling, band623=f623?.closest('.full-band'), left623=page623?.lastElementChild;
if(!left623?.matches('.column-band')||!band623||!left623.querySelector('a[href$="_BankAngle"]'))throw Error('Figure 6.23 anchors');
const img623=f623.querySelector('img'), width623=img623.getBoundingClientRect().width*.75;
img623.style.width=(width623*.70)+'pt'; f623.classList.add('side-caption'); f623.style.setProperty('--art-width',(width623*.70)+'pt'); f623.style.alignItems='start';
f623.querySelector('figcaption').style.cssText='text-align:left;margin:0;align-self:start;max-width:none;';
const base623=page623.getBoundingClientRect();
band623.dataset.fig623Float='true';band623.style.cssText='position:absolute;left:0;width:100%;margin:0;';page623.style.position='relative';page623.append(band623);
const h623=band623.getBoundingClientRect().height;
band623.style.top=(940-h623)+'px';
const fbox623=band623.getBoundingClientRect(), cap623=f623.querySelector('figcaption').getBoundingClientRect();
const rr623=document.createRange();rr623.selectNodeContents(left623);
const rb623=Math.max(...[...rr623.getClientRects()].filter(r=>r.width>2).map(r=>r.bottom));
console.log('F623 audit '+JSON.stringify({page:pList().indexOf(page623)+1,width623,art:img623.getBoundingClientRect().width*.75,top:fbox623.top-base623.top,bottom:fbox623.bottom-base623.top,caption:[cap623.left,cap623.top-base623.top,cap623.height],textBottom:rb623-base623.top,oldFirst:old623.firstElementChild?.className,oldHeight:old623.getBoundingClientRect().height}));
if(rb623>fbox623.top-8||fbox623.bottom>base623.top+941)throw Error('F623 collision');

 {
const [p3,p4,p5,p6]=pList().slice(2,6);
const b3=p3.lastElementChild,flow4=p4.querySelector('.physical-flow'),left4=flow4?.firstElementChild,right4=flow4?.lastElementChild,
 b5=p5.firstElementChild,b6=p6.firstElementChild;
const art4=left4?.querySelector('figure[id$=_StopLight]'), artImg4=art4?.querySelector('img'), sign4=b5?.querySelector('#m58303--fs-id1165038025011'),
 sol4=sign4?.closest('.example'), stop4=b5?.querySelector('#m58303--fs-id1165037262704');
if(!art4||!artImg4||!sol4||!stop4||!b3.matches('.column-band')||!b6.matches('.column-band'))throw Error('S6.1 layout anchors missing');
const strategy4=left4.querySelector('#m58303--fs-id1165036980290');
const sourceText4=b5.textContent.replace(/\s+/g,'');
const lead4=[...sol4.children].filter(e=>e.matches('.keep-solution-start,.para,.equation'));
const starts4=lead4.filter(e=>!e.matches('.equation'));
const all4=[...starts4,stop4];
p4.dataset.trafficEquationSpacing='true';
const trafficStyle=document.createElement('style');trafficStyle.textContent='[data-traffic-equation-spacing] .equation{margin-block:2px!important} [data-traffic-equation-spacing] .keep-solution-start > .para{margin-bottom:2px!important} [data-traffic-equation-spacing] [data-traffic-cont] .example{margin-block:0!important;padding-block:0!important}';
document.head.append(trafficStyle);
const shell4=()=>document.createElement('div');
const oldImgWidth=artImg4.getBoundingClientRect().width;
const oldImgStyle=artImg4.getAttribute('style');
const capEnd=940;
const base4=flow4.getBoundingClientRect().top;
const shim4=document.createElement('div');shim4.setAttribute('aria-hidden','true');
const cutValid=(node)=>node===stop4||starts4.includes(node);
let win4=null;
for(const factor of [1,.99,.98,.97,.96,.95,.94]){
 if(factor<1){artImg4.style.width=(oldImgWidth*factor)+'px';artImg4.style.maxWidth='100%';}
 const artBottom=art4.getBoundingClientRect().bottom-base4;
 shim4.style.height=Math.ceil(artBottom+9)+'px';right4.prepend(shim4);
 for(const end of all4.slice(1).reverse()){
   for(const split of all4.filter(x=>x===end||x.compareDocumentPosition(end)&Node.DOCUMENT_POSITION_FOLLOWING).reverse()){
      if(!cutValid(split)||!cutValid(end))continue;
      const l=shell4(),r=shell4();l.dataset.trafficCont="true";r.dataset.trafficCont="true";l.append(copyPart(b5,null,split));
      if(split!==end)r.append(copyPart(b5,split,end));
      const after=copyPart(b5,end,null);
      if(sourceText4!==(l.textContent+r.textContent+after.textContent).replace(/\s+/g,''))continue;
      left4.append(l);if(r.textContent.trim())right4.append(r);
      const bottoms=[left4,right4].map(e=>e.getBoundingClientRect().bottom-base4);
      const fit=bottoms.every(n=>n<=capEnd);
      l.remove();r.remove();
      if(fit&&(!win4||all4.indexOf(end)>win4.score)){
         win4={l,r,after,factor,score:all4.indexOf(end),split,end,bottoms,shim:shim4.style.height};
      }
   }
   if(win4?.end===stop4)break;
 }
 shim4.remove();
 if(win4?.end===stop4)break;
}
if(win4){
 if(oldImgStyle===null)artImg4.removeAttribute('style');else artImg4.setAttribute('style',oldImgStyle);
 if(win4.factor<1){artImg4.style.width=(oldImgWidth*win4.factor)+'px';artImg4.style.maxWidth='100%';}
 left4.append(win4.l);if(win4.r.textContent.trim()){shim4.style.height=win4.shim;right4.append(shim4,win4.r);}
 b5.replaceChildren(win4.after);
 console.log('S61-p4 '+JSON.stringify({throughSignificance:win4.end===stop4,factor:win4.factor,leftEnd:win4.l.textContent.trim().slice(-90),rightEnd:win4.r.textContent.trim().slice(-110),bottoms:win4.bottoms}));
}
const scan=(e)=>{const range=document.createRange();range.selectNodeContents(e);return [...range.getClientRects()].filter(t=>t.width>1&&t.height>0);};
let best3=null;
const w3=document.createTreeWalker(strategy4,NodeFilter.SHOW_TEXT);
const leftText3=[...b3.querySelectorAll('.para')].find(x=>x.id==='m58303--fs-id1165036980290');
const r3=document.createRange();
if(strategy4&&leftText3&&!leftText3.textContent.trim()){
 for(let n=w3.nextNode();n;n=w3.nextNode()){
  if(n.parentElement.closest('h4,h5,a,mjx-container,math,svg'))continue;
  const match=n.data.match(/[.!?][”’"]?\s/);
  if(!match)continue;
  r3.selectNodeContents(strategy4);r3.setEnd(n,match.index+match[0].length);
  const frag=r3.cloneContents();
  if(!frag.textContent.trim()||frag.querySelector('figure'))break;
  leftText3.append(frag);
  const g3=b3.getBoundingClientRect(), limit3=p3.getBoundingClientRect().top+941;
  const ok3=scan(b3).every(q=>q.right<=g3.right+(q.width<4?3:1)&&q.bottom<=limit3);
  if(ok3){r3.deleteContents();leftText3.dataset.shortStrategyStart='true';best3=leftText3.textContent.trim().length;}
  else leftText3.replaceChildren();
  break;
 }
}
console.log('S61-p3 '+JSON.stringify({moved:best3,remainingRight:Math.round(p3.getBoundingClientRect().top+945-Math.max(...scan(b3).filter(q=>q.left>b3.getBoundingClientRect().left+360).map(q=>q.bottom)))}));
if(win4){
 const box=p5.getBoundingClientRect();const sibling=b5.nextElementSibling;const height5=Math.floor(944-(b5.getBoundingClientRect().top-box.top)-sibling.getBoundingClientRect().height);
 const first6=b6.querySelector('#m58303--fs-id1165036826149'), stage6=first6?.nextElementSibling;
 const saved5=b5.getAttribute('style'); 
 if(first6&&stage6&&height5>250){
  const original6=b6.textContent.replace(/\s+/g,'');
  b5.style.columnFill='auto';b5.style.height=height5+'px';
  let win5=null;
  const handoffs=[stage6,...options(b6).slice(0,14)].filter(e=>e===stage6||!!(stage6.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING));
  for(const c of [...new Set(handoffs)]){
    const part=shell4();part.dataset.backAcrossFigure=sibling.querySelector('figure').id;part.append(copyPart(b6,null,c)); 
    const rest=copyPart(b6,c,null);
    const value=part.textContent.trim();
    if(part.querySelector('figure,img,.note')||value.length<70||/\b(given by|states that|thus|gives)[:,]?\s*$/i.test(value)||(part.textContent+rest.textContent).replace(/\s+/g,'')!==original6)continue;
    b5.append(part);
    const g=b5.getBoundingClientRect(), ok=scan(b5).every(z=>z.right<=g.right+(z.width<4?3:1)&&z.bottom<=g.bottom+1);
    if(ok&&(!win5||value.length>win5[0].textContent.trim().length))win5=[part,rest];
    part.remove();
  }
  if(win5){b5.append(win5[0]);b6.replaceChildren(win5[1]);console.log('S61-p5 '+JSON.stringify({moved:win5[0].textContent.trim().length,tail:win5[0].textContent.trim().slice(-85)}));}
  else if(saved5===null)b5.removeAttribute('style');else b5.setAttribute('style',saved5);
 }
}
}
const f611=ch.querySelector('#m58304--CNX_UPhysics_06_02_FrictGraph');
const pg611=f611.closest('.layout-page'), figBand611=f611.closest('.full-band'), body611=figBand611.previousElementSibling, np611=pg611.nextElementSibling;
const eqP611=[...np611.querySelectorAll('.para')].find(n=>n.textContent.trim().startsWith('Equation 6.1 and Equation 6.2'));
const nb611=eqP611?.closest('.column-band');
if(!eqP611||!body611?.matches('.column-band')||!nb611)throw Error('F611 anchors');

const bp611=body611.querySelector('#m58304--fs-id1165038339466').parentElement;
const entry611=eqP611.parentElement, start611=[...entry611.children].indexOf(eqP611);
const tw611=document.createTreeWalker(eqP611,NodeFilter.SHOW_TEXT);let a611;
while(a611=tw611.nextNode())if(a611.data.includes('For example,'))break;
if(!a611)throw Error('F611 missing sentence start');
const r611=document.createRange();r611.selectNodeContents(eqP611);r611.setStart(a611,a611.data.indexOf('For example,'));
const tail611=eqP611.cloneNode(false);tail611.removeAttribute('id');tail611.append(r611.extractContents());eqP611.after(tail611);
const floor611=np611.querySelector('#m58304--fs-id1165037986657');
const fw611=document.createTreeWalker(floor611,NodeFilter.SHOW_TEXT);let t611;
while(t611=fw611.nextNode())if(t611.data.includes('If the coefficient'))break;
if(!t611)throw Error('F611 sentence boundary after weight');
const q611=document.createRange();q611.selectNodeContents(floor611);q611.setStart(t611,t611.data.indexOf('If the coefficient'));
const fTail611=floor611.cloneNode(false);fTail611.removeAttribute('id');fTail611.append(q611.extractContents());floor611.after(fTail611);
const splitAfter611=(p,phrase)=>{
 const rw=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);let node;
 while(node=rw.nextNode())if(node.data.includes(phrase))break;
 if(!node)return null;
 const rg=document.createRange();rg.selectNodeContents(p);rg.setStart(node,node.data.indexOf(phrase));
 const tail=p.cloneNode(false);tail.removeAttribute('id');tail.append(rg.extractContents());p.after(tail);return tail;
};
const nextTxt611=np611.querySelector('#m58304--fs-id1165038059086');
const afterMove611=splitAfter611(nextTxt611,'Once there is motion');
const lastTxt611=np611.querySelector('#m58304--fs-id1165037215450');
const afterSpeed611=splitAfter611(lastTxt611,'If the floor is lubricated');
if(!afterMove611||!afterSpeed611)throw Error('Friction backfill sentence anchors');
const sequence611=[...entry611.children].slice(start611);
pg611.style.position='relative';
figBand611.style.cssText='position:absolute;left:0;width:100%;margin:0;';
const note611=[...body611.querySelectorAll('.note')].find(e=>/Magnitude of Kinetic Friction/.test(e.textContent));
if(!note611)throw Error('Kinetic friction box absent');
const img611=f611.querySelector('img'), cap611=f611.querySelector('figcaption');
const save611=[f611,img611,cap611,figBand611,body611].map(e=>e.style.cssText);
const lim611=940, natural611=img611.getBoundingClientRect().width;
const w611=pg611.getBoundingClientRect().width;
const v611=[];
let winStyle611=null;
const safeLeft611=()=>{
 const page=pg611.getBoundingClientRect(), b=body611.getBoundingClientRect(),q=[...note611.getClientRects()].filter(x=>x.height>1);
 const rr=document.createRange();rr.selectNodeContents(body611);const els=[...rr.getClientRects()].filter(r=>r.width>1&&r.height>1);
 return {left:!!q.length&&q.every(x=>x.right<=b.left+b.width/2+1),note:q.map(x=>[Math.round(x.left-b.left),Math.round(x.top-page.top),Math.round(x.bottom-page.top)]), max:Math.round(Math.max(...els.map(e=>e.bottom-page.top))), art:(img611.getBoundingClientRect().width/natural611).toFixed(3), cap:Math.round(cap611.getBoundingClientRect().height)};
};
for(const setup of [{scale:1,tight:false,side:false},{scale:1,tight:true,side:false},{scale:.86,tight:false,side:true},{scale:.83,tight:false,side:true},{scale:.80,tight:false,side:true}]){
  for(const [i,e] of [f611,img611,cap611,figBand611,body611].entries())e.style.cssText=save611[i];
  body611.toggleAttribute('data-fit611-tight',setup.tight);
  pg611.querySelector('style[data-fit611-test]')?.remove();
  if(setup.tight){const style=document.createElement('style');style.dataset.fit611Test='true';style.textContent='[data-fit611-tight] .equation{margin-block:2px!important} [data-fit611-tight] .note .keep-solution-start > .para{margin-bottom:2px!important}';pg611.prepend(style);}
  if(setup.side){
   const aw=Math.min(natural611*setup.scale,w611-140);
   f611.classList.remove('side-caption');
   f611.style.cssText+=';display:grid;grid-template-columns:'+aw+'px minmax(0,1fr);align-items:start;gap:12px;text-align:left;margin:0';
   img611.style.cssText+=';width:100%;max-width:100%;height:auto;margin:0;display:block';
   cap611.style.cssText='margin:0;text-align:left;width:auto';
  }
  const h=figBand611.getBoundingClientRect().height;
  figBand611.style.top=(lim611-h)+'px';
  body611.style.cssText='column-fill:auto;height:'+(lim611-h-8)+'px;';
  const checks=safeLeft611();
  v611.push({setup,h:Math.round(h),...checks});
  if(checks.left&&!winStyle611){winStyle611={setup,css:[f611,img611,cap611,figBand611,body611].map(e=>e.style.cssText)};break;}
}
console.log('P15 kinetic box trials '+JSON.stringify(v611));
if(!winStyle611)throw Error('No complete left-column kinetic friction box fit');
const bodyBox611=pg611.getBoundingClientRect(), max611=940-figBand611.getBoundingClientRect().height;
figBand611.style.top=max611+'px';
body611.style.cssText='column-fill:auto;height:'+(max611-8)+'px;';
const over611=()=>{const t=pg611.getBoundingClientRect(), b=body611.getBoundingClientRect(), r=document.createRange();r.selectNodeContents(body611);return [...r.getClientRects()].some(q=>q.width>1&&(q.bottom>t.top+max611-7||q.right>b.right+1));};
let chosen611=0;
for(let i=0;i<sequence611.length;i++){
 const n=sequence611[i];
 if(!n.matches('.para,.equation'))break;
 n.dataset.fig611Backfill='true';bp611.append(n);
 console.log('F611 trial '+i+' '+over611());if(over611()){n.removeAttribute('data-fig611-backfill');entry611.insertBefore(n,sequence611[i+1]||null);break;}
 if(n.matches('.para')&&!/[:,]\s*$/.test(n.textContent.trim())&&!sequence611[i+1]?.matches('.equation'))chosen611=i+1;
}
for(let i=sequence611.length-1;i>=chosen611;i--){const n=sequence611[i];if(n.dataset.fig611Backfill){n.removeAttribute('data-fig611-backfill');entry611.insertBefore(n,sequence611[i+1]||null);}}
if(!chosen611)throw Error('F611 no clean first trial '+sequence611.map(e=>[e.id,e.textContent.trim().slice(0,25)]));
const remain611=sequence611[chosen611];remain611.dataset.fig611Resume='true';
if(over611())throw Error('F611 upper collision');
console.log('F611 audit '+JSON.stringify({page:pList().indexOf(pg611)+1,top:max611,bottom:940,chosen611,moved:sequence611.slice(0,chosen611).map(e=>[e.id,e.textContent.trim().slice(0,55)]),remaining:remain611.textContent.trim().slice(0,90)}));

 {
 const [pc29,pc30,pc31]=pList().slice(28,31), [bc29,bc30,bc31]=[pc29,pc30,pc31].map(p=>p.firstElementChild);
 const a24=bc29.querySelector('figure[id$=_RightTurn]'),a25=bc30.querySelector('figure[id$=_Inertia]'),a26=bc31.querySelector('figure[id$=_Centrifuge]'),a27=bc31.querySelector('figure[id$=_Coriolis]');
 const c30=bc30.querySelector('#m58305--fs-id1165039290290');
 const c31=bc31.querySelector('#m58305--fs-id1165039044955');
 if(!a24||!a25||!a26||!a27||!c30||!c31)throw Error('Coriolis section reflow anchors');
 const oldText=[bc29,bc30,bc31].map(d=>d.textContent).join('').replace(/\s+/g,'');
 const cg=(holder,right)=>{const f=document.createElement('div');f.append(holder);if(right)f.append(right);return f;};
 const floatTop=(pg,sel)=>{
   const root=pg.firstElementChild;root.style.position='relative';
   const img=pg.querySelector(sel);img.style.cssText+=';position:absolute;right:0;top:0;width:calc((100% - 21pt) / 2);margin:0;break-before:auto;';
   const h=img.getBoundingClientRect().height;root.style.minHeight=h+'px';
   const shim=document.createElement('div');shim.setAttribute('aria-hidden','true');shim.style.height=Math.ceil(h+10)+'px';
   return [shim,h];
 };
 const s29=localPage([copyPart(bc29,null,null),copyPart(bc30,null,c30)],[]);
 pc29.before(s29);
 const [,h24]=floatTop(s29,'figure[id$=_RightTurn]');
 const s30=localPage([copyPart(bc30,c30,null),copyPart(bc31,null,c31)],[]);
 pc30.before(s30);
 const [shim,h25]=floatTop(s30,'figure[id$=_Inertia]');
 const tail31=copyPart(bc31,c31,null);
 const get=(p)=>p.querySelector('.physical-flow-col:first-child').getBoundingClientRect().height;
 if(!fitsLocal(s29)||!fitsLocal(s30)||get(s29)>941||get(s30)>941||h24>941||h25>941) {
   console.log('Coriolis fit failed '+JSON.stringify([get(s29),get(s30),h24,h25]));
   s29.remove();s30.remove();
 }else{
    bc31.replaceChildren(tail31);
    bc31.style.columnFill='auto';bc31.style.height=Math.floor(pc31.getBoundingClientRect().top+945-bc31.getBoundingClientRect().top)+'px';
    a27.style.breakBefore='column';
    const para=bc31.querySelector('#m58305--fs-id1165039044955'), tw=document.createTreeWalker(para,NodeFilter.SHOW_TEXT), rr=document.createRange();
    let best=null;const right=s30.querySelector('.physical-flow-col:last-child');right.append(shim);
    for(let n=tw.nextNode();n;n=tw.nextNode()){
      if(n.parentElement.closest('a,svg,mjx-container,math'))continue;
      for(const m of n.data.matchAll(/[.!?]\s+(?=[A-Z])/g)){
        rr.selectNodeContents(para);rr.setEnd(n,m.index+m[0].length);
        const first=para.cloneNode(false);first.removeAttribute('id');first.append(rr.cloneContents());
        if(first.querySelector('a[href$=Coriolis]')||first.textContent.trim().length<96)continue;
        right.append(first);
        if(right.getBoundingClientRect().height<=940)best=[first,n,m.index+m[0].length];
        first.remove();
      }
    }
    if(best){rr.selectNodeContents(para);rr.setEnd(best[1],best[2]);rr.deleteContents();right.append(best[0]);}
    else shim.remove();
    if(!bandFits(pc31,bc31))throw Error('Coriolis page31 spill');
    if((s29.textContent+s30.textContent+bc31.textContent).replace(/\s+/g,'')!==oldText)throw Error('Coriolis source order');
    pc29.remove();pc30.remove();
    console.log('Coriolis reflow '+JSON.stringify({left29:get(s29),left30:get(s30),f24:h24,f25:h25,paragraphBeginningOn30:best?.[0].textContent.trim().length??0}));
 }
}
const f629=ch.querySelector('#m58306--CNX_UPhysics_06_04_BobSled'), p629=f629.closest('.layout-page'), orig629=f629.closest('.column-band');
if(!orig629)throw Error('F629 not in columns');
let best629;
for(const cut629 of options(orig629).reverse()){
 const candidate=localPage([copyPart(orig629,null,cut629)],[copyPart(orig629,cut629,null)]);
 orig629.before(candidate); 
 // The current section heading remains in its original full-width opening band.
 const flow=candidate.firstElementChild, right=flow.lastElementChild, left=flow.firstElementChild, f=candidate.querySelector('#'+f629.id);
 flow.style.position='relative';
 f.style.cssText+=';position:absolute;right:0;top:0;width:calc((100% - 21pt) / 2);margin:0;break-before:auto;';
 const fr=f.getBoundingClientRect(), top=flow.getBoundingClientRect().top, shim=document.createElement('div');
 shim.setAttribute('aria-hidden','true');shim.style.height=Math.ceil(fr.bottom-top+12)+'px';right.prepend(shim);
 if(Math.abs(fr.left-right.getBoundingClientRect().left)<1 && fitsLocal(p629) && left.getBoundingClientRect().bottom<=p629.getBoundingClientRect().top+938&&right.getBoundingClientRect().bottom<=p629.getBoundingClientRect().top+938){
  const children=[...candidate.children];candidate.before(...children);candidate.remove();orig629.remove();
  best629={page:pList().indexOf(p629)+1,cut:cut629.textContent.trim().slice(0,60),figure:[fr.width,fr.height],height:[left.getBoundingClientRect().height,right.getBoundingClientRect().height],top:top-p629.getBoundingClientRect().top};break;
 }
 candidate.remove();
}
if(!best629)throw Error('F629 no place');
console.log('F629 '+JSON.stringify(best629));


const next629=p629.nextElementSibling, wind629=next629.querySelector('img[src*=WindTunnel]')?.closest('figure'), right629=p629.querySelector('.physical-flow-col:last-child');
const para629=[...next629.querySelectorAll('.para')].find(e=>e.textContent.trim().startsWith('The drag coefficient can depend upon velocity'));
if(!para629||!right629)throw Error('F629 continuation anchors');
const holder629=para629.parentElement, after629=para629.nextElementSibling;
const stub629=document.createElement('span');stub629.dataset.fig629Restore='true';para629.before(stub629);
para629.dataset.fig629Backfill='true';right629.append(para629);
if(!fitsLocal(p629)||right629.getBoundingClientRect().bottom>p629.getBoundingClientRect().top+938){para629.removeAttribute('data-fig629-backfill');stub629.before(para629);stub629.remove();}
console.log('F629 backfill '+JSON.stringify({moved:para629.closest('.layout-page')===p629,wind:wind629?.id,right:right629.getBoundingClientRect().bottom-p629.getBoundingClientRect().top}));

const figureGapAudit=[];
 for(const [i,p] of pList().entries()){
   const band=p.firstElementChild;
   if(p.children.length!==1||!band?.matches('.column-band'))continue;
   const b=band.getBoundingClientRect(),pr=p.getBoundingClientRect(),end=pr.top+945,middle=b.left+b.width/2;
   const figs=[...band.querySelectorAll('figure')].filter(f=>!f.closest('.exercise,.note')&&!f.classList.contains('wide'));
   if(figs.length!==1)continue;
   const f=figs[0],r=f.getBoundingClientRect();
   if(r.left<middle-1||r.width<90||r.height<85)continue;
   const walk=document.createTreeWalker(band,NodeFilter.SHOW_TEXT),rr=document.createRange();let n;
   let leftEnd=b.top,rightEnd=r.bottom;
   while(n=walk.nextNode()){
     if(!n.data.trim()||n.parentElement.closest('svg,math,style'))continue;
     rr.selectNodeContents(n);
     for(const t of rr.getClientRects()){if(t.width<1)continue;if(t.left<middle)leftEnd=Math.max(leftEnd,t.bottom);else rightEnd=Math.max(rightEnd,t.bottom);}
   }
   if(end-leftEnd>75&&r.height>Math.max(45,(end-rightEnd)*.35))
     figureGapAudit.push({page:i+1,figure:f.id,caption:f.querySelector('figcaption strong')?.textContent.trim(),leftGap:Math.round((end-leftEnd)*.75),rightGap:Math.round((end-rightEnd)*.75),topOffset:Math.round((r.top-b.top)*.75),context:f.closest('.example')?.querySelector('h3')?.textContent.trim()??'body'});
 }


 const ex63Audit={};
 {
   const id='m58303--fs-id1165038187326', textId='m58303--fs-id1165037866725';
   const selected=[...ch.querySelectorAll('#'+id)].find(e=>e.querySelector('#'+textId));
   const prompt=selected?.querySelector('#'+textId), label=selected?.querySelector('h3');
   const fig=ch.querySelector('figure#m58303--CNX_UPhysics_06_01_Scale');
   const strat=ch.querySelector('#m58303--fs-id1165038270338');
   const origin=prompt?.closest('.layout-page'), target=origin?.previousElementSibling;
   const dst=target?.lastElementChild, band=prompt?.closest('.column-band,.full-band');
   const old=dst?.getAttribute('style');
   if(!origin||!dst?.matches('.column-band')||!fig||!strat||!label||fig.closest('.layout-page')!==origin||strat.closest('.layout-page')!==origin)throw Error('Example 6.3 first two page anchors changed');
   const b=dst.getBoundingClientRect(), bottom=target.getBoundingClientRect().top+945;
   dst.style.columnFill='auto';dst.style.height=Math.floor(bottom-b.top)+'px';
   const block=document.createElement('div');block.className='example';block.style.breakInside='avoid';
   block.append(label.cloneNode(true),prompt.cloneNode(true));
   dst.append(block);
   if(!bandFits(target,dst)||block.getBoundingClientRect().left<dst.getBoundingClientRect().left+dst.getBoundingClientRect().width/2||
      !block.querySelector('h3')||!block.querySelector('#'+textId)){
     block.remove();if(old===null)dst.removeAttribute('style');else dst.setAttribute('style',old);
     ex63Audit.promptMoved=false;
   }else{
     const art=fig.cloneNode(true);const artW=art.querySelector('img');
     art.classList.remove('wide','side-caption');art.style.cssText='margin:8pt 0 0;text-align:left;display:block';
     artW.style.cssText+=';width:235pt;max-width:100%;height:auto';
     art.querySelector('figcaption').style.cssText='margin-top:4pt;text-align:left;';
     block.append(art);
     const room=Math.round((bottom-block.getBoundingClientRect().top)*.75);
     if(bandFits(target,dst)&&art.getBoundingClientRect().left>=dst.getBoundingClientRect().left+dst.getBoundingClientRect().width/2){
       fig.remove();ex63Audit.figureMoved=true;
       const fBand=[...origin.children].find(b=>!nontrivial(b));
       if(fBand)fBand.remove();
     }else{
       ex63Audit.areaPts=room;ex63Audit.figureBlockPts=Math.round(art.getBoundingClientRect().height*.75);
       art.remove();ex63Audit.figureMoved=false;
     }
     ex63Audit.promptMoved=true;
     ex63Audit.promptPage=pList().indexOf(target)+1;
     ex63Audit.strategyPage=pList().indexOf(origin)+1;
     block.id=id;
     label.remove();prompt.remove();
     if(!nontrivial(band))band.remove();
   }
 }

 const getPageHeights=()=>[...ch.children].map(p=>Math.round(p.getBoundingClientRect().height*.75));
   for(const band of ch.querySelectorAll('[data-section-page-start].full-band')){
     const h=band.querySelector('h2');
     const src=h.dataset.sectionModuleId;
     if(!src && band.dataset.sectionPageStart==='review')continue; if(!src)throw Error('No module for '+h.textContent);
     const wrapper=h.closest('.module');
     for(const el of ch.querySelectorAll('[id="'+src+'"]'))el.removeAttribute('id');
     wrapper.id=src;
   }
   const seen=new Set();
   for(const e of ch.querySelectorAll('[id]')){
     if(seen.has(e.id))e.removeAttribute('id');else seen.add(e.id);
   }
   const listItems=new Set();
   for(const li of ch.querySelectorAll('li')){
     if(listItems.has(li.dataset.printItem))li.style.listStyleType='none';
     listItems.add(li.dataset.printItem);
   }
   {
 const p7=pList()[6], p8=pList()[7], a7=p7.lastElementChild,s8=p8.firstElementChild;
 if(a7?.matches('.column-band')&&s8?.matches('.column-band')&&s8.textContent.trim().startsWith('Solution')){
  const h7=Math.floor(p7.getBoundingClientRect().top+945-a7.getBoundingClientRect().top);
  const style=a7.getAttribute('style');a7.style.columnFill='auto';a7.style.height=h7+'px';
  const old=s8.textContent.replace(/\s+/g,'');
  const opts=[...options(s8)].filter(n=>!n.matches('.equation')&&!n.previousElementSibling?.matches('h4,h5')).slice(0,35);
  let best=null;
  for(const c of opts){
   const part=document.createElement('div');part.append(copyPart(s8,null,c));const tail=copyPart(s8,c,null), value=part.textContent.trim();
   if(value.length<100||part.querySelector('figure,img')||/\b(Solution|Significance|Example\s+\d+\.\d+|yielding|gives|thus|we find that)\s*[:,]?\s*$/i.test(value)||(value+tail.textContent).replace(/\s+/g,'')!==old)continue;
   a7.append(part);const yes=bandFits(p7,a7);part.remove();if(yes&&(!best||part.textContent.length>best[0].textContent.length))best=[part,tail];
  }
  if(best){a7.append(best[0]);s8.replaceChildren(best[1]);console.log('S61-p7 '+JSON.stringify([best[0].textContent.trim().length,best[0].textContent.trim().slice(-95)]));}
  else if(style===null)a7.removeAttribute('style');else a7.setAttribute('style',style);
 }
}

{
 const [p6,p7,p8,p9,p10]=pList().slice(5,10);
 const strat=p7.querySelector('#m58303--fs-id1165038270338'), f65=p6.querySelector('figure[id$=_Scale]'),
   host=f65?.closest('.example'), b6=host?.closest('.column-band');
 if(!strat||!f65||!host||!b6)throw Error('Example 6.3 strategy anchors');
 const bounds=(n)=>{const rr=document.createRange();rr.selectNodeContents(n);return [...rr.getClientRects()].filter(x=>x.width>1&&x.height>1);};
 const w=document.createTreeWalker(strat,NodeFilter.SHOW_TEXT), cuts=[];let nn;
 while(nn=w.nextNode()){
   if(nn.parentElement.closest('h4,h5,a,math,mjx-container,svg,strong,em'))continue;
   for(const m of nn.data.matchAll(/\s+/g)){
     const ix=m.index+m[0].length;
     if(ix<nn.data.length)cuts.push([nn,ix,/[.!?;]["')’”]*\s*$/.test(nn.data.slice(0,ix))]);
   }
 }
 const range=document.createRange(), lim6=p6.getBoundingClientRect().top+940, beginX=f65.getBoundingClientRect().left;
 let best6=null;const choices=[];
 for(const [n,ix,pleasant] of cuts){
   range.selectNodeContents(strat);range.setEnd(n,ix);
   const span=strat.cloneNode(false);span.removeAttribute('id');span.append(range.cloneContents());
   const length=span.textContent.trim().length;
   if(length<100||strat.textContent.trim().length-length<125)continue;
   host.append(span);
   const rr=bounds(span).filter(x=>x.width>3);
   const fits=rr.length>0&&rr.every(x=>x.left>=beginX-2&&x.bottom<=lim6)&&bandFits(p6,b6);
   const levels=[];for(const t of rr.map(r=>r.top).sort((a,b)=>a-b))if(!levels.length||t-levels.at(-1)>8)levels.push(t);const bodyLines=levels.length-1;
   span.remove();
   if(fits&&bodyLines>=3){choices.push({n,ix,span,length,bodyLines,pleasant});best6=choices.at(-1);}
 }
 if(!best6)throw Error('No substantive clean Strategy start fits p6');
 const same=choices.filter(c=>c.pleasant&&best6.bodyLines-c.bodyLines<=1);
 if(same.length)best6=same.at(-1);else {const smooth=choices.filter(c=>best6.bodyLines===c.bodyLines&&!/\b(as well as|and|the|of|to|a)\s*$/i.test(c.span.textContent.trim()));if(smooth.length)best6=smooth.at(-1);}
 range.selectNodeContents(strat);range.setEnd(best6.n,best6.ix);range.deleteContents();
 if(strat.id){best6.span.id=strat.id;strat.removeAttribute('id');}
 host.append(best6.span);
 ex63Audit.strategyPage=6;ex63Audit.strategyOpeningLines=best6.bodyLines;
 console.log('S61 strategy '+JSON.stringify({lines:best6.bodyLines,end:best6.span.textContent.trim().slice(-100)}));
 const figure=p8.querySelector('figure#m58303--CNX_UPhysics_06_01_Table')||[...p8.querySelectorAll('figure[id]')].find(e=>/^Figure 6\.6\b/.test(e.textContent.trim().replace(/\s+/g,' ')));
 const old66=figure?.closest('.full-band'),cur8=p8.querySelector(':scope > .column-band'), src9=p9.firstElementChild;
 if(!figure||!old66||!cur8?.matches('.column-band')||!src9?.matches('.column-band'))throw Error('Figure 6.6 top and backfill anchors '+JSON.stringify([figure?.id,cur8?.className,...[p8,p9,p10].map(p=>[...p.children].map(e=>[e.className,e.textContent.trim().slice(0,70)]))]));
 const touch=document.createElement('span');touch.dataset.f66Home='true';touch.setAttribute('aria-hidden','true');cur8.append(touch);old66.remove();
 const top=document.createElement('div');top.className='full-band';top.style.cssText='padding:3pt 0 9pt';
 figure.dataset.f66Top='true';figure.classList.remove('side-caption');figure.classList.add('wide');
 figure.style.cssText='display:grid;grid-template-columns:minmax(0,56%) minmax(0,1fr);align-items:start;gap:14pt;text-align:left;margin:0;break-before:auto';
 const figs=figure.querySelectorAll('img');if(figs.length!==1)throw Error('Figure 6.6 artwork shape');
 figs[0].style.cssText+=';display:block;width:100%;max-width:100%;height:auto;margin:auto;';
 const cap=figure.querySelector('figcaption');cap.style.cssText='margin:0;text-align:left;width:auto;';
 top.append(figure);p8.prepend(top);
 const topBox=top.getBoundingClientRect(), bb=cur8.getBoundingClientRect();
 const capacity8=Math.floor(p8.getBoundingClientRect().top+945-bb.top);
 if(capacity8<370)throw Error('Figure 6.6 consumes too much of p8 '+capacity8);
 cur8.style.columnFill='auto';cur8.style.height=capacity8+'px';
 const oldText9=src9.textContent.replace(/\s+/g,'');
 const opts9=[...options(src9)].filter(n=>!n.matches('.equation')&&!n.previousElementSibling?.matches('h4,h5')).slice(0,40);
 let best8=null;
 for(const cut of opts9){
   const part=document.createElement('div');part.append(copyPart(src9,null,cut));const tail=copyPart(src9,cut,null);
   const txt=part.textContent.trim();
   if(!txt.startsWith('Strategy')||part.querySelector('figure,img,.exercise,.note')||/\b(Solution|Significance|Example\s+\d+\.\d+|gives|we obtain|following|we find that)\s*[:,]?\s*$/i.test(txt)||(txt+tail.textContent).replace(/\s+/g,'')!==oldText9)continue;
   cur8.append(part);const ok=bandFits(p8,cur8);part.remove();
   if(ok&&(!best8||txt.length>best8[0].textContent.trim().length))best8=[part,tail];
 }
 if(!best8)throw Error('No meaningful p9 continuation fits under Figure 6.6');
 cur8.append(best8[0]);src9.replaceChildren(best8[1]);
 // Keep the Atwood example prompt with Figure 6.7; pull only independent complete paragraphs from the following page if they begin its Strategy and keep its figure on p9.
 const from10=p10.firstElementChild;
 if(p9.children.length===1&&p10.children.length===1&&from10?.matches('.column-band')&&!from10.querySelector('[style*="position: absolute"]')){
   const existing=src9.getAttribute('style'), qbox=src9.getBoundingClientRect();
   src9.style.columnFill='auto';src9.style.height=Math.floor(p9.getBoundingClientRect().top+945-qbox.top)+'px';
   let win9=null;
   const reduced=from10.textContent.replace(/\s+/g,'');
   for(const c of [...options(from10)].filter(n=>!n.matches('.equation')).slice(0,18)){
     const part=document.createElement('div');part.append(copyPart(from10,null,c));const tail=copyPart(from10,c,null),txt=part.textContent.trim();
     if(!txt.startsWith('Strategy')||txt.length<100||part.querySelector('figure,img,.note')||/\b(Example\s+\d+\.\d+|Solution|Significance|we obtain|given by|following|which gives)\s*[:,]?\s*$/i.test(txt)||(txt+tail.textContent).replace(/\s+/g,'')!==reduced)continue;
     src9.append(part);const fits=bandFits(p9,src9);part.remove();
     if(fits&&(!win9||txt.length>win9[0].textContent.trim().length))win9=[part,tail];
   }
   if(win9){src9.append(win9[0]);from10.replaceChildren(win9[1]);console.log('S61 p9 continuation '+win9[0].textContent.trim().length);}
   else if(existing===null)src9.removeAttribute('style');else src9.setAttribute('style',existing);
 }
 console.log('F66 top '+JSON.stringify({height:topBox.height,remaining:capacity8,backfilled:best8[0].textContent.trim().length,tail:best8[0].textContent.trim().slice(-110)}));
 const unique=new Set();
 for(const e of ch.querySelectorAll('[id]')){if(unique.has(e.id))e.removeAttribute('id');else unique.add(e.id);}
}
{
 const [p8,p9]=pList().slice(7,9);
 const b8=p8.querySelector(':scope > .column-band');
 const box9=[...p9.querySelectorAll('.check-understanding')].find(e=>e.textContent.trim().startsWith('Check Your Understanding 6.2'));
 if(!b8||!box9)throw Error('CYU6.2 anchors missing');
 const bounds=new DOMRectReadOnly(...[0,0,0,0]);
 const range=document.createRange();
 const b8r=b8.getBoundingClientRect(), t8=p8.getBoundingClientRect().top, cut=t8+944, middle=b8r.left+b8r.width/2;
 range.selectNodeContents(b8);
 const rightBefore=Math.max(...[...range.getClientRects()].filter(q=>q.width>1&&q.left>middle).map(q=>q.bottom));
 const origin=box9.parentNode, next=box9.nextSibling, before=box9.getBoundingClientRect().height;
 const save=box9.getAttribute('style');box9.style.breakInside='avoid';
 b8.append(box9);
 const ar=[...box9.getClientRects()].filter(q=>q.height>1);
 const fits=ar.length===1&&ar[0].left>middle&&ar[0].right<=b8r.right+1&&ar[0].bottom<=cut&&bandFits(p8,b8);
 console.log('CYU6.2 targeted '+JSON.stringify({fits,availablePt:Math.round((cut-rightBefore)*.75),heightPt:Math.round(before*.75),frags:ar.map(q=>[Math.round(q.left-b8r.left),Math.round(q.top-t8),Math.round(q.bottom-t8)])}));
 if(!fits){origin.insertBefore(box9,next);if(save===null)box9.removeAttribute('style');else box9.setAttribute('style',save);}
}
{
 const [old9,p10,p11,p12]=pList().slice(8,12);
 const b9=old9.firstElementChild,b10=p10.firstElementChild,b11=p11.firstElementChild;
 const figureId='m58303--CNX_UPhysics_06_01_Atwood';
 const f67=b9.querySelector('#'+figureId);
 if(!f67||[b9,b10,b11].some(b=>!b.matches('.column-band')))throw Error('Atwood reflow prerequisites');
 const to=document.createElement('div');
 const pageMark=document.createElement('span');pageMark.dataset.atwoodBoundary='true';to.append(...[...b9.childNodes].map(n=>n.cloneNode(true)),pageMark,...[...b10.childNodes].map(n=>n.cloneNode(true)));
 const sourceStr=to.textContent.replace(/\s+/g,'');
 const choose=(dom)=>[...dom.querySelectorAll('[data-atwood-boundary],.example,.note,.para,.equation,.keep-solution-start,h3,h4,figure')].filter(n=>{
   if(n.parentElement.closest('.note,.equation,.para,.keep-solution-start,figure,li,table'))return false;
   if(n.matches('h3,h4')&&n.parentElement.matches('.example'))return false;
   if(n.previousElementSibling?.matches('h3,h4'))return false;
   if(n.matches('.equation')&&n.previousElementSibling?.matches('.para'))return false;
   return n.hasAttribute('data-atwood-boundary')||n.textContent.trim()||n.querySelector('img,mjx-container');
 });
 const fSource=to.querySelector('#'+figureId);
 const cuts=choose(to).filter(n=>n!==fSource&&!!(fSource.compareDocumentPosition(n)&Node.DOCUMENT_POSITION_FOLLOWING));
 const coherent=(str)=>!/\b(Solution|Strategy|Significance|Example\s+\d+\.\d+|we obtain|yields|we have|follows|thus|gives|equations)\s*[:,]?\s*$/i.test(str.trim());
 const heightLimit=938;
 let win=null;
 for(const end of [...cuts,null].reverse()){
   for(const split of [...cuts].filter(c=>c!==end&&(!end||!!(c.compareDocumentPosition(end)&Node.DOCUMENT_POSITION_FOLLOWING))).reverse()){
     const l=copyPart(to,null,split), r=copyPart(to,split,end);
     if(!coherent(l.textContent)||!coherent(r.textContent))continue;
     const tail=end?copyPart(to,end,null):document.createDocumentFragment();
     if(!tail.textContent.trim()||(l.textContent+r.textContent+tail.textContent).replace(/\s+/g,'')!==sourceStr)continue;
     const cand=localPage([l],[r]);old9.before(cand);const physical=cand.firstElementChild;
     physical.style.position='relative';
     const f=cand.querySelector('#'+figureId), left=physical.firstElementChild,right=physical.lastElementChild;
     if(!f||f.closest('.physical-flow-col')!==left){cand.remove();continue;}
     f.style.cssText+=';position:absolute;right:0;top:0;width:calc((100% - 21pt) / 2);margin:0;break-before:auto;';
     const box=f.getBoundingClientRect(), gap=document.createElement('div');
     gap.setAttribute('aria-hidden','true');gap.style.height=Math.ceil(box.bottom-physical.getBoundingClientRect().top+10)+'px';
     right.prepend(gap);
     if(fitsLocal(cand)&&[left,right].every(c=>c.getBoundingClientRect().height<=heightLimit)&&f.getBoundingClientRect().left>=right.getBoundingClientRect().left-1){
       win=[cand,tail,left.getBoundingClientRect().height,right.getBoundingClientRect().height];break;
     }
     cand.remove();
   }
   if(win)break;
 }
 if(!win)throw Error('Atwood figure and proof continuation did not fit');
 win[0].querySelector('[data-atwood-boundary]')?.remove();
 win[1].querySelector('[data-atwood-boundary]')?.remove();
 b10.replaceChildren(win[1]);old9.remove();
 const news=win[0].textContent.trim();
 console.log('Atwood p9 '+JSON.stringify({l:win[2],r:win[3],through:news.slice(-110),ex66:/Example\s*6\.6/.test(news)}));
 const next=b11.querySelector('figure,table');
 const ex7=[...b11.querySelectorAll('.example')].find(e=>/^Example 6\.7/.test(e.textContent.trim()));
 const blocker=ex7||next;
 const opt=choose(b11).filter(n=>!blocker||n===blocker||!!(n.compareDocumentPosition(blocker)&Node.DOCUMENT_POSITION_FOLLOWING));
 const old11=b11.textContent.replace(/\s+/g,'');
 let back=null;
 const p10Limit=Math.floor(p10.getBoundingClientRect().top+945-b10.getBoundingClientRect().top);
 b10.style.columnFill='auto';b10.style.height=p10Limit+'px';
 const holder=()=>document.createElement('div');
 for(const end of [...opt].reverse()){
  const bit=holder();bit.append(copyPart(b11,null,end));const tail=copyPart(b11,end,null);
  const val=bit.textContent.trim();
  if(val.length<60||bit.querySelector('figure,table,.exercise')||!coherent(val)||(val+tail.textContent).replace(/\s+/g,'')!==old11)continue;
  b10.append(bit);const fit=bandFits(p10,b10);bit.remove();
  if(fit){back=[bit,tail];break;}
 }
 if(back){b10.append(back[0]);b11.replaceChildren(back[1]);console.log('Atwood p10/backfill '+JSON.stringify({length:back[0].textContent.trim().length,through:back[0].textContent.trim().slice(-100)}));}
 else console.log('Atwood p10: no eligible p11 continuation fits');
 const more=document.createElement('div');
 const m10=document.createElement('span');m10.dataset.atwoodBoundary='next';
 more.append(...[...b10.childNodes].map(n=>n.cloneNode(true)),m10,...[...b11.childNodes].map(n=>n.cloneNode(true)));
 const complete=more.textContent.replace(/\s+/g,'');
 const endEx=[...more.querySelectorAll('.example')].find(e=>/^Example 6\.8/.test(e.textContent.trim()));
 if(!endEx)throw Error('Expected Example 6.8 stop');
 const moreCuts=[...new Set([...choose(more),...more.querySelectorAll('li')])].filter(n=>n===endEx||!!(n.compareDocumentPosition(endEx)&Node.DOCUMENT_POSITION_FOLLOWING))
  .sort((a,b)=>a===b?0:a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
 let winMore=null;
 for(const end of moreCuts.filter(n=>n!==m10&&!!(m10.compareDocumentPosition(n)&Node.DOCUMENT_POSITION_FOLLOWING)).reverse()){
   for(const split of moreCuts.filter(n=>n!==end&&!!(n.compareDocumentPosition(end)&Node.DOCUMENT_POSITION_FOLLOWING)).reverse()){
     const l=copyPart(more,null,split),r=copyPart(more,split,end), tail=copyPart(more,end,null);
     if(!coherent(l.textContent)||!coherent(r.textContent)||l.querySelector('figure')||r.querySelector('figure')||(l.textContent+r.textContent+tail.textContent).replace(/\s+/g,'')!==complete)continue;
     // Do not advance part of an upcoming example if all that arrives is a title followed by fewer than three body lines.
     if(/\bWhat Force Acts on a Model Helicopter\??\s*$/i.test(r.textContent.trim()))continue;
     const c=localPage([l],[r]);p10.before(c);
     const [L,R]=c.querySelectorAll('.physical-flow-col');const y=c.getBoundingClientRect().top;
     const rc=document.createRange();rc.selectNodeContents(c);
     const inside=[...rc.getClientRects()].filter(x=>x.width>2&&x.height>0).every(x=>x.bottom<y+944&&x.right<=c.getBoundingClientRect().right+1);
     if(inside&&fitsLocal(c)&&[L,R].every(e=>e.getBoundingClientRect().height<=941)){
       winMore=[c,tail,L.getBoundingClientRect().height,R.getBoundingClientRect().height];break;
     }
     c.remove();
   }
   if(winMore)break;
 }
 if(winMore){
   winMore[0].querySelector('[data-atwood-boundary]')?.remove();
   winMore[1].querySelector('[data-atwood-boundary]')?.remove();
   b11.replaceChildren(winMore[1]);p10.remove();
   console.log('p10 reflow continued '+JSON.stringify([winMore[2],winMore[3],winMore[0].textContent.trim().slice(-115)]));
 }
 console.log('Atwood downstream '+JSON.stringify([p11,p12].map(p=>[...p.children].map(b=>[b.className,b.textContent.trim().slice(0,48),b.textContent.trim().slice(-50)]))));
 const ids=new Set();for(const n of ch.querySelectorAll('[id]')){if(ids.has(n.id))n.removeAttribute('id');else ids.add(n.id);}
}
{
 const p10=pList()[9],left=p10.querySelector('.physical-flow-col:first-child');
 const blank=left&&[...left.querySelectorAll('.example:not([id])')].find(e=>e.children.length===1&&e.firstElementChild.matches('ol')&&!e.firstElementChild.children.length&&!e.textContent.trim()&&!e.querySelector('[id],img,math,mjx-container,svg,table,a'));
 if(!blank)throw Error('Exact empty example continuation has changed');
 blank.remove();
}
{
 const page=pList()[9], [left,right]=page.querySelectorAll('.physical-flow-col');
 const item=[...right.querySelectorAll('li')].find(n=>n.textContent.trim().startsWith('Here we are asked to find the average force'));
 const dst=[...left.querySelectorAll('.example ol')].find(n=>n.textContent.includes('We are given the initial and final velocities'));
 if(!dst||!item)throw Error('Part B source or destination missing');
 const y=page.getBoundingClientRect().top, room=940-(left.getBoundingClientRect().bottom-y);
 const full=item.cloneNode(true);dst.append(full);const fullHeight=left.getBoundingClientRect().bottom-y;full.remove();
 let moved='none', end=null;
 if(fullHeight<=940){dst.append(item);moved='whole';}
 else{
  const lead=[...item.querySelectorAll('.para')].find(n=>n.textContent.trim().startsWith('Here we are asked'));
  const walk=lead&&document.createTreeWalker(lead,NodeFilter.SHOW_TEXT), range=document.createRange();let best=null;
  if(walk)for(let tn=walk.nextNode();tn;tn=walk.nextNode()){
   if(tn.parentElement.closest('a,mjx-container,math,svg'))continue;
   for(const m of tn.data.matchAll(/[.!?]\)?\s+(?=[A-Z(])/g)){
    const pt=m.index+m[0].length;
    range.selectNodeContents(lead);range.setEnd(tn,pt);
    const chunk=lead.cloneNode(false);chunk.removeAttribute('id');chunk.append(range.cloneContents());
    const written=chunk.textContent.trim();
    if(written.length<90||/That is[.,:]\s*$/i.test(written)||lead.textContent.trim().length-written.length<80)continue;
    const test=item.cloneNode(false);test.removeAttribute('id');test.style.listStyleType='lower-alpha';test.append(chunk);dst.append(test);
    if(left.getBoundingClientRect().bottom-y<=940)best=[tn,pt,test,written];
    test.remove();
   }
  }
  if(best){range.selectNodeContents(lead);range.setEnd(best[0],best[1]);range.deleteContents();dst.append(best[2]);item.style.listStyleType='none';moved='opening';end=best[3].slice(-150);}
 }
 console.log('Part B fit '+JSON.stringify({roomPt:Math.round(room*.75),fullPt:Math.round((fullHeight-(940-room))*.75),moved,end,newBottom:left.getBoundingClientRect().bottom-y}));
}
{
 const [p10,p11]=pList().slice(9,11), dest=p10.querySelector('.physical-flow-col:last-child'), src=p11.firstElementChild;
 const ex7=[...src.querySelectorAll('.example')].find(n=>/^Example\s+6\.7/.test(n.textContent.trim()));
 const stop=[...src.querySelectorAll('.example')].find(n=>/^Example\s+6\.8/.test(n.textContent.trim()));
 if(!dest||!ex7||!stop)throw Error('Helicopter reflow anchors absent');
 const old=src.textContent.replace(/\s+/g,'');
 const cuts=[...options(src),...src.querySelectorAll('.example,.keep-solution-start')].filter(n=>!n.matches('.equation')&&!n.parentElement.closest('figure,.note,li,.equation,.keep-solution-start')&&(n===stop||!!(n.compareDocumentPosition(stop)&Node.DOCUMENT_POSITION_FOLLOWING))).sort((a,b)=>a===b?0:a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
 let win=null;
 for(const c of [...new Set(cuts)].reverse()){
   const box=document.createElement('div'),part=copyPart(src,null,c), rest=copyPart(src,c,null);box.append(part);
   const val=box.textContent.trim();
   if(!val.startsWith('Example 6.7')||val.length<200||box.querySelector('figure,.note')||/\b(Strategy|Solution|Significance|we have|gives|given by|yields|equations)\s*[:,]?\s*$/i.test(val)||(val+rest.textContent).replace(/\s+/g,'')!==old)continue;
   dest.append(box);const fit=dest.getBoundingClientRect().bottom<=p10.getBoundingClientRect().top+942;box.remove();
   if(fit){win=[box,rest];break;}
 }
 if(win){dest.append(win[0]);src.replaceChildren(win[1]);console.log('Ex6.7 page10 '+JSON.stringify({length:win[0].textContent.trim().length,end:win[0].textContent.trim().slice(-100)}));}
 const ids=new Set();for(const n of ch.querySelectorAll('[id]')){if(ids.has(n.id))n.removeAttribute('id');else ids.add(n.id);}
 for(const mj of ex7.querySelectorAll('mjx-mtable,[data-mml-node=mtable]')){const cells=[...mj.querySelectorAll(':scope > [data-mml-node=mtr]:first-child > [data-mml-node=mtd]')];if(cells.length>1)console.log('Helicopter math cells '+JSON.stringify(cells.map(c=>c.getAttribute('transform'))));}
}
{
 const [old11,old12,old13]=pList().slice(10,13);
 if([old11,old12,old13].some(p=>p.children.length!==1||!p.firstElementChild.matches('.column-band')))throw Error('Baggage layout needs three column-band pages');
 const flow=document.createElement('div');
 for(const p of [old11,old12,old13])for(const c of p.firstElementChild.childNodes)flow.append(c.cloneNode(true));
 const q=s=>flow.querySelector(s);
 const f8=q('figure[id$=_Baggage]'),f9=q('figure[id$=_Mortar]'),s9=q('#m58303--fs-id1165036778365'),ex9=q('#m58303--fs-id1165037215094'),recall=q('#m58303--fs-id1165038282901'),cyu6=q('#m58303--fs-id1165037085691'),inter=q('#m58303--fs-id1165037123446');
 const prompt=q('#m58303--fs-id1165036992056'), promptTail=f8?.previousElementSibling;
 if(!f8||!f9||!s9||!ex9||!recall||!cyu6||!inter||!prompt||!promptTail?.textContent.trim().startsWith('The driving force acting for a brief'))throw Error('Baggage reflow anchors have changed');
 prompt.append(' ',...promptTail.childNodes);promptTail.remove();
 for(const f of [f8,f9]){
   f.style.setProperty('break-before','auto','important');
   f.style.setProperty('break-after','auto','important');
   f.style.setProperty('position','static','important');
 }
 f9.dataset.mortarRelocated='true';s9.before(f9);
 const bagEx=prompt.closest('.example'),bagTail=f8.closest('.example');if(bagEx!==bagTail){bagEx.append(...bagTail.childNodes);bagTail.remove();}
 const guard='figure,table,li,.note,.objectives,.keep-solution-start,.equation,.exercise';
 const opts=()=>[...flow.querySelectorAll('.para,.equation,.note,.example,.keep-solution-start,figure')].filter(n=>{
   if(n.parentElement.closest(guard)||(!n.textContent.trim()&&!n.querySelector('img')))return false;
   if(n.previousElementSibling?.matches('h2,h3,h4'))return false;
   if(n.matches('.equation')&&n.previousElementSibling?.matches('.para')&&/[:,]\s*$/.test(n.previousElementSibling.textContent.trim()))return false;
   return true;
 });
 const precedes=(a,b)=>!!(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING);
 const beforeHeight=flow.textContent.replace(/\s+/g,'');
 const cuts=opts();
 const coherent=n=>!/\b(?:Solution|Strategy|Significance|we have|yields|gives|given by|equations|we obtain)\s*[:,]?\s*$/i.test(n.textContent.trim());
 const fit=(cand)=>{
   const bounds=cand.getBoundingClientRect(),rc=document.createRange();rc.selectNodeContents(cand);
   return fitsLocal(cand)&&[...rc.getClientRects()].filter(x=>x.width>2&&x.height>0).every(x=>x.bottom<=bounds.top+943&&x.right<=bounds.right+1)&&[...cand.querySelectorAll('figure img,mjx-container>svg')].every(x=>{
     const c=x.closest('.physical-flow-col').getBoundingClientRect(), r=x.getBoundingClientRect();
     if(x.closest('figure')?.style.position==='absolute')return r.right<=bounds.right+1&&r.bottom<=bounds.top+943;
     return r.left>=c.left-1&&r.right<=c.right+1&&r.bottom<=bounds.top+943;
   });
 };
 function paged(start,end,old,req,{float8=false,scale=1}={}){
   for(const split of (end?[...cuts].reverse():[null,...[...cuts].reverse()])){
     if(split&&((start&&!precedes(start,split))||(end&&!precedes(split,end))))continue;
     const l=copyPart(flow,start,split),r=split?copyPart(flow,split,end):document.createDocumentFragment();
     if(!l.textContent.trim()||!coherent(l)||!coherent(r))continue;
     const c=localPage([l],[r]);old.before(c);
     for(const note of c.querySelectorAll('.example:not([id])'))if(!note.textContent.trim()&&!note.querySelector('img,mjx-container,[id]'))note.remove();
     const [L,R]=c.querySelectorAll('.physical-flow-col');
     const f=c.querySelector('figure[id$=_Baggage]');
     if(float8){
       for(const h of c.querySelectorAll('.equation')){const cs=getComputedStyle(h);h.style.marginTop=Math.max(0,parseFloat(cs.marginTop)-1.75)+'px';h.style.marginBottom=Math.max(0,parseFloat(cs.marginBottom)-1.75)+'px';}
     }
     if(f){
       const img=f.querySelector('img');if(scale!==1){const w=img.getBoundingClientRect().width;img.style.width=(w*scale)+'px';img.style.height='auto';img.style.maxWidth='100%';}
       if(float8){const physical=c.firstElementChild;physical.style.position='relative';
         f.style.setProperty('position','absolute','important');f.style.right='0';f.style.top='0';f.style.width='calc((100% - 21pt) / 2)';f.style.margin='0';
         const gap=document.createElement('div');gap.setAttribute('aria-hidden','true');gap.style.height=Math.ceil(f.getBoundingClientRect().bottom-physical.getBoundingClientRect().top+10)+'px';R.prepend(gap);
       }
     }
     if(float8&&f?.closest('.physical-flow-col')!==L){c.remove();continue;}
     if(req(c,L,R)&&fit(c)){console.log('Baggage trial columns '+JSON.stringify({p:pList().indexOf(c)+1,left:L.getBoundingClientRect().height,right:R.getBoundingClientRect().height,leftEnd:L.textContent.trim().slice(-100),rightStart:R.textContent.trim().slice(0,100),rightEnd:R.textContent.trim().slice(-100)}));return c;}
     c.remove();
   }
 }
 let a=null,cut11=null;
 for(const cut of [ex9,recall,...[...cuts].reverse().filter(c=>precedes(c,recall)&&precedes(f8,c))]){
   for(const opt of [{},{float8:true},{float8:true,scale:.92},{float8:true,scale:.85},{float8:true,scale:.80}]){
     a=paged(null,cut,old11,(pg,l,r)=>pg.querySelector('figure[id$=_Baggage]')&&pg.querySelector('#m58303--fs-id1165036738269'),opt);
     if(a){cut11=cut;console.log('Baggage option '+JSON.stringify(opt));break;}
   }
   if(a)break;
 }
 if(!a)throw Error('Cannot fit Figure 6.8 and its reference on p11');
 let b=null,cut12=null;
 for(const cut of [inter,cyu6,...[...cuts].reverse().filter(c=>precedes(c,cyu6)&&precedes(f9,c))]){
   if(!precedes(cut11,cut))continue;
   b=paged(cut11,cut,old12,(pg,l,r)=>{
     const title=pg.querySelector('#m58303--fs-id1165037215096'),f=pg.querySelector('figure[id$=_Mortar]');
     return title&&f&&title.closest('.physical-flow-col')===f.closest('.physical-flow-col')&&f.getBoundingClientRect().top>=title.getBoundingClientRect().bottom-1;
   });
   if(b){cut12=cut;break;}
 }
 if(!b)throw Error('No inline Figure 6.9 p12 layout fits');
 const c=paged(cut12,null,old13,(pg,l,r)=>!r.textContent.trim())||paged(cut12,null,old13,()=>true);
 if(!c)throw Error('Remaining p13 cannot be partitioned');
 if((a.textContent+b.textContent+c.textContent).replace(/\s+/g,'')!==beforeHeight)throw Error('Baggage/Mortar contents changed');
 old11.remove();old12.remove();old13.remove();
 console.log('Baggage/Mortar result '+JSON.stringify({p11Stops:cut11.id,p12Stops:cut12.id,fig8:!!a.querySelector('figure[id$=_Baggage]'),fig9:!!b.querySelector('figure[id$=_Mortar]'),allBaggage:!!a.querySelector('#m58303--fs-id1165037064176'),pages:pList().length}));
 const ids=new Set();for(const n of ch.querySelectorAll('[id]')){if(ids.has(n.id))n.removeAttribute('id');else ids.add(n.id);}
}

{
 const [p16,p17]=pList().slice(15,17);
 const art=[...p17.querySelectorAll('figure')].find(e=>e.textContent.includes('Artificial knee replacement'));
 const table=p16.querySelector('table'),body=[...p16.children].find(n=>n.matches('.column-band'));
 if(!art||!table||!body||!body.textContent.includes('If the floor is lubricated'))throw Error('Figure 6.12 anchors missing');
 const band17=art.closest('.full-band');
 if(!band17||band17.querySelectorAll('figure').length!==1||band17.textContent.trim()!==art.textContent.trim())throw Error('Unexpected extra text in Figure 6.12 band');
 const img=art.querySelector('img'),cap=art.querySelector('figcaption');
 const orig=img.getBoundingClientRect().width;
 const saved=[art,img,cap,body].map(n=>n.style.cssText), clazz=art.className;
 const slot=document.createElement('div');slot.className='full-band';slot.style.cssText='position:absolute;left:0;width:100%;margin:0;';
 p16.style.position='relative';p16.append(slot);slot.append(art);
 const boundary=935;
 let won=null;
 for(const scale of [1,.80]){
   for(const [i,n] of [art,img,cap,body].entries())n.style.cssText=saved[i];
   art.className=clazz;art.style.breakBefore='auto';art.style.margin='0';
   if(scale!==1){
     art.classList.remove('side-caption');art.style.cssText+=';display:grid;grid-template-columns:'+Math.min(orig*scale,p16.getBoundingClientRect().width-140)+'px minmax(0,1fr);gap:13px;align-items:start;text-align:left;';
     img.style.cssText+=';width:100%;max-width:100%;height:auto;margin:0;display:block;';
     cap.style.cssText='margin:0;text-align:left;width:auto;';
   }
   const top=boundary-Math.ceil(slot.getBoundingClientRect().height);
   slot.style.top=top+'px';
   const bodyTop=body.getBoundingClientRect().top-p16.getBoundingClientRect().top;
   body.style.columnFill='auto';body.style.height=Math.floor(top-bodyTop-13)+'px';
   const rr=document.createRange();rr.selectNodeContents(body);
   const lim=body.getBoundingClientRect(), fw=img.getBoundingClientRect().width;
   const qb=[...rr.getClientRects()].filter(x=>x.width>1&&x.height>0);
   const ok=qb.every(x=>x.bottom<=p16.getBoundingClientRect().top+top-7&&x.right<=lim.right+1);
   console.log('F612 trial '+JSON.stringify({scale,ok,top,orig,width:fw,project:p16.getBoundingClientRect().width,bodyHeight:lim.height,extra:qb.filter(x=>x.right>lim.right+1).length,id:art.id}));
   if(ok){won=scale;break;}
 }
 if(!won)throw Error('No Figure 6.12 footer fit');
 band17.remove();
 const next=[...p17.querySelectorAll('.para')].find(n=>n.textContent.trim().startsWith('The equations given for static and kinetic friction'));
 if(!next)throw Error('Equations caveat missing');
 const pr=p16.getBoundingClientRect(), col=body.getBoundingClientRect(), right=col.left+col.width/2;
 const range=document.createRange();range.selectNodeContents(body);
 const paints=[...range.getClientRects()].filter(r=>r.left>=right&&r.width>4&&r.height>4);
 const previous=Math.max(...paints.map(r=>r.bottom)), artwork=slot.getBoundingClientRect().top;
 console.log('F612 gap '+JSON.stringify({rawPt:(artwork-previous)*.75,usablePt:(col.bottom-previous)*.75,linePt:parseFloat(getComputedStyle(next).lineHeight)*.75,previous,artwork}));
 const walker=document.createTreeWalker(next,NodeFilter.SHOW_TEXT);
 const candidates=[];
 for(let n=walker.nextNode();n;n=walker.nextNode()){
   if(n.parentElement.closest('a,math,mjx-container'))continue;
   for(const m of n.data.matchAll(/[.!?]\s+(?=[A-Z])/g))candidates.push([n,m.index+m[0].length]);
 }
 let chosen=null;
 for(const [n,off] of candidates){
   const cut=document.createRange();cut.selectNodeContents(next);cut.setEnd(n,off);
   const probe=next.cloneNode(false);probe.removeAttribute('id');probe.append(cut.cloneContents());
   body.append(probe);
   const run=document.createRange();run.selectNodeContents(probe);
   const lineRects=[...run.getClientRects()].filter(x=>x.width>4&&x.height>4);
   const lines=new Set(lineRects.map(x=>Math.round(x.top/3)*3)).size;
   const ok=lines>=2&&lineRects.every(x=>x.left>=right&&x.right<=col.right+1&&x.bottom<=col.bottom+1);
   console.log('F612 caveat test '+JSON.stringify({lines,ok,cut:probe.textContent.trim().slice(-65)}));
   probe.remove();
   if(ok)chosen=[cut,probe,lines];
 }
 if(chosen){
   const [cut,frag,lines]=chosen;cut.deleteContents();frag.dataset.f612Backfill='true';next.dataset.f612Resume='true';body.append(frag);
   console.log('F612 caveat moved '+JSON.stringify({lines,text:frag.textContent.trim()}));
 }

}

{
 const [p17,p18]=pList().slice(16,18), top=p17.querySelector('.column-band'), source=p18.querySelector('.column-band');
 const f=[...p17.querySelectorAll('figure')].find(z=>z.textContent.includes('A crate on a horizontal surface is pushed')), fb=f?.closest('.full-band');
 if(!top||!source||!fb||fb.textContent.trim()!==f.textContent.trim())throw Error('Fig6.13 anchors missing');
 const sourceText=source.textContent.replace(/\s+/g,'');
 const lim=938;
 p17.style.position='relative';fb.style.cssText='position:absolute;left:0;width:100%;margin:0;';
 const foot=lim-Math.ceil(fb.getBoundingClientRect().height);
 fb.style.top=foot+'px';
 const base=p17.getBoundingClientRect().top, contentTop=top.getBoundingClientRect().top-base;
 top.style.columnFill='auto';top.style.height=(foot-contentTop-12)+'px';
 const boundary=document.createElement('span');boundary.dataset.f613Cut='true'; top.append(boundary);
 const pr=document.createRange();
 const fits=()=>{
   const tb=top.getBoundingClientRect();pr.selectNodeContents(top);
   return [...pr.getClientRects()].filter(r=>r.width>2&&r.height>1).every(r=>r.right<=tb.right+1&&r.bottom<=base+foot-8);
 };
 const cutList=options(source).filter(n=>!n.previousElementSibling?.matches('.equation')||!n.matches('.equation'));
 let win=null;
 for(const cut of [...cutList].reverse()){
   const pull=copyPart(source,null,cut),rem=copyPart(source,cut,null);
   const text=pull.textContent.trim();
   if(!text.includes('Strategy')||pull.querySelector('figure,table,.note')||/\b(?:Solution|Strategy|Significance|gives|is|Therefore|Then|and the acceleration is)\s*[,:]?\s*$/i.test(text)||(pull.textContent+rem.textContent).replace(/\s+/g,'')!==sourceText)continue;
   const holder=document.createElement('div');holder.dataset.f613Backfill='true';holder.append(pull);
   const solution=holder.querySelector('#m58304--fs-id1165037984171');if(solution)solution.style.breakBefore='column';
   top.append(holder); const okay=fits();holder.remove();
   if(okay){win=[holder,rem,cut];break;}
 }
 if(!win)throw Error('No clean Example 6.10 break fits above Fig 6.13');
 top.append(win[0]);source.replaceChildren(win[1]);p18.prepend(document.createElement('span'));p18.firstElementChild.dataset.f613Resume='true';
 const page18Limit=Math.floor(p18.getBoundingClientRect().top+944-source.getBoundingClientRect().top);
 const origStyle=source.style.cssText;source.style.columnFill='auto';source.style.height=page18Limit+'px';if(!bandFits(p18,source))source.style.cssText=origStyle;
 const ids=new Set();for(const z of ch.querySelectorAll('[id]')){if(ids.has(z.id))z.removeAttribute('id');else ids.add(z.id);}
 console.log('F613 success '+JSON.stringify({page17End:win[0].textContent.trim().slice(-230),page18Start:source.textContent.trim().slice(0,210),ex611:pList().findIndex(p=>p.textContent.includes('Downhill Skier'))+1,figureTopPt:foot*.75,figureBottomPt:lim*.75,cut:win[2].id}));
}

{
 const old=pList().slice(27,32), [p28,p29,p30,p31,p32]=old;
 const body28=p28.querySelector('.column-band'),footer28=p28.querySelector('[data-fig623-float]');
 const lady=body28?.querySelector('#m58305--fs-id1165039412095'),carousel=body28?.querySelector('#m58305--fs-id1165039399540'),bank=body28?.querySelector('#m58305--fs-id1165039487859');
 if(!lady||!carousel||!bank||!footer28)throw Error('Interactive reflow anchors missing');
 const flow=document.createElement('div');
 for(const p of old.slice(1))for(const sec of p.querySelectorAll('.section'))if(!sec.parentElement.closest('.section'))flow.append(...[...sec.children].map(n=>n.cloneNode(true)));
 const sourceText=old.slice(1).map(p=>p.textContent).join('').replace(/\s+/g,'');
 if(flow.textContent.replace(/\s+/g,'')!==sourceText)throw Error('Inflight section flow is not flat');
 const node=id=>flow.querySelector(id), h=flow.querySelector('h4');
 const f=[null,...['RightTurn','Inertia','Centrifuge','Coriolis','Hurricane'].map(k=>node('figure[id$=_'+k+']'))];
 if(!h||!h.textContent.includes('Inertial Forces')||f.slice(1).some(x=>!x))throw Error('Coriolis anchors missing');
 const ladyHome=document.createElement('span');ladyHome.dataset.inertialLadyHome='true';lady.before(ladyHome);lady.dataset.inertialLadyMoved='true';f[5].after(lady);bank.after(carousel);
 const renderOriginalIds=f.slice(1).map(x=>x.id);
 const first=node('#m58305--fs-id1165038999017'),merry=node('#m58305--fs-id1165039290290'),centri=node('#m58305--fs-id1165038971058'),ball=node('#m58305--fs-id1165039044955');
 if(!first||!merry||!centri||!ball)throw Error('Coriolis prose anchors missing');
 const figH=footer28.getBoundingClientRect().top, bodyTop=body28.getBoundingClientRect().top;
 body28.style.columnFill='auto';body28.style.height=Math.floor(figH-bodyTop-12)+'px';
 const fit28=(frag)=>{
    const a=body28.getBoundingClientRect(),rr=document.createRange();rr.selectNodeContents(frag);
    const lines=[...rr.getClientRects()].filter(t=>t.width>8&&t.height>3);
    return lines.length>=4&&lines.every(t=>t.left>=a.left+a.width/2&&t.right<=a.right+1&&t.bottom<=figH-7);
 };
 const marker=(el,name)=>{const n=document.createElement('span');n.dataset[name]='true';el.before(n);return n;};
 for(const x of f.slice(1,5)){const m=marker(x,'inertialFigureHome');m.dataset.figId=x.id;x.remove();}
 const splitSent=(para)=>{
   const walker=document.createTreeWalker(para,NodeFilter.SHOW_TEXT), hits=[];
   for(let t=walker.nextNode();t;t=walker.nextNode())if(!t.parentElement.closest('a,svg,mjx-container,math'))for(const m of t.data.matchAll(/[.!?]\s+(?=[A-Z])/g))hits.push([t,m.index+m[0].length]);
   const marks=[];
   for(const [t,i] of hits.reverse()){if(i>=t.length)continue;const m=document.createElement('span');m.dataset.inertialSplit='true';const tail=t.splitText(i);tail.before(m);marks.unshift(m);}
   return marks;
 };
 let cut28=null;
 const mk=splitSent(first);const fit28Candidates=[...mk].reverse();
 for(const cut of fit28Candidates){
   const leaf=document.createElement('div');leaf.append(copyPart(flow,null,cut));
   if(leaf.textContent.trim().length-h.textContent.trim().length<106)continue;
   body28.append(leaf);const ok=fit28(leaf);leaf.remove();
   if(ok){cut28=cut;leaf.dataset.inertial28='true';leaf.id='m58305--fs-id1165039100184';body28.append(leaf);break;}
 }
 if(!cut28)throw Error('Heading and opening do not fit p28 right');
 const opts=[...flow.querySelectorAll(':scope > .para,:scope > figure,:scope > .note,[data-inertial-split]')]
   .filter(n=>!n.hasAttribute('data-inertial-split')||!first.contains(n)||n===cut28||!!(cut28.compareDocumentPosition(n)&Node.DOCUMENT_POSITION_FOLLOWING));
 // Paragraph cuts allow genuine prose to continue naturally between columns/pages.
 for(const para of [...flow.querySelectorAll(':scope > .para')].filter(n=>n!==first))opts.push(...splitSent(para));
 const beforeNode=(a,b)=>!!(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING);
 opts.sort((a,b)=>a===b?0:beforeNode(a,b)?-1:1);
 function checkEnd(txt){return !/\b(?:gives|we obtain|as shown|following)\s*[:,]?\s*$/i.test(txt.trim());}
 function make(start,end,orig,figs,require){
   for(const cut of (end?[...opts].reverse():[null,...[...opts].reverse()])){
     if(cut&&((start&&!beforeNode(start,cut))||(end&&!beforeNode(cut,end))))continue;
     const L=copyPart(flow,start,cut),R=cut?copyPart(flow,cut,end):document.createDocumentFragment();
     if(!L.textContent.trim()||!checkEnd(L.textContent)||!checkEnd(R.textContent))continue;
     const c=localPage([L],[R]);orig.before(c);
     const bb=c.firstElementChild,cols=[...bb.children];bb.style.position='relative';
     for(const [i,fnum] of figs.entries()){
       const z=f[fnum].cloneNode(true);z.dataset.inertialFigureMoved='true';
       z.style.cssText='position:absolute;'+(i?'right:0':'left:0')+';top:0;width:calc((100% - 21pt) / 2);margin:0;break-before:auto;';
       cols[i].prepend(z);
       const shim=document.createElement('div');shim.setAttribute('aria-hidden','true');shim.style.height=(Math.ceil(z.getBoundingClientRect().height)+10)+'px';cols[i].prepend(shim);
     }
     const rect=c.getBoundingClientRect(), range=document.createRange();range.selectNodeContents(c);
     const fit=fitsLocal(c)&&[...range.getClientRects()].filter(r=>r.width>2&&r.height>2).every(r=>r.right<=rect.right+1&&r.bottom<=rect.top+944);
     if(fit&&require(c,cols)){
       console.log('INERTIAL FIT '+JSON.stringify({target:old.indexOf(orig)+28,cols:cols.map(x=>[Math.round(x.getBoundingClientRect().height),x.textContent.trim().slice(-105)]),cut:cut?.id,end:end?.id}));
       return c;
     }
     c.remove();
   }
 }
 const artifactLinks=doc=>[...doc.querySelectorAll('a')].map(a=>a.getAttribute('href')).sort();
 const rec=(x,k)=>!!x.querySelector('a[href$=_'+k+']');
 let new29=null,e29=null;
 const candidate29=opts.filter(c=>beforeNode(merry,c)&&(c===centri||beforeNode(c,centri)));
 for(const cut of [...candidate29].reverse()){
   new29=make(cut28,cut,p29,[1,2],(pg)=>rec(pg,'Inertia'));if(new29){e29=cut;break;}
 }
 if(!new29)throw Error('No readable p29 layout with both original-width figures');
 let new30=null,e30=null;
 const last=node('#m58305--fs-id1165039046375');
 for(const cut of [...opts.filter(c=>beforeNode(ball,c)&&(c===last||beforeNode(c,last)))].reverse()){
   new30=make(e29,cut,p30,[3,4],(pg)=>rec(pg,'Centrifuge')&&rec(pg,'Coriolis'));if(new30){e30=cut;break;}
 }
 if(!new30)throw Error('No p30 layout with Figures 6.26 and 6.27');
 let new31=null,new32=null;
 const beforeHurricane=opts.filter(c=>beforeNode(e30,c)&&(c===lady||beforeNode(c,lady)));
 for(const cut of [...beforeHurricane].reverse()){
   new31=make(e30,cut,p31,[],(pg)=>!!pg.querySelector('figure[id$=_Hurricane]'));
   if(!new31)continue;
   new32=make(cut,null,p32,[],()=>true);
   if(new32)break;
   new31.remove();new31=null;
 }
 if(!new31||!new32)throw Error('End of Section 6.3 exceeds pp31–32');
 for(const pg of [p29,p30,p31,p32])pg.remove();
 const ids=new Set();for(const n of ch.querySelectorAll('[id]')){if(ids.has(n.id))n.removeAttribute('id');else ids.add(n.id);}
 console.log('INERTIAL placement '+JSON.stringify({lady:pList().findIndex(p=>p.querySelector('[data-inertial-lady-moved]'))+1,carousel:pList().findIndex(p=>p.querySelector('#m58305--fs-id1165039399540'))+1,h:pList().findIndex(p=>p.querySelector('[data-inertial28]'))+1,figs:renderOriginalIds.map(id=>pList().findIndex(p=>p.querySelector('#'+id))+1),pages:pList().length}));
}

{
 const [p34,p35]=pList().slice(33,35), b34=p34.querySelector('.column-band'),b35=p35.querySelector('.column-band');
 const f31=b34?.querySelector('figure[id$=_BodySuit]'),head=[...b34.querySelectorAll('h4')].find(e=>e.textContent.trim()==='Terminal Velocity');
 const opening=head?.closest('.keep-solution-start');
 if(!f31||!opening||!b35||!b35.textContent.trim().startsWith('The downward force of gravity'))throw Error('Terminal Velocity anchors');
 const a=copyPart(b34,null,f31), middle=copyPart(b34,f31,opening), terminal=copyPart(b34,opening,null);
 const p=localPage([a,terminal],[middle]);p34.before(p);
 const [L,R]=p.querySelectorAll('.physical-flow-col'), op=p.querySelector('#m58306--fs-id1165039119204')?.closest('.keep-solution-start');
 if(!op)throw Error('Lost Terminal Velocity opening');
 // Restore the original logical position when checking content equality.
 const fixture=document.createElement('span');fixture.dataset.terminalLogical='true';R.append(fixture);op.dataset.terminalMoved='true';
 const next=b35.querySelector('.para'),walk=document.createTreeWalker(next,NodeFilter.SHOW_TEXT);
 const markers=[];
 for(let x=walk.nextNode();x;x=walk.nextNode())if(!x.parentElement.closest('a,math,mjx-container'))for(const m of x.data.matchAll(/[.!?]\s+(?=[A-Z])/g))markers.push([x,m.index+m[0].length]);
 for(const [x,i] of markers.reverse()){if(i>=x.length)continue;const m=document.createElement('span');m.dataset.terminalSplit='true';x.splitText(i).before(m);}
 const prior=b35.textContent.replace(/\s+/g,'');
 const cuts=[...b35.querySelectorAll('[data-terminal-split]'),...options(b35),...b35.querySelectorAll('.keep-solution-start')];
 cuts.sort((x,y)=>x===y?0:x.compareDocumentPosition(y)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
 const ensure=(p)=>{
   const pr=p.getBoundingClientRect(), rr=document.createRange();rr.selectNodeContents(p);
   return fitsLocal(p)&&[...rr.getClientRects()].filter(x=>x.width>2&&x.height>1).every(x=>x.right<=pr.right+1&&x.bottom<=pr.top+943);
 };
 if(!ensure(p))throw Error('Terminal Velocity full opening does not fit p34 left');
 let win=null;
 for(const cut of [...new Set(cuts)].reverse()){
   const lead=copyPart(b35,null,cut),tail=copyPart(b35,cut,null);
   if(lead.textContent.trim().length<90||lead.querySelector('.example,.note,figure,table')||/\b(?:we have|obtain|as follows|given by|gives|we find|thus|is)\s*[:,]?\s*$/i.test(lead.textContent.trim())||(lead.textContent+tail.textContent).replace(/\s+/g,'')!==prior)continue;
   const block=document.createElement('div');block.append(lead);R.append(block);
   const ok=ensure(p);block.remove();
   if(ok){win=[block,tail];break;}
 }
 if(!win)throw Error('No substantive Terminal Velocity continuation fits p34');
 R.append(win[0]);b35.replaceChildren(win[1]);p34.remove();
 const orig=b35.style.cssText;b35.style.columnFill='auto';b35.style.height=Math.floor(p35.getBoundingClientRect().top+944-b35.getBoundingClientRect().top)+'px';
 if(!bandFits(p35,b35))b35.style.cssText=orig;
 const ids=new Set();for(const z of ch.querySelectorAll('[id]')){if(ids.has(z.id))z.removeAttribute('id');else ids.add(z.id);}
 console.log('TERMINAL result '+JSON.stringify({left:Math.round(L.getBoundingClientRect().height),right:Math.round(R.getBoundingClientRect().height),p34ending:win[0].textContent.trim(),p35begins:b35.textContent.trim().slice(0,130)}));
}

{
 const px=pList()[40], q10=px.querySelector('.exercise[data-number="10"]'), img=q10?.querySelector('img'), col=q10?.closest('.physical-flow-col');
 if(!img||!col||!col.querySelector('.exercise[data-number="9"]'))throw Error('Expected grouped p41 Q9/Q10');
 const small=img.getBoundingClientRect().width, original=small/.60;
 let chosen=1;
 for(const k of [1,.98,.96,.94,.92,.90,.88,.86,.84,.82,.80,.78,.76,.74,.72,.70,.68,.66,.64,.62,.60]){
    img.style.maxWidth=(original*k)+'px';
    const box=img.getBoundingClientRect(), lr=col.getBoundingClientRect();
    if(lr.bottom-px.getBoundingClientRect().top<=941&&box.width<=lr.width+1){chosen=k;break;}
 }
 console.log('ROLLER '+JSON.stringify({scale:chosen,oldWidthPt:small*.75,widthPt:img.getBoundingClientRect().width*.75,colPt:col.getBoundingClientRect().height*.75}));
}
{
 const sol=document.getElementById('m58306--fs-id1165039515508'),eq=document.getElementById('m58306--fs-id1165038986825');
 if(!sol||!eq||sol.closest('.layout-page')!==eq.closest('.layout-page'))throw Error('Expected Ex6.17 Solution on one page');
 sol.style.breakBefore='column';
 for(const k of ['2940','2945']){
   const e=ch.querySelector('[data-math="'+k+'"] mjx-container svg')||ch.querySelector('[data-math="'+k+'"]').closest('.equation').querySelector('mjx-container svg');
   const rs=[...e.querySelectorAll('[data-mml-node=mtr]')].map(r=>r.querySelector('g[data-mml-node=mo]').getBoundingClientRect().left);
   if(rs.length!==3||Math.max(...rs)-Math.min(...rs)>.15)throw Error('Terminal equality marks fail alignment '+k+' '+rs);
   console.log('VT alignment '+k+' '+rs);
 }
}
for(const [i,p] of pList().slice(35,38).entries())console.log('CALC STRUCT '+(i+36)+' '+JSON.stringify([...p.children].map(x=>({c:x.className,h:Math.round(x.getBoundingClientRect().height),top:[...x.children].map(n=>[n.className,n.id]),items:[...x.querySelectorAll('h4,figure,.para,.equation,.note,.example')].filter(n=>!n.parentElement.closest('figure,.para,.note,.equation,.example')).map(n=>[n.tagName,n.id,n.className,n.textContent.trim().slice(0,49),Math.round(n.getBoundingClientRect().height),n.parentElement.className])}))));

{
 }
{
 const [P,Q]=pList().slice(34,36), n=[...Q.querySelectorAll('.para')].find(x=>x.textContent.trim().startsWith('The above quadratic dependence'));
 const R=P.querySelector('.column-band');if(!R||!n)throw Error('Stokes lead-in anchor missing');
 const par=n.parentElement,sib=n.nextSibling,b=P.getBoundingClientRect(), h0=R.getBoundingClientRect().height;
 const box=[...Q.querySelectorAll('.definition,.note, .equation')].find(x=>x.textContent.trim().startsWith('Stokes'));
 const host=[...R.querySelectorAll('.section')].at(-1)||R;
 host.append(n);
 const h=R.getBoundingClientRect().height,r=n.getBoundingClientRect();
 const rr=document.createRange();rr.selectNodeContents(n);
 const rr0=[...rr.getClientRects()].filter(x=>x.width>2&&x.height>2);
 const fit=rr0.length>0&&rr0.every(x=>x.right<=b.right+1&&x.bottom<=b.top+944);
 if(!fit)par.insertBefore(n,sib);
 console.log('STOKES '+JSON.stringify({fit,h0,h,short:Math.max(h-943,r.bottom-b.top-943,0),rects:rr0.map(z=>[Math.round(z.left-b.left),Math.round(z.right-b.left),Math.round(z.bottom-b.top)]),moved:n.textContent.trim().slice(0,275),p36:Q.textContent.trim().slice(0,135),lawAndFormula:Q.textContent.includes('Stokes')}));
}
{
const [p36,p37,p38]=pList().slice(35,38), a=p36.querySelector('.column-band'), c=p37.querySelector('.physical-flow'), d=p38.querySelector('.column-band');
 const m=d?.querySelector(':scope>.module');
 if(!a||!c||!m)throw Error('Calculus page structures changed');
 const flow=document.createElement('div');
 for(const box of [a,...c.children,m])flow.append(...[...box.childNodes].map(n=>n.cloneNode(true)));
 const f32=flow.querySelector('figure[id$=_Geese]'),f33=flow.querySelector('figure[id$=_Sphere]'),head=[...flow.querySelectorAll('h4')].find(n=>n.textContent.includes('Calculus of Velocity-Dependent'));
 const opening=flow.querySelector('#m58306--fs-id1165035888646'), sol=flow.querySelector('#m58306--fs-id1165036162614'), cyu=flow.querySelector('#m58306--fs-id1165039483104');
 if(!f32||!f33||!head||!opening||!sol||!cyu)throw Error('Calculus flow anchors changed');
 const cmp=(a,b)=>!!(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING);
 for(const f of [f32,f33]){const mk=document.createElement('span');mk.dataset.calculusFigureHome=f.id;f.before(mk);f.remove();}
 const pieces=[];
 const tw=document.createTreeWalker(opening,NodeFilter.SHOW_TEXT);
 for(let x=tw.nextNode();x;x=tw.nextNode())if(!x.parentElement.closest('math,mjx-container,a'))for(const q of x.data.matchAll(/[.!?]\s+(?=[A-Z])/g))pieces.push([x,q.index+q[0].length]);
 const firstSplits=[];
 for(const [x,i] of pieces.reverse()){if(i>=x.length)continue;const t=document.createElement('span');x.splitText(i).before(t);firstSplits.unshift(t);}
 const allow=options(flow).filter(n=>{
    const p=n.previousElementSibling;
    if(n.matches('.equation')&&p?.matches('.para'))return false;
    if(n.matches('h4')&&n.textContent.trim()==='Solution')return false;
    return true;
 });
 const cuts=[...new Set([...allow,...firstSplits,cyu])].sort((a,b)=>a===b?0:cmp(a,b)?-1:1);
 const fits=(p)=>{
   const b=p.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(p);
   return fitsLocal(p)&&[...r.getClientRects()].filter(x=>x.width>2&&x.height>2).every(x=>x.right<=b.right+1&&x.bottom<=b.top+943);
 };
 const coherent=x=>!/\b(?:we have|we get|gives|we obtain|to obtain|integrates to|and|or|so|then)\s*[:,]?\s*$/i.test(x.textContent.trim());
 function place(old,f,start,split,end){
    const L=copyPart(flow,start,split),R=split?copyPart(flow,split,end):document.createDocumentFragment();
    if(!L.textContent.trim()||!coherent(L)||!coherent(R))return null;
    const p=localPage([L],[R]);old.before(p);
    const [l,r]=p.querySelectorAll('.physical-flow-col');
    if(f){
       const img=f.cloneNode(true);r.prepend(img);
       img.style.breakBefore='auto';img.style.position='static';img.style.width='100%';img.style.marginTop='0';
    }
    if(!fits(p)){p.remove();return null;}
    return p;
 }
 let np36=null,e36=null;
 for(const end of [...cuts.filter(x=>cmp(opening,x)&&cmp(x,sol))].reverse()){
   for(const split of [...firstSplits].reverse()){
     if(!cmp(split,end))continue;
     const l=copyPart(flow,null,split), len=l.textContent.trim().split(head.textContent.trim()).at(-1).trim().length;
     if(len<125)continue;
     const p=place(p36,f32,null,split,end);
     if(p){np36=p;e36=end;break;}
   }
   if(np36)break;
 }
 if(!np36)throw Error('Calculus heading plus a substantive continuation do not fit left on p36');
 let np37=null,np38=null,e37;
 for(const end of [...cuts.filter(x=>cmp(e36,x)&&cmp(x,cyu))].reverse()){
    for(const split of [...cuts.filter(x=>cmp(e36,x)&&cmp(x,end))].reverse()){
       np37=place(p37,f33,e36,split,end);
       if(np37)break;
    }
    if(!np37)continue;
    for(const split of [null,...[...cuts.filter(x=>cmp(end,x))].reverse()]){
       np38=place(p38,null,end,split,null);if(np38)break;
    }
    if(np38){e37=end;break;}
    np37.remove();np37=null;
 }
 if(!np37||!np38)throw Error('Calculus p37/38 cannot close cleanly after reflow');
 const after=[...d.children].filter(x=>x!==m);for(const z of after)np38.append(z);
 if(!after.every(x=>!x.textContent.trim()))throw Error('Unexpected review text in p38 old band');
 for(const z of [p36,p37,p38])z.remove();
 const ids=new Set();for(const z of ch.querySelectorAll('[id]')){if(ids.has(z.id))z.removeAttribute('id');else ids.add(z.id);}
 console.log('CALCULUS done '+JSON.stringify({p36:np36.querySelector('.physical-flow-col:first-child').textContent.trim().slice(-200),p37:np37.querySelector('#m58306--fs-id1165039028114')?'Example 6.18':'other',p38:np38.textContent.trim().slice(0,130),pages:pList().length}));
}

{
 const [p42,p43]=pList().slice(41,43),a=p42.querySelector('.exercise[data-number="23"]'),q=p43.querySelector('.exercise[data-number="24"]');
 if(!a||!q||p42.querySelector('.exercise[data-number="24"]'))throw Error('Q24 anchors changed');
 const original=q.parentElement, mark=document.createElement('span');q.before(mark);a.after(q);
 const host=q.closest('.physical-flow-col,.column-band'),hr=host.getBoundingClientRect(),pr=p42.getBoundingClientRect(),rx=document.createRange();rx.selectNodeContents(q);
 const lines=[...rx.getClientRects()].filter(r=>r.width>2&&r.height>1);
 if(!lines.length||lines.some(r=>r.right>hr.right+1||r.left<hr.left-1||r.bottom>pr.top+943))throw Error('Question 24 does not fit entirely after Question 23');
 mark.remove();if(original!==a.parentElement&&!original.textContent.trim()&&!original.querySelector('[id],img,table,math,mjx-container')&&!original.id)original.remove();
 console.log('Q24 fit '+JSON.stringify({art:q.querySelectorAll('img').length,lines:lines.length,bottomPt:(Math.max(...lines.map(r=>r.bottom))-pr.top)*.75,p43:p43.textContent.trim().slice(0,80)}));
}

{
 const [p42,p43]=pList().slice(41,43),b42=p42.querySelector('.column-band'),b43=p43.querySelector('.column-band');
 const e=(p,n)=>p.querySelector('.exercise[data-number="'+n+'"]');
 if(!b42||!b43||!e(b42,15)||!e(b42,19)||!e(b42,20)||!e(b43,25)||!e(b43,26))throw Error('Unexpected problems structures p42/43');
 const q26=e(b43,26), phead=copyPart(b43,null,q26), ptail=copyPart(b43,q26,null);
 if(!phead.textContent.includes('Problems')||phead.querySelectorAll('.exercise').length!==1||phead.querySelector('.exercise')?.dataset.number!=='25')throw Error('Expected Problems lead and Q25 only');
 const orig=b42.textContent.replace(/\s+/g,''),origB=b43.textContent.replace(/\s+/g,'');
 if((phead.textContent+ptail.textContent).replace(/\s+/g,'')!==origB)throw Error('Problem 25 split lost content');
 const max=945;
 let win=null;
 for(const qsplit of [20,19]){
   const cut=e(b42,qsplit);
   const p=localPage([copyPart(b42,null,cut)],[copyPart(b42,cut,null),phead.cloneNode(true)]);p42.before(p);
   const [L,R]=p.querySelectorAll('.physical-flow-col'), im=e(L,15).querySelector('img'),w=im.getBoundingClientRect().width;
   let chosen=null;
   const test=k=>{
      im.style.maxWidth=(w*k)+'px';const rec=p.getBoundingClientRect();const range=document.createRange();range.selectNodeContents(p);
      return (L.textContent+R.textContent).replace(/\s+/g,'')===orig+phead.textContent.replace(/\s+/g,'')&&
        fitsLocal(p)&&[...range.getClientRects()].filter(x=>x.width>2&&x.height>1).every(x=>x.bottom<=rec.top+max&&x.right<=rec.right+1);
   };
   for(const k of (qsplit===20?[1,.98,.96,.94,.92,.90,.88,.86,.84,.82,.80]:[1]))if(test(k)){chosen=k;break;}
   const limit=p.getBoundingClientRect().top+max;
   console.log('Q19 Q25 candidate '+JSON.stringify({leftQ19:qsplit===20,scale:chosen,leftPt:(L.getBoundingClientRect().bottom-p.getBoundingClientRect().top)*.75,rightPt:(R.getBoundingClientRect().bottom-p.getBoundingClientRect().top)*.75,rightRoomPt:(limit-R.getBoundingClientRect().bottom)*.75}));
   if(chosen){const probe=q26.cloneNode(true), art=probe.querySelector('img');R.append(probe);const aw=art.getBoundingClientRect().width;
      art.removeAttribute("srcset"); art.removeAttribute("sizes"); art.src=sizes.q26Asset;
      let final=null;
      for(const scale of Array.from({length:41},(_,j)=>(100-j)/100)){
         art.style.setProperty("width",aw*scale+"px","important");art.style.setProperty("height",aw*scale*464/331+"px","important");art.style.maxWidth="100%";
         const lim=R.getBoundingClientRect().bottom-p.getBoundingClientRect().top;
         console.log('Q26 art-short '+JSON.stringify({scale,roomPt:(max-lim)*.75,art:[art.getBoundingClientRect().width*.75,art.getBoundingClientRect().height*.75]}));
         if(lim<=max){final=scale;break;}
      }
      if(final){ptail.querySelector('.exercise[data-number="26"]').remove();art.dataset.q26Scaled=final;}
      else probe.remove();win=p;break;}
   p.remove();
 }
 if(!win)throw Error('Q25 and heading do not fit on p42');
 b43.replaceChildren(ptail);p42.remove();
 const ids=new Set();for(const z of ch.querySelectorAll('[id]')){if(ids.has(z.id))z.removeAttribute('id');else ids.add(z.id);}
}

{
 const [p43,p44]=pList().slice(42,44);
 const q=(p,n)=>p.querySelector('.exercise[data-number="'+n+'"]');
 const q27=q(p43,27),q30=q(p44,30),q34=q(p44,34), b43=q27?.closest('.column-band'), b44=q30?.closest('.column-band');
 if(!q27||!q(p43,29)||!q30||!q34)throw Error('Problem tail anchors');
 const left=b43?copyPart(b43,null,null):copyPart(q27.closest('.physical-flow-col'),null,null);
 if(!left.querySelector('.exercise[data-number="29"]')){
   const R=q(p43,29).closest('.physical-flow-col');if(!R)throw Error('P43 column does not own Q29');
   left.append(copyPart(R,null,null));
 }
 const right=b44?copyPart(b44,null,q34):copyPart(q30.closest('.physical-flow-col'),null,null);
 const rest=b44?copyPart(b44,q34,null):copyPart(q34.closest('.physical-flow-col'),null,null);
 const a=localPage([left],[right]);const d=localPage([rest],[]);
 p43.before(a);p44.before(d);
 const ids=new Set();
 for(const p of [a,d]){
    const range=document.createRange(),r=p.getBoundingClientRect();range.selectNodeContents(p);
    if(!fitsLocal(p)||[...range.getClientRects()].filter(x=>x.width>2&&x.height>1).some(x=>x.right>r.right+1||x.bottom>r.top+948))throw Error('Column shift no fit '+[...p.querySelectorAll('.physical-flow-col')].map(c=>c.getBoundingClientRect().height));
 }
 if((a.textContent+d.textContent).replace(/\s+/g,'')!==(p43.textContent+p44.textContent).replace(/\s+/g,''))throw Error('Exercise column shift changed contents');
 p43.remove();p44.remove();
 for(const z of ch.querySelectorAll('[id]')){if(ids.has(z.id))z.removeAttribute('id');else ids.add(z.id);}
 console.log('EXSHIFT '+JSON.stringify([a,d].map(p=>[...p.querySelectorAll('.physical-flow-col')].map(c=>({nums:[...c.querySelectorAll('.exercise')].map(q=>q.dataset.number),bottomPt:c.getBoundingClientRect().height*.75})))));
}

{
 const pages=pList().slice(43), columns=[], tail=[];
 for(const [i,pg] of pages.entries()){
   const phys=pg.querySelector(':scope>.physical-flow'), b=pg.querySelector(':scope>.column-band');
   if(!phys&&!b)throw Error('Unexpected tail page '+(44+i));
   let pair;
   if(phys)pair=[...phys.children].map(c=>copyPart(c,null,null));
   else{
      const middle=b.getBoundingClientRect().left+b.getBoundingClientRect().width/2;
      const cutQ=[...b.querySelectorAll('.exercise')].find(q=>q.querySelector('.exercise-number')?.getBoundingClientRect().left>middle);
      let cut=cutQ;
      if(cutQ)for(const h of b.querySelectorAll('h2,h3,h4')){
        if(h.getBoundingClientRect().left>middle&&(h.compareDocumentPosition(cutQ)&Node.DOCUMENT_POSITION_FOLLOWING)){
          const r=document.createRange();r.setStartBefore(h);r.setEndBefore(cutQ);
          if(!r.cloneContents().querySelector('.exercise')){cut=h;break;}
        }
      }
      pair=[copyPart(b,null,cut||null),cut?copyPart(b,cut,null):document.createDocumentFragment()];
   }
   if(pair.length!==2)throw Error('Expected two tail columns');
   for(const col of pair)if(col.textContent.trim()||col.querySelector('img,table,mjx-container'))columns.push(col);
   const other=[...pg.children].filter(z=>z!==(phys||b));
   if(other.some(z=>z.textContent.trim()&&!z.querySelector('.chapter-end-links')&&!z.matches('.chapter-end-links')))throw Error('Tail non-column content');
   tail.push(...other.map(z=>z.cloneNode(true)));
 }
 const rendered=[];
 if(columns.length!==pages.length*2-1)throw Error('Tail column count '+columns.length+' from '+pages.length+' pages');
 for(let i=0;i<columns.length;i+=2){const p=localPage([columns[i]],columns[i+1]?[columns[i+1]]:[]);pages[i/2].before(p);rendered.push(p);}
 rendered.at(-1).append(...tail);
 const old=pages.map(x=>x.textContent).join('').replace(/\s+/g,'');
 const update=rendered.map(x=>x.textContent).join('').replace(/\s+/g,'');
 if(old!==update)throw Error('Tail shift changed order or content at '+[...old].findIndex((v,i)=>v!==update[i]));
 for(const [i,p] of rendered.entries()){
   const rr=document.createRange();rr.selectNodeContents(p);const box=p.getBoundingClientRect();
   if(!fitsLocal(p)||[...rr.getClientRects()].filter(x=>x.width>2&&x.height>2).some(x=>x.right>box.right+1||x.bottom>box.top+948))throw Error('Tail shifted page '+(44+i)+' exceeds bounds '+[...p.querySelectorAll('.physical-flow-col')].map(c=>c.getBoundingClientRect().height));
 }
 for(const p of pages)p.remove();
 const ids=new Set();for(const n of ch.querySelectorAll('[id]')){if(ids.has(n.id))n.removeAttribute('id');else ids.add(n.id);}
 console.log('EXSHIFT final '+JSON.stringify(rendered.map((p,i)=>[i+44,...[...p.querySelectorAll('.physical-flow-col')].map(c=>[...c.querySelectorAll('.exercise')].map(e=>e.dataset.number).join(','))])));
}

{
 const [p18,p19]=pList().slice(17,19), b18=p18.querySelector('.column-band');
 const fig=[...p19.querySelectorAll('figure')].find(f=>f.textContent.trim().includes('The motion of the skier'));
 const plate=fig?.closest('.full-band'), b19=[...p19.children].find(x=>x.matches('.column-band,.physical-flow')&&x!==plate);
 if(!b18||!fig||!plate||!b19||plate.textContent.trim()!==fig.textContent.trim())throw Error('Fig 6.14 page structure changed');
 const flow=document.createElement('div');flow.append(...[...b18.childNodes].map(x=>x.cloneNode(true)));
 const mark=document.createElement('span');mark.dataset.skierHome='true';flow.append(mark,...[...b19.childNodes].map(x=>x.cloneNode(true)));
 const ex=flow.querySelector('.example:has(a[href$="'+fig.id+'"])')||[...flow.querySelectorAll('.example')].find(x=>x.textContent.includes('Downhill Skier'));
 const lead=flow.querySelector('a[href$="'+fig.id+'"]');
 if(!ex||!lead)throw Error('Skier citation not found');
 const cap=fig.querySelector('figcaption'), art=fig.querySelector('img'), width=art.getBoundingClientRect().width;
 const newer=plate.cloneNode(true), f=newer.querySelector('figure'), im=f.querySelector('img'), cp=f.querySelector('figcaption');
 f.classList.remove('side-caption');
 f.style.cssText='display:grid;grid-template-columns:'+width*.8+'px minmax(0,1fr);align-items:start;column-gap:11px;text-align:left;margin:0';
 im.style.cssText='display:block;width:100%;max-width:100%;height:auto;margin:0';
 cp.style.cssText='margin:0;text-align:left;width:auto';
 newer.style.cssText='position:absolute;left:0;width:100%;margin:0';
 const precedes=(a,b)=>!!(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING);
 const candidates=[...new Set([...options(flow),mark])].sort((a,b)=>a===b?0:precedes(a,b)?-1:1);
 const good=t=>t.trim()&&!/\b(?:Strategy|Solution|we obtain|given by|we have|we find|follows)\s*[:,]?\s*$/i.test(t.trim());
 let win=null;
 for(const end of [...candidates].filter(n=>precedes(lead,n)).reverse()){
   for(const split of [...candidates].filter(n=>precedes(n,end)).reverse()){
     const L=copyPart(flow,null,split),R=copyPart(flow,split,end),tail=copyPart(flow,end,null);
     if(/Example\s+6\.11\s*$/i.test(L.textContent)||!good(L.textContent)||!good(R.textContent)||!tail.textContent.trim()||(L.textContent+R.textContent+tail.textContent).replace(/\s+/g,'')!==flow.textContent.replace(/\s+/g,''))continue;
     const page=localPage([L],[R]);p18.before(page);page.style.position='relative';page.append(newer);
     const foot=940-Math.ceil(newer.getBoundingClientRect().height), base=page.getBoundingClientRect();
     newer.style.top=foot+'px';
     const body=page.firstElementChild, rr=document.createRange();rr.selectNodeContents(body);
     const okay=[...rr.getClientRects()].filter(r=>r.width>2&&r.height>1).every(r=>r.right<=base.right+1&&r.bottom<=base.top+foot-12);
     if(okay){
        win=[page,tail,{ends:body.lastElementChild.textContent.trim().slice(-185),resumes:tail.textContent.trim().slice(0,130),footPt:foot*.75,widthPt:width*.8*.75}];break;
     }
     page.remove();
   }
   if(win)break;
 }
 if(!win)throw Error('No readable p18 layout for Figure 6.14 at 80%');
 if(b19.matches('.physical-flow'))throw Error('Need explicit p19 partition');
 b19.replaceChildren(win[1]); plate.remove();const resume=p18.querySelector('[data-f613-resume]');if(resume)win[0].prepend(resume);p18.remove();
 const orig=b19.style.cssText;b19.style.columnFill='auto';b19.style.height=Math.floor(p19.getBoundingClientRect().top+944-b19.getBoundingClientRect().top)+'px';if(!bandFits(p19,b19))b19.style.cssText=orig;
 const ids=new Set();for(const x of ch.querySelectorAll('[id]')){if(ids.has(x.id))x.removeAttribute('id');else ids.add(x.id);}
 console.log('SKI FIT '+JSON.stringify(win[2]));
}
{
 const [old19,old20]=pList().slice(18,20), b19=old19.querySelector('.column-band'), pair=old20.querySelectorAll('.physical-flow-col'), decorated=old20.querySelector('[data-fig616-paint]');
 if(!b19||pair.length!==2||!decorated||decorated.children.length!==3)throw Error('F615 anchors missing');
 const flow=document.createElement('div');flow.append(...[...b19.childNodes,...pair[0].childNodes].map(n=>n.cloneNode(true)));
 const prefix=flow.querySelector('#m58304--fs-id1165037180214'), partA=prefix?.lastElementChild;
 const [a15,a16,partB]=[...decorated.children].map(n=>n.cloneNode(true));
 if(!partA||!partA.textContent.trim().startsWith('Figure 6.16'))throw Error('F616 leading part absent');
 const f15home=document.createElement('span');f15home.dataset.atomic15Home='true';partA.before(f15home);
 partA.append(...partB.childNodes);
 const a15id=a15.id,a16id=a16.id;
 let heading=[...flow.querySelectorAll('h4')].find(n=>n.textContent.includes('Atomic-Scale Explanations'));
 const ref15=[...flow.querySelectorAll('.para')].find(n=>n.textContent.trim().startsWith('Figure 6.15 illustrates'));
 if(!heading||!ref15||!ref15.querySelector('a[href$="_Force"]'))throw Error('Atomic heading or Figure 6.15 citation absent');
 const lim=940, precedes=(x,y)=>!!(x.compareDocumentPosition(y)&Node.DOCUMENT_POSITION_FOLLOWING);
 const markers=[];for(const para of [...flow.querySelectorAll('.para')].filter(n=>n===ref15||n.textContent.trim().startsWith('Put a coin on a book')||n.textContent.trim().startsWith('The simpler aspects of friction'))){const list=[],walk=document.createTreeWalker(para,NodeFilter.SHOW_TEXT);for(let x=walk.nextNode();x;x=walk.nextNode())if(!x.parentElement.closest('math,mjx-container,a'))for(const m of x.data.matchAll(/[.!?]\s+(?=[A-Z])/g))list.push([x,m.index+m[0].length]);for(const [x,i] of list.reverse()){if(i>=x.length)continue;const n=document.createElement('span');x.splitText(i).before(n);markers.push(n);}}
 const cuts=[...new Set([...options(flow),heading,f15home,ref15,...markers])].sort((a,b)=>a===b?0:precedes(a,b)?-1:1);
 const okEnd=s=>!/\b(?:we have|gives|we obtain|solved for|Strategy|Solution|Atomic-Scale Explanations of Friction)\s*[:,]?\s*$/i.test(s.trim());
 const fit=(page,host,max)=>{const rect=page.getBoundingClientRect(), rr=document.createRange();rr.selectNodeContents(host);
   return [...rr.getClientRects()].filter(r=>r.width>2&&r.height>1).every(r=>r.right<=rect.right+1&&r.left>=rect.left-1&&r.bottom<=rect.top+max);
 };
 let win=null;
 for(const end of [...cuts].filter(n=>precedes(ref15,n)&&(n===f15home||precedes(n,f15home))).reverse()){
   for(const split of [...cuts].filter(n=>precedes(n,end)).reverse()){
      const A=copyPart(flow,null,split),B=copyPart(flow,split,end),rest=copyPart(flow,end,null);
      if(!A.textContent.trim()||!B.textContent.trim()||!okEnd(A.textContent)||!okEnd(B.textContent))continue;
      const p=localPage([A],[B]);old19.before(p);
      const band=p.firstElementChild,[L,R]=band.children;band.style.position='relative';
      const f=a15.cloneNode(true);f.style.cssText='position:absolute;right:0;width:calc((100% - 21pt) / 2);margin:0;break-before:auto';
      f.dataset.atomic15Moved='true';R.append(f);
      const foot=lim-Math.ceil(f.getBoundingClientRect().height);
      f.style.top=foot+'px';
      const left=L.getBoundingClientRect().height,right=R.getBoundingClientRect().height;
      if(p.querySelector('a[href$="_Force"]')&&left<=lim)console.log('ATOMIC trial '+JSON.stringify({left,right,foot,split:split.id,end:end.id}));if(fit(p,L,lim)&&right<=foot-9&&p.querySelector('a[href$="_Force"]')&&f.getBoundingClientRect().bottom<=p.getBoundingClientRect().top+lim+1){
        win=[p,rest,{left,right,foot,end:R.textContent.trim().slice(0,145)}];break;
      }
      p.remove();
   }
   if(win)break;
 }
 if(!win)throw Error('No p19 layout with full Fig6.15 and first citation');
 const remaining=document.createElement('div');remaining.append(win[1]);
 const end16=remaining.querySelector('a[href$="_Probe"]')?.closest('.para');
 if(!end16)throw Error('Lost Fig6.16 citation');
 const p20=localPage([copyPart(remaining,null,null)],[a16]);old20.before(p20);
 a16.dataset.atomic16Moved='true';a16.style.breakBefore='auto';
 if(!fitsLocal(p20)||!fit(p20,p20,943))throw Error('Page20 continuation does not fit');
 old19.remove();old20.remove();
 const ids=new Set();for(const x of ch.querySelectorAll('[id]')){if(ids.has(x.id))x.removeAttribute('id');else ids.add(x.id);}
 console.log('ATOMIC fit '+JSON.stringify({geometry:win[2],p19Citation:!!win[0].querySelector('a[href$="_Force"]'),p20Starts:p20.textContent.trim().slice(0,150),figures:[a15id,a16id]}));
}

{
 const [p20,p21,p22]=pList().slice(19,22);
 const [L20,R20]=p20.firstElementChild.children;
 const sh=(n)=>n.textContent.trim().replace(/\s+/g,' ');
 const s=document.createElement('div');
 s.append(...[...L20.childNodes,...[...p21.firstElementChild.children,...p22.firstElementChild.children].flatMap(c=>[...c.childNodes])].map(n=>n.cloneNode(true)));
 const note=s.querySelector('#m58304--fs-id1165038304452');
 const prompt=s.querySelector('#m58304--fs-id1165034574258');
 const f17=s.querySelector('figure[id$="_Blocks"]'),f16=R20.querySelector('figure[id$="_Probe"]');
 const next=[...s.querySelectorAll('.example[id],.exercise[id],.note[id]')].filter(n=>n!==prompt&&n!==note&&!n.closest('#'+CSS.escape(prompt.id))&&(f17.compareDocumentPosition(n)&Node.DOCUMENT_POSITION_FOLLOWING));
 console.log('STACKANCHORS '+JSON.stringify(next.slice(0,8).map(n=>[n.id,sh(n).slice(0,110)])));
 const finish=next.find(n=>n.matches('.exercise,.example')||/Check Your Understanding/i.test(sh(n)));
 if(!note||!prompt||!f17||!f16||!finish)throw Error('Stack anchor missing');
 const mh=document.createElement('span');mh.dataset.stackNoteHome='true';note.before(mh);
 const fh=document.createElement('span');fh.dataset.stackArtHome='true';f17.before(fh);f17.remove();
 finish.before(note);
 const b17=f17.querySelector('img'), b16=f16.querySelector('img'), ratio=1; b16.style.setProperty('width', (b16.getBoundingClientRect().width*.90)+'px','important');b16.style.setProperty('height','auto','important');
 const probe=f17.cloneNode(true);const pi=probe.querySelector('img');
 const w17=parseFloat(b17.style.width), unit=b17.style.width.replace(/[.\d]/g,'')||'pt';
 pi.style.setProperty('width',w17*ratio+unit,'important');pi.style.setProperty('height','auto','important');probe.style.breakBefore='auto';
 R20.append(probe);
 if(!fitsLocal(p20))throw Error('96% figure stack overflow '+R20.getBoundingClientRect().height);
 probe.remove();
 const cuts=[null,...options(s),null];
 const begin=cuts.indexOf(prompt),end=cuts.indexOf(note);
 const height=(p,i)=>p.firstElementChild.children[i].getBoundingClientRect().height;
 const good=(p)=>[0,1].every(i=>height(p,i)<=943);
 const build=(i,j)=>copyPart(s,cuts[i],cuts[j]),cap=cuts.length-1;
 console.log('STACKCUTS '+JSON.stringify({begin,end,geo:R20.getBoundingClientRect().height,cuts:cuts.map(n=>n&&[n.className,sh(n).slice(0,50)])}));
 let win=null;
 const aSolution=cuts.findIndex(n=>n?.matches('.example')&&sh(n).startsWith('Solution Since the top block'));if(aSolution<0)throw Error('Ex6.12 Solution boundary not found');for(let a=aSolution;a>begin&&!win;a--){
  const A=localPage([build(0,a)],[f16.cloneNode(true),probe.cloneNode(true)]);p20.before(A);
  if(a===aSolution&&!good(A)){
   const x=A.firstElementChild.firstElementChild;
   const stats=()=>[...x.querySelectorAll('.example,.para,h4,h5,h6,.title')].map(e=>{const v=getComputedStyle(e);return [e.className,e.textContent.trim().slice(0,32),v.marginTop,v.marginBottom,v.paddingTop,v.paddingBottom,e.getBoundingClientRect().height];});
   console.log('EX612 before '+JSON.stringify(stats()));
   for(const e of [...x.querySelectorAll('.example')].reverse()){
    if(!e.textContent.trim()&&!e.querySelector('img,svg,mjx-container,math,table,[id],[data-stack-art-home]')&&!e.id)e.remove();
   }
   const strat=[...x.querySelectorAll('.example,.para')].find(e=>/^Strategy\s+We analyze/.test(e.textContent.trim()));
   const prompt=A.querySelector('#m58304--fs-id1165034574258');
   if(!strat||!prompt)throw Error('Ex6.12 local spacing anchors missing');
   if(!good(A))for(const [el,prop,delta] of [[strat,'margin-top',6],[strat,'padding-top',4],[prompt,'padding-bottom',4],[prompt,'margin-bottom',6]]){
    const old=parseFloat(getComputedStyle(el).getPropertyValue(prop));if(old>0)el.style.setProperty(prop,Math.max(0,old-delta)+'px','important');
   }
   if(!good(A)){
    for(const e of [...x.querySelectorAll('.para')].filter(e=>/^(However, the atomic|Figure 6.16 shows)/.test(e.textContent.trim()))) {
     const m=parseFloat(getComputedStyle(e).marginBottom);if(m>0)e.style.setProperty('margin-bottom',Math.max(3,m-5)+'px','important');
    }
   }
   console.log('EX612 after '+JSON.stringify(stats()));
  }
  console.log('EX612 trial '+JSON.stringify([a,aSolution,height(A,0),height(A,1),sh(A.firstElementChild.firstElementChild).slice(-140)]));if(!good(A)||!A.querySelector('a[href$="_Blocks"]')||!A.querySelector('.example[id]')||/[:,]\s*$/.test(sh(A.firstElementChild.firstElementChild))){A.remove();continue;}
  for(let b=cap-2;b>a&&!win;b--){
   if(b>end)continue;
   const B=localPage([build(a,b)],[]);p21.before(B);const BL=B.firstElementChild.firstElementChild,BR=BL.nextElementSibling;
   if(!good(B)||/[:,]\s*$/.test(sh(BL))){B.remove();continue;}
   for(let c=cap-1;c>b&&!win;c--){
    if(a===aSolution&&!(cuts[c]?.matches('.example')&&sh(cuts[c]).startsWith('Strategy The forces on the crate')))continue; BR.replaceChildren(build(b,c));if(!good(B)||/[:,]\s*$/.test(sh(BR)))continue;
    for(let d=cap-1;d>c;d--){
     const C=localPage([build(c,d)],[build(d,cap)]);p22.before(C);
     if(good(C)&&!/[:,]\s*$/.test(sh(C.firstElementChild.firstElementChild))){win=[A,B,C,a,b,c,d];break;}
     C.remove();
    }
   }
   if(!win)B.remove();
  }
  if(!win)A.remove();
 }
 if(!win)throw Error('No clean 3-page stack with prompt and full note');
 for(const p of win.slice(0,3))for(const e of [...p.querySelectorAll('.example')].reverse()){if(!e.id&&!sh(e)&&!e.querySelector('img,svg,[id],[data-stack-art-home],[data-stack-note-home]'))e.remove();}
 for(const p of [p20,p21,p22])p.remove();
 const ids=new Set();for(const n of ch.querySelectorAll('[id]')){if(ids.has(n.id))n.removeAttribute('id');else ids.add(n.id);}
 console.log('STACKSTAGED '+JSON.stringify(win.slice(0,3).map(p=>[...p.firstElementChild.children].map(c=>[height(p,[...p.firstElementChild.children].indexOf(c)),sh(c).slice(0,110),sh(c).slice(-130),[...c.querySelectorAll('figure,.note,.example[id]')].map(n=>[n.id,sh(n).slice(0,44)])]))));
}
{
 const p21=pList()[20],[left,right]=p21.firstElementChild.children;
 const note=right.querySelector('#m58304--fs-id1165038304452');
 const sig=[...p21.querySelectorAll('.example,.para')].find(n=>n.textContent.trim().startsWith('Significance')&&!n.contains(note));
 const next=right.querySelector('#m58304--fs-id1165038249000');
 if(!note||!sig||!next||!note.querySelector('img[alt]')||!note.querySelector('a'))throw Error('PhET float anchors missing');
 const top=right.getBoundingClientRect().top, nt=note.getBoundingClientRect(), st=sig.getBoundingClientRect();
 if(left.contains(sig)){
  const E=next.getBoundingClientRect();
  if(nt.bottom>E.top||!(sig.compareDocumentPosition(note)&Node.DOCUMENT_POSITION_FOLLOWING)||!(note.compareDocumentPosition(next)&Node.DOCUMENT_POSITION_FOLLOWING))throw Error('Significance left or PhET separates expected order');
  console.log('SIG612 left '+JSON.stringify({gap:nt.top-top,significanceBottom:st.bottom-top,noteBottom:nt.bottom-top,ex13Y:E.top-top}));
 }else{
 const gap=Math.max(7,Math.round(nt.top-st.bottom));
 note.style.transform='translateY('+(top-nt.top)+'px)';
 sig.style.transform='translateY('+(top+nt.height+gap-st.top)+'px)';
 const N=note.getBoundingClientRect(),S=sig.getBoundingClientRect(),E=next.getBoundingClientRect();
 if(Math.abs(N.top-top)>.1||N.bottom>S.top||S.bottom>E.top||!(sig.compareDocumentPosition(note)&Node.DOCUMENT_POSITION_FOLLOWING)||!(note.compareDocumentPosition(next)&Node.DOCUMENT_POSITION_FOLLOWING))throw Error('PhET float overlaps or logical sequence changed '+[top,N.bottom,S.top,S.bottom,E.top,gap]);
 console.log('PHETFLOAT '+JSON.stringify({page:21,xy:[N.left,N.top-top],noteEnd:N.bottom-top,significanceY:S.top-top,crateY:E.top-top,link:note.querySelector('a').getAttribute('href'),alt:!!note.querySelector('img[alt]').alt}));
 }
}
{
 const [P,Q]=pList().slice(21,23), f=Q.querySelector('figure[id$="_Truckbed"]'), s=document.createElement('div');
 if(!f)throw Error('Truckbed figure anchor absent');
 const raw=p=>[...p.children].flatMap(b=>b.matches('.physical-flow')?[...b.children].flatMap(c=>[...c.childNodes]):[...b.childNodes]);
 s.append(...[...raw(P),...raw(Q)].map(n=>n.cloneNode(true)));
 const f2=s.querySelector('figure[id$="_Truckbed"]'), mark=document.createElement('span');mark.dataset.truckbedHome='true';f2.before(mark);f2.remove();f2.style.breakBefore='auto';
 const cap=f2.querySelector('figcaption'), alt=f2.querySelector('img').alt;
 const q=(n)=>n.textContent.trim().replace(/\s+/g,' '), h=(p)=>[...p.firstElementChild.children].map(n=>n.getBoundingClientRect().height), well=(p)=>h(p).every(n=>n<=943);
 const cuts=[null,...options(s).filter(n=>!n.matches('h2,h3,h4,h5')&&!n.closest('figure')),...[...s.querySelectorAll('figure')].filter(n=>!n.parentElement.closest('.note,figure,table')),null];
 const middle=[...new Set(cuts.slice(1,-1))].sort((a,b)=>a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
 const c=[null,...middle,null], last=c.length-1, build=(i,j)=>copyPart(s,c[i],c[j]);
 console.log('TRUCKCUTS '+JSON.stringify(middle.map(e=>[e.tagName,e.className,q(e).slice(0,80)])));
 let win;
 for(let a=last-1;a>0&&!win;a--){
  const pp=localPage([f2.cloneNode(true),build(0,a)],[]);P.before(pp);const rr=pp.firstElementChild.lastElementChild;
  if(!well(pp)||/[:,]\s*$/.test(q(pp.firstElementChild.firstElementChild))){pp.remove();continue;}
  for(let b=last-1;b>a&&!win;b--){
   rr.replaceChildren(build(a,b));if(!well(pp)||/[:,]\s*$/.test(q(rr)))continue;
   for(let k=last;k>b;k--){
    const qq=localPage([build(b,k)],k===last?[]:[build(k,last)]);Q.before(qq);
    if(well(qq)&&!/[:,]\s*$/.test(q(qq.firstElementChild.firstElementChild))){win=[pp,qq,a,b,k];break;}
    qq.remove();
   }
  }
  if(!win)pp.remove();
 }
 if(!win)throw Error('Truckbed reflow does not fit expected two-page local window');
 P.remove();Q.remove();
 for(const p of win.slice(0,2))for(const e of [...p.querySelectorAll('.example')].reverse()){if(!e.id&&!q(e)&&!e.querySelector('img,svg,[id],[data-truckbed-home]'))e.remove();}
 const ids=new Set();for(const n of ch.querySelectorAll('[id]')){if(ids.has(n.id))n.removeAttribute('id');else ids.add(n.id);}
 const ex=[...ch.querySelectorAll('h3')].find(e=>q(e)==='Example 6.14');if(!ex||!q(ex.closest('.physical-flow-col')).includes('Snowboarding Earlier'))throw Error('Ex 6.14 heading separated');
 const f22=win[0].querySelector('figure[id$="_Truckbed"]');
 console.log('TRUCKSTAGED '+JSON.stringify({ex:ex&&[pList().indexOf(ex.closest('.layout-page'))+1,ex.closest('.physical-flow-col')?.previousElementSibling?'right':'left',q(ex).slice(0,105)],figure:[f22.id,f22.getBoundingClientRect().top-win[0].firstElementChild.getBoundingClientRect().top,!!alt,!!cap],pages:win.slice(0,2).map(p=>[...p.firstElementChild.children].map((n,i)=>[h(p)[i],q(n).slice(0,102),q(n).slice(-108)]))}));
}
{
 const [P,Q]=pList().slice(27,29), B=P.querySelector('.column-band'), F=P.querySelector('[data-fig623-float]'), m=P.querySelector('[data-inertial28]');
 const f=Q.querySelector('figure[id$="_RightTurn"]'), shim=f?.previousElementSibling;
 const q=n=>n.textContent.trim().replace(/\s+/g,' ');
 const next=[...Q.querySelectorAll('.physical-flow-col:first-child .para')].find(p=>/^Again, a physicist would say/i.test(q(p)));
 if(!B||!F||!m||!f)throw Error('F624 transition anchors missing');
 const oldF=F.style.cssText,oldB=B.style.cssText,oldh=F.getBoundingClientRect().height, lim=940;
 const oldrect=f.querySelector('img').getBoundingClientRect(), clone=f.cloneNode(true);clone.removeAttribute('id');
 F.style.top='0';B.style.position='relative';B.style.top=(oldh+12)+'px';
 clone.style.cssText='position:absolute;right:0;top:0;width:calc((100% - 21pt) / 2);margin:0;break-before:auto';
 P.append(clone);const ci=clone.querySelector('img');
 const base=()=>P.getBoundingClientRect(), rel=r=>Math.round(r-base().top);
 const rct=(n)=>{const range=document.createRange();range.selectNodeContents(n);return [...range.getClientRects()].filter(x=>x.width>2&&x.height>2);};
 const rightText=()=>Math.max(0,...rct(B).filter(r=>r.left>=base().left+base().width/2-1).map(r=>rel(r.bottom)));
 const table=[];let win=null;
 for(const ratio of Array.from({length:61},(_,i)=>(900-i*5)/1000)){
  ci.style.setProperty('width',oldrect.width*ratio+'px','important');ci.style.setProperty('height','auto','important');
  const height=clone.getBoundingClientRect().height;
  clone.style.top=(lim-Math.ceil(height))+'px';
  const threshold=rel(clone.getBoundingClientRect().top)-8;
  let moved=false, payload=null;
  if(false&&next){
   payload=next.cloneNode(true);payload.removeAttribute('id');m.append(payload);
   if(rightText()<=threshold&&rct(payload).every(x=>x.right<base().right+1&&x.left>=base().left+base().width/2-1))moved=true;
   else{payload.remove();payload=null;}
  }
  const ok=rightText()<=threshold&&!!P.querySelector('a[href$="_RightTurn"]')&&rct(B).every(r=>r.right<=base().right+1&&r.bottom<=base().top+941&&r.top>=F.getBoundingClientRect().bottom+4);
  table.push({ratio,h:height,threshold,rightText:rightText(),moved,ok});
  if(ok){win=[ratio,moved,payload];break;}
 }
 console.log('TURN24TRIAL '+JSON.stringify({table,next:next&&q(next).slice(0,180),p28End:q(m).slice(-175),p29:q(Q.querySelector('.physical-flow-col')).slice(0,250)}));
 if(!win){clone.remove();F.style.cssText=oldF;B.style.cssText=oldB;returnVoid();}
 else{
  const id=f.id;f.remove();clone.id=id;
  if(shim?.getAttribute('aria-hidden')==='true')shim.remove();
  if(win[1]){if(next.id)win[2].id=next.id;next.remove();}
  const r=clone.getBoundingClientRect(), fig23=F.getBoundingClientRect();
  console.log('TURN24STAGED '+JSON.stringify({ratio:win[0],paragraph:win[1],fig23:[rel(fig23.top),rel(fig23.bottom)],fig24:[rel(r.top),rel(r.bottom)],p29:q(Q.querySelector('.physical-flow-col')).slice(0,170)}));
 }
 function returnVoid(){}
}
{
 const [p28,p29,p30]=pList().slice(27,30);
 const f26=p30.querySelector('figure[id$="_Centrifuge"]'), shim=f26?.previousElementSibling;
 if(!p28.querySelector('figure[id$="_RightTurn"]')||!f26)throw Error('Approved inertial figures not placed');
 const im=f26.querySelector('img'), old=im.getBoundingClientRect().width;
 im.style.setProperty('width',old*.80+'px','important');im.style.setProperty('height','auto','important');
 if(shim?.getAttribute('aria-hidden')==='true')shim.style.height=Math.ceil(f26.getBoundingClientRect().height+10)+'px';
 const q=n=>n.textContent.trim().replace(/\s+/g,' ');
 const [L,R]=p29.firstElementChild.children;
 const paras=[...R.querySelectorAll('.para')];
 let moved=0;
 for(const a of paras){
   const par=a.parentElement, sibling=a.nextSibling;
   L.lastElementChild?.matches('.section')?L.lastElementChild.append(a):L.append(a);
   if(L.getBoundingClientRect().height>937){par.insertBefore(a,sibling);break;}
   moved++;
 }
 console.log('BACKFILL29 '+JSON.stringify({moved,L:L.getBoundingClientRect().height,R:R.getBoundingClientRect().height}));
 const logs=[p29,p30].map(p=>[...p.querySelectorAll('.physical-flow-col')].map(c=>({h:Math.round(c.getBoundingClientRect().height),entries:[...c.querySelectorAll('.para,figure')].map(n=>[n.tagName,n.id,q(n).slice(0,125),q(n).slice(-60),[...n.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')).filter(x=>x.includes('Centrifuge')||x.includes('Inertia'))])})));
 console.log('CENTRI26 '+JSON.stringify({width:im.getBoundingClientRect().width,old,logs,refs:[p29,p30].map(p=>[!!p.querySelector('a[href$="_Inertia"]'),!!p.querySelector('a[href$="_Centrifuge"]')])}));
}
{
 const [A,B]=pList().slice(30,32), cols=[...A.firstElementChild.children], bcols=[...B.firstElementChild.children];
 const q=n=>n?.textContent.trim().replace(/\s+/g,' ')||'';
 const last=A.querySelector('figure[id$="_Hurricane"]'), lady=B.querySelector('[data-inertial-lady-moved]');
 const n=[...B.querySelectorAll('.para')].find(x=>q(x).startsWith('In the Northern Hemisphere, these inward winds'));
 const end=[...B.querySelectorAll('.para')].find(x=>q(x).startsWith('The rotation of tropical cyclones and the path'));
 const prev=[...A.querySelectorAll('.para')].find(x=>q(x).endsWith('a tropical cyclone or a low-pressure weather system at the surface.'));
 if(!last||!lady||!n||!end||!prev)throw Error('Hurricane end anchors missing');
 const home=document.createElement('span');home.dataset.hurricaneParaHome='true';n.before(home);
 end.after(lady);
 const fit=(p)=>{const r=document.createRange();r.selectNodeContents(p);const box=p.getBoundingClientRect();
    return fitsLocal(p)&&[...r.getClientRects()].filter(x=>x.width>2&&x.height>2).every(x=>x.bottom<=box.top+943&&x.right<=box.right+1);};
 let moved=null;
 for(const [tag,push] of [['left (after prior paragraph)',()=>prev.after(n)],['right (below Figure 6.28)',()=>cols[1].append(n)]]){
  push();if(fit(A)){moved=tag;break;}home.after(n);
 }
 if(!fit(B))throw Error('Ladybug tail overflow');
 const ref=[...ch.querySelectorAll('a[href$="_Hurricane"]')][0];
 console.log('HURRICANE '+JSON.stringify({moved,follow:pList().indexOf(n.closest('.layout-page'))+1,fig:pList().indexOf(last.closest('.layout-page'))+1,ref:pList().indexOf(ref.closest('.layout-page'))+1,end:q(B).slice(0,105),ladyLast:q(B).endsWith(q(lady)),links:lady.querySelectorAll('a').length,h:cols.map(c=>c.getBoundingClientRect().height)}));
}
{
 const [A,B]=pList().slice(42,44), [L,R]=A.firstElementChild.children,[L2,R2]=B.firstElementChild.children;
 const q=(p,n)=>p.querySelector('.exercise[data-number="'+n+'"]');
 const prompt=q(A,30), media=prompt?.querySelector('span.media'), txt=prompt?.querySelector('.para');
 if(!prompt||!media||!txt?.innerHTML.includes('as shown here.')||!q(B,34))throw Error('Q30 breakout anchors missing');
 const base=media.querySelector('img').getBoundingClientRect().width;
 let w=media.querySelector('img'), fig=document.createElement('figure'); fig.id='chapter-6-fig-p30';fig.dataset.q30Figure='true';fig.style.cssText='margin:0 0 11px;break-before:auto';
 txt.innerHTML=txt.innerHTML.replace('as shown here.','as shown <a data-q30-link="true" href="#chapter-6-fig-p30">in Figure 6.P30</a>.');
 const home=document.createElement('span');home.dataset.q30Home='true';media.before(home);fig.append(media);
 const cap=document.createElement('figcaption');cap.textContent='Figure 6.P30';fig.append(cap);R.prepend(fig);
 L.append(prompt);
 const limit=943, ok=p=>{const b=p.getBoundingClientRect(),rr=document.createRange();rr.selectNodeContents(p);return fitsLocal(p)&&[...rr.getClientRects()].filter(z=>z.width>2&&z.height>2).every(x=>x.right<=b.right+1&&x.bottom<=b.top+limit);};
 const advance=[31,32,33,34].map(i=>q(A,i)||q(B,i));
 let leftNum=30;
 for(const e of advance){
    const old=e.parentElement, next=e.nextSibling;L.append(e);
    if(!ok(A)){old.insertBefore(e,next);break;}leftNum=Number(e.dataset.number);
 }
 const x=q(B,34), trial=[];
 let scale=1;
 for(const rat of [1,.975,.95,.925,.90,.875,.85]){
    w.style.setProperty('width',base*rat+'px','important');w.style.setProperty('height','auto','important');
    if(x)R.append(x);
    const fit=ok(A);
    trial.push([rat,fit,R.getBoundingClientRect().height]);
    if(fit){scale=rat;break;}
    if(x)L2.prepend(x);
 }
 if(!q(A,34)){scale=1;w.style.setProperty('width',base+'px','important');}
 if(!ok(A)||!ok(B))throw Error('Q30 breakout cannot hold Q30/Q33');
 console.log('Q30FIT '+JSON.stringify({base,actual:w.getBoundingClientRect().width,scale,trial,cols:[L,R,L2,R2].map(c=>[...c.querySelectorAll('.exercise')].map(x=>x.dataset.number)),alt:w.alt.length,firstCaption:cap.textContent}));
}
{
 }
{
 const [p]=pList().slice(43,44), changes=[
 [37,'How high has the elevator moved above its original starting point, and what is its final velocity?','How high is the elevator above its starting point, and what is its final velocity?'],
 [39,'If the elevator had no brakes and the cable supporting it were to break loose so that the elevator could fall freely, what would the spring scale read?','If the elevator had no brakes and fell freely after its cable broke, what would the scale read?']
 ];
 for(const [n,a,b] of changes){
  const q=p.querySelector('.exercise[data-number="'+n+'"]'), t=[...q.querySelectorAll('.para')].flatMap(x=>[...x.childNodes]).find(x=>x.nodeType===3&&x.data.includes(a));
  if(!t)throw Error('Missing exact text Q'+n); t.data=t.data.replace(a,b);t.parentElement.dataset.approvedOriginalTail=a;t.parentElement.dataset.approvedNewTail=b;
 }
}
{const [A,B]=pList().slice(42,44),[L,R]=B.firstElementChild.children;
 const q=(p,n)=>p.querySelector('.exercise[data-number="'+n+'"]');
 if(!q(R,38)||!q(R,39)||!q(L,37)||!q(A,31))throw Error('Q38–39 anchors missing');
 const vals=[];
 for(const n of [38,39]){
   const e=q(R,n), home=e.parentElement,sib=e.nextSibling;
   L.append(e);
   const h=L.getBoundingClientRect().height,b=B.getBoundingClientRect();
   const rr=document.createRange();rr.selectNodeContents(L);
   const fit=h<=943&&[...rr.getClientRects()].filter(r=>r.width>2&&r.height>2).every(r=>r.right<=b.right+1&&r.bottom<=b.top+943);
   vals.push({q:n,fit,h,shortPt:Math.max(0,(h-943)*.75)});
   if(!fit){home.insertBefore(e,sib);break;}
 }
 console.log('Q44FIT '+JSON.stringify({vals,q31:q(A,31).closest('.physical-flow-col').previousElementSibling?'right':'left',cols:[L,R].map(c=>[...c.querySelectorAll('.exercise')].map(e=>e.dataset.number))}));
}
{
 const [P,Q]=pList().slice(43,45),[L,R]=P.firstElementChild.children,[QL,QR]=Q.firstElementChild.children;
 const q=(p,n)=>p.querySelector('.exercise[data-number="'+n+'"]');
 if(!q(L,39)||!q(R,40)||!q(R,41)||!q(QL,42))throw Error('Q42 flow anchors absent');
 const e=q(QL,42), home=e.parentElement,sib=e.nextSibling, i=e.querySelector('img');
 const old=i.getBoundingClientRect().width;
 R.append(e);
 const inside=(p)=>{const r=document.createRange();r.selectNodeContents(p);const b=p.getBoundingClientRect();return fitsLocal(p)&&[...r.getClientRects()].filter(z=>z.width>2&&z.height>2).every(x=>x.right<=b.right+1&&x.bottom<=b.top+943);};
 let ratio=1;
 if(!inside(P)){
  for(const f of [.975,.95,.925,.90]){
   i.style.setProperty('width',old*f+'px','important');i.style.setProperty('height','auto','important');
   if(inside(P)){ratio=f;break;}ratio=null;
  }
 }
 if(ratio===null){home.insertBefore(e,sib);i.style.removeProperty('width');i.style.removeProperty('height');}
 else if(!QL.textContent.trim()&&!QL.querySelector('img'))QL.append(...QR.childNodes);
 if(!inside(P)||!inside(Q))throw Error('Q42 layout overflow');
 console.log('Q42FIT '+JSON.stringify({original:old,actual:i.getBoundingClientRect().width,ratio,cols:[L,R,QL,QR].map(c=>[...c.querySelectorAll('.exercise')].map(e=>e.dataset.number)),roomPt:(943-R.getBoundingClientRect().height)*.75}));
}
{
 const pages=pList().slice(44), A=pages[0], B=pages[1], [L,R]=A.firstElementChild.children,[BL,BR]=B.firstElementChild.children;
 const q=(p,n)=>p.querySelector('.exercise[data-number="'+n+'"]');
 const prompt=q(BL,45), media=prompt?.querySelector('span.media'), para=prompt?.querySelector('.para');
 if(!q(L,44)||!prompt||!media||!para.innerHTML.includes('as shown;'))throw Error('Q45 breakout anchors missing');
 const art=media.querySelector('img'), old=art.getBoundingClientRect().width;
 const fig=document.createElement('figure');fig.id='chapter-6-fig-p45';fig.dataset.q45Figure='true';fig.style.cssText='margin:0 0 11px;break-before:auto';
 para.innerHTML=para.innerHTML.replace('as shown;','as shown<a data-q45-link="true" href="#chapter-6-fig-p45"> in Figure 6.P45</a>;');
 const home=document.createElement('span');home.dataset.q45Home='true';media.before(home);fig.append(media);
 const cap=document.createElement('figcaption');cap.textContent='Figure 6.P45';fig.append(cap);
 L.append(prompt);R.append(fig,...BL.childNodes);
 art.style.setProperty('width',old+'px','important');art.style.setProperty('height','auto','important');
 const fits=p=>{const b=p.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(p);return fitsLocal(p)&&[...r.getClientRects()].filter(z=>z.width>2&&z.height>2).every(z=>z.bottom<=b.top+946&&z.right<=b.right+1);};
 if(!fits(A))throw Error('Q45 breakout overflows '+[L.getBoundingClientRect().height,R.getBoundingClientRect().height]);
 const cols=pages.slice(1).flatMap(p=>[...p.firstElementChild.children]);
 const ordered=cols.filter(c=>c.textContent.trim()||c.querySelector('img,table,mjx-container')).map(c=>[...c.childNodes]);
 const tail=pages.flatMap(p=>[...p.children].slice(1));
 for(let i=0;i<cols.length;i++)cols[i].replaceChildren(...(ordered[i]||[]));
 let removed=false;
 const last=pages.at(-1), pen=pages.at(-2);
 if(!last.firstElementChild.textContent.trim()&&!last.firstElementChild.querySelector('img,table,mjx-container')){
  pen.append(...tail);
  if(fits(pen)){last.remove();removed=true;}
  else last.append(...tail);
 }
 for(const p of pList().slice(44))if(!fits(p))throw Error('Q45 downstream fit p'+(pList().indexOf(p)+1));
 console.log('Q45FIT '+JSON.stringify({old,actual:art.getBoundingClientRect().width,pageCount:pList().length,removed,cols:[A,B,pList().at(-1)].map(p=>[...p.firstElementChild.children].map(c=>[...c.querySelectorAll('.exercise')].map(e=>e.dataset.number))),alt:!!art.alt}));
}
{
 const A=pList()[44], B=pList()[45], R=A.firstElementChild.children[1], L=B.firstElementChild.children[0];
 const e=L.querySelector('.exercise[data-number="49"]');
 if(!R.querySelector('.exercise[data-number="48"]')||!e)throw Error('Q49 anchors missing');
 const home=e.nextSibling;R.append(e);
 const b=R.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(R);
 const end=Math.max(...[...r.getClientRects()].filter(z=>z.width>2&&z.height>2).map(z=>z.bottom))-b.top;
 const fit=fitsLocal(A)&&end<=946;
 console.log('Q49FIT '+JSON.stringify({end,fit}));
 if(!fit)L.insertBefore(e,home);
}
{
 const A=pList()[45], [L,R]=A.firstElementChild.children;
 const e=R.querySelector('.exercise[data-number="52"]'), a=L.querySelector('.exercise[data-number="51"] img');
 if(!a||!e)throw Error('Q52 anchors missing');
 const home=e.nextSibling, parent=e.parentNode, old=a.getBoundingClientRect().width, st=a.getAttribute('style');L.append(e);
 const end=()=>{const b=L.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(L);return Math.max(...[...r.getClientRects()].filter(z=>z.width>2&&z.height>2).map(z=>z.bottom))-b.top;};
 let fit=false, scale=1; const trials=[];
 for(const f of [.89,.88,.87,.86,.855,.85,.845,.84]) {
  if(f<1){a.style.setProperty('width',old*f+'px','important');a.style.setProperty('height','auto','important');}
  const h=end(); fit=fitsLocal(A)&&h<=946; trials.push([f,h,fit]);if(fit){scale=f;break;}
 }
 if(!fit){parent.insertBefore(e,home);if(st===null)a.removeAttribute('style');else a.setAttribute('style',st);}
 console.log('Q52FIT '+JSON.stringify({old,scale,fit,trials,cols:[...A.firstElementChild.children].map(c=>[...c.querySelectorAll('.exercise')].map(x=>x.dataset.number))}));
}
{
 const A=pList()[45], B=pList()[46], R=A.firstElementChild.children[1], L=B.firstElementChild.children[0];
 const e=L.querySelector('.exercise[data-number="56"]'), a=R.querySelector('.exercise[data-number="53"] img'), b=e?.querySelector('img');
 if(!e||!a||!b||!R.querySelector('.exercise[data-number="55"]'))throw Error('Q56 anchors missing');
 const home=e.nextSibling,parent=e.parentNode,styles=[a,b].map(x=>x.getAttribute('style')), widths=[a,b].map(x=>x.getBoundingClientRect().width);
 R.append(e);
 const end=()=>{const box=R.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(R);return Math.max(...[...r.getClientRects()].filter(z=>z.width>2&&z.height>2).map(z=>z.bottom))-box.top;};
 const apply=(x,idx,scale)=>{x.style.setProperty('width',widths[idx]*scale+'px','important');x.style.setProperty('height','auto','important');};
 const first=end();let match=(first<=940&&fitsLocal(A))?[1,1,first]:null;
 for(let cap=1;cap<=30&&!match;cap++)for(let total=cap;total<=2*cap&&!match;total++)for(const [i,j] of [[cap,total-cap],[total-cap,cap]]){
  apply(a,0,1-i/100);apply(b,1,1-j/100);const h=end();if(h<=940&&fitsLocal(A)){match=[1-i/100,1-j/100,h];break;}
 }
 const bottom=end();
 if(!match){parent.insertBefore(e,home);[a,b].forEach((x,i)=>{if(styles[i]===null)x.removeAttribute('style');else x.setAttribute('style',styles[i]);});}
 console.log('Q56FIT '+JSON.stringify({first,bottom,match,widths,actual:[a,b].map(x=>x.getBoundingClientRect().width),pageCount:pList().length}));
}
{
 const A=pList()[46],[L,R]=A.firstElementChild.children;
 const e=R.querySelector('.exercise[data-number="60"]'), q59=L.querySelector('.exercise[data-number="59"]');
 if(!e||!q59)throw Error('Q60 anchors missing: '+[...A.querySelectorAll('.exercise')].map(x=>x.dataset.number));
 const home=e.nextSibling,parent=e.parentNode;q59.after(e);
 const box=L.getBoundingClientRect(), r=document.createRange();r.selectNodeContents(L);
 const end=Math.max(...[...r.getClientRects()].filter(z=>z.width>2&&z.height>2).map(z=>z.bottom))-box.top;
 const fit=fitsLocal(A)&&end<=940;
 if(!fit)parent.insertBefore(e,home);
 console.log('Q60FIT '+JSON.stringify({end,fit,cols:[L,R].map(c=>[...c.querySelectorAll('.exercise')].map(x=>x.dataset.number))}));
}
{
 const A=pList()[46],B=pList()[47],R=A.firstElementChild.children[1],L=B.firstElementChild.children[0];
 const q=R.querySelector('.exercise[data-number="61"]'),e=L.querySelector('.exercise[data-number="62"]'),a=q?.querySelector('img');
 if(!q||!a||!e)throw Error('Q62 anchors missing');
 const home=e.nextSibling,parent=e.parentNode,style=a.getAttribute('style'),w=a.getBoundingClientRect().width;
 q.after(e);
 const end=()=>{const box=R.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(R);return Math.max(...[...r.getClientRects()].filter(z=>z.width>2&&z.height>2).map(z=>z.bottom))-box.top;};
 const full=end(), fullFit=full<=940&&fitsLocal(A);
 a.style.setProperty('width',w*.8+'px','important');a.style.setProperty('height','auto','important');
 const smaller=end(),fit=smaller<=940&&fitsLocal(A);
 if(!fit&&fullFit){if(style===null)a.removeAttribute('style');else a.setAttribute('style',style);}
 if(!fit&&!fullFit)parent.insertBefore(e,home);
 console.log('Q62FIT '+JSON.stringify({full,fullFit,smaller,fit,w,actual:a.getBoundingClientRect().width,cols:[R,L].map(c=>[...c.querySelectorAll('.exercise')].map(x=>x.dataset.number))}));
}
{
 const pages=pList().slice(47,50),cols=pages.flatMap(p=>[...p.firstElementChild.children]);
 const n=c=>[...c.querySelectorAll('.exercise')].map(x=>x.dataset.number);
 const before=cols.map(n), attempts=[];
 const end=c=>{const b=c.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(c);return Math.max(...[...r.getClientRects()].filter(z=>z.width>2&&z.height>2).map(z=>z.bottom))-b.top;};
 for(let i=0;i<2;i++){
  const C=cols[i];
  for(let j=i+1;j<cols.length;j++){
   const D=cols[j];
   for(const q of [...D.querySelectorAll('.exercise')]){
    if(+q.dataset.number>69)break;
    const home=q.nextSibling,parent=q.parentNode; C.append(q);
    const h=end(C),fit=h<=940&&fitsLocal(pages[0]);attempts.push([i,q.dataset.number,h,fit]);
    if(!fit){parent.insertBefore(q,home);break;}
   }
   if(D.querySelector('.exercise')) break;
  }
 }
 console.log('Q69FIT '+JSON.stringify({before,after:cols.map(n),attempts}));
}
{
 const pages=pList().slice(48),cols=pages.flatMap(p=>[...p.firstElementChild.children]);
 const main=cols[0], n=x=>[...x.querySelectorAll('.exercise')].map(q=>+q.dataset.number);
 if(n(main).join(',')!=='72,73')throw Error('Expected Q72 and Q73 in p49 left');
 const tail=pages.flatMap(p=>[...p.children].slice(1));
 const units=[], pending=[];
 const scan=(x,wrappers)=>{
  if(x.nodeType!==1){if(x.textContent.trim())pending.push({x,wrappers});return;}
  if(x.matches('.exercise')){units.push([...pending.splice(0),{x,wrappers}]);return;}
  if(x.querySelector('.exercise')){for(const c of [...x.childNodes])scan(c,[...wrappers,x]);return;}
  if(x.id||x.querySelector('[id]')||x.textContent.trim()||x.querySelector('img,svg,table'))pending.push({x,wrappers});
 };
 const before=cols.map(n); for(const c of cols.slice(1))for(const x of [...c.childNodes])scan(x,[]);
 const order=units.map(g=>+g.at(-1).x.dataset.number);
 if(order.join(',')!==Array.from({length:62},(_,i)=>i+74).join(','))throw Error('Unexpected Q74–135 order '+order);
 if(pending.length)units.push(pending.splice(0));
 for(const c of cols.slice(1))c.replaceChildren();
 const end=p=>{const b=p.firstElementChild.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(p.firstElementChild);return Math.max(0,...[...r.getClientRects()].filter(z=>z.width>2&&z.height>2).map(z=>z.bottom-b.top));};
 const wrapperMap=new Map(), copied=new Set(), fit=p=>fitsLocal(p)&&end(p)<=940;
 const place=(c,g)=>{const added=[], newClones=[];
  let roots=wrapperMap.get(c);if(!roots){roots=new Map();wrapperMap.set(c,roots);}
  for(const {x,wrappers} of g){
   let parent=c;
   for(const w of wrappers){
    let clone=roots.get(w);
    if(!clone){clone=w.cloneNode(false);if(copied.has(w))clone.removeAttribute('id');parent.append(clone);roots.set(w,clone);newClones.push([w,clone]);}
    parent=clone;
   }
   parent.append(x);added.push(x);
  }
  return {commit(){for(const [w] of newClones)copied.add(w);},rollback(){for(const x of added)x.remove();for(const [w,clone] of newClones.reverse()){clone.remove();roots.delete(w);}}};
 };
 let i=0;
 for(const g of units)while(true){
  if(i>=cols.length)throw Error('Q74 tail unexpectedly needs an extra column');
  const move=place(cols[i],g);
  if(fit(pages[Math.floor(i/2)])){move.commit();break;}
  move.rollback();i++;
 }
 let lastIndex=Math.floor(i/2);
  if(tail.length && i%2===1){
  const p=pages[lastIndex],right=cols[i],left=cols[i-1], rightQs=[...right.querySelectorAll('.exercise')];
  for(const q of rightQs.slice(0,-1)){
   const anchor=q.nextSibling, parent=q.parentNode;
   left.append(q);
   const ys=[left,right].map(c=>c.getBoundingClientRect().height);
   console.log('TAILFIT partition '+JSON.stringify({q:q.dataset.number,ys,b:end(p)}));
   if(!fit(p)){parent.insertBefore(q,anchor);break;}
   if(ys[0]>=ys[1])break;
  }
 }
 if(tail.length){
  const p=pages[lastIndex];p.append(...tail);
  const pb=p.getBoundingClientRect(),top=p.firstElementChild.getBoundingClientRect().top;
  const geo=tail.map(e=>{const r=e.getBoundingClientRect();return [e.className,r.top-top,r.bottom-top,r.bottom-pb.bottom];});
  console.log('TAILFIT links '+JSON.stringify({geo,lastIndex,wear:end(p),col:n(cols[i])}));
  if(geo.some(z=>z[2]>946)){
   const right=cols[lastIndex*2+1], changed=[];
   for(const band of tail){
    right.append(band);band.style.width='auto';band.style.marginTop='10px';
    const section=band.matches('.chapter-end-links')?band:band.querySelector('.chapter-end-links');
    if(section)for(const el of [section,...section.querySelectorAll('*')]){
     const st=getComputedStyle(el);
     if(st.columnCount==='2'||st.display==='grid'||(st.display==='flex'&&st.flexDirection==='row')){
      changed.push([el,el.getAttribute('style')]);el.style.setProperty('column-count','1','important');el.style.setProperty('display','block','important');
     }
    }
   }
   console.log('TAILFIT compact links '+JSON.stringify({fits:fit(p),bottom:end(p),bands:tail.map(e=>e.innerText.length)}));
   if(!fit(p)){
    for(const [el,st] of changed){if(st===null)el.removeAttribute('style');else el.setAttribute('style',st);}
    for(const band of tail){band.style.removeProperty('width');band.style.removeProperty('margin-top');}
   if(!pages[lastIndex+1]){const extra=p.cloneNode(false),frame=p.firstElementChild.cloneNode(false);frame.append(...[...p.firstElementChild.children].map(c=>c.cloneNode(false)));extra.append(frame);p.after(extra);pages.push(extra);}
   pages[++lastIndex].append(...tail); }
  }
 }
 for(const p of pages.slice(lastIndex+1))p.remove();
 const actual=pList().slice(48).map((p,k)=>[k+49,...[...p.firstElementChild.children].map(c=>[n(c),[...c.querySelectorAll('h1,h2,h3,h4,h5,.subhead,.problem-topic')].map(h=>h.textContent.trim()),c.textContent.includes('Challenge Problems')]),p.children.length]);
 console.log('TAILFIT '+JSON.stringify({before,actual,last:end(pages[lastIndex]),pages:pList().length}));
}
{
 const audit=[];
 for(const p of pList().slice(19,22))for(const e of [...p.querySelectorAll('.example')].reverse()){
  if(e.textContent.trim()||e.querySelector('img,svg,mjx-container,math,table'))continue;
  const keys=[e,...e.querySelectorAll('[id]')].map(n=>n.id).filter(Boolean);
  const homes=[...e.querySelectorAll('[data-stack-art-home],[data-stack-note-home],[data-float-note-home]')];
  for(const h of homes)e.before(h);
  for(const k of keys){const s=document.createElement('span');s.id=k;s.style.display='inline';e.before(s);}
  audit.push([pList().indexOf(p)+1,keys,e.className,e.getBoundingClientRect().height]);
  e.remove();
 }
 console.log('EX612 empty-rule audit '+JSON.stringify(audit));
}
{
 const P=pList()[20],Q=pList()[21],[L,R]=P.firstElementChild.children;
 const box=P.firstElementChild,note=R.querySelector('#m58304--fs-id1165038304452'), ex=R.querySelector('#m58304--fs-id1165038249000'),f=Q.querySelector('figure[id$="_Truckbed"]');
 if(!note||!ex||!f||!L.textContent.includes('Significance'))throw Error('Truck figure p21 trial anchors missing');
 const pos=(e)=>e.getBoundingClientRect(), cb=pos(box), lb=pos(L), rb=pos(R), nb=pos(note), eb=pos(ex), fb=pos(f);
 const a=f.querySelector('img'), init=pos(a).width, posStyle=f.getAttribute('style'), artStyle=a.getAttribute('style'), exStyle=ex.getAttribute('style');
 const fp=f.parentNode, fn=f.nextSibling;
 const rr=document.createRange();rr.selectNodeContents(L);
 const bottom=Math.max(lb.bottom,...[...rr.getClientRects()].filter(r=>r.height>2&&r.width>2).map(r=>r.bottom));
 const targetTop=bottom+8;
 ex.style.transform='translate('+((lb.left-eb.left))+'px,'+(targetTop-eb.top)+'px)';
 const E=pos(ex),cap=940, log=[];
 let win=null;
 if(E.bottom-cb.top<=cap){
  R.append(f);box.style.position='relative';
  for(const scale of [1,.99,.98,.97,.96,.95,.94,.93,.92,.91,.90,.89,.88,.87,.86,.85,.84,.83,.82,.81,.80]){
   a.style.setProperty('width',init*scale+'px','important');a.style.setProperty('height','auto','important');
   f.style.cssText='position:absolute;right:0;width:'+rb.width+'px;margin:0;break-before:auto';
   const top=cap-Math.ceil(pos(f).height);f.style.top=top+'px';
   const rect=pos(f);const space=rect.top-nb.bottom;log.push([scale,top,space]);
   if(space>=9&&rect.bottom<=cb.top+cap+.2&&rect.right<=rb.right+.5){win={scale,space,exBottom:E.bottom-cb.top,leftEnd:bottom-cb.top,figureY:top,artWidth:pos(a).width};break;}
  }
 }
 if(!win){
  fp.insertBefore(f,fn);
  for(const [n,s] of [[f,posStyle],[a,artStyle],[ex,exStyle]]){if(s===null)n.removeAttribute('style');else n.setAttribute('style',s);}
 }
 console.log('EX613FIT '+JSON.stringify({win,log,exTrial:E.bottom-cb.top,p22:Q.textContent.trim().slice(0,120)}));
}
{
 const [P,Q,Z]=pList().slice(21,24),[L,R]=P.firstElementChild.children;
 const h=c=>c.getBoundingClientRect().height, txt=c=>c.textContent.trim().replace(/\s+/g,' ');
 const bounds=c=>{const b=c.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(c);return Math.max(0,...[...r.getClientRects()].filter(z=>z.width>2&&z.height>2).map(z=>z.bottom-b.top));};
 const orig=[h(L),h(R)], moved=[];
 const source=[...R.children];
 const n0=R.firstElementChild;
 if(!n0||!txt(n0).startsWith('We can now check the validity'))throw Error('p22 overflow source changed '+JSON.stringify(source.map(x=>[x.tagName,x.className,txt(x).slice(0,60)])));
 for(const e of source){
   const home=e.nextSibling;L.append(e);
   if(!fitsLocal(P)||bounds(L)>940){R.insertBefore(e,home);break;}
   moved.push(txt(e).slice(0,80));
 }
 const whole=R.firstElementChild;
 const item=whole?.querySelector('li');
 if(!item||!txt(item).startsWith('If the crate is to move'))throw Error('Expected part (b) continuation item');
 const walk=document.createTreeWalker(item,NodeFilter.SHOW_TEXT);for(let n=walk.nextNode();n;n=walk.nextNode()){const i=n.data.indexOf('The horizontal acceleration');if(i<0)continue;n.splitText(i).before(Object.assign(document.createElement('span'),{className:'p22-sentence-cut'}));break;}
 const inner=[...item.querySelectorAll('.para,.equation,.p22-sentence-cut')].filter(z=>!z.parentElement.closest('.equation')&&(z.matches('.p22-sentence-cut')||txt(z)));
 let splitLog=[];
 for(const cut of inner.slice(1).reverse()){
  const W=document.createElement('div');W.append(whole.cloneNode(true));
  const cc=[...W.querySelectorAll('.para,.equation,.p22-sentence-cut')].filter(z=>!z.parentElement.closest('.equation')&&(z.matches('.p22-sentence-cut')||txt(z)))[inner.indexOf(cut)];
  if(!cc)continue;
  const a=copyPart(W,null,cc),b=copyPart(W,cc,null),aa=a.firstElementChild,bb=b.firstElementChild;
  if(!aa||!bb||/(?:[:,]|\bfound from|\bkinetic and is)\s*$/i.test(txt(aa)))continue;
  const ids=new Set([...aa.querySelectorAll('[id]'),aa].map(n=>n.id).filter(Boolean));
  for(const n of [bb,...bb.querySelectorAll('[id]')])if(ids.has(n.id))n.removeAttribute('id');
  for(const li of bb.querySelectorAll('li'))li.style.listStyleType='none';
  const home=whole.nextSibling;whole.replaceWith(bb);L.append(aa);
  const le=bounds(L);splitLog.push([txt(aa).slice(-90),le]);
  if(fitsLocal(P)&&le<=940){moved.push('Part (b) begins on left');break;}
  aa.remove();bb.remove();R.insertBefore(whole,home);
 }
 console.log('P22FLOW partB '+JSON.stringify(splitLog));
 const rightStart=txt(R).slice(0,110), after=[h(L),h(R)], ex=[...Q.querySelectorAll('h3')].find(x=>txt(x)==='Example 6.14')?.closest('.example');
 const art=Z.querySelector('figure[id$="_Snowboard"]')||[...Z.querySelectorAll('figure')].find(x=>txt(x).startsWith('Figure 6.19'));
 if(!ex||!art)throw Error('Snowboarding fit probe missing');
 const x=ex.cloneNode(true),a=art.cloneNode(true);
 x.removeAttribute('id');a.removeAttribute('id');for(const t of [...x.querySelectorAll('[id]'),...a.querySelectorAll('[id]')])t.removeAttribute('id');
 R.append(x,a);
 const exProbe={needed:bounds(R)-bounds(L),rightEnd:bounds(R),fit:fitsLocal(P)&&bounds(R)<=940};
 x.remove();a.remove();
 console.log('P22FLOW '+JSON.stringify({orig,after,moved,rightStart,leftEnd:txt(L).slice(-145),rightEnd:txt(R).slice(-145),exProbe,exPage:pList().indexOf(Q)+1}));
}
{
 const P=pList()[21],[L,R]=P.firstElementChild.children;
 const q=(e)=>e?.textContent.trim().replace(/\s+/g,' ')||'';
 const first=[...L.querySelectorAll('li')].find(e=>q(e).startsWith("Applying Newton's second law"));
 const chk=[...L.querySelectorAll('li')].find(e=>q(e).startsWith('We can now check'));
 const part=[...L.querySelectorAll('li')].find(e=>q(e).startsWith('If the crate is to move'));
 const tail=[...R.querySelectorAll('li')].find(e=>q(e).startsWith('The horizontal acceleration'));
 const eq=tail?.querySelector('#m58304--fs-id1168586657684'), display=eq?.querySelector('.math-source'), result=document.createElement('div');
 if(!display||typeof MathJax.mathml2svg!=='function')throw Error('Ex6.13 vector math source missing');
 const mml=s=>'<math xmlns="http://www.w3.org/1998/Math/MathML">'+s+'</math>';
 const ax='<msub><mi>a</mi><mi>x</mi></msub>', gap='<mspace width="0.2em"></mspace>';
 const r1='<mtr><mtd columnalign="right"><mstyle displaystyle="true"><mo>∑</mo><msub><mi>F</mi><mi>x</mi></msub></mstyle></mtd><mtd columnalign="left"><mo>=</mo></mtd><mtd columnalign="left"><mi>m</mi>'+ax+'</mtd></mtr>';
 const r2='<mtr><mtd columnalign="right"><mn>147</mn>'+gap+'<mtext>N</mtext></mtd><mtd columnalign="left"><mo>=</mo></mtd><mtd columnalign="left"><mo stretchy="false">(</mo><mn>50.0</mn>'+gap+'<mtext>kg</mtext><mo stretchy="false">)</mo>'+ax+'</mtd></mtr>';
 const inMML='<mrow>'+ax+'<mo>=</mo><mn>2.94</mn>'+gap+'<msup><mtext>m/s</mtext><mn>2</mn></msup></mrow>';
 display.dataset.truckOriginalMathText=display.textContent;
 display.replaceChildren(MathJax.mathml2svg(mml('<mtable>'+r1+r2+'</mtable>'),{display:true}));
 result.className='truck-result-inline';result.dataset.truckInlineApproved='true';result.style.cssText='margin:3px 0;line-height:1.25';
 const inline=document.createElement('span');inline.className='math-source';inline.dataset.math='2851-inline';inline.dataset.bodyMath='true';
 inline.append(MathJax.mathml2svg(mml(inMML),{display:false}));
 result.append('So ',inline,'.');
 if(!first||!chk||!part||!tail||!eq||!result)throw Error('Ex6.13 compaction anchor missing '+[!!first,!!chk,!!part,!!tail,!!eq,!!result]);
 const aBox=first.closest('.example'),bBox=chk.closest('.example'),cBox=part.closest('.example'),tailBox=tail.closest('.example');
 const aList=first.parentNode;
 const drop=(e)=>{if(e.querySelector('img,svg,mjx-container,math')||e.textContent.trim())throw Error('Nonempty continuation after joining: '+q(e));const tags=[e,...e.querySelectorAll('[id]')];for(const a of tags){if(!a.id)continue;const z=document.createElement('span');z.id=a.id;e.before(z);}e.remove();};
 const top=R.getBoundingClientRect().top;
 const end=c=>{const b=c.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(c);return Math.max(0,...[...r.getClientRects()].filter(z=>z.width>2&&z.height>2).map(z=>z.bottom-b.top));};
 const old=[end(L),end(R)];
 first.append(...chk.childNodes); chk.remove(); if(bBox!==aBox&&!q(bBox))drop(bBox);
 aList.append(part);if(cBox!==aBox&&!q(cBox))drop(cBox);
 result.remove();part.append(...tail.childNodes);tail.remove();if(!q(tailBox))drop(tailBox);

 const strategy=[...L.querySelectorAll('h4')].find(e=>q(e)==='Strategy')?.closest('.example');
 if(!strategy||strategy===aBox)throw Error('Strategy join anchor');
 const sb=strategy.getBoundingClientRect(), ab=aBox.getBoundingClientRect();
 const diag=e=>{const cs=getComputedStyle(e);return [e.tagName,e.className,cs.borderLeftWidth,cs.borderLeftColor,cs.paddingLeft,cs.marginTop,cs.marginBottom,cs.paddingTop,cs.paddingBottom]};
 console.log('RULE BEFORE '+JSON.stringify({s:diag(strategy),a:diag(aBox),gap:ab.top-sb.bottom,between:strategy.nextElementSibling?.outerHTML.slice(0,180),same:strategy.parentNode===aBox.parentNode}));

 const lineStyle=document.createElement('style');lineStyle.textContent='[data-truck-rule-bridge]{position:relative} [data-truck-rule-bridge]::after{content:"";position:absolute;width:2px;background:rgb(69,117,142);left:-2px;top:100%;height:var(--truck-rule-gap,0px);pointer-events:none}';document.head.append(lineStyle);
 strategy.style.setProperty('margin-bottom','0','important');
 aBox.style.setProperty('margin-top','0','important');
 const residual=aBox.getBoundingClientRect().top-strategy.getBoundingClientRect().bottom;
 if(residual>0.05){strategy.dataset.truckRuleBridge='true';strategy.style.setProperty('--truck-rule-gap',(residual+0.3)+'px');}
 console.log('RULE AFTER '+JSON.stringify({residual,parents:[strategy.parentNode.className,aBox.parentNode.className]}));
 const rowsFit=end(L)<=940&&fitsLocal(P);
 if(!rowsFit)throw Error('Ex6.13 two rows left still overset: '+end(L));
 part.append(result);
 let resultLeft=end(L)<=940&&fitsLocal(P);
 if(!resultLeft){R.prepend(result);result.style.margin='0 0 5px';}

 if(!resultLeft){
  const following=R.children[1];const cs=getComputedStyle(following?.matches('.example')?following:(following?.querySelector('.example')||aBox));
  const wrapper=aBox.cloneNode(false);wrapper.removeAttribute('id');wrapper.className='example';wrapper.style.cssText='break-inside:avoid;margin:0;padding-block:0;';
  const sig=R.querySelector('h4')?.closest('.example');
  if(sig&&sig.parentNode===R){sig.prepend(result);result.style.margin='0 0 5px';sig.style.marginTop='0';}
  else{R.prepend(wrapper);wrapper.append(result);wrapper.style.marginBottom='0';}
  if(!fitsLocal(P)||end(R)>940)throw Error('Right continuation rule overset');
 }
 console.log('TRUCKCOMPACT '+JSON.stringify({old,left:end(L),right:end(R),resultLeft,after:q(L).slice(-210),rightStarts:q(R).slice(0,120),displayRows:2}));
}
{
 const P=pList()[21],Z=pList()[23],box=P.firstElementChild,R=box.children[1];
 const f=[...Z.querySelectorAll('figure')].find(x=>x.textContent.trim().startsWith('Figure 6.19'));
 if(!f)throw Error('Fig6.19 source missing');
 const prior=f.getAttribute('style'),parent=f.parentNode,next=f.nextSibling,art=f.querySelector('img'),ar=art.getBoundingClientRect();
 const root=box.getBoundingClientRect(),rb=R.getBoundingClientRect();
 const rr=document.createRange();rr.selectNodeContents(R);
 const rEnd=Math.max(...[...rr.getClientRects()].filter(z=>z.width>2&&z.height>2).map(z=>z.bottom-root.top));
 const home=document.createElement('span');home.dataset.snow19Home='true';f.before(home);
 box.style.position='relative';R.append(f);
 f.dataset.snow19Moved='true';f.style.cssText='position:absolute;right:0;width:'+rb.width+'px;top:0;margin:0;break-before:auto';
 const height=f.getBoundingClientRect().height, y=940-Math.ceil(height);
 f.style.top=y+'px';
 const ink=f.getBoundingClientRect(),fit=y>=rEnd+9 && ink.right<=rb.right+1;
 if(!fit){parent.insertBefore(f,next);home.remove();delete f.dataset.snow19Moved;if(prior===null)f.removeAttribute('style');else f.setAttribute('style',prior);}
 console.log('SNOW19FIT '+JSON.stringify({fit,height,y,rEnd,gap:y-rEnd,remaining:940-rEnd,artOriginal:[ar.width,ar.height],artTrial:[art.getBoundingClientRect().width,art.getBoundingClientRect().height]}));
}
{
 const P=pList()[21],Q=pList()[22],R=P.firstElementChild.children[1],F=P.querySelector('[data-snow19-moved]');
 if(!F)throw Error('Expected full size Fig6.19 p22 float');
 const h=[...Q.querySelectorAll('h3')].find(n=>n.textContent.trim()==='Example 6.14'), ex=h?.closest('.example');
 if(!ex)throw Error('Snowboarding opening missing');
 const parent=ex.parentNode, qNext=ex.nextSibling, pic=F.querySelector('img'), fullWidth=pic.getBoundingClientRect().width;
 const words=n=>n.textContent.trim().replace(/\s+/g,' '), g=document.createElement('div');g.append(ex.cloneNode(true));
 const lead=g.querySelector('.para');
 const source=g.firstElementChild, original=words(source);
 const walker=document.createTreeWalker(source,NodeFilter.SHOW_TEXT);let issues=[];
 for(let n=walker.nextNode();n;n=walker.nextNode()){
  if(n.parentElement.closest('a,math,mjx-container,h3,h4,h5'))continue;
  for(const x of n.data.matchAll(/[.!?]\s+(?=[A-Z])/g))issues.push([n,x.index+x[0].length]);
 }
 const markers=[];for(const [n,i] of issues.reverse()){if(i>=n.length)continue;const a=document.createElement('span');n.splitText(i).before(a);markers.push(a);}
  const sh=[...source.querySelectorAll('h4')].find(n=>n.textContent.trim()==='Strategy');
 if(sh){const mk=document.createElement('span');sh.before(mk);markers.unshift(mk);}
 const trials=[];let win;
 const sl=[.90];
 for(const scale of sl){
 pic.style.setProperty('width',fullWidth*scale+'px','important');pic.style.setProperty('height','auto','important');F.style.top=(940-Math.ceil(F.getBoundingClientRect().height))+'px';
 for(const cut of [null,...markers]){
  const A=copyPart(g,null,cut),B=cut?copyPart(g,cut,null):null, a=A.firstElementChild;
  if(!a||words(a).length<110)continue;
  F.before(a);
  const rect=a.getBoundingClientRect(),top=F.getBoundingClientRect().top;
  const ok=rect.bottom<=top-8;
  trials.push({scale,n:words(a).length,b:Math.round(rect.bottom-top),end:words(a).slice(-100),fit:ok});
  if(ok){
    const b=B?.firstElementChild;
    if(b){const keys=new Set([a,...a.querySelectorAll('[id]')].map(x=>x.id).filter(Boolean));for(const x of [b,...b.querySelectorAll('[id]')])if(keys.has(x.id))x.removeAttribute('id');ex.replaceWith(b);}else ex.remove();
    win={scale,figureHeight:F.getBoundingClientRect().height,area:top-rect.bottom,ends:words(a).slice(-145),next:words(Q).slice(0,145),ref:!!a.querySelector('a[href$="_Snowboard"]'),actualFirstRef:a.textContent.includes('Figure 6.19')};
    break;
  }
  a.remove();
 }
 if(win)break; } 
 console.log('SNOW19FLOW '+JSON.stringify({trials,win,original:original.slice(0,80),stillThere:!!ex.parentNode}));
}

{
 const P=pList()[22],Q=pList()[23],L=P.querySelector('.physical-flow-col'),R=P.querySelectorAll('.physical-flow-col')[1],src=[...Q.querySelectorAll('.physical-flow-col')];
 const txt=n=>n?.textContent.trim().replace(/\s+/g,' ')||'';
 if(!R||src.length!==2||!txt(L).startsWith('Strategy')||txt(R)||!txt(Q).includes('Check Your Understanding 6.8')||!txt(Q).startsWith('In this frame'))throw Error('Unexpected p23/24 snowboarding layout');
 const end=c=>{const b=c.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(c);return Math.max(0,...[...r.getClientRects()].filter(z=>z.width>2&&z.height>2).map(z=>z.bottom-b.top));};
 const summaries=[];
 let right=false;
 for(const a of src.flatMap(c=>[...c.childNodes])){
   if(a.nodeType===3&&a.data.trim()) throw Error('Unexpected loose snowboarding text');
   (right?R:L).append(a);
   if(!right&&(end(L)>940||!fitsLocal(P))){R.append(a);right=true;}
   if(a.nodeType===1)summaries.push({col:right?'R':'L',start:txt(a).slice(0,70),end:txt(a).slice(-50),h:end(right?R:L)});
 }
 if(!fitsLocal(P)||end(R)>940||end(L)>940)throw Error('Snowboarding reflow still overset '+JSON.stringify(summaries));
 const strategy=[...L.querySelectorAll('h4')].find(x=>txt(x)==='Strategy')?.closest('.example');
 const cont=[...L.querySelectorAll('.example')].find(x=>txt(x).startsWith('In this frame'));
 if(strategy&&cont&&strategy!==cont){
   strategy.style.setProperty('margin-bottom','0','important'); cont.style.setProperty('margin-top','0','important');
 }

 const sol=[...L.querySelectorAll('h4')].find(x=>txt(x)==='Solution')?.closest('.example');
 const solCont=[...L.querySelectorAll('.example')].find(x=>txt(x).startsWith('From the second equation'));
 if(!sol||!solCont||sol===solCont)throw Error('Snowboarding Solution continuation anchors missing');
 sol.style.setProperty('margin-bottom','0','important');solCont.style.setProperty('margin-top','0','important');
 const gap=solCont.getBoundingClientRect().top-sol.getBoundingClientRect().bottom;
 if(Math.abs(gap)>0.1)throw Error('Snowboarding Solution rule is not continuous '+gap);
 if(txt(Q)||Q.querySelector('img,math,mjx-container'))throw Error('Unexpected unrelocated page 24 content');
 for(const n of [Q,...Q.querySelectorAll('[id]')]){if(n.id){const z=document.createElement('span');z.id=n.id;R.append(z);}}
 Q.remove();
 console.log('SNOW23 '+JSON.stringify({pages:pList().length,summaries,left:end(L),right:end(R),new24:txt(pList()[23]).slice(0,110)}));
}

{
 const A=pList()[27],B=pList()[28], [L,R]=[...A.querySelectorAll('.physical-flow-col')], [M,N]=[...B.querySelectorAll('.physical-flow-col')];
 const f25=R.querySelector('figure[id$=_Inertia]'),f26=B.querySelector('figure[id$=_Centrifuge]');
 const clean=n=>n?.textContent.trim().replace(/\s+/g,' ')||'';
 const body=[...M.querySelectorAll('.para')].filter(e=>!e.closest('figure'));
 const one=body.find(x=>clean(x).startsWith('Centrifugal force is a commonly'));
 const two=body.find(x=>clean(x).startsWith('This inertial effect'));
 if(!f25||!f26||!one||!two||one.parentNode!==two.parentNode)throw Error('P28 trial anchors '+[!!f25,!!f26,!!one,!!two,one?.parentNode===two?.parentNode]);
 const artA=f25.querySelector('img'),artB=f26.querySelector('img');
 const wA=artA.getBoundingClientRect().width,wB=artB.getBoundingClientRect().width;
 const rr=R.getBoundingClientRect(), bodyBox=A.querySelector('.column-band')||R.parentElement;
 const original=[artA.getAttribute('style'),artB.getAttribute('style'),f26.getAttribute('style')];
 const fHome=f26.parentNode,fNext=document.createElement('span');f26.before(fNext);
 R.append(f26);
 const end=n=>{const b=n.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(n);return Math.max(0,...[...r.getClientRects()].filter(z=>z.width>2&&z.height>2).map(z=>z.bottom-b.top));};
 let best;const trials=[];
 for(const [a,b] of [[.90,.80],[.90,.79],[.89,.80],[.88,.80]]){
  artA.style.setProperty('width',wA*a+'px','important');artA.style.setProperty('height','auto','important');
  artB.style.setProperty('width',wB*b+'px','important');artB.style.setProperty('height','auto','important');
  f26.style.cssText='position:absolute;right:0;top:0;width:'+rr.width+'px;margin:0;break-before:auto';
  const h=f26.getBoundingClientRect().height, top=940-Math.ceil(h);
  f26.style.top=top+'px';
  const y25=f25.getBoundingClientRect().bottom-bodyBox.getBoundingClientRect().top,y26=f26.getBoundingClientRect().top-bodyBox.getBoundingClientRect().top;
  const gap=y26-y25;
  trials.push({a,b,h,top,gap,fit:gap>=9});
  if(gap>=9){best={a,b,gap,h};break;}
 }
 console.log('P28STACK '+JSON.stringify({wA,wB,trials,best,f25:f25.getAttribute('style'),f26:f26.getAttribute('style'),s26:fHome.outerHTML.slice(0,180)}));
 if(!best){fHome.insertBefore(f26,fNext);for(const [i,x] of [artA,artB,f26].entries())original[i]===null?x.removeAttribute('style'):x.setAttribute('style',original[i]);}
 const leftHome=L.querySelectorAll('.para');const last=leftHome[leftHome.length-1];
 if(!last||!clean(last).includes('confused with centripetal force'))throw Error('p28 last paragraph mismatch');
 const leftContainer=last.parentNode;
 const oldMargins=[...L.querySelectorAll('.para')].filter(n=>!n.closest('figure')).slice(-6).map(n=>[n,n.getAttribute('style')]);
 if(best)for(const [n] of oldMargins){n.style.setProperty('margin-bottom','2px','important');n.style.setProperty('margin-top','2px','important');}
 const oneHome=[one.parentNode,one.nextSibling],twoHome=[two.parentNode,two.nextSibling];
 last.after(one);
 const left0=end(L);
 let moved='',matchRef=false;
 if(left0<=938&&fitsLocal(A)){
  moved=clean(one);
  const holder=document.createElement('div');holder.append(two.cloneNode(true));
  const src=holder.firstElementChild, s=src.textContent;
  let split=s.search(/A\s+centrifuge\s+spins/i);
  if(split<0)split=s.indexOf('Figure 6.26')+'Figure 6.26).'.length;
  let seen=0, cutNode, cutPos;
  const iter=document.createTreeWalker(src,NodeFilter.SHOW_TEXT);
  for(let n=iter.nextNode();n;n=iter.nextNode()){
   if(seen+n.length>=split){cutNode=n;cutPos=split-seen;break;}seen+=n.length;
  }
  const lead=src.cloneNode(false), resume=src.cloneNode(false);
  const firstRange=document.createRange(), secondRange=document.createRange();
  firstRange.selectNodeContents(src);firstRange.setEnd(cutNode,cutPos);
  secondRange.selectNodeContents(src);secondRange.setStart(cutNode,cutPos);
  lead.append(firstRange.cloneContents());resume.append(secondRange.cloneContents());
  console.log('P28CUT '+JSON.stringify({total:s.slice(0,190),split,lead:clean(lead),resume:clean(resume).slice(0,80)}));
  const probes=[];
  for(const [a,b] of [[src.cloneNode(true),null],[lead,resume]]){
   if(!a||!clean(a))continue;
   const hasRef=!!a.querySelector('a[href$=_Centrifuge]');
   if(hasRef&&!best)continue;
   one.after(a);
   probes.push([end(L),hasRef,clean(a).slice(-102)]);
   if(end(L)>940||!fitsLocal(A)){a.remove();continue;}
   if(b){a.dataset.centrifugeLead='true';b.dataset.centrifugeResume='true';const ids=new Set([a,...a.querySelectorAll('[id]')].map(x=>x.id).filter(Boolean));for(const x of [b,...b.querySelectorAll('[id]')])if(ids.has(x.id))x.removeAttribute('id');two.replaceWith(b);}else two.remove();
   moved+=' '+clean(a);matchRef=hasRef;break;
  }
  console.log('P28PROBES '+JSON.stringify(probes));
 }else{oneHome[0].insertBefore(one,oneHome[1]);}
 if(best&&matchRef){
   const shim=[...fHome.children].find(x=>x.getAttribute('aria-hidden')==='true'&&parseFloat(x.style.height)>200);
   if(shim)shim.remove();
 }else if(best){
   for(const [n,v] of oldMargins)v===null?n.removeAttribute('style'):n.setAttribute('style',v);
   fHome.insertBefore(f26,fNext);for(const [i,x] of [artA,artB,f26].entries())original[i]===null?x.removeAttribute('style'):x.setAttribute('style',original[i]);
 }
 fNext.remove();
 console.log('P28BACKFILL '+JSON.stringify({best,matchRef,left0,left:end(L),moved,remaining:clean(M).slice(0,180),keptStack:!!(best&&matchRef)}));
}

{
 const P=pList()[28],[L,R]=P.querySelectorAll('.physical-flow-col');
 const clean=n=>n.textContent.trim().replace(/\s+/g,' ');
 const contains=(c,t)=>[...c.querySelectorAll('.para')].find(n=>!n.closest('figure')&&clean(n).startsWith(t));
 const prev=contains(L,'Let us now consider what happens');
 const next=contains(R,'A person standing next to the merry-go-round');
 const later=contains(R,'Up until now, we have considered Earth');
 if(!prev||!next||!later||!clean(prev).endsWith('merry-go-round’s surface.'))throw Error('p29 text anchors');
 const fitCol=c=>{const b=c.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(c);return Math.max(0,...[...r.getClientRects()].filter(z=>z.width>2&&z.height>2).map(z=>z.bottom-b.top));};
 prev.after(next);if(fitCol(L)>940||!fitsLocal(P))throw Error('p29 continuation exceeded column');
 const nHome=later.parentNode, nAfter=later.nextSibling;
 next.after(later);
 if(fitCol(L)>940||!fitsLocal(P))nHome.insertBefore(later,nAfter);
 console.log('P29REFLOW '+JSON.stringify({left:fitCol(L),right:fitCol(R),movedLater:L.contains(later),ends:clean(L).slice(-190),ref:!!L.querySelector('a[href$=_Coriolis]')}));
}

{
 const A=pList()[28],B=pList()[29],C=pList()[30],D=pList()[31];
 const ac=[...A.querySelectorAll('.physical-flow-col')],bc=[...B.querySelectorAll('.physical-flow-col')],cc=[...C.querySelectorAll('.physical-flow-col')];
 const txt=n=>n?.textContent.trim().replace(/\s+/g,' ')||'';
 const ink=n=>{const b=n.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(n);return Math.max(0,...[...r.getClientRects()].filter(z=>z.width>2&&z.height>2).map(z=>z.bottom-b.top));};
 const loc=(p,start)=>[...p.querySelectorAll('.para,.note')].find(n=>!n.closest('figure')&&txt(n).startsWith(start));
 const intro=loc(B,'Viewed from above the North Pole'),cyclone=loc(B,'The Coriolis force causes hurricanes'),fig=B.querySelector('figure[id$=_Hurricane]');
 const wrap=loc(C,'The rotation of tropical cyclones'), interactive=loc(C,'Interactive Join the ladybug');
 if(!intro||!cyclone||!fig||!wrap||!interactive||!txt(D).includes('Drag Force and Terminal Speed'))throw Error('P30 tail anchors '+[!!intro,!!cyclone,!!fig,!!wrap,!!interactive,txt(D).slice(0,95)]);
 console.log('P30BASE '+JSON.stringify({a:ac.map(x=>[ink(x),txt(x).slice(-70)]),b:bc.map(x=>[ink(x),txt(x).slice(-130)]),c:cc.map(x=>[ink(x),txt(x).slice(0,130)]),figParent:fig.parentNode.className,wrapParent:wrap.parentNode.className,iParent:interactive.parentNode.className,grouped:[intro.parentNode===cyclone.parentNode,wrap.parentNode===interactive.parentNode]}));
 const first=ac[0], limit=940, trips=[];
 for(const n of [intro,loc(B,'As on the merry-go-round'),loc(B,'Because Earth’s angular velocity')].filter(Boolean)){
  const home=n.parentNode, anchor=n.nextSibling;const dest=[...first.querySelectorAll('.para')].filter(q=>!q.closest('figure')).at(-1);
  const back=document.createElement('span');back.dataset.coriolisBackHome=String(trips.length);n.before(back);n.dataset.coriolisBackMoved=back.dataset.coriolisBackHome;
  dest.after(n);
  if(ink(first)>limit||!fitsLocal(A)){home.insertBefore(n,anchor);back.remove();delete n.dataset.coriolisBackMoved;break;}
  trips.push(txt(n).slice(0,100));
 }
 const moved=[];
 const wrapMark=document.createElement('span');wrapMark.dataset.coriolisWrapHome='true';wrap.before(wrapMark);wrap.dataset.coriolisWrapMoved='true';
 const photo=interactive.querySelector('img'),photoBase=photo?.getBoundingClientRect().width,photoStyle=photo?.getAttribute('style');
 const slots=bc.length?bc:[];
 for(const n of [wrap,interactive]){
   const home=n.parentNode,anchor=n.nextSibling;
   let okay=false;
   for(let i=moved.at(-1)?.col??0;i<slots.length;i++){
    const col=slots[i];
    col.append(n);

    const scales=n===interactive&&photo?[1,.98,.96,.94,.92,.90,.88,.86,.84,.82,.80]:[1];
    for(const sc of scales){
     if(n===interactive&&photo){photo.style.setProperty('width',photoBase*sc+'px','important');photo.style.setProperty('height','auto','important');}
     if(ink(col)<=limit&&fitsLocal(B)){moved.push({text:txt(n).slice(0,125),col:i,scale:sc});okay=true;break;}
    }
    if(okay)break;
    if(n===interactive&&photo)photoStyle===null?photo.removeAttribute('style'):photo.setAttribute('style',photoStyle);
    home.insertBefore(n,anchor);
   }
   if(!okay)break;
 }
 if(!txt(C)&&!C.querySelector('img,math,mjx-container')){
  const auditNodes=[...C.querySelectorAll('[id],[data-hurricane-para-home],[data-inertial-figure-home],[data-coriolis-wrap-home]')];
  console.log('P30MARKERS '+JSON.stringify(auditNodes.map(n=>n.outerHTML.slice(0,140))));
  for(const n of auditNodes){
   const mark=document.createElement('span');
   for(const k of n.getAttributeNames().filter(k=>k==='id'||k.startsWith('data-')))mark.setAttribute(k,n.getAttribute(k));
   slots.at(-1).append(mark);
  }
  if(C.id){const mark=document.createElement('span');mark.id=C.id;slots.at(-1).append(mark);}
  C.remove();
 }
 console.log('P30TAIL '+JSON.stringify({trips,moved,removed:!C.isConnected,count:pList().length,b:bc.map(ink),c:cc.map(x=>x.isConnected?ink(x):null)}));
}

{
 const exact=s=>s.replace(/\s+/g,' ').trim();
 for(const q of [30,45,130]){
 const page=pList()[q===30?40:q===45?42:pList().length-1];
 const caps=[...page.querySelectorAll('figcaption')].filter(n=>new RegExp('^(?:Fig\\.|Figure)\\s*6\\.P\\.?'+q+'$','i').test(exact(n.textContent)));
 if(caps.length!==1)throw Error('Expected one Q130 label: '+[...page.querySelectorAll('figcaption')].map(n=>exact(n.textContent)).join('/'));
 const cap=caps[0],fig=cap.closest('figure'),art=fig?.querySelector('img');
 if(!fig||!art)throw Error('Ex130 figure wrapper missing');
 cap.style.setProperty('display','block','important');
 cap.style.setProperty('width','100%','important');
 cap.style.setProperty('text-align','center','important');
 cap.style.setProperty('margin-inline','auto','important');
 for(const n of cap.querySelectorAll('*'))n.style.setProperty('text-align','center','important');
 const ab=art.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(cap);
 const rs=[...range.getClientRects()].filter(x=>x.width>1&&x.height>1),label=[...rs].sort((a,b)=>a.width-b.width)[0];
 if(!label||!fitsLocal(page)||Math.abs((label.left+label.right-ab.left-ab.right)/2)>1.5)throw Error('Q130 center mismatch '+JSON.stringify({label:label?.toJSON(),art:ab.toJSON(),fig:fig.getAttribute('style'),cap:cap.outerHTML}));
 console.log('PROBFIGCENTER '+JSON.stringify({page:pList().indexOf(page)+1,label:exact(cap.textContent),difference:(label.left+label.right-ab.left-ab.right)/2}));
 }
}
const afterText=textSnapshot();if(before!==afterText){const j=[...before].findIndex((v,i)=>v!==afterText[i]);throw Error('Reading-order text changed at '+j+' '+before.slice(j-45,j+95)+' | '+afterText.slice(j-45,j+95));}
{
 const normalize=s=>s.replace(/\s+/g,' ').trim();
 const para=[...pList()[29].querySelectorAll('.para')].find(n=>normalize(n.textContent).startsWith('In the Northern Hemisphere, these inward winds'));
 const old='wind circulation around high-pressure zones is clockwise in the Southern Hemisphere';
 const fresh=old.replace('Southern','Northern');
 if(!para||!normalize(para.textContent).includes(old))throw Error('Approved hemisphere correction anchor missing');
 const tw=document.createTreeWalker(para,NodeFilter.SHOW_TEXT);let edits=0;
 for(let n=tw.nextNode();n;n=tw.nextNode())if(n.data.includes('Southern')){n.data=n.data.replace('Southern','Northern');edits++;}
 if(edits!==1||!normalize(para.textContent).includes(fresh)||!fitsLocal(pList()[29]))throw Error('Hemisphere correction unsuitable');
 console.log('HEMISPHEREFIX p30 exact one-word correction, retained layout');
}
{
 const p17=pList()[16], w=document.createTreeWalker(p17,NodeFilter.SHOW_TEXT);
 let changes=0;
 for(let n=w.nextNode();n;n=w.nextNode()){
   if(n.parentElement.closest('svg,math,mjx-container'))continue;
   const k=n.data.replace(/\b(?:Gives|GIVES)\b/,'gives');
   if(k!==n.data){n.data=k;changes++;}
 }
 if(changes!==1)throw Error('Expected one approved lowercase change on p17, got '+changes);
 console.log('LOWERGIVES p17 one approved word');
}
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
   const wideMap=[...ch.children].flatMap((p,i)=>[...p.children].flatMap((b,j)=>b.matches('.full-band')?[...b.querySelectorAll('figure>figcaption')].map(x=>[i+1,j+1,p.children.length,x.querySelector('strong')?.textContent.trim()]):[])); return {ex63Audit,figureGapAudit,floatAudit,fillAudit,leftAudit,reflowAudit,renderAlt:[...ch.querySelectorAll('img')].map(e=>e.alt),introContents,prunedPaint,guardFlags,wideMap,emptyParts,paired,punctuation,sectionStarts:[...ch.querySelectorAll('[data-section-page-start].full-band')].map(e=>[e.dataset.sectionPageStart,[...ch.children].indexOf(e.closest('.layout-page'))+1,e===e.closest('.layout-page').firstElementChild]),pageHeights:getPageHeights(),repeatedHeaders:ch.querySelectorAll('[data-print-repeat]').length,textAndOrderIdentical:true,originalIds:originalIds.length,spill,images:ch.querySelectorAll('img').length,math:originalNodes('.math-source').length,rendered:originalNodes('mjx-container').length,errorMath:ch.querySelectorAll('[data-mml-node="merror"]').length,exercises:[...ch.querySelectorAll('.exercise')].map(e=>[e.id,e.dataset.number]),ref,spans,equations};
 },{...info,fitPlates:true,repeatHeaders:true,q26Asset:"data:image/svg+xml;base64,"+fs.readFileSync(path.join(out,"q26-traffic-light-short-arrow.svg")).toString("base64")});
 if(errors.length||report.errorMath||report.images!==info.images.length+3||report.math!==report.rendered||report.exercises.filter(e=>e[0]).length!==info.exercises.length)throw Error(JSON.stringify({errors,images:report.images,math:report.math,rendered:report.rendered,errorMath:report.errorMath,ex:report.exercises.length}));
 const verifyQ26=await page.evaluate(async()=>{
 const a=document.querySelector('.exercise[data-number="26"] img');
 if(!a||!a.dataset.q26Scaled||!a.src.startsWith('data:image/svg+xml'))throw Error('Q26 rendered asset was not the edited SVG');
 await a.decode();
 const r=a.getBoundingClientRect(),pg=a.closest('.layout-page'), p=pg.getBoundingClientRect();
 if(a.naturalWidth!==331||a.naturalHeight!==464||r.bottom>p.top+945)throw Error('Q26 edited asset paint or bounds failed '+[a.naturalWidth,a.naturalHeight,r.bottom-p.top]);
 return {scale:a.dataset.q26Scaled,natural:[a.naturalWidth,a.naturalHeight],points:[r.width*.75,r.height*.75],page:[...document.querySelectorAll('.layout-page')].indexOf(pg)+1};
 });
 console.log("Q26VERIFY "+JSON.stringify(verifyQ26));
 const pdfOptions={format:'Letter',preferCSSPageSize:true,printBackground:true,tagged:true,outline:true,displayHeaderFooter:true,headerTemplate:'<div></div>',footerTemplate:'<div style="font-family:Arial;font-size:8px;color:#555;width:100%;text-align:center;">University Physics Volume 1 · Chapter '+n+' · <span class="pageNumber"></span></div>'};
 if(!process.env.COA_ORIGINAL_LAYOUT){const edits=await require('./outside.cjs')(page,225);fs.writeFileSync(path.join(process.env.COA_LEGACY_OUTPUT,'outside.json'),JSON.stringify(edits));}await page.pdf({...pdfOptions,path:file});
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


