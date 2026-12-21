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
    for (const script of ["vendor/print-quantities.js","vendor/inline-square-bracket-seams.js","vendor/continuation-audit.js","review.js","equation-lines.js","layout.js","paginate.js","math-tags.js"]) await page.addScriptTag({path:path.join(source,script)});
    info.screenOnly = process.env.COA_FLOW_SCREEN_ONLY === "1";
    const report = await page.evaluate(async info => await layoutForPrint(info), info);
    if(!process.env.COA_ORIGINAL_LAYOUT){const outside=await require("./outside-relative.cjs")(page,99); fs.writeFileSync(path.join(output,"outside.json"),JSON.stringify(outside));}
    fs.writeFileSync(path.join(output,"report.json"), JSON.stringify(report,null,2));
    if (errors.length) throw Error(errors.join("\\n"));
    if(report.geometric.length) throw Error("Geometry " + JSON.stringify(report.geometric));
    const print = {format:"Letter",preferCSSPageSize:true,printBackground:true,tagged:true,outline:true,
      displayHeaderFooter:true,headerTemplate:"<div></div>",
      footerTemplate:'<div style="font-family:Arial;font-size:8px;color:#555;width:100%;text-align:center">University Physics Volume 1 · Chapter 3 · <span class="pageNumber"></span></div>'};
    const extent = await page.evaluate(()=>({paper:document.documentElement.clientWidth,content:document.documentElement.scrollWidth}));
    if (extent.content > extent.paper + 1) throw Error("Print canvas widened to " + extent.content + " CSS pixels.");
    if (process.env.COA_MATH_COMPARE === "1") await page.pdf({...print,path:path.join(output,"pre-math.pdf")});
    await page.evaluate(()=>prepareMathTags(document.getElementById("chapter-3")));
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
