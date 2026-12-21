(() => {
  const reduce = t => t.replace(/\s+/g, ' ').trim();
  const rects = el => [...el.getClientRects()].filter(r => r.width>3 && r.height>0.1);
  const substantive = el => /[^\s\u200b\u200c\u200d\ufeff]/.test(el.textContent) ||
    !!el.querySelector('img,svg,math,mjx-container,figure,table,video,audio,canvas,input,button,iframe,object');
  const style = document.createElement('style');
  style.textContent = '[data-coa-audit-ghost]{border-left-color:transparent!important}' +
    '[data-coa-audit-bridge]::after{content:"";position:absolute;display:block;pointer-events:none;top:100%;left:calc(-1 * var(--coa-audit-line-width));width:var(--coa-audit-line-width);height:var(--coa-audit-line-gap);background:var(--coa-audit-line-color);print-color-adjust:exact;-webkit-print-color-adjust:exact}';
  document.head.append(style);
  window.coaStampExampleRules = ch => {
    for (const [index, el] of [...ch.querySelectorAll('.example')].entries()) el.dataset.coaAuditExample = el.id || 'example-idx-'+index;
  };
  window.coaAuditExampleRules = (ch, apply) => {
    const fragments = [...ch.querySelectorAll('.example')];
    const marker = el => el.dataset.coaAuditExample || el.id || '';
    const pages = [...ch.querySelectorAll('.layout-page')];
    const page = el => el.closest('.layout-page');
    const number = el => pages.indexOf(page(el))+1;
    const records = [];
    const metrics = el => [el,...el.querySelectorAll('p,h1,h2,h3,h4,li,.math-source,figure,[id]')].map(n=>rects(n).map(r=>[r.x,r.y,r.width,r.height]));
    const from = JSON.stringify(fragments.map(metrics));
    const originalAnchors = [...ch.querySelectorAll('[id],img')];
    const geometry = () => JSON.stringify(originalAnchors.map(e=>rects(e).map(r=>[r.x,r.y,r.width,r.height])));
    const anchors = geometry();
    const original = ch.textContent;
    const unkeyed = fragments.filter(e => !marker(e)).map(e=>({page:number(e),id:e.id,starts:reduce(e.textContent).slice(0,80)}));
    // A deferred figure is owned by its source fragment. Its absolutely
    // positioned artwork is not example prose at the physical mounting point.
    // Ignore only those relocated plates when assessing the local margin rule.
    const ownedFloats = new Set([...ch.querySelectorAll('[data-logical-float]')].map(slot => slot.dataset.logicalFloat));
    const inFlow = el => {
      const ownPlate = plate => ownedFloats.has(plate.id);
      const selector = '.review-span-plane > [id]';
      if (![...el.querySelectorAll(selector)].some(ownPlate)) return substantive(el);
      const content = el.cloneNode(true);
      for (const plate of content.querySelectorAll(selector)) if (ownPlate(plate)) plate.remove();
      return substantive(content);
    };
    const full = fragments.filter(e => inFlow(e) && marker(e));
    for (const a of fragments) {
      if (inFlow(a) || !marker(a) || !page(a) || !rects(a).length || !full.some(b=>marker(a)===marker(b))) continue;
      const cs=getComputedStyle(a); if (!parseFloat(cs.borderLeftWidth)||cs.borderLeftColor==='rgba(0, 0, 0, 0)') continue;
      if(apply) a.dataset.coaAuditGhost = '1';
      records.push({id:marker(a), page:number(a), decision:'suppress-empty-rule'});
    }
    for (let i=1;i<full.length;i++){
      const a=full[i-1],b=full[i];
      if(marker(a)!==marker(b))continue;
      const rec={id:marker(a),page:number(a),nextPage:number(b),before:reduce(a.textContent).slice(-100),next:reduce(b.textContent).slice(0,100)};
      records.push(rec);
      const skip = reason => {rec.decision=reason;};
      if(!page(a)||page(a)!==page(b)){skip('preserved-page-boundary');continue;}
      const ra=rects(a), rb=rects(b);
      if(!ra.length||!rb.length) {skip('preserved-hidden-fragment'); continue;}
      const ar=ra.at(-1),br=rb[0];
      rec.left=ar.left;rec.firstRects=ra.length;rec.nextRects=rb.length;
      if(Math.abs(ar.left-br.left)>0.25||Math.abs(ar.width-br.width)>0.25){skip('preserved-column-or-format-change');continue;}
      const gap=br.top-ar.bottom;
      if(gap<0.15){skip('already-joined-or-overlap');continue;}
      rec.gap=gap;
      if(gap>32){skip('manual-review-large-gap');continue;}
      if(a.contains(b)||b.contains(a)){skip('manual-review-nested');continue;}
      const between = document.createRange(); between.setStartAfter(a);between.setEndBefore(b);
      const inside=between.cloneContents();
      if(reduce(inside.textContent)||inside.querySelector('img,svg,math,mjx-container,figure,table,video,audio,canvas,input,button,iframe,object')){
        skip('preserved-intervening-content');continue;
      }
      const cs=getComputedStyle(a), next=getComputedStyle(b);
      if(cs.borderLeftColor!==next.borderLeftColor||cs.borderLeftWidth!==next.borderLeftWidth||
         cs.borderLeftStyle!=='solid'||next.borderLeftStyle!=='solid'||!parseFloat(cs.borderLeftWidth)||
         parseFloat(cs.borderBottomWidth)||cs.borderLeftColor==='rgba(0, 0, 0, 0)'){skip('manual-review-incompatible-rule');continue;}
      if(getComputedStyle(a,'::after').content!=='none'||a.hasAttribute('data-truck-rule-bridge')||a.hasAttribute('data-coa-audit-bridge')){
        skip('preserved-existing-decoration');continue;
      }
      const p=page(a), ps=getComputedStyle(p);
      if(ps.position==='static'&&[...p.querySelectorAll('*')].some(e=>!e.closest('mjx-container, mjx-assistive-mml') &&
          getComputedStyle(e).position==='absolute' && e.offsetParent!==p&&!p.contains(e.offsetParent))){
        skip('manual-review-page-containing-block');continue;
      }
      if(apply){
        if(ps.position==='static')p.style.position='relative';
        const pr=p.getBoundingClientRect();
        const bridge=document.createElement('span');
        bridge.setAttribute('aria-hidden','true');
        bridge.dataset.coaAuditGeometry='example-rule-decoration';
        bridge.style.cssText='position:absolute;display:block;pointer-events:none;print-color-adjust:exact;-webkit-print-color-adjust:exact';
        Object.assign(bridge.style,{top:(ar.bottom-pr.top-parseFloat(ps.borderTopWidth))+'px',
          left:(ar.left-pr.left-parseFloat(ps.borderLeftWidth))+'px',width:cs.borderLeftWidth,
          height:(gap+0.15)+'px',background:cs.borderLeftColor});
        p.append(bridge);
      }
      rec.decision='bridge-same-column';
    }
    if(from!==JSON.stringify(fragments.map(metrics))||anchors!==geometry()||original!==ch.textContent)throw Error('Example rule audit changed text or layout geometry');
    return {applied:apply,fragments:fragments.length,sourceExamples:new Set(fragments.map(marker).filter(Boolean)).size,pages:pages.length,unkeyed,records,geometryUnchanged:true};
  };
})();
