// Widths are physical print points. The calibrated diagram and the chapter
// opener have different jobs; the opener reserves the entire page measure.
function figureSelections() {
  const opening = {
    "10.2": {width: 158,
      reason: "Keep the vector accent, arc and axis labels legible beside the first reference."}
  };
  return {
    numbered: {
      "10.1": {width:481, opener:true,
        reason:"Restore the centered opening panorama above its full-width caption, introduction and contents."},
      ...opening, ...globalThis.figureChoicesA, ...globalThis.figureChoicesB
    },
    unnumbered: globalThis.exerciseFigureChoices || {}
  };
}
