// Preserve the original SVG ink on explicit bold subtrees of mixed-weight math.
// Restore the MathItem before MathJax serializes its assistive MathML.
(() => {
  const ready = MathJax.startup.ready;
  MathJax.startup.ready = () => {
    if (ready) ready();
    else MathJax.startup.defaultReady();
    const output = MathJax.startup.output;
    const typeset = output.typeset;
    output.typeset = function (item, document) {
      if (!item.start.node?.closest?.('[data-mixed-ink]')) return typeset.call(this, item, document);
      const changed = [];
      try {
        item.root.walkTree(node => {
          const attributes = node.attributes;
          if (!String(attributes?.getExplicit('mathvariant')).includes('bold')) return;
          const previous = attributes.getExplicit('class');
          changed.push([attributes, previous]);
          attributes.set('class', [previous, 'coa-keep-ink'].filter(Boolean).join(' '));
        });
        return typeset.call(this, item, document);
      } finally {
        for (const [attributes, previous] of changed) {
          if (previous === undefined) delete attributes.getAllAttributes().class;
          else attributes.set('class', previous);
        }
      }
    };
  };
})();
