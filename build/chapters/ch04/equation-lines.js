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


// Keep a single cosine and its original parentheses while breaking the
// printed phase between complete spatial and temporal terms. The native
// MathML and spoken version retain the original, uninterrupted expression.
function wrapCosinePhase(original) {
  const expression = [...original.firstElementChild.children];
  const fence = expression.pop();
  const [opening, phase, closing] = fence.children;
  if (expression.at(-1).textContent !== 'cos' || opening.textContent !== '(' || closing.textContent !== ')')
    throw Error('Unexpected wave phase in Check Your Understanding 16.4');
  const terms = [...phase.children];
  const minus = terms.findIndex(term => term.localName === 'mo' && term.textContent === '−');
  if (minus < 1) throw Error('Missing temporal term in the wave phase');
  const table = mathElement('mtable');
  table.setAttribute('columnalign', 'right left');
  table.setAttribute('columnspacing', '0em');
  table.setAttribute('rowspacing', '0.28em');
  const lines = [
    [[...expression, opening], terms.slice(0, minus)],
    [[], [...terms.slice(minus), closing]]
  ];
  for (const line of lines) {
    const row = mathElement('mtr');
    for (const atoms of line) {
      const cell = mathElement('mtd');
      for (const atom of atoms) cell.append(atom.cloneNode(true));
      row.append(cell);
    }
    table.append(row);
  }
  const visible = original.cloneNode(false);
  visible.append(table);
  return visible;
}

// Print-only row choices. The semantic MathML and the order of every original atom are retained.
function columnGrid(original,key) {
  if (key === "7035") return wrapCosinePhase(original);
  // Break at complete additive terms or an equality between complete quantities.
  const plans={
    // Chapter 4: break between components or at a complete substitution or result.
    1668: [[], ["+1"]],
    1675: [[], ["+1", "+2"], []],
    1691: [["=3"], []],
    1731: [["+2", "=2"]],
    1733: [["+2", "=2"]],
    1847: [[], ["after-label", "=2"], ["after-label", "=2"]],
    1915: [["+1"], [], [], ["=2"]],
    7029:[["=2","+2"]], 7030:[["+1"],["−1"]], "7030-time":[["+1"],["−1"]],
    7031:[[],["=1"],["=1"],["after-comma"]],
    7097:[[],["=2"],["=2","factor-bracket"],[]],
    7116:[["=2","=3","numerical-factor"]],
    7138:[["=2","+2"],["cos-factor"],[]]
  };
  const plan=plans[key];if(!plan)return null;
  const sourceRows=[...original.querySelectorAll("mtr")].filter(r=>r.children.length);
  const rows=sourceRows.length?sourceRows:[original];
  if(rows.length!==plan.length)return null;
  const table=mathElement("mtable");
  table.setAttribute("columnalign","right left");table.setAttribute("columnspacing","0.22em");
  table.setAttribute("rowspacing","0.28em");
  const originalAtoms=[],placedAtoms=[];
  for(const [ri,source] of rows.entries()){
    const atoms=[];
    function visit(node){
      if(["math","mtr","mtd"].includes(node.localName) || node.localName==="mrow"&&!node.attributes.length){
        [...node.children].forEach(visit);
      }else atoms.push(node);
    }
    visit(source);originalAtoms.push(...atoms);
    const breaks=new Set([0]),counts=new Map();let depth=0;
    for(const [j,a] of atoms.entries()){
      const v=a.textContent.trim(),kind=a.localName,pick=plan[ri];
      // Preserve implicit multiplication and its complete fraction on a hanging
      // continuation. The source encloses the preceding numerical G in parentheses.
      const previous=atoms.slice(0,j).filter(e=>e.localName!=="mspace").at(-1);
      if(kind==="mfrac" && pick.includes("fraction-factor") && previous?.textContent===")")breaks.add(j);
      if(kind==="mo" && v==="[" && depth===0 && previous?.textContent===")" && pick.includes("factor-bracket"))breaks.add(j);
      if(kind==="mo" && v==="−" && pick.includes("subtract-after-square") && previous?.localName==="msup" && previous.textContent.startsWith(")"))breaks.add(j);
      if(kind==="mtext"&&v.startsWith("(")&&/[a-z]{3}/i.test(v)&&pick.includes("note"))breaks.add(j);
      if(kind==="mtext"&&v.endsWith(":")&&pick.includes("after-label"))breaks.add(j+1);
      // The local floor-force expression closes the (400.0 N) quantity in an mtext atom.

      if (pick.includes("numerical-factor") && kind==="msup" && v.startsWith("(376.80")) breaks.add(j);
      if (pick.includes("cos-factor") && kind==="mtext" && v==="cos") breaks.add(j);
      if(kind!=="mo")continue;
      if(["(","[","{"].includes(v)){depth++;continue}
      if([")","]","}"].includes(v)){depth--;continue}
      if(depth!==0)continue;
      const count=(counts.get(v)||0)+1;counts.set(v,count);
      if(pick.includes(v+count)||(v==="≈" && pick.includes("approx"+count)))breaks.add(j);
      if(v===","&&pick.includes("after-comma"))breaks.add(j+1);
    }
    const bounds=[...breaks].filter(i=>i<atoms.length).sort((a,b)=>a-b);bounds.push(atoms.length);
    for(let j=0;j<bounds.length-1;j++){
      const segment=atoms.slice(bounds[j],bounds[j+1]),row=mathElement("mtr"),lhs=mathElement("mtd"),rhs=mathElement("mtd");
      const equal=segment.findIndex(a=>a.localName==="mo"&&a.textContent.trim()==="=");
      const align=!["7031","1915"].includes(key) && equal>0 && (!j || plan[ri].includes("after-comma") || plan[ri].includes("after-label")) && !segment[0].textContent.trim().startsWith("(");
      for(const [i,a] of segment.entries()){const clone=a.cloneNode(true);(align&&i<equal?lhs:rhs).append(clone);placedAtoms.push(clone);}
      if(j&&!align&&segment[0].textContent.trim()!=="="){const space=mathElement("mspace");space.setAttribute("width","0.65em");rhs.prepend(space);}
      row.append(lhs,rhs);table.append(row);
    }
  }
  if(originalAtoms.length!==placedAtoms.length || originalAtoms.some((a,i)=>!a.isEqualNode(placedAtoms[i])))throw Error("Changed math atom "+key);
  const result=original.cloneNode(false);result.append(table);return result;
}

