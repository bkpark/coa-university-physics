// Figure 10.3 naturally occupies the lower-right part of its reference page.
// Keep its caption formula ahead of the next paragraph's angular-velocity math.
function prepareFigureCorners03(ch) {
  const figure4 = ch.querySelector("#m58326--CNX_UPhysics_10_01_RotDisk");
  const disk = ch.querySelector("#m58326--fs-id1167134944185");
  if (!figure4 || disk?.nextElementSibling !== figure4)
    throw Error("Unexpected rotating disk figure context");

  // Place the disk directly after “This effect is shown in Figure 10.4.”
  // Its numerical explanation then continues in the next natural column.
  const reference = disk.querySelector('a[href="#' + figure4.id + '"]');
  const punctuation = reference?.nextSibling;
  if (punctuation?.nodeType !== Node.TEXT_NODE || !punctuation.data.startsWith(". "))
    throw Error("Missing rotating disk first-reference boundary");
  // A shallow clone holds the original paragraph tail, as in ordinary column
  // continuation. Move actual nodes so that links and math remain intact.
  const after = disk.cloneNode(false);
  after.removeAttribute("id");
  disk.classList.add("pilot-fragment-first");
  after.classList.add("pilot-fragment-rest");
  const range = document.createRange();
  range.selectNodeContents(disk);
  range.setStart(punctuation, 2);
  after.append(range.extractContents());
  disk.after(figure4, after);
  return [{figure:figure4.id, placement:"full-column block immediately after its first linked sentence"}];
}
