// Use the existing MathJax SVG font's combining vector accent for single vector
// symbols. The MathItem is restored before assistive MathML is serialized.
(() => {
  function singleSymbol(base) {
    while (['mstyle', 'inferredMrow', 'mrow'].includes(base.kind) && base.childNodes.length === 1) {
      base = base.childNodes[0];
    }
    return (base.kind === 'mi' && /^\p{L}$/u.test(base.getText())) ||
           (base.kind === 'mn' && base.getText() === '0');
  }

  MathJax.startup.ready = () => {
    MathJax.startup.defaultReady();
    const output = MathJax.startup.output;
    const typeset = output.typeset;
    output.typeset = function (item, document) {
      const changes = [];
      try {
        item.root.walkTree(node => {
          if (node.kind !== 'mover' || !node.attributes.get('accent')) return;
          const [base, mark] = node.childNodes;
          if (mark.kind !== 'mo' || mark.getText() !== '\u2192' || !singleSymbol(base)) return;
          const text = mark.childNodes[0];
          changes.push({text, attributes: mark.attributes, stretchy: mark.attributes.getExplicit('stretchy')});
          mark.attributes.set('stretchy', false);
          text.setText('\u20D7');
        });
        return typeset.call(this, item, document);
      } finally {
        for (const {text, attributes, stretchy} of changes) {
          text.setText('\u2192');
          if (stretchy === undefined) delete attributes.getAllAttributes().stretchy;
          else attributes.set('stretchy', stretchy);
        }
      }
    };
  };
})();