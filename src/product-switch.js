/* FlanPact ecosystem switcher — shared, independent of CRM state and API. */
(function (g) {
  'use strict';
  const products = Object.freeze([['crm','FlanPact CRM'],['plan','FlanPact Plan'],['data','FlanPact Data']]);
  let popup = null, anchor = null;
  const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function safeURL(id) {
    try { const u = new URL(g.FP_PRODUCTS?.[id]); return u.protocol === 'https:' && !u.username && !u.password ? u.href : null; }
    catch { return null; }
  }
  function assetURL(root, name) { return esc(root)+name; }
  function icon(id, root) {
    return `<span class="fp-product-mark" aria-hidden="true"><img class="fp-product-light" alt="" src="${assetURL(root,`product-${id}-light.svg`)}"><img class="fp-product-dark" alt="" src="${assetURL(root,`product-${id}-dark.svg`)}"></span>`;
  }
  function productLogo(id, root) {
    const name=id.toUpperCase();
    return `<span class="fp-product-mark fp-product-logo fp-product-logo--${id}" aria-hidden="true"><img class="fp-product-light" alt="" src="${assetURL(root,`FlanPact-${name}-FP-onLight.svg`)}"><img class="fp-product-dark" alt="" src="${assetURL(root,`FlanPact-${name}-FP-onDark.svg`)}"></span>`;
  }
  function trigger(current, root='/') {
    if (!products.some(p=>p[0]===current)) throw new Error('Unknown FlanPact product');
    return `<button type="button" class="iconbtn fp-product-trigger" data-fp-switch="${current}" data-fp-assets="${esc(root)}" aria-label="Продукты FlanPact" title="Продукты FlanPact" aria-haspopup="menu" aria-expanded="false">${icon('fp',root)}</button>`;
  }
  function menuHTML(current, root='/') {
    return products.map(([id,label])=>{
      const inside=productLogo(id,root);
      if(id===current)return `<button type="button" class="fp-product-item is-current" data-fp-current="true" role="menuitem" aria-current="page" aria-label="${label} — текущий продукт" title="${label}">${inside}</button>`;
      const href=safeURL(id);
      if(!href)return `<button type="button" class="fp-product-item" role="menuitem" disabled aria-disabled="true" aria-label="${label} — недоступно" title="${label} — недоступно">${inside}</button>`;
      return `<a class="fp-product-item" role="menuitem" href="${esc(href)}" target="_blank" rel="noopener noreferrer" aria-label="${label} — открыть в новой вкладке" title="${label}">${inside}</a>`;
    }).join('');
  }
  function close(restore=false) {
    if (!popup) return;
    const old=anchor;popup.remove();popup=null;anchor=null;
    old?.setAttribute('aria-expanded','false');old?.removeAttribute('aria-controls');
    if(restore&&old?.isConnected)old.focus({preventScroll:true});
  }
  function position() {
    if(!popup)return;
    if(!anchor?.isConnected){close();return;}
    const b=anchor.getBoundingClientRect();
    popup.style.left=Math.max(8,Math.min(innerWidth-popup.offsetWidth-8,b.left))+'px';
    popup.style.top=Math.max(8,Math.min(innerHeight-popup.offsetHeight-8,b.top-popup.offsetHeight-8))+'px';
  }
  function items(){return popup?[...popup.querySelectorAll('[role=menuitem]:not(:disabled)')]:[];}
  function open(el) {
    if(popup&&anchor===el){close(true);return;}
    close();anchor=el;popup=document.createElement('div');popup.id='fp-product-menu';popup.className='fp-product-menu';popup.setAttribute('role','menu');popup.setAttribute('aria-label','Продукты FlanPact');
    popup.innerHTML=menuHTML(el.dataset.fpSwitch,el.dataset.fpAssets||'/');document.body.append(popup);
    el.setAttribute('aria-expanded','true');el.setAttribute('aria-controls',popup.id);position();
    (popup.querySelector('[aria-current=page]')||items()[0])?.focus({preventScroll:true});
  }
  document.addEventListener('click',e=>{
    const el=e.target.closest?.('[data-fp-switch]');
    if(el){e.preventDefault();open(el);return;}
    if(!popup)return;
    if(popup.contains(e.target)){
      if(e.target.closest('[data-fp-current]')){e.preventDefault();close(true);}
      else if(e.target.closest('a[href]')){const old=popup;setTimeout(()=>{if(popup===old)close(true)},0);}
    }else close();
  });
  document.addEventListener('keydown',e=>{
    if(!popup)return;
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close(true);return;}
    if(!popup.contains(e.target))return;
    const list=items(),i=list.indexOf(document.activeElement);
    if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
      e.preventDefault();e.stopImmediatePropagation();let j=e.key==='Home'?0:e.key==='End'?list.length-1:(i+(e.key==='ArrowDown'?1:-1)+list.length)%list.length;list[j]?.focus();
    }else if(e.key===' '&&e.target.matches('a[href]')){e.preventDefault();e.target.click();}
    else if(e.key==='Tab'){close(true);/* default Tab navigation continues from the launcher */}
  },true);
  window.addEventListener('resize',position);
  g.FPProductSwitch=Object.freeze({trigger,menuHTML,close,safeURL});
})(globalThis);
