/* Expose each already-painted MathJax SVG to Chromium's tagged-PDF printer.
   The live browser keeps the original assistive MathML. finish.py replaces
   the stable key with linear math and attaches that exact XML to /Formula. */
function prepareMathTags(chapter) {
  const wrappers = [...chapter.querySelectorAll('.math-source')];
  const keys = new Set();
  for (const wrapper of wrappers) {
    const key = wrapper.dataset.math;
    const svg = wrapper.querySelector('mjx-container > svg');
    const math = wrapper.querySelector('mjx-assistive-mml > math');
    if (!key || !svg || !math) {
      throw Error(`Missing rendered SVG, key or assistive MathML for formula ${key}`);
    }
    // If a table header has a visual continuation, its first occurrence owns the tag.
    if (wrapper.closest('[data-print-repeat]')) continue;
    if (keys.has(key)) throw Error(`Duplicate primary formula ${key}`);
    keys.add(key);
    wrapper.removeAttribute('role');
    wrapper.removeAttribute('aria-label');
    svg.removeAttribute('aria-hidden');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `CoA math ${key}`);
  }
  return keys.size;
}
