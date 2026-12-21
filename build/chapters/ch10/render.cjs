const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const {chromium} = require("playwright");

const source = __dirname;
const output = path.resolve(process.argv[2]);
fs.mkdirSync(output, {recursive: true});
const info = JSON.parse(fs.readFileSync(path.join(source, "input.json"), "utf8"));
const types = {".html":"text/html; charset=utf-8", ".css":"text/css", ".js":"text/javascript", ".jpg":"image/jpeg", ".png":"image/png", ".svg":"image/svg+xml"};
const server = http.createServer((req, res) => {
  const name = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  const file = path.resolve(source, "." + name);
  if (!file.startsWith(source + path.sep) || !fs.statSync(file, {throwIfNoEntry:false})?.isFile()) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
  fs.createReadStream(file).pipe(res);
});

async function build() {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const origin = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch({executablePath: process.env.COA_CHROME});
  try {
    const page = await browser.newPage({viewport:{width:699,height:1000}});
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", route => route.request().url().startsWith(origin + "/") || route.request().url().startsWith("data:") ? route.continue() : route.abort());
    await page.emulateMedia({media:"print"});
    await page.goto(origin + "/chapter.html");
    await page.evaluate(async () => {
      await MathJax.startup.promise;
      await document.fonts.ready;
      await Promise.all([...document.images].map(image => image.decode()));
    });
    await page.addStyleTag({path:path.join(source, "layout.css")});
    for (const script of ["vendor/inline-square-bracket-seams.js","vendor/continuation-audit.js","review.js","figure-choices-a.js","figure-choices-b.js","figure-choices-exercises.js","figure-selection.js","natural-corners.js","figure-corners-03.js","equation-inventory.js","equation-rows.js","plates.js","figure-anchors.js","figure-layout-audit.js","figure-block-audit.js","standalone-floats.js","instructor-review.js","paginate.js","math-tags.js"]) {
      await page.addScriptTag({path:path.join(source,script)});
    }
    await page.addScriptTag({path:path.join(source,"section-boundaries.js")});
    await page.addScriptTag({path:path.join(source,"table-floats.js")});
    const report = await page.evaluate(async ({info}) => {
      let ch = document.getElementById("chapter-10");
      const original = new DOMParser().parseFromString(await (await fetch("chapter.html")).text(), "text/html");
      const rawChapter = original.getElementById(ch.id);
      const ids = [ch.id,...rawChapter.querySelectorAll("[id]")].map(e => typeof e === "string" ? e : e.id);
      const mathRecords = [...rawChapter.querySelectorAll(".math-source")].map(e => ({
        key:e.dataset.math, xml:new XMLSerializer().serializeToString(e.querySelector("math"))
      }));
      const order = q => [...ch.querySelectorAll(q)].map(e=>e.id || e.getAttribute("src"));
      const initialSequence = {figures:order("figure"), exercises:order(".exercise"), images:order("img")};
      const imageAlts = [...ch.querySelectorAll("img")].map(e => e.alt);
      const review = prepareReview(ch);
      const naturalCorners = prepareNaturalCorners(ch);
      const cornerPlacements = prepareFigureCorners03(ch);
      ids.push("chapter-10-review", "chapter-10-link-1");
      const peers = {m58281:"3-introduction", m58288:"4-introduction", m58307:"7-introduction", m58310:"7-4-power", m58334:"11-introduction"};
      for (const a of ch.querySelectorAll("a[href^='#']")) {
        const target = a.getAttribute("href").slice(1);
        if (document.getElementById(target)) continue;
        if (!peers[target]) throw Error("Unresolved destination " + target);
        a.href = "https://openstax.org/books/university-physics-volume-1/pages/" + peers[target];
      }
      const seams = {brackets:bindInlineSquareBracketSeams(ch),punctuation:bindInlineMathTrailingPunctuation(ch)};
      const choices = figureSelections();
      const originalMeasurements = measureSourceEquations(ch);
      await prepareColumnEquations(ch, rawChapter);
      const plates = preparePlates(ch, info, choices);
      const listBaselines=firstRowListMath(ch);
      ch.querySelector('.exercise[data-number="115"]').dataset.columnStart="true";
      for (const m of ch.querySelectorAll(".math-source")) {
        m.setAttribute("role", "img");
        m.setAttribute("aria-label", "CoA math " + m.dataset.math);
      }
      coaStampExampleRules(ch);
      keepAngularVelocityReference(ch);
      const figureAnchors = prepareFigureAnchors(ch);
      const chapterForPrint = ch.cloneNode(true);
      paginateChapter(ch);
      const tableFloats = planTableFloats(ch);
      ch.replaceWith(chapterForPrint);
      ch = chapterForPrint;
      keepTorqueDefinition(ch);
      const heights = paginateChapter(ch, tableFloats);
      const standaloneFloats = floatStandaloneFigures(ch, tableFloats);
      standaloneFloats.push(tableFloats.placeWasher(ch));
      const instructorFigures=tableFloats.instructor.place(ch);
      standaloneFloats.push(...instructorFigures.filter(f=>f.side!=="both"));
      const tables = tableFloats.placeAndCheck(ch);
      recordListMathPages(ch,listBaselines);
      auditFloatCorners(ch,standaloneFloats);
      const sectionBoundaries = auditSectionBoundaries(ch,rawChapter);
      const figureBlocks = auditFigureBlocks(ch, info, tableFloats);
      const equationInventory = measurePrintedEquations(ch, originalMeasurements);
      const equationFindings = auditEquationInventory(equationInventory);
      const continuation = coaAuditExampleRules(ch, true);
      // Resolve all inherited anchors to their retained physical locations.
      const lost = ids.filter(id => !document.getElementById(id));
      if (lost.length) throw Error("Missing anchors " + lost.join(", "));
      const mm = [...ch.querySelectorAll(".math-source")].filter(e=>!e.closest("[data-print-repeat]"));
      const count = new Set(mm.map(e=>e.dataset.math)).size;
      if (count !== info.math || mm.length !== info.math || ch.querySelector("[data-mml-node='merror']")) throw Error("Unexpected math count or parse error " + count + "/" + mm.length);
      for (const [key,selector] of Object.entries({figures:"figure",exercises:".exercise[id]",images:"img"})) {
        if (JSON.stringify(order(selector)) !== JSON.stringify(initialSequence[key])) throw Error("Changed "+key+" sequence");
      }
      const visibleText = n => n.textContent.replace(/\s+/g," ").trim();
      const headings = [...ch.querySelectorAll("h1,h2,h3,h4,h5,h6")].map(visibleText);
      const rounded = x => Math.round(x * 75) / 100;
      const geometric = [];
      const folios = [...ch.querySelectorAll(".layout-page")].map((p,i) => {
        const pr = p.getBoundingClientRect();
        const rect = e => {
          const r = e.getBoundingClientRect();
          return [rounded(r.x-pr.x), rounded(r.y-pr.y), rounded(r.width), rounded(r.height)];
        };
        for (const element of p.querySelectorAll("img, mjx-container > svg, table, figcaption, .equation-number")) {
          const floated = element.closest("[data-table-lane],[data-figure-lane]");
          const body = floated ? tableFloats.laneFor(floated.id) : element.closest(".print-column,.full-band"), x = element.getBoundingClientRect(), b = body.getBoundingClientRect();
          const num = element.matches("svg") && element.closest(".equation")?.querySelector(".equation-number");
          const intrudes = num && x.right > num.getBoundingClientRect().left - 1;
          if (x.width && (x.left < b.left-1.3 || x.right > b.right+1.3 || intrudes)) geometric.push({page:i+1,id:element.closest(".math-source")?.dataset.math || element.closest("[id]")?.id,kind:element.tagName,box:rect(element),body:rect(body),number:!!intrudes});
        }
        return {page:i+1, height:heights[i],
          headings:[...p.querySelectorAll("h1,h2,h3,h4")].map(visibleText),
          figures:[...p.querySelectorAll("figcaption")].map(c=>({label:c.querySelector("strong")?.textContent, box:rect(c.closest("figure")), art:rect(c.closest("figure").querySelector("img"))})),
          exercises:[...p.querySelectorAll(".exercise[id]")].map(e=>e.dataset.number),
          metrics:window.coaPageMetrics[i].rows,
          columns:[...p.querySelectorAll(".print-column")].map(c=>({box:rect(c), start:visibleText(c).slice(0,65),end:visibleText(c).slice(-85)}))};
      });
      return {listBaselines,instructorFigures,tables,sectionBoundaries,standaloneFloats,ids, mathRecords, headings, imageAlts, pages:heights.length, folios, geometric, review, plates, continuation, seams, naturalCorners, cornerPlacements, figureAnchors, figureBlocks, equationInventory, equationFindings, figureLayout:measureFigureLayout(ch,info,plates,tableFloats), sourceSequence:initialSequence, assistiveMath:ch.querySelectorAll("mjx-assistive-mml").length};
    },{info});
    if (errors.length) throw Error(errors.join("\n"));
    const outside=await require("./outside.cjs")(page,395); fs.writeFileSync(path.join(output,"outside.json"),JSON.stringify(outside));
    fs.writeFileSync(path.join(output,"report.json"), JSON.stringify(report,null,2));
    if (report.equationFindings.length) throw Error("Equation geometry: " + JSON.stringify(report.equationFindings));
    if (report.figureBlocks.findings.length) throw Error("Figure block geometry: " + JSON.stringify(report.figureBlocks.findings));
    if (report.geometric.length) throw Error("Visible geometry crossed a column, band or equation number: " + JSON.stringify(report.geometric));
    const print = {format:"Letter",preferCSSPageSize:true,printBackground:true,tagged:true,outline:true,
      displayHeaderFooter:true,headerTemplate:"<div></div>",
      footerTemplate:'<div style="font-family:Arial;font-size:8px;color:#555;width:100%;text-align:center">University Physics Volume 1 · Chapter 10 · <span class="pageNumber"></span></div>'};
    const extent = await page.evaluate(()=>({paper:document.documentElement.clientWidth,content:document.documentElement.scrollWidth}));
    if (extent.content > extent.paper + 1) throw Error("Print canvas widened to " + extent.content + " CSS pixels.");
    if (process.env.COA_MATH_COMPARE === "1") await page.pdf({...print,path:path.join(output,"pre-math.pdf")});
    await page.evaluate(()=>prepareMathTags(document.getElementById("chapter-10")));
    await page.pdf({...print, path:path.join(output,"raw.pdf")});
    await page.evaluate(ids => {
      const index = document.createElement("div");
      index.style.cssText = "break-before:page;font:7pt Arial";
      for (const id of ids) {
        const a = document.createElement("a"); a.href = "#" + id; a.textContent = id + " "; index.append(a);
      }
      document.body.append(index);
    }, report.ids);
    await page.pdf({...print,path:path.join(output,"locations.pdf")});
    console.log(report.pages + " pages, " + report.mathRecords.length + " formulas, " + report.imageAlts.length + " illustrations, " + report.geometric.length + " geometry findings.");
  } finally {
    await browser.close();
  }
}
build().catch(error => { console.error(error); process.exitCode=1; }).finally(() => server.close());
