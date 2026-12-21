// A cut names an existing operator and its occurrence in the expression.
// Keep scripts, fractions, factors, units and evaluation limits as whole atoms.
const equationBreaks = {
  4435: ["=2", "=3"],                 // fishing reel: formula, substitution, result
  4456: ["+1", "=2"],                 // propeller: break between the two displacement terms
  4500: ["=2", "=3"],                 // centrifuge spin-down
  4545: ["=2"],                       // boomerang moment of inertia
  4571: ["=2", "=3", "=4"],           // rod: integral, primitive, endpoint values, simplification
  4585: ["=3", "=5"],                 // disk: integral, endpoint evaluation, substitution
  4603: ["=2"],                       // rod and sphere, pivot A
  4604: ["=2", "+3"],
  4605: ["+1", "+2"],
  4606: ["=2"],
  4608: ["=2", "+3"],                 // rod and sphere, pivot at the sphere's center
  4609: ["+1", "+2"],
  4610: ["=2"],
  4620: ["⇒1"]                        // pendulum: conservation, then its expansion
};

const mathNamespace = "http://www.w3.org/1998/Math/MathML";
const mathElement = name => document.createElementNS(mathNamespace, name);

function lineTable(original, cuts, externalMark) {
  const containers = new Set(["math", "mtable", "mtr", "mtd", "mrow", "mstyle"]);
  const atoms = [], spans = new Map(), operators = new Map(), counts = new Map();
  function index(node) {
    const begin = atoms.length;
    if (containers.has(node.localName)) {
      for (const child of node.children) index(child);
    } else {
      atoms.push(node);
      if (node.localName === "mo") {
        const text = node.textContent.trim(), n = (counts.get(text) || 0) + 1;
        counts.set(text,n);
        operators.set(text + n,begin);
      }
    }
    spans.set(node,[begin,atoms.length]);
  }
  index(original);
  function appendSlice(parent, node, lo, hi) {
    const [start, stop] = spans.get(node);
    if (stop <= lo || start >= hi) return;
    if (!containers.has(node.localName)) {
      parent.append(node.cloneNode(true));
      return;
    }
    // Retain styles and local math grouping, replacing only the old table grid.
    const group = ["mrow","mstyle"].includes(node.localName) ? node.cloneNode(false) : parent;
    for (const child of node.children) appendSlice(group, child, lo, hi);
    if (group !== parent && group.childElementCount) parent.append(group);
  }
  const starts = [0,...cuts.map(op => operators.get(op))];
  if (starts.some((s,i) => s == null || (i && s <= starts[i-1]))) throw Error("Invalid equation row cuts: " + cuts);
  const table = mathElement("mtable");
  const splitEquality = !cuts[0].startsWith("⇒");
  table.setAttribute("columnalign", splitEquality ? "right left" : "left");
  table.setAttribute("columnspacing", "0.24em");
  table.setAttribute("rowspacing", "0.30em");
  const firstEqual = operators.get("=1");
  for (const [i,start] of starts.entries()) {
    const stop = starts[i+1] ?? atoms.length;
    const row = mathElement("mtr"), right = mathElement("mtd");
    if (splitEquality) {
      const left = mathElement("mtd");
      if (!i) appendSlice(left,original,0,firstEqual);
      row.append(left);
    }
    if (i && atoms[start].textContent.trim() !== "=") {
      const indent = mathElement("mspace");
      indent.setAttribute("width", "0.9em");
      indent.dataset.layoutSpace = "";
      right.append(indent);
      appendSlice(right,original,start,start+1);
      const space = mathElement("mspace");
      space.setAttribute("width","0.18em");
      space.dataset.layoutSpace = "";
      right.append(space);
      appendSlice(right,original,start+1,stop);
    } else {
      appendSlice(right,original,!i && splitEquality ? firstEqual : start,stop);
    }
    if (externalMark && i === starts.length-1) {
      const room = mathElement("mspace");
      room.setAttribute("width","0.5em");
      room.setAttribute("class","equation-trailing-mark");
      room.dataset.layoutSpace = "";
      right.append(room);
    }
    row.append(right);
    table.append(row);
  }
  const actual = [];
  function collect(node) {
    if (containers.has(node.localName)) {
      for (const child of node.children) collect(child);
    } else if (!node.hasAttribute("data-layout-space")) actual.push(node);
  }
  collect(table);
  if (atoms.length !== actual.length || atoms.some((a,i) => !a.isEqualNode(actual[i])))
    throw Error("Line breaks changed a math operand, operator or unit");
  const result = original.cloneNode(false);
  result.append(table);
  return result;
}

