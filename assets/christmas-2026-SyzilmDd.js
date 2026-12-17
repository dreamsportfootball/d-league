(()=>{const p=Date.parse("2026-12-17T00:00:00+08:00"),i=Date.parse("2026-12-26T00:00:00+08:00");if(Date.now()<p||Date.now()>=i||document.getElementById("dl-christmas-style"))return;const l=document.getElementById("root");if(!l)return;const a=document.createElement("style");a.id="dl-christmas-style",a.textContent=`
html[data-dl-christmas] #root header.fixed.top-0{background-color:#edf5ef;border-bottom-color:#9dbba6;box-shadow:0 2px 12px #163c2720}
html[data-dl-christmas] #root header.fixed.top-0 :is(.text-brand-black,.text-brand-blue){color:#15432f}
html[data-dl-christmas] #root footer:is(.bg-brand-black,.bg-neutral-950){background-color:#15392a}
html[data-dl-christmas="home"] #main-content{padding-top:calc(64px + var(--dl-season-height))}
html[data-dl-christmas] #root [data-dl-season-score-card]{border-color:#8eaa97}
html[data-dl-christmas] #root [data-dl-season-score-card]:hover{border-color:#38684e}
html[data-dl-christmas] #root [data-dl-season-score-card] [data-dl-season-score-meta]{color:#285840}
html[data-dl-christmas]{--dl-season-height:100px}
#dl-christmas-strip{position:absolute;inset:64px 0 auto;z-index:3;box-sizing:border-box;display:flex;align-items:center;height:var(--dl-season-height);border-bottom:1px solid #396b4f;color:#f9f4e8;background:linear-gradient(112deg,#103524,#1b5037 72%,#174631);overflow:hidden;}
#dl-christmas-strip[hidden]{display:none!important}
#dl-christmas-strip .season-inner{box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:6px 20px;width:min(100%,1280px);padding:0 clamp(8px,3vw,36px);margin:0 auto}
#dl-christmas-strip .season-copy{display:grid;min-width:0;line-height:1.16;gap:5px}
#dl-christmas-strip .season-copy strong{font-size:clamp(14px,3.5vw,25px);font-weight:800;letter-spacing:.04em}
#dl-christmas-strip .season-copy span{color:#c5e1cd;font-size:clamp(10px,1vw,13px);font-weight:700;letter-spacing:.06em}
#dl-christmas-strip .season-scene{display:flex;align-items:center;gap:6px;min-width:0}
#dl-christmas-strip svg{display:block;width:240px;height:auto;max-width:100%;flex:0 1 auto}
#dl-christmas-strip button{display:grid;place-items:center;flex:none;width:44px;height:44px;border:1px solid #749782;border-radius:50%;background:#163a28;color:#fff;font-size:17px;line-height:1;cursor:pointer}
#dl-christmas-strip button:focus-visible{outline:2px solid #fff4c5;outline-offset:2px}
#dl-christmas-strip .season-motion{animation-duration:6s;animation-iteration-count:infinite;animation-timing-function:ease-in-out}
#dl-christmas-strip .season-run{animation-name:dl-season-run;animation-duration:12s}
#dl-christmas-strip .season-turn{animation-name:dl-season-turn;animation-duration:12s;transform-origin:48px 57px}
#dl-christmas-strip .season-leg{animation-name:dl-season-leg;transform-origin:56px 74px}
#dl-christmas-strip .season-left{animation-name:dl-season-left;transform-origin:32px 55px}
#dl-christmas-strip .season-right{animation-name:dl-season-right;transform-origin:64px 55px}
#dl-christmas-strip .season-ball{animation-name:dl-season-ball}
#dl-christmas-strip .season-fire{opacity:0;animation-name:dl-season-fire}
#dl-christmas-strip .season-net{animation-name:dl-season-net;transform-origin:211px 60px}
#dl-christmas-strip .season-siu-label{opacity:0;animation-name:dl-season-label;transform-origin:148px 32px}
#dl-christmas-strip .season-regular-arms{animation-name:dl-hide-for-messi;animation-duration:12s}
#dl-christmas-strip .season-messi{opacity:0;animation-name:dl-show-messi;animation-duration:12s;transform-origin:48px 55px}
#dl-christmas-strip .season-siu-first{animation:dl-siu-first-only 12s steps(1,end) infinite}
#dl-christmas-strip[data-paused] .season-motion{animation-play-state:paused}
@keyframes dl-season-run{0%,4.5%,50%,54.5%,100%{transform:translate(0,0)}7.5%,57.5%{transform:translate(12px,-5px)}10%,60%{transform:translate(22px,0)}12.5%,62.5%{transform:translate(33px,-5px)}15%,18%,65%,68%{transform:translate(40px,0)}21%,71%{transform:translate(39px,0)}25.5%{transform:translate(46px,-20px)}28.5%{transform:translate(51px,2px)}31%,39%{transform:translate(51px,0)}46%,97%{transform:translate(0,0)}77%,89%{transform:translate(51px,0)}}
@keyframes dl-season-turn{0%,21%,29.5%,73%,94%,100%{transform:scaleX(1)}23.5%{transform:scaleX(.28)}25%{transform:scaleX(-1)}27%{transform:scaleX(-.25)}28.5%{transform:scaleX(1) scaleY(.93)}79%,89%{transform:rotate(-5deg)}}
@keyframes dl-season-leg{0%,100%{transform:rotate(0)}15%,25%{transform:rotate(-29deg)}20%{transform:rotate(29deg)}29%{transform:rotate(-45deg)}34%,39%{transform:rotate(68deg)}45%,78%{transform:rotate(12deg)}}
@keyframes dl-season-left{0%,40%,88%,100%{transform:rotate(0)}48%,53%{transform:rotate(116deg)}57%,78%{transform:rotate(-22deg)}}
@keyframes dl-season-right{0%,40%,88%,100%{transform:rotate(0)}48%,53%{transform:rotate(-116deg)}57%,78%{transform:rotate(22deg)}}
@keyframes dl-season-ball{0%,33%{transform:translate(0,0);opacity:1}37%{transform:translate(43px,-19px)}42%{transform:translate(103px,-25px)}49%,76%{transform:translate(111px,0);opacity:1}82%,94%{transform:translate(111px,0);opacity:0}95%{transform:translate(0,0);opacity:0}100%{transform:translate(0,0);opacity:1}}
@keyframes dl-season-fire{0%,33%,45%,100%{opacity:0}35%,40%{opacity:1}}
@keyframes dl-season-net{0%,40%,53%,100%{transform:scaleX(1)}43%{transform:scaleX(1.28)}47%{transform:scaleX(.94)}50%{transform:scaleX(1.08)}}
@keyframes dl-season-label{0%,55%,87%,100%{opacity:0;transform:translateY(5px) scale(.78)}60%{opacity:1;transform:translateY(0) scale(1.14)}66%,77%{opacity:1;transform:translateY(0) scale(1)}}
@keyframes dl-hide-for-messi{0%,73%,92%,100%{opacity:1}77%,88%{opacity:0}}
@keyframes dl-show-messi{0%,73%,92%,100%{opacity:0;transform:translateY(7px) scale(.93)}77%,88%{opacity:1;transform:translateY(0) scale(1)}}
@keyframes dl-siu-first-only{0%,100%{opacity:1}50%{opacity:0}}
@media(max-width:749px){html[data-dl-christmas]{--dl-season-height:72px}#dl-christmas-strip svg{width:clamp(100px,42vw,180px)}#dl-christmas-strip .season-inner{gap:6px}}
@media(prefers-reduced-motion:reduce){#dl-christmas-strip .season-motion{animation:none}#dl-christmas-strip .season-siu-label{opacity:1}#dl-christmas-strip button{display:none}}
`,document.head.append(a);const t=document.createElement("aside");t.id="dl-christmas-strip",t.setAttribute("aria-label","聖誕限定"),t.innerHTML=`<div class="season-inner"><div class="season-copy"><strong>聖誕快樂</strong><span>D LEAGUE</span></div><div class="season-scene"><svg width="240" height="96" viewBox="0 0 240 96" aria-hidden="true" focusable="false">
<rect x="5" y="6" width="230" height="84" rx="38" fill="#fff6e8"/><rect x="18" y="76" width="207" height="10" rx="5" fill="#deead8"/>
<g class="season-motion season-net"><path d="M178 38h34l12 9v30l-12 4h-34z" fill="#e8ede0" stroke="#8ca58f" stroke-width="1.6"/><path d="M186 38v42m8-42v42m8-42v42m10-42v42m6-38v37m-39-33h42m-42 8h45m-45 8h45m-45 8h45" stroke="#a7bca6" stroke-width=".85" fill="none"/></g><path d="M178 80V38h34v42" fill="none" stroke="#285340" stroke-linejoin="round" stroke-linecap="round" stroke-width="3.5"/>
<g class="season-motion season-run"><ellipse cx="48" cy="81" rx="23" ry="3" fill="#b7cab0"/><g class="season-motion season-turn"><path d="M40 69l-5 10" stroke="#9e2a35" stroke-width="8" stroke-linecap="round"/><ellipse cx="34" cy="80" rx="7" ry="4" fill="#202925"/><g class="season-motion season-leg"><path d="M56 70l6 10" stroke="#9e2a35" stroke-width="8" stroke-linecap="round"/><ellipse cx="64" cy="81" rx="8" ry="4" fill="#202925"/></g>
<g class="season-motion season-regular-arms"><g class="season-motion season-left"><path d="M32 55l-12 9" stroke="#bc363d" stroke-width="8" stroke-linecap="round"/><circle cx="18" cy="65" r="5" fill="#f4bf9b"/></g><g class="season-motion season-right"><path d="M64 55l12 9" stroke="#bc363d" stroke-width="8" stroke-linecap="round"/><circle cx="78" cy="65" r="5" fill="#f4bf9b"/></g></g><g class="season-motion season-messi"><path d="M32 55l-10-6-6-16m48 22 10-6 6-16" fill="none" stroke="#bc363d" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 31l2 5m64-5-2 5" stroke="#fffdf7" stroke-width="7" stroke-linecap="round"/><circle cx="14" cy="29" r="4" fill="#f4bf9b"/><circle cx="82" cy="29" r="4" fill="#f4bf9b"/><path d="M14 29v-9m68 9v-9" fill="none" stroke="#f4bf9b" stroke-width="3.5" stroke-linecap="round"/></g>
<rect x="29" y="49" width="38" height="29" rx="12" fill="#bc363d"/><path d="M31 67h34v6H31z" fill="#202925"/><rect x="45" y="66" width="9" height="8" rx="2" fill="none" stroke="#dba756" stroke-width="2"/><ellipse cx="47" cy="39" rx="17" ry="16" fill="#f4bf9b"/><ellipse cx="47" cy="49" rx="15" ry="11" fill="#fffdf7"/><path d="M28 31l8-15 14-7 18 6-6 16z" fill="#bc363d"/><rect x="27" y="27" width="37" height="7" rx="3.5" fill="#fffdf7"/><circle cx="68" cy="15" r="5" fill="#fffdf7"/><circle cx="39" cy="38" r="1.6" fill="#202925"/><circle cx="54" cy="38" r="1.6" fill="#202925"/><ellipse cx="47" cy="43" rx="3.8" ry="2.5" fill="#e99b80"/><path d="M43 49q4 4 8 0" fill="none" stroke="#202925" stroke-linecap="round" stroke-width="1.4"/>
</g></g>
<g class="season-motion season-ball"><g class="season-motion season-fire"><path d="M103 69q-10-7-24-6l5 5-13 2 11 4-5 4q16 1 26-5z" fill="#e65c39"/><path d="M103 70q-9-4-18-2l5 3-9 3q13 2 22-1z" fill="#ffbc56"/></g><circle cx="103" cy="72" r="7" fill="#fffdf7" stroke="#202925" stroke-width="1.1"/><path d="M103 69l3 2-1 4h-4l-1-4zM103 69v-3m3 5 3-1m-4 5 2 2m-6-2-2 2m1-6-3-1" fill="#202925" stroke="#202925" stroke-width=".7"/></g>
<g class="season-motion season-siu-first"><g class="season-motion season-siu-label"><text x="146" y="35" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="23" letter-spacing=".5" fill="#a92e36" stroke="#fff6e8" stroke-width="2.8" paint-order="stroke">SIU!</text></g></g></svg><button type="button" aria-label="暫停聖誕動畫" title="暫停聖誕動畫">Ⅱ</button></div></div>`,t.hidden=!0,document.body.append(t);const n=t.querySelector("button");n.addEventListener("click",()=>{const e=t.toggleAttribute("data-paused"),r=e?"播放聖誕動畫":"暫停聖誕動畫";n.textContent=e?"▶":"Ⅱ",n.setAttribute("aria-label",r),n.title=r});let d,c;function s(){if(Date.now()>=i){m.disconnect(),window.removeEventListener("popstate",s),window.removeEventListener("hashchange",s),window.removeEventListener("pageshow",s),clearTimeout(c),delete document.documentElement.dataset.dlChristmas,t.remove(),a.remove();return}const e=location.hash.startsWith("#/")?location.hash.slice(1).split("?")[0]:"",r=location.pathname.replace(/\/$/,""),o=(e?e==="/":["","/d-league","/d-league/preview/season-2026-27"].includes(r))?"home":"other";o!==d&&(d=o,document.documentElement.dataset.dlChristmas=o,t.hidden=o!=="home")}const m=new MutationObserver(s);m.observe(l,{childList:!0,subtree:!0}),window.addEventListener("popstate",s),window.addEventListener("hashchange",s),window.addEventListener("pageshow",s),c=setTimeout(s,i-Date.now()),s()})();
