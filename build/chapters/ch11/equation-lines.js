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
  const starts = [0,...cuts.map(op => op.endsWith("after") ? operators.get(op.slice(0,-5))+1 : operators.get(op))];
  if (starts.some((s,i) => s == null || (i && s <= starts[i-1]))) throw Error("Invalid equation row cuts: " + cuts);
  const table = mathElement("mtable");
  const splitEquality = !cuts[0].startsWith("⇒") && !cuts[0].endsWith("after");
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
    if (i && !cuts[0].endsWith("after") && atoms[start].textContent.trim() !== "=") {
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

