
/* Bind adjacent prose fences to inline SVG math. Retain the public function name used by existing print workflows. */
(() => {
  globalThis.bindInlineSquareBracketSeams = function (root = document) {
    const keys = [];
    for (const math of root.querySelectorAll('span.math-source')) {
      const mjx = math.querySelector(':scope > mjx-container');
      if (!mjx || mjx.getAttribute('display') === 'true' || math.parentElement.closest('.equation, [data-inline-square-fence], [data-inline-round-opener], a, pre, code')) continue;
      const prev = math.previousSibling, next = math.nextSibling;
      const squareOpen = prev?.nodeType === 3 ? prev.data.match(/\[[ \t]*$/)?.[0] : null;
      const close = next?.nodeType === 3 ? next.data.match(/^[ \t]*\]/)?.[0] : null;
      // Extend only a single rendered atom. Compound or independently breakable
      // fragments keep their internal breakpoints, and existing nowrap prose
      // groups (including parenthesized quantities) already protect the seam.
      const roundOpen = prev?.nodeType === 3 && prev.data.endsWith('(') &&
        math.childNodes.length === 1 && math.firstChild === mjx &&
        getComputedStyle(math.parentElement).textWrapMode !== 'nowrap';
      const open = squareOpen || (roundOpen ? '(' : null);
      if (!open && !close) continue;
      const group = document.createElement('span');
      if (roundOpen) group.dataset.inlineRoundOpener = '';
      else group.dataset.inlineSquareFence = '';
      group.style.cssText = 'display:inline-block;white-space:nowrap;vertical-align:baseline;';
      if (open) { prev.deleteData(prev.length - open.length, open.length); group.append(open); }
      math.before(group);
      group.append(math);
      if (close) { next.deleteData(0, close.length); group.append(close); }
      keys.push({ math: math.dataset.math, open: !!open, close: !!close });
    }
    return keys;
  };
})();


/* An inline SVG or inline-block can introduce a soft break even before a
   closing delimiter. Protect the final token and the complete punctuation run.
   Keep real links, emphasis, IDs, source spaces and assistive math in place. */
