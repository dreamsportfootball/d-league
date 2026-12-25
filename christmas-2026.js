// D LEAGUE green match UI; Christmas costume switches to the regular football kit at the Taipei cutoff.
(() => {
  const start = Date.parse('2026-12-17T00:00:00+08:00');
  const end = Date.parse('2026-12-26T00:00:00+08:00');
  if (document.getElementById('dl-christmas-style')) return;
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
html[data-dl-christmas="regular"] [data-dl-costume="christmas"]{display:none}
html[data-dl-christmas="regular"] [data-dl-costume="football"]{display:inline}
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
  html[data-dl-christmas] [data-dl-season-dialog-pose="7"]{transform-box:fill-box;transform-origin:center bottom;animation:dl-santa-turn-land .86s .12s ease-in-out both}
  html[data-dl-christmas] [data-dl-season-dialog-pose="10"] [data-dl-season-left]{animation:dl-santa-raise-left .68s .12s ease-out both}
  html[data-dl-christmas] [data-dl-season-dialog-pose="10"] [data-dl-season-right]{animation:dl-santa-raise-right .68s .12s ease-out both}
  html[data-dl-christmas] [data-dl-season-dialog-pose="5"] [data-dl-season-left]{animation:dl-santa-spread-left .65s .12s ease-out both}
  html[data-dl-christmas] [data-dl-season-dialog-pose="5"] [data-dl-season-right]{animation:dl-santa-spread-right .65s .12s ease-out both}
}
@keyframes dl-santa-turn-land{0%,100%{transform:translateY(0) scaleY(1) rotateY(0deg)}16%{transform:translateY(0) scaleY(.83) rotateY(0deg)}44%{transform:translateY(-5px) scaleY(1) rotateY(180deg)}70%{transform:translateY(-3px) scaleY(1) rotateY(360deg)}86%{transform:translateY(0) scaleY(.87) rotateY(360deg)}100%{transform:translateY(0) scaleY(1) rotateY(360deg)}}
@keyframes dl-santa-raise-left{from{transform:rotate(-105deg)}to{transform:rotate(0)}}
@keyframes dl-santa-raise-right{from{transform:rotate(105deg)}to{transform:rotate(0)}}
@keyframes dl-santa-spread-left{from{transform:rotate(-65deg)}to{transform:rotate(0)}}
@keyframes dl-santa-spread-right{from{transform:rotate(65deg)}to{transform:rotate(0)}}
@keyframes dl-santa-cheer{0%,100%{transform:translateY(0)}44%{transform:translateY(-4px)}}
`;
  document.head.append(style);
  let timer;
  function updateCostume() {
    clearTimeout(timer);
    const now = Date.now();
    if (now < start) {
      delete document.documentElement.dataset.dlChristmas;
      timer = setTimeout(updateCostume, Math.min(start - now, 2147483647));
      return;
    }
    document.documentElement.dataset.dlChristmas = now < end ? 'active' : 'regular';
    if (now < end) timer = setTimeout(updateCostume, Math.min(end - now, 2147483647));
  }
  window.addEventListener('pageshow', updateCostume);
  document.addEventListener('visibilitychange', updateCostume);
  updateCostume();
})();
