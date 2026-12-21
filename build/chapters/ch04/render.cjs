const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const {chromium} = require("playwright");

const source = __dirname;
const output = path.resolve(process.argv[2]);
fs.mkdirSync(output, {recursive: true});
const info = JSON.parse(fs.readFileSync(path.join(source, "input.json"), "utf8"));
info.interactiveLinks = JSON.parse(fs.readFileSync(path.join(source,"interactive-links.json"),"utf8"));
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
      await Promise.all([...document.images].map(async image => {try {await image.decode()} catch(error) {throw Error("Cannot decode "+image.currentSrc+" ("+error+")")}}));
    });
    await page.addStyleTag({path:path.join(source, "layout.css")});
    for (const script of ["vendor/inline-square-bracket-seams.js","vendor/continuation-audit.js","review.js","equation-lines.js","layout.js","paginate.js","math-tags.js"]) await page.addScriptTag({path:path.join(source,script)});
    info.screenOnly = process.env.COA_FLOW_SCREEN_ONLY === "1";
    const report = await page.evaluate(async info => await layoutForPrint(info), info);
    // Inspect every rendered formula within its actual column, example, list, or table cell.
    report.mathLanes = await page.evaluate(() => [...document.querySelectorAll('.layout-page .math-source')].map(math => {
      const svg = math.querySelector('mjx-container > svg');
      const lane = math.closest('figcaption, td, th, .print-column, .full-band, .layout-page');
      let left = lane.getBoundingClientRect().left, right = lane.getBoundingClientRect().right;
      for (let box = math.parentElement; box && lane.contains(box); box = box.parentElement) {
        const css = getComputedStyle(box);
        if (!['block','list-item','table-cell','grid','flex','flow-root'].includes(css.display)) continue;
        const rect = box.getBoundingClientRect();
        left = Math.max(left, rect.left + parseFloat(css.paddingLeft) + parseFloat(css.borderLeftWidth) * (box.matches('td,th') ? 0.5 : 1));
        right = Math.min(right, rect.right - parseFloat(css.paddingRight) - parseFloat(css.borderRightWidth) * (box.matches('td,th') ? 0.5 : 1));
      }
      const number = math.closest('.equation')?.querySelector('.equation-number');
      if (number) right = Math.min(right, number.getBoundingClientRect().left - 2);
      const b = svg.getBoundingClientRect(), pt = v => Math.round(v*75)/100;
      return {key:math.dataset.math,page:Number(math.closest('.layout-page').dataset.page),
        lane:lane.className,table:!!math.closest('td,th'),number:number?.textContent,
        pdfBox:[pt(b.left-math.closest('.layout-page').getBoundingClientRect().left),pt(b.top-math.closest('.layout-page').getBoundingClientRect().top),pt(b.width),pt(b.height)], width:pt(b.width),usable:pt(right-left),leftSlack:pt(b.left-left),rightSlack:pt(right-b.right)};
    }));
    report.opener = await page.evaluate(() => {
      const guide = document.querySelector('[data-chapter-contents]'), op = guide.closest('.opener-columns');
      const origin = op.closest('.layout-page').getBoundingClientRect();
      const box = node => { const b=node.getBoundingClientRect(); return [b.x-origin.x,b.y-origin.y,b.width,b.height].map(v=>Math.round(v*75)/100); };
      return {guide:box(guide), paragraphs:[...op.querySelectorAll('.para')].map(box),
        links:[...guide.querySelectorAll('a')].map(a=>a.hash),page:op.closest('.layout-page').dataset.page};
    });
    const outside=await require("./outside.cjs")(page,139); fs.writeFileSync(path.join(output,"outside.json"),JSON.stringify(outside));
    fs.writeFileSync(path.join(output,"report.json"), JSON.stringify(report,null,2));
    if (errors.length) throw Error(errors.join("\\n"));
    if(report.geometric.length) throw Error("Geometry " + JSON.stringify(report.geometric));
    const print = {format:"Letter",preferCSSPageSize:true,printBackground:true,tagged:true,outline:true,
      displayHeaderFooter:true,headerTemplate:"<div></div>",
      footerTemplate:'<div style="font-family:Arial;font-size:8px;color:#555;width:100%;text-align:center">University Physics Volume 1 · Chapter 4 · <span class="pageNumber"></span></div>'};
    const extent = await page.evaluate(()=>({paper:document.documentElement.clientWidth,content:document.documentElement.scrollWidth}));
    if (extent.content > extent.paper + 1) throw Error("Print canvas widened to " + extent.content + " CSS pixels.");
    if (process.env.COA_MATH_COMPARE === "1") await page.pdf({...print,path:path.join(output,"pre-math.pdf")});
    await page.evaluate(()=>prepareMathTags(document.getElementById("chapter-4")));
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