(() => {
  const closing = /[\p{Pe}\p{Pf}.,;:!?%‰‱…。，、：；！？％"']+/gu;
  const wordEnd = /[\p{L}\p{N}\p{M}_]+$/u;
  const atom = '\uFFFC';
  const protectedContent = 'script,style,template,textarea,pre,code,math,svg,mjx-container,.equation,[aria-hidden="true"]';

  function inlineFlows(root) {
    const flows = [];
    let flow = [];
    function flush() {
      if (flow.length) flows.push(flow);
      flow = [];
    }
    function visit(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.length) flow.push({node, value: node.data});
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      // A discretionary marker has no content. A seam can cross it, but a
      // hard line break is an authored boundary.
      if (node.tagName === 'WBR') { flow.push({node, value: ''}); return; }
      if (node.matches(protectedContent + ',br,img,hr')) { flush(); return; }
      const style = getComputedStyle(node);
      if (style.display === 'none') { flush(); return; }
      if (node.matches('[data-inline-square-fence],[data-inline-round-opener],span.math-source')) {
        const math = node.matches('.math-source') ? node : node.querySelector('.math-source');
        const mjx = math?.querySelector(':scope > mjx-container');
        if (mjx && mjx.getAttribute('display') !== 'true') {
          flow.push({node, value: atom, math: math.dataset.math});
        } else flush();
        return;
      }
      const inline = style.display.startsWith('inline') || style.display === 'contents';
      if (!inline) flush();
      for (const child of node.childNodes) visit(child);
      if (!inline) flush();
    }
    for (const child of root.childNodes) visit(child);
    flush();
    return flows;
  }

  function wrapMode(node) {
    const el = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    return getComputedStyle(el).textWrapMode;
  }
  function containText(node, mode, noCut = false) {
    const span = document.createElement('span');
    span.style.textWrapMode = mode;
    if (noCut) span.dataset.noSplit = '';
    node.before(span);
    span.append(node);
    return span;
  }
  // Keep naturally breakable prefixes/suffixes inside the very same link or
  // formatting element. Only the adjacent seam inherits nowrap.
  function keepOwnMode(node) {
    if (node.nodeType === Node.TEXT_NODE && node.length) containText(node, wrapMode(node));
    else if (node.nodeType === Node.ELEMENT_NODE) node.style.textWrapMode = wrapMode(node);
  }
  function nearestParent(first, last) {
    let parent = first.parentElement;
    while (!parent.contains(last)) parent = parent.parentElement;
    return parent;
  }

  function nativeTextSeam(parts, start, end) {
    const involved = parts.filter(p => p.end > start && p.start < end);
    const parent = nearestParent(involved[0].node, involved.at(-1).node);
    for (const {node} of involved) {
      if (node.nodeType !== Node.TEXT_NODE) return false;
      for (let element = node.parentElement; element && element !== parent; element = element.parentElement) {
        const css = getComputedStyle(element);
        if (css.display !== 'inline' && css.display !== 'contents') return false;
        if (css.lineBreak === 'anywhere' || css.wordBreak === 'break-all') return false;
      }
    }
    const css = getComputedStyle(parent);
    return css.lineBreak !== 'anywhere' && css.wordBreak !== 'break-all';
  }

  function bindRange(pieces, start, end, linkedMath, marks) {
    const present = pieces.filter(p => p.end > start && p.start < end);
    const first = present[0], last = present.at(-1);
    const oldGroup = last.node.parentElement.closest('[data-closing-punctuation]');
    if (oldGroup && oldGroup.contains(first.node) &&
        wrapMode(first.node) === 'nowrap' && wrapMode(last.node) === 'nowrap') return null;

    // Process right to left: original text nodes continue to address any
    // still-pending ranges on their left. No semantic element is split.
    if (last.node.nodeType === Node.TEXT_NODE && end-last.start < last.node.length)
      last.node.splitText(end-last.start);
    const leaves = present.map(p => p.node);
    if (first.node.nodeType === Node.TEXT_NODE && start > first.start)
      leaves[0] = first.node.splitText(start-first.start);

    const parent = nearestParent(leaves[0], leaves.at(-1));
    let left = leaves[0], right = leaves.at(-1);
    while (left.parentElement !== parent) {
      const siblings = [];
      for (let n=left.previousSibling; n; n=n.previousSibling) siblings.push(n);
      siblings.forEach(keepOwnMode);
      left = left.parentElement;
    }
    while (right.parentElement !== parent) {
      const siblings = [];
      for (let n=right.nextSibling; n; n=n.nextSibling) siblings.push(n);
      siblings.forEach(keepOwnMode);
      right = right.parentElement;
    }

    const group = document.createElement('span');
    group.dataset.closingPunctuation = '';
    if (linkedMath !== undefined) group.dataset.inlineMathPunctuation = '';
    group.style.textWrapMode = 'nowrap';
    const stop = right.nextSibling;
    parent.insertBefore(group,left);
    for (let n=left; n!==stop;) {
      const next=n.nextSibling;
      group.append(n);
      n=next;
    }
    for (const leaf of leaves) {
      if (leaf.nodeType === Node.ELEMENT_NODE && leaf.tagName === 'WBR')
        leaf.style.display = 'none';
      let element = leaf.nodeType === Node.ELEMENT_NODE ? leaf : leaf.parentElement;
      while (element !== group) {
        // A math or link stylesheet can explicitly reset the wrap mode.
        if (wrapMode(element) !== 'nowrap') element.style.textWrapMode = 'nowrap';
        element = element.parentElement;
      }
      // Manual page/column splitting must also respect a real source space
      // immediately before a closing mark, without consuming spaces elsewhere.
      if (leaf.nodeType === Node.TEXT_NODE && /\s/u.test(leaf.data))
        containText(leaf, 'nowrap', true);
    }
    return {math: linkedMath ?? null, marks};
  }

  function bindClosingPunctuation(root = document) {
    const hits = [];
    for (const parts of inlineFlows(root)) {
      let position=0;
      for (const p of parts) { p.start=position; position+=p.value.length; p.end=position; }
      const text=parts.map(p=>p.value).join('');
      const matches=[...text.matchAll(closing)];
      for (const m of matches.reverse()) {
        const end=m.index+m[0].length;
        // Decimal points and apostrophes inside words aren't terminal marks.
        if (/^[.'"\u2019]+$/u.test(m[0]) && /^[\p{L}\p{N}]/u.test(text.slice(end))) continue;
        const before=text.slice(0,m.index);
        const gap=before.match(/[ \t\r\n\f\u00a0\u2000-\u200a\u202f\u205f\u3000]*$/u)[0].length;
        const tokenEnd=m.index-gap;
        if (!tokenEnd) continue;
        if (gap && /[\r\n\f]/u.test(before.slice(tokenEnd)) && parts.some(p =>
          p.start < m.index && p.end > tokenEnd && p.node.nodeType === Node.TEXT_NODE &&
          /[\r\n\f]/u.test(p.value.slice(Math.max(0,tokenEnd-p.start),m.index-p.start)) &&
          ['preserve','preserve-breaks','break-spaces'].includes(getComputedStyle(p.node.parentElement).whiteSpaceCollapse)
        )) continue;
        const previous=text.slice(0,tokenEnd), lastCharacter=previous.match(/.$/u)?.[0];
        if (!lastCharacter || /[\s\p{Ps}\p{Pi}]/u.test(lastCharacter)) continue;
        const prior=previous.match(wordEnd)?.[0] || lastCharacter;
        const start=tokenEnd-prior.length;
        const head=parts.find(p=>p.end>start), tail=parts.find(p=>p.end>=end);
        if (!head || !tail) continue;
        // Unicode line breaking already protects contiguous ordinary prose.
        // Leave that text, including its original search boundaries, untouched.
        if (!gap && head.node.nodeType === Node.TEXT_NODE &&
            tail.node.nodeType === Node.TEXT_NODE && nativeTextSeam(parts,start,end)) continue;
        const atomPart=parts.find(p=>p.end===tokenEnd && p.math !== undefined);
        const hit=bindRange(parts,start,end,atomPart?.math,m[0]);
        if (hit) hits.push(hit);
      }
    }
    return hits;
  }

  globalThis.bindClosingPunctuation = bindClosingPunctuation;
  // Existing checkpoint renderers use this entry point when vendoring the
  // shared workflow into a new working copy.
  globalThis.bindInlineMathTrailingPunctuation = bindClosingPunctuation;
})();

