
/* Bind only literal, adjacent prose square-bracket seams to inline SVG math. */
(() => {
  globalThis.bindInlineSquareBracketSeams = function (root = document) {
    const keys = [];
    for (const math of root.querySelectorAll('span.math-source')) {
      const mjx = math.querySelector(':scope > mjx-container');
      if (!mjx || mjx.getAttribute('display') === 'true' || math.parentElement.closest('.equation, [data-inline-square-fence], a, pre, code')) continue;
      const prev = math.previousSibling, next = math.nextSibling;
      const open = prev?.nodeType === 3 ? prev.data.match(/\[[ \t]*$/)?.[0] : null;
      const close = next?.nodeType === 3 ? next.data.match(/^[ \t]*\]/)?.[0] : null;
      if (!open && !close) continue;
      const group = document.createElement('span');
      group.dataset.inlineSquareFence = '';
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


/* Adjacent prose punctuation belongs to the inline display, not the next line. */
(() => {
  globalThis.bindInlineMathTrailingPunctuation = function (root = document) {
    const hits = [];
    for (const math of root.querySelectorAll('span.math-source')) {
      const svgMath = math.querySelector(':scope > mjx-container');
      if (!svgMath || svgMath.getAttribute('display') === 'true' ||
          math.parentElement.closest('.equation, [data-inline-math-punctuation], a, pre, code')) continue;
      const next = math.nextSibling;
      const marks = next?.nodeType === 3 ? next.data.match(/^[,;.]+/)?.[0] : null;
      if (!marks) continue;
      const square = math.parentElement.closest('[data-inline-square-fence]');
      if (square) {
        next.deleteData(0, marks.length);
        math.after(marks);
        square.dataset.inlineMathPunctuation = '';
      } else {
        const group = document.createElement('span');
        group.dataset.inlineMathPunctuation = '';
        group.style.cssText = 'display:inline-block;white-space:nowrap;vertical-align:baseline;';
        math.before(group);
        next.deleteData(0, marks.length);
        group.append(math, marks);
      }
      hits.push({math: math.dataset.math, marks});
    }
    return hits;
  };
})();