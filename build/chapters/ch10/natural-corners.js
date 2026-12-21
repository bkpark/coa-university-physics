// These three expository illustrations can occupy an outside top corner when
// the browser encounters the figure just before its own introducing paragraph.
function prepareNaturalCorners(ch) {
  const placements = [
    ["10.5", "m58326--CNX_UPhysics_10_01_RHR", "m58326--fs-id1167134672379"],
    ["10.17", "m58329--CNX_UPhysics_10_04_Motor", "m58329--fs-id1167133317220"],
    ["10.18", "m58329--CNX_UPhysics_10_04_KERS", "m58329--fs-id1167133534266"]
  ];
  return placements.map(([number, figureId, paragraphId]) => {
    const figure = ch.querySelector("#" + figureId);
    const paragraph = ch.querySelector("#" + paragraphId);
    const reference = ch.querySelector('a[href="#' + figureId + '"]');
    if (!figure?.matches("figure") || !paragraph?.matches(".para,p") ||
        !paragraph.contains(reference) || paragraph.nextElementSibling !== figure ||
        figure.closest(".example,.exercise,.note") || figure.querySelector(".math-source")) {
      throw Error("Unexpected first-reference context for Figure " + number);
    }
    // Verify that the entire sibling sequence differs by precisely one swap.
    // Moving existing nodes also preserves link targets, caption, credit and art.
    const parent = paragraph.parentElement;
    const expected = Array.from(parent.children);
    const i = expected.indexOf(paragraph);
    expected.splice(i, 2, figure, paragraph);
    const figureMarkup = figure.outerHTML;
    const paragraphMarkup = paragraph.outerHTML;
    paragraph.before(figure);
    if (expected.length !== parent.children.length ||
        expected.some((node, j) => node !== parent.children[j]) ||
        figure.outerHTML !== figureMarkup || paragraph.outerHTML !== paragraphMarkup) {
      throw Error("Unexpected content change while positioning Figure " + number);
    }
    return {figure: number, figureId, paragraphId, order: "figure with complete caption, first-reference paragraph"};
  });
}
