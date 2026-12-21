// Measure the trained print face and the actual SVG in the same document that prints.
function preparePlates(ch, info, choices) {
  // Carry the approved list inset into both columns when the solution continues.
  ch.querySelector('[data-math="4529"]').closest('ol').classList.add('washer-calculations');
  const points = 96 / 72;
  const columnWidth = 251.5;
  const pageWidth = 524;
  const result = {images: [], tables: [], math: []};
  const style = document.createElement('style');
  style.textContent = `
    #chapter-10 img {height:auto; max-height:none; vertical-align:top}
    #chapter-10 .pilot-side-caption {display:grid; grid-template-columns:var(--plate-width) minmax(0,1fr);
      gap:12pt; align-items:start; break-inside:avoid}
    #chapter-10 .pilot-side-caption figcaption {text-align:left; margin:var(--visible-top, 0pt) 0 0}
    #chapter-10 .pilot-side-caption > .media {display:block; line-height:0}
    #chapter-10 .picture {display:block; text-align:center}
    #chapter-10 .math-source[data-aligned-lines] {display:inline-block; vertical-align:middle}
    #chapter-10 .math-source:not([data-body-math]) mjx-container[jax="SVG"]
      :is(use,path)[data-c]:not(.coa-keep-ink *) {stroke:none}
    #chapter-10 .check-understanding .exercise-body {margin-left:0}
    #chapter-10 .exercise-body .pilot-art-measure {margin-left:-24pt; width:calc(100% + 24pt)}
    #chapter-10 ol.washer-calculations {padding-left:16pt}
  `;
  document.head.append(style);
  const originalWidth = ch.style.getPropertyValue('width');
  const originalPriority = ch.style.getPropertyPriority('width');
  ch.style.setProperty('width', columnWidth + 'pt', 'important');

  function contentWidth(element) {
    const rect = element.getBoundingClientRect();
    const css = getComputedStyle(element);
    return rect.width - ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth']
      .reduce((sum, name) => sum + (parseFloat(css[name]) || 0), 0);
  }

  // The caption starts at the visible art when the asset has a white top border.
  function visibleTop(image, width) {
    const canvas = document.createElement('canvas');
    canvas.width = 170;
    canvas.height = Math.max(1, Math.round(170 * image.naturalHeight / image.naturalWidth));
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    try {
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      for (let y = 0; y < canvas.height; y++) {
        let ink = 0;
        for (let x = 0; x < canvas.width; x++) {
          const i = (y * canvas.width + x) * 4;
          if (data[i+3] > 65 && Math.min(data[i], data[i+1], data[i+2]) < 231) ink++;
        }
        if (ink >= 2) return (width * y / canvas.width).toFixed(1) + 'pt';
      }
    } catch (err) {
      // A local file URL may have an opaque origin. The HTTP rebuild uses same-origin assets.
      if (err.name !== 'SecurityError') throw err;
    }
    return '0pt';
  }

  // These choices were inspected at the actual column measure. Dense plates and
  // multi-panel vectors retain a wider measure; simple line art stays centered at its chosen width.
  const singleColumn = new Set([5,10,11,12,13,19,22,25,26,29,34,38,39]);
  const wideArtWidths = new Map([[4,340],[6,389],[8,389],[14,397],[17,370],[18,370],
    [21,391],[23,382],[27,384],[31,399],[32,336],[33,355],[35,361],[40,350]]);
  const exerciseColumn = new Set([36,44,63,65,69,70,71,75,77,78,80,81,94,95,96,100,102,103,105,106,114,116,125]);
  for (const record of info.images) {
    const media = document.getElementById(record.anchor);
    const image = media?.querySelector('img');
    if (!image?.complete || !image.naturalWidth) throw Error('Missing image at ' + record.anchor);
    const figure = image.closest('figure');
    const exercise = image.closest('.exercise');
    const block = figure || media;
    if (!figure) media.classList.add('picture');
    const container = block.parentElement;
    const number = figure ? Number(record.label.split('.')[1]) : null;
    const choice = figure ? choices.numbered["10." + number] : choices.unnumbered[record.anchor];
    const question = Number(exercise?.dataset.number);
    let available = contentWidth(container) / points;
    if (!figure && exerciseColumn.has(question)) {
      media.classList.add('pilot-art-measure');
      available = Math.min(columnWidth, available + 24);
    }
    const requestedWidth = choice?.fullColumnPhoto ? available : choice?.width;
    const fitsColumn = requestedWidth != null ? requestedWidth <= columnWidth + 0.01 :
      record.width <= available * 1.10 || singleColumn.has(number) || question === 10.5 || (!figure && exerciseColumn.has(question));
    const proposed = requestedWidth ?? (fitsColumn ? record.width : (wideArtWidths.get(number) || (number === 9 ? 309 : record.width)));
    const appliedWidth = fitsColumn ? Math.min(available, proposed) : proposed;
    image.style.width = choice?.fullColumnPhoto ? '100%' : appliedWidth + 'pt';
    if (choice?.fullColumnPhoto) figure.dataset.fullColumnPhoto = '';
    let treatment = 'inline';
    if (fitsColumn) {
      if (figure && !figure.closest('.example,.note,.exercise')) {
        const firstLink = ch.querySelector('a[href="#' + CSS.escape(figure.id) + '"]');
        figure.dataset.firstRef = firstLink?.closest('[id]')?.id || '';
        treatment = 'full-column figure and caption; centered art';
      }
    } else {
      const span = exercise?.closest('.check-understanding') || exercise || block;
      span.classList.add('wide');
      const inset = columnWidth - available;
      const remaining = pageWidth - inset - appliedWidth - 12;
      const caption = figure?.querySelector('figcaption');
      const wordCount = (caption?.textContent || '').trim().split(/\s+/).length;
      if (caption && remaining >= 109 && (remaining >= 125 || wordCount < 52)) {
        figure.classList.add('pilot-side-caption');
        figure.style.setProperty('--plate-width', appliedWidth + 'pt');
        figure.style.setProperty('--visible-top', visibleTop(image, appliedWidth));
        treatment = 'wide, side caption';
      } else {
        treatment = 'wide, caption or prompt above/below';
      }

    }
    if (choice?.opener) {
      if (!figure?.classList.contains("wide") || !figure.nextElementSibling?.matches(".opener-columns"))
        throw Error("Opening figure must span both columns before the introduction and contents.");
      treatment = "centered opening panorama in a full-width band, caption below";
    }
    result.images.push({label:record.label, anchor:record.anchor, width:appliedWidth, treatment, reason:choice?.reason});
  }

  // Table 10.3 labels a relationship with a parenthetical unit definition. Keep
  // both native-text parentheses on the same line as the unchanged inline math.
  const radius = ch.querySelector('th .math-source[data-math="4484"]');
  if (radius?.previousSibling?.nodeType === 3 && radius.previousSibling.data.endsWith('(') &&
      radius.nextSibling?.nodeType === 3 && radius.nextSibling.data.startsWith(')')) {
    const before = radius.previousSibling, after = radius.nextSibling;
    const group = document.createElement('span');
    group.style.cssText = 'display:inline-block;white-space:nowrap';
    before.deleteData(before.length-1,1);
    after.deleteData(0,1);
    radius.before(group);
    group.append('(',radius,')');
  }
  for (const wrap of ch.querySelectorAll('.table-wrap')) {
    const table = wrap.querySelector('table');
    const available = contentWidth(wrap);
    const cells = [...table.querySelectorAll('td,th')];
    const protrudes = cells.some(cell => {
      const limit = cell.getBoundingClientRect();
      return [...cell.querySelectorAll('mjx-container > svg')].some(svg => {
        const bounds = svg.getBoundingClientRect();
        return bounds.left < limit.left || bounds.right > limit.right;
      });
    });
    const width = table.getBoundingClientRect().width;
    if (width > available + 1 || protrudes) wrap.classList.add('wide');
    result.tables.push({id:wrap.id, width, available, span:wrap.matches('.wide')});
  }

  function measureInk(svg) {
    const painted = svg.firstElementChild?.getBoundingClientRect();
    const box = svg.getBoundingClientRect();
    return Math.max(box.width, painted?.width || 0);
  }

  // Split between complete sides of an equality. The visible SVG glyph groups move at
  // their original scale. Its single corresponding assistive MathML tree is untouched.
  function alignEquality(source, svg, available) {
    const root = svg.querySelector('g[data-mml-node="math"]');
    let row = root;
    while (row?.children.length === 1 && ['mrow','mstyle'].includes(row.firstElementChild.dataset.mmlNode)) {
      row = row.firstElementChild;
    }
    if (!row || row === root && row.children.length === 1) return false;
    if (source.dataset.math === '4746') {
      // The source nests two equals signs at the very end of integral expressions.
      // Promote only their painted glyph groups into the common visual row, keeping
      // the exact initial positions until the new aligned line breaks are applied.
      for (const group of [...row.children]) {
        const glyph = [...group.querySelectorAll('use[data-c]')].at(-1);
        const equal = glyph?.closest('[data-mml-node="mo"]');
        if (!equal || equal === group || glyph.dataset.c !== '3D') continue;
        const t = row.getScreenCTM().inverse().multiply(equal.getScreenCTM());
        equal.setAttribute('transform', 'matrix(' + [t.a,t.b,t.c,t.d,t.e,t.f].join(' ') + ')');
        group.after(equal);
      }
    }
    const nodes = [...row.children];
    const equality = [];
    let depth = 0;
    nodes.forEach((node, index) => {
      const operators = node.dataset.mmlNode === 'mo' ? [node] : node.querySelectorAll('[data-mml-node="mo"]');
      for (const operator of operators) {
        const code = operator.querySelector(':scope > use')?.getAttribute('data-c');
        if (['28','5B','7B'].includes(code)) depth++;
        if (['29','5D','7D'].includes(code)) depth--;
        if (operator === node && code === '3D' && depth === 0) equality.push(index);
      }
    });
    if (equality.length < 2) return false;
    const old = svg.viewBox.baseVal;
    const scale = old.width / svg.getBoundingClientRect().width;
    const oldWidth = old.width, oldHeight = old.height;
    const originalSVGWidth = parseFloat(svg.getAttribute('width'));
    const originalSVGHeight = parseFloat(svg.getAttribute('height'));
    const boxes = nodes.map(n => n.getBoundingClientRect());
    const alignAt = boxes[equality[0]].left - boxes[0].left;
    if (alignAt < 0 || alignAt > available * .42) return false;
    const cuts = [0];
    const xOffsets = [0];
    // This source display reports three separate accelerations. Its commas are
    // nested inside the unit operands. Keep each complete assignment on one line.
    if (source.dataset.math === '4529') {
      const firstPlus = nodes.findIndex(n => n.dataset.mmlNode === 'mo' && n.querySelector(':scope > use[data-c="2B"]'));
      if (equality.length !== 3 || firstPlus < equality[1] || firstPlus > equality[2]) return false;
      cuts.push(equality[1],firstPlus,equality[2]);
      // Break a long parenthesized sum before a complete added term. Retain the
      // outer opening bracket on the first term and the closing bracket on the last.
      for (const [i,start] of cuts.entries()) {
        if (!i) continue;
        const indent = i === 2 ? 18 : 0;
        const inkRight = Math.max(...boxes.slice(start, cuts[i+1] || nodes.length).map(b => b.right));
        if (alignAt + indent + inkRight - boxes[start].left > available - 3) return false;
        xOffsets.push(boxes[equality[0]].left - boxes[start].left + indent);
      }
    } else if (['4390','4762','4946','4948'].includes(source.dataset.math)) {
      nodes.forEach((node, i) => {
        if ([...node.querySelectorAll('use[data-c]')].at(-1)?.dataset.c === '2C') cuts.push(i+1);
      });
      if (cuts.length !== equality.length) return false;
      const axes = [...equality];
      if (cuts.length === 4) {
        cuts.splice(3,1); cuts.splice(1,1);
        axes.splice(3,1); axes.splice(1,1);
      }
      const spans = cuts.map((start, i) => {
        const line = boxes.slice(start, cuts[i+1] || nodes.length).filter(b => b.width > 0);
        return {left:Math.min(...line.map(b => b.left)), right:Math.max(...line.map(b => b.right)),
          eq:boxes[axes[i]].left};
      });
      const axis = spans[0].left + Math.max(...spans.map(s => s.eq - s.left));
      if (spans.some(s => axis - spans[0].left + s.right - s.eq > available-3)) return false;
      xOffsets.length = 0;
      for (const span of spans) xOffsets.push(axis - span.eq);
    } else {
      const starts = [0, ...equality.slice(1)];
      let rowStart = 0;
      for (let i = 1; i <= starts.length; i++) {
        const end = i < starts.length ? starts[i] : nodes.length;
        const inkRight = Math.max(...boxes.slice(starts[rowStart], end).map(b => b.right));
        const width = inkRight - boxes[starts[rowStart]].left + (rowStart ? alignAt : 0);
        if (width <= available - 3) continue;
        if (i - 1 <= rowStart) return false;
        rowStart = i - 1;
        cuts.push(starts[rowStart]);
        xOffsets.push(boxes[equality[0]].left - boxes[starts[rowStart]].left);
        i--;
      }
    }
    if (cuts.length < 2) return false;
    const pitch = oldHeight + Math.max(180, 3.2 * scale);
    cuts.forEach((start, i) => {
      const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      group.dataset.paintedMathRow=String(i+1);
      const dx = xOffsets[i] * scale;
      group.setAttribute('transform', 'translate(' + dx + ' ' + (-pitch*i) + ')');
      for (const node of nodes.slice(start, cuts[i+1] || nodes.length)) group.append(node);
      row.append(group);
    });
    const bbox = root.getBBox();
    const pad = 35;
    const width = bbox.width + 2 * pad, height = bbox.height + 2 * pad;
    svg.setAttribute('viewBox', [bbox.x-pad, -(bbox.y+bbox.height)-pad, width, height].join(' '));
    svg.setAttribute('width', (width / oldWidth * originalSVGWidth) + 'ex');
    svg.setAttribute('height', (height / oldHeight * originalSVGHeight) + 'ex');
    svg.style.verticalAlign = 'middle';
    source.dataset.alignedLines = String(cuts.length);
    const join = source.parentElement;
    const mark = source.nextSibling;
    if (join.hasAttribute('data-inline-math-punctuation') && mark?.nodeType === 3 && /^[,;.]+$/.test(mark.data)) {
      // Position the existing punctuation at the baseline of the final math row.
      // A zero-height inline marker reads the real baseline of the native font.
      join.style.position = 'relative';
      const punctuation = document.createElement('span');
      const probe = document.createElement('i');
      punctuation.style.cssText = 'position:absolute;top:0;left:0;';
      probe.style.cssText = 'display:inline-block;width:0;height:0;';
      mark.replaceWith(punctuation);
      punctuation.append(mark,probe);
      const box = svg.getBoundingClientRect(), last = nodes.at(-1).getBoundingClientRect();
      const host = join.getBoundingClientRect();
      const baseline = box.top + (pitch*(cuts.length-1) - svg.viewBox.baseVal.y)*box.height/height;
      punctuation.style.left = (last.right - host.left + .25) + 'px';
      punctuation.style.top = (baseline - probe.getBoundingClientRect().top) + 'px';
      probe.remove();
    }
    return true;
  }

  for (const source of ch.querySelectorAll('.math-source')) {
    if (source.closest('.wide,td,th,figcaption')) continue;
    const svg = source.querySelector('mjx-container > svg');
    if (!svg) throw Error('Untypeset math ' + source.dataset.math);
    const equation = source.closest('.equation');
    const block = equation?.querySelector('.equation-body') ||
      source.closest('.para,li,.definition') || source.parentElement;
    const available = contentWidth(block);
    const width = measureInk(svg);
    if (width <= available - 1) continue;
    const unit = source.parentElement.matches('[data-inline-math-punctuation]') ? source.parentElement : source;
    const givenDisplay = ['4674','4762','4946','4948'].includes(source.dataset.math);
    const standalone = equation || givenDisplay || [...block.childNodes].every(node =>
      node === unit || node.nodeType === Node.TEXT_NODE && !node.textContent.trim());
    const aligned = standalone && alignEquality(source, svg, available);
    if (aligned && givenDisplay) {
      unit.style.display = 'block';
      unit.style.width = 'max-content';
      unit.style.margin = '3pt auto';
    }
    if (!aligned || measureInk(svg) > available) {
      const owner = source.closest('.exercise') || equation || block;
      owner.classList.add('wide');
      source.dataset.pilotMathSpan = 'true';
    }
    result.math.push({key:source.dataset.math, width, available,
      lines:Number(source.dataset.alignedLines || 1), span:!!source.closest('.wide')});
  }
  if (originalWidth) ch.style.setProperty('width', originalWidth, originalPriority);
  else ch.style.removeProperty('width');
  return result;
}