function placePunctuation(unit, element, mark) {
  // Keep the source text (and its PDF tag) at the final mathematical baseline.
  const anchor = element.querySelector("svg .equation-trailing-mark");
  if (!anchor) throw Error("Missing last-line punctuation anchor");
  unit.style.display = "inline-block";
  unit.style.position = "relative";
  const span = document.createElement("span"), baseline = document.createElement("i");
  span.style.cssText = "position:absolute;left:0;top:0";
  baseline.style.cssText = "display:inline-block;width:0;height:0";
  mark.replaceWith(span);
  span.append(mark,baseline);
  const at = anchor.getScreenCTM(), host = unit.getBoundingClientRect();
  span.style.left = (at.e-host.left) + "px";
  span.style.top = (at.f-baseline.getBoundingClientRect().top) + "px";
  baseline.remove();
}

async function prepareColumnEquations(ch, sourceChapter) {
  // In the washer solution each letter introduces a single multiline equation.
  // Align the outside list marker with its opening row.
  for (const key of ["4529","4530","4531"]) {
    const math = ch.querySelector('.math-source[data-math="' + key + '"]');
    const unit = math.closest("[data-inline-math-punctuation]") || math;
    unit.style.display = "inline-block";
    unit.style.verticalAlign = "top";
  }
  // The two pivot calculations each have successive equations inside one list
  // item. Separate equations slightly more than continuations of the same one.
  for (let key=4602; key<=4610; key++) {
    const math = ch.querySelector('.math-source[data-math="' + key + '"]');
    const unit = math.closest("[data-inline-math-punctuation]") || math;
    unit.style.display = "inline-block";
    unit.style.marginBlock = "2pt";
  }
  const host = document.createElement("div");
  host.style.cssText = "position:absolute;left:-12000px;top:0;width:251.5pt;visibility:hidden;";
  ch.append(host);
  const items = [];
  try {
    for (const [key,cuts] of Object.entries(equationBreaks)) {
      const selector = '.math-source[data-math="' + key + '"]';
      const original = sourceChapter.querySelector(selector).querySelector("math");
      const element = ch.querySelector(selector), trial = element.cloneNode(false);
      const unit = element.parentElement;
      const mark = unit.hasAttribute("data-inline-math-punctuation") &&
        element.nextSibling?.nodeType === Node.TEXT_NODE ? element.nextSibling : null;
      const math = lineTable(original,cuts,mark);
      // Leave space for both the upper and lower evaluation limits of the primitive.
      if (key === "4571" || key === "4585") math.querySelector("mtable").setAttribute("rowspacing","0.65em");
      trial.append(math);
      host.append(trial);
      items.push({key, element, unit, mark, trial, lines:cuts.length+1});
    }
    await MathJax.typesetPromise([host]);
    for (const {key,element,unit,mark,trial,lines} of items) {
      const drawn = trial.querySelector("mjx-container > svg");
      if (!drawn || drawn.querySelector('[data-mml-node="merror"]')) throw Error("Cannot render row layout for " + key);
      // Change only the visible painting. The existing assistive tree and the
      // Formula attachment retain the complete source expression.
      element.querySelector("mjx-container > svg").replaceWith(drawn.cloneNode(true));
      element.dataset.equationLines = String(lines);
      if (mark) placePunctuation(unit,element,mark);
    }
  } finally {
    MathJax.typesetClear([host]);
    host.remove();
  }
}
