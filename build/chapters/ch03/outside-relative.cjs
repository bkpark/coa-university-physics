async function putCaptionsOutside(page, offset) {
  return await page.evaluate((offset)=>{
    const moves=[];
    const pages=Array.from(document.querySelectorAll('.layout-page'));
    for(const [i,p] of pages.entries()){
      for(const f of p.querySelectorAll('figure')){
        const c=f.querySelector('figcaption'), a=f.querySelector('img');
        if(!a||!c)continue;
        const b=a.getBoundingClientRect(), d=c.getBoundingClientRect(), unit=p.getBoundingClientRect();
        if(d.height===0 || b.height===0 || Math.min(d.bottom,b.bottom)-Math.max(d.top,b.top)<2)continue;
        const atRight=d.left>=b.right-1,atLeft=b.left>=d.right-1;
        if(!atRight&&!atLeft)continue;
        const mustLeft=(offset+i)%2===0;
        const rect=r=>[r.left-unit.left,r.top-unit.top,r.width,r.height].map(v=>v*.75);
        const entry={figure:f.id||c.innerText.slice(0,50),page:i+1,physical:offset+i,art:rect(b),caption:rect(d),before:atRight?'right':'left',swap:mustLeft===atRight};moves.push(entry);
        if(!entry.swap)continue;
        let plate=a;
        while(plate.parentElement!==f && !plate.parentElement.contains(c))plate=plate.parentElement;
        const adx=(atRight?d.right-b.right:d.left-b.left),cdx=(atRight?b.left-d.left:b.right-d.right);
        // Paint offsets preserve the layout footprint and DOM reading order.
        for(const [el,dx] of [[plate,adx],[c,cdx]]){
          if(getComputedStyle(el).translate!=='none')throw Error('Existing individual translation '+f.id);
          el.style.position='relative'; el.style.left=dx+'px';
        }
        const A=a.getBoundingClientRect(),C=c.getBoundingClientRect();
        if(Math.max(Math.abs(A.left-b.left-adx),Math.abs(C.left-d.left-cdx),Math.abs(A.width-b.width),Math.abs(C.width-d.width),Math.abs(C.top-d.top),Math.abs(A.top-b.top))>.04)throw Error('Outside geometry '+f.id);
        entry.dx=[adx*.75,cdx*.75];
      }
    }
    return {pages:pages.length,rows:moves};
  },offset);
}
module.exports=putCaptionsOutside;
