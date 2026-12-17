// Christmas trim, aligned with the DreamSport storefront cutoff (Taipei).
(() => {
  const start = Date.parse('2026-12-17T00:00:00+08:00');
  const end = Date.parse('2026-12-26T00:00:00+08:00');
  if (Date.now() < start || Date.now() >= end || document.getElementById('dl-christmas-style')) return;
  const style = document.createElement('style');
  style.id = 'dl-christmas-style';
  style.textContent = `
html[data-dl-christmas] #root header.fixed.top-0{background-color:#edf5ef;border-bottom-color:#9dbba6;box-shadow:0 2px 12px #163c2720}
html[data-dl-christmas] #root header.fixed.top-0 :is(.text-brand-black,.text-brand-blue){color:#15432f}
html[data-dl-christmas] #root footer:is(.bg-brand-black,.bg-neutral-950){background-color:#15392a}
html[data-dl-christmas] #root [data-dl-season-score-card]{border-color:#8eaa97}
html[data-dl-christmas] #root [data-dl-season-score-card]:hover{border-color:#38684e}
html[data-dl-christmas] #root [data-dl-season-score-card] :is([data-dl-season-score-meta],[data-dl-season-score-text],[data-dl-season-score-value], [data-dl-season-score-value] *){color:#285840}
html[data-dl-christmas] #root [data-dl-season-mascot]{display:block;width:34px;height:27px;margin:-6px 0 -5px 4px;overflow:visible}
@media (hover:hover) and (prefers-reduced-motion:no-preference){
  html[data-dl-christmas] #root [data-dl-season-score-card]:hover [data-dl-season-mascot]{animation:dl-santa-cheer .52s ease-out}
}
html[data-dl-christmas] [data-dl-season-dialog-head]{background:linear-gradient(175deg,#eaf3eb,#f4f8f2 39%,#fff 94%);box-shadow:inset 0 3px #3b694e}
html[data-dl-christmas] [data-dl-season-dialog] :is([data-dl-season-dialog-meta] p,h3,[data-dl-season-dialog-foot] button){color:#285840}
html[data-dl-christmas] [data-dl-season-dialog-foot]{background-color:#edf5ef;border-top-color:#b9d0be}
html[data-dl-christmas] [data-dl-season-dialog-santa]{display:block;position:absolute;left:12px;top:13px;width:36px;height:33px;pointer-events:none}
@media (min-width:640px){
  html[data-dl-christmas] [data-dl-season-dialog-santa]{left:22px;top:21px;width:46px;height:42px}
}
@media (prefers-reduced-motion:no-preference){
  html[data-dl-christmas] [data-dl-season-dialog-hop]{animation:dl-dialog-santa-hop .83s .18s ease-out 2}
}
@keyframes dl-dialog-santa-hop{0%,100%{transform:translateY(0)}44%{transform:translateY(-3px)}}
@keyframes dl-santa-cheer{0%,100%{transform:translateY(0)}44%{transform:translateY(-4px)}}
`;
  document.head.append(style);
  document.documentElement.dataset.dlChristmas = 'active';
  let timer;
  function expire() {
    clearTimeout(timer);
    const remaining = end - Date.now();
    if (remaining > 0) {
      timer = setTimeout(expire, remaining);
      return;
    }
    delete document.documentElement.dataset.dlChristmas;
    style.remove();
    window.removeEventListener('pageshow', expire);
  }
  window.addEventListener('pageshow', expire);
  expire();
})();
