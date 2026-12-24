// The styles of the graphs, on top of the family's. In the script, because the pages of the documentation have no other place for them.
const DARK =
  "--lg-ours:#2b8a63;--lg-rapid:#c98500;--lg-other:#85877f;--lg-slower:#e08a72;--lg-more:#2b8a63;--lg-less:#c87e6a";
export const STYLE = `
.lg{--lg-ours:#12704a;--lg-rapid:#c4760a;--lg-other:#8b8e85;--lg-slower:#b5452c;--lg-more:#12704a;--lg-less:#b5452c;position:relative;margin:1.5rem 0;padding:1rem 1.1rem;border:1px solid var(--rule);border-radius:var(--radius,16px);background:var(--surface);color:var(--ink);font-size:1rem;line-height:1.45;max-width:none}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .lg{${DARK}}}
:root[data-theme="dark"] .lg{${DARK}}
.lg :is(figcaption,.lg-finding,.lg-about,.lg-label,b,button){word-break:auto-phrase}
.lg :is(figcaption,.lg-finding,b,button){text-wrap:balance}
.lg figcaption{font-size:1.2rem;font-weight:700;color:var(--ink);text-align:start;margin:0;line-height:1.3}
.lg p{margin:.25rem 0;max-width:none}
.lg .lg-finding{font-weight:600}
.lg-about,.lg-notes,.lg small,.lg-axis,.lg-label{color:var(--muted)}
.lg-notes{margin-top:.75rem;font-size:.9rem}
.lg-controls{display:flex;flex-direction:column;align-items:flex-start;gap:.6rem;margin:.9rem 0 .6rem}
.lg-controls>div{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem .8rem;max-width:100%}
.lg-controls .lg-choices{gap:2px}
.lg-pick{display:inline-flex;flex-wrap:wrap;align-items:center;gap:.5rem;color:var(--muted)}
.lg-pick select{max-width:min(20rem,100%)}
.lg-legend{display:flex;flex-wrap:wrap;gap:.2rem 1.1rem;font-size:.95rem}
.lg-legend span{display:inline-flex;align-items:center;gap:.45rem}
.lg-sign{display:inline-block;flex:none;width:12px;height:12px;border-radius:50%;box-sizing:border-box;background:var(--lg-colour)}
.lg [data-sign="ours"]{--lg-colour:var(--lg-ours)}
.lg :is([data-sign="rapidfuzz"],[data-sign="one-at-a-time"],[data-sign="all-cores"]){--lg-colour:var(--lg-rapid)}
.lg [data-sign="other"]{--lg-colour:var(--lg-other)}
.lg [data-sign="square"]{--lg-colour:var(--lg-other)}
.lg [data-sign="slower"]{--lg-colour:var(--lg-slower)}
.lg-sign[data-sign="ours"]{width:16px;height:16px}
.lg-sign[data-sign="one-at-a-time"],.lg-sign[data-hollow]{background:var(--surface);border:2.5px solid var(--lg-colour)}
.lg-sign[data-sign="all-cores"]{border-radius:1px;transform:rotate(45deg)}
.lg-sign[data-sign="square"]{border-radius:1px}
.lg-track{position:relative;height:26px;min-width:0}
.lg-track::before{content:"";position:absolute;inset:50% 0 auto;border-top:1px solid var(--rule)}
.lg-track>.lg-sign{position:absolute;left:calc(var(--at)*100%);top:50%;translate:-50% -50%;box-shadow:0 0 0 1.5px var(--surface)}
.lg-track>.lg-sign[data-sign="other"]{opacity:.75}
.lg-lanes::before{display:none}
.lg-link{position:absolute;left:calc(var(--at)*100%);width:calc(var(--long)*100%);translate:0 -50%;border-top:2px solid var(--lg-colour)}
.lg-tick{position:absolute;left:calc(var(--at)*100%);inset-block:3px;border-left:1px solid var(--rule)}
.lg-across{inset-block:0;border-left:1.5px dashed var(--muted)}
.lg-line-words{display:block;width:calc(var(--at)*100%);min-width:max-content;text-align:end;font-size:.85rem}
.lg-bar{position:absolute;left:0;inset-block:4px;width:max(2px,calc(var(--at)*100%));background:var(--lg-colour);border-radius:0 4px 4px 0}
.lg-axis{position:relative;height:1.4rem;font-size:.85rem;font-variant-numeric:tabular-nums}
.lg-axis span{position:absolute;left:0;white-space:nowrap}
.lg-axis i{font-style:normal}
.lg-columns{display:grid;grid-template-columns:minmax(9rem,15rem) minmax(0,1fr) auto minmax(0,8.4rem);gap:0 .7rem}
.lg-columns[data-plain]{grid-template-columns:minmax(9rem,15rem) minmax(0,1fr) auto}
.lg-columns[data-plain] .lg-beside{display:none}
.lg-columns>*,.lg-bars>li{grid-column:1/-1}
.lg .lg-bars{display:grid;grid-template-columns:subgrid;list-style:none;margin:.4rem 0;padding:0}
.lg-bars>li{display:grid;grid-template-columns:subgrid;align-items:center;margin:0;padding:.18rem .3rem;border-radius:6px}
.lg-bars>li>div:first-child{min-width:0;line-height:1.25}
.lg-bars>li b{font-weight:500}
.lg-bars>li[data-sign="ours"] b{font-weight:700}
.lg-bars small{display:block;font-size:.8rem}
.lg-bars>li:not(.lg-head):hover,.lg-strip:hover{background:color-mix(in srgb,var(--ink) 5%,transparent)}
.lg-bars>li[data-lit],.lg tr[data-lit]>*{background:color-mix(in srgb,var(--gold,#e0b43b) 28%,transparent)}
.lg-value{font-variant-numeric:tabular-nums;text-align:end;white-space:nowrap}
.lg-beside{text-align:end;white-space:nowrap;font-weight:600;font-variant-numeric:tabular-nums}
.lg-said{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.lg [data-slower]{color:var(--lg-slower)}
.lg-head .lg-beside{font-weight:400;color:var(--muted);white-space:normal;font-size:.85rem;line-height:1.2}
.lg-bar.lg-whole{background:color-mix(in srgb,var(--ink) 9%,transparent);inset-block:3px}
.lg-rows .lg-track:has(.lg-whole)::before{display:none}
.lg-rows[data-series="2"] .lg-bar:nth-last-child(2){inset-block:3px 14px}
.lg-rows[data-series="2"] .lg-bar:last-child{inset-block:14px 3px}
.lg-group{margin-top:.8rem}
.lg-strips>.lg-head{align-items:end}
.lg-strips>*{display:grid;grid-template-columns:minmax(0,15rem) minmax(0,1fr) 8.4rem;gap:0 .9rem;align-items:center;padding:.15rem .3rem;border-radius:6px}
.lg-strip button{all:unset;box-sizing:border-box;cursor:pointer;font-weight:600;line-height:1.25;padding:.2rem 0;text-decoration:underline;text-decoration-color:color-mix(in srgb,currentColor 35%,transparent);text-underline-offset:3px}
.lg-strip button:hover{text-decoration-color:currentColor}
.lg-strip button:focus-visible{outline:2px solid var(--on);outline-offset:2px;border-radius:4px}
.lg-strip small{grid-column:2/-1;font-size:.85rem;margin-top:-.1rem}
.lg-strip small span{white-space:nowrap}
.lg-strips .lg-sign[data-lit]{opacity:1!important;outline:3px solid var(--gold,#e0b43b);z-index:1}
.lg-picture{min-height:200px}
.lg-picture svg{display:block;touch-action:pan-y;overflow:visible}
.lg-picture text{fill:var(--muted);font-size:13px;font-family:inherit;font-variant-numeric:tabular-nums}
.lg-picture .lg-name{fill:var(--ink);stroke:var(--surface);stroke-width:4px;paint-order:stroke}
.lg-picture .lg-name[data-sign="ours"]{font-weight:700}
.lg-reader:focus-visible{outline:2px solid var(--on);outline-offset:4px;border-radius:4px}
.lg-ring{fill:none;stroke:var(--ink);stroke-width:2}
.lg-band{fill:color-mix(in srgb,var(--ink) 8%,transparent)}
.lg-dots{fill:none;stroke:var(--lg-other);stroke-linecap:round;opacity:.6}
.lg-every{stroke:var(--lg-ours);opacity:1}
.lg-looked{fill:var(--surface);stroke:var(--lg-ours)}
.lg-compared{fill:var(--lg-ours)}
.lg-edge{stroke:var(--muted);stroke-width:1.5}
.lg-faster{fill:var(--lg-ours)}
.lg-same{fill:var(--lg-other)}
.lg-slower{fill:var(--surface);stroke:var(--lg-slower);stroke-width:1.4}
.lg-picture .lg-to-slower{fill:var(--lg-slower);font-weight:700}
.lg-picture .lg-to-faster{fill:var(--lg-ours);font-weight:700}
.lg-rule{stroke:var(--rule);stroke-width:1;fill:none}
.lg-front{stroke:var(--muted);stroke-width:1.5;stroke-dasharray:6 4}
.lg-cross{stroke:var(--muted);stroke-width:1;stroke-dasharray:2 3}
.lg-line polyline{fill:none;stroke:var(--lg-colour);stroke-width:2;stroke-linejoin:round}
.lg-line :is(circle,path),.lg-spot{fill:var(--lg-colour);stroke:var(--surface);stroke-width:1.5}
.lg-line .lg-hollow{fill:var(--surface);stroke:var(--lg-colour);stroke-width:2.5}
.lg-line[data-sign="other"]{opacity:.55}
.lg-line[data-sign="ours"] polyline{stroke-width:3}
.lg-line[data-sign="one-at-a-time"] polyline{stroke-dasharray:2 5}
.lg-line[data-sign="all-cores"] polyline{stroke-dasharray:9 5}
.lg-line[data-lit]{opacity:1}
.lg-line[data-lit] polyline{stroke-width:4}
.lg-table{overflow-x:auto;max-height:min(85vh,48rem);overflow-y:auto;border:1px solid var(--rule);border-radius:10px;margin:.5rem 0}
.lg-table table{border-collapse:separate;border-spacing:0;margin:0;width:max-content;min-width:100%;font-size:.92rem;font-variant-numeric:tabular-nums;display:table}
.lg-table :is(th,td){padding:6px .55rem;border:0;line-height:22px;border-bottom:1px solid var(--rule);text-align:end;white-space:nowrap;background:var(--surface)}
.lg-table th{font-size:inherit;letter-spacing:0;text-transform:none;color:var(--ink)}
.lg-table thead th{position:sticky;top:0;z-index:2;vertical-align:bottom;white-space:normal;max-width:8rem}
.lg-table tbody th,.lg-table thead th:first-child{position:sticky;left:0;text-align:start;font-weight:500;z-index:1}
.lg-table thead th:first-child{z-index:3}
.lg-table:not(:has(.lg-grid)) :is(th,td):nth-child(2){text-align:start}
.lg-table tbody th{white-space:normal;max-width:17rem;word-break:auto-phrase}
.lg-table [data-ours] :is(th,td){font-weight:700}
.lg-table th button{all:unset;cursor:pointer;font-weight:700;line-height:1.25}
.lg-table th button:hover{text-decoration:underline}
.lg-table th button:focus-visible{outline:2px solid var(--on);outline-offset:2px}
.lg-table th[aria-sort] button::after{content:"\\00a0↑";color:var(--accent)}
.lg-table th[aria-sort="descending"] button::after{content:"\\00a0↓"}
.lg-grid :is(td,thead th){text-align:center!important;padding:4px .45rem}
.lg-grid thead th:first-child{text-align:start!important}
.lg-upright{display:inline-block;writing-mode:vertical-rl;rotate:180deg;vertical-align:bottom;white-space:nowrap}
.lg-grid td[data-side="more"]{background:color-mix(in srgb,var(--lg-more) var(--shade),var(--surface))}
.lg-grid td[data-side="less"]{background:linear-gradient(to top right,transparent 50%,var(--lg-less) 50%) top right/7px 7px no-repeat color-mix(in srgb,var(--lg-less) var(--shade),var(--surface))}
.lg-grid td[data-few]{color:var(--muted)}
.lg-grid td[data-sign]{color:var(--lg-colour);font-weight:700}
.lg-save{margin-top:.3rem;text-decoration:none}
.lg-tip{position:absolute;z-index:5;pointer-events:none;display:grid;max-width:18rem;padding:.45rem .65rem;border-radius:8px;background:var(--ink);color:var(--surface);font-size:.88rem;line-height:1.35;box-shadow:0 4px 14px rgb(0 0 0/.25)}
.lg-tip[hidden]{display:none}
@media (max-width:640px){
.lg{padding:.85rem .8rem}
.lg-columns,.lg-columns[data-plain]{grid-template-columns:minmax(0,1fr) auto;gap:0 .6rem}
.lg-bars>li{padding-block:.35rem}
.lg-bars>li>div:first-child{grid-area:1/1}
.lg-bars .lg-beside{grid-area:1/2;align-self:start}
.lg-bars .lg-track{grid-area:2/1}
.lg-bars .lg-value{grid-area:2/2}
.lg-bars small{display:inline}
.lg-bars>.lg-head>div:nth-child(2){grid-area:2/1}
.lg-strips>*{grid-template-columns:minmax(0,1fr) auto;padding-block:.4rem}
.lg-strip button{grid-area:1/1}
.lg-strip .lg-beside{grid-area:1/2}
.lg-strips .lg-head .lg-beside{grid-column:2}
.lg-strips .lg-track,.lg-top{grid-column:1/-1}
.lg-strip small{grid-column:1/-1}
.lg-table tbody th{min-width:8rem;max-width:11rem}
}
@media (forced-colors:active){.lg-sign,.lg-bar{forced-color-adjust:none}}
`;