// Align a native list marker with the first printed row when its item starts
// with multiline math. Measure inside block-level displays to retain centering.
function firstRowListMath(ch) {
  const records = [];
  for (const item of ch.querySelectorAll('li')) {
    const math = item.querySelector('.math-source');
    const svg = math?.querySelector('mjx-container > svg');
    if (!svg) continue;
    const prior = document.createRange();
    prior.setStart(item, 0);
    prior.setEndBefore(math);
    const prefix = prior.cloneContents();
    if (prefix.textContent.trim() || prefix.querySelector('img,figure,table,.math-source')) continue;
    const rows = svg.querySelectorAll('g[data-mml-node="mtr"]');
    if (rows.length < 2) continue;
    const pen = getComputedStyle(math).display === 'block' ? svg.parentElement : math;
    const probe = document.createElement('span');
    probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline;';
    pen.before(probe);
    const delta = () => probe.getBoundingClientRect().top - rows[0].getScreenCTM().f;
    const before = delta();
    if (Math.abs(before) > 2) {
      pen.style.display = 'inline-block';
      pen.style.verticalAlign = 'baseline';
      pen.style.verticalAlign = -delta() + 'px';
    }
    const after = delta();
    probe.remove();
    if (Math.abs(after) > 2) throw Error('List marker baseline error: ' + math.dataset.math + ' ' + before + ' ' + after);
    records.push({key:math.dataset.math, rowCount:rows.length, beforePt:before*.75, afterPt:after*.75});
  }
  return records;
}
