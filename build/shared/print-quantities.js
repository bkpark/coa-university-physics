// Print-only: replace a collapsible separator without moving or cloning inline markup.
function bindPrintQuantities(root) {
  const words = ['millimeter','centimeter','kilometer','meter','millimetre','centimetre','kilometre','metre','nanometer','micrometer','kilogram','milligram','gram','millisecond','microsecond','nanosecond','second','minute','hour','hertz','kilohertz','megahertz','newton','kilonewton','joule','kilojoule','watt','kilowatt','pascal','kilopascal','megapascal','radian','liter','milliliter','litre','millilitre','mile','foot','feet','inch','yard','pound','kelvin','volt','ampere','coulomb','ohm','tesla'];
  const symbols = ['V/m','m/h','nmi','min','ft','mi','lb','m/s','m','h','N','J','km/h','cm/s','kg/m','g/cm','km','cm','mm','nm','µm','μm','kg','mg','ms','µs','μs','ns','Hz','kHz','MHz','GHz','kN','kJ','kW','MW','mW','Pa','kPa','MPa','GPa','mL','mV','mA','MeV','keV','eV','°C','°F'];
  const unit = '(?:'+symbols.join('|')+'|(?:'+words.join('|')+')s?)';
  const pattern = new RegExp('(?<![\\p{L}\\p{N}_/.])([+−-]?(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?)([ \\t\\r\\n]+)('+unit+')(?![\\p{L}\\p{N}_])','gu');
  const skip = 'script,style,code,pre,kbd,samp,textarea,svg,math,mjx-container,.math-source,.print-quantity,[data-no-split],[hidden],[aria-hidden="true"],[style*="nowrap"]';
  const inline = 'span,em,strong,b,i,u,small';
  let count=0, nodes=[];
  function flush() {
    if (!nodes.length) return;
    const text=nodes.map(n=>n.data).join('');
    // Run backwards so edits leave all earlier source offsets valid.
    for (const m of Array.from(text.matchAll(pattern)).reverse()) {
      const prefix=text.slice(0,m.index);
      if (/(?:\w+:\/\/|www\.)\S*$/i.test(prefix) || /(?:Figure|Fig\.|Table|Equation|Eq\.|Section|Chapter)\s*$/i.test(prefix)) continue;
      let offset=0;
      const start=m.index+m[1].length,end=start+m[2].length;
      for (const node of nodes) {
        const next=offset+node.data.length;
        if (next>start && offset<end) {
          const from=Math.max(0,start-offset),to=Math.min(node.length,end-offset);
          node.replaceData(from,to-from,offset<=start?'\u00a0':'');
        }
        offset=next;
        if(offset>=end) break;
      }
      count++;
    }
    nodes=[];
  }
  function visit(n) {
    if(n.nodeType===3) { nodes.push(n);return; }
    if(n.nodeType!==1) return;
    if(n.matches(skip)) {flush();return;}
    const boundary=!n.matches(inline);
    if(boundary) flush();
    for(const child of n.childNodes) visit(child);
    if(boundary) flush();
  }
  // In Chapter 2 the audited bare m, h, N and J after numbers are units.
  visit(root);flush();
  return count;
}