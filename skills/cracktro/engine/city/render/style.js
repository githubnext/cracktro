// Viewer styles and colour helpers: the HUD stylesheet and the Primer semantic palettes the theme falls back to.
"use strict";

const { clamp } = require("../util.js");

const CSS = `
.ccity{--_cc-bg:var(--city-bg,var(--ui-bg,#0d1117));--_cc-fg:var(--city-fg,var(--ui-hi,#f0f6fc));--_cc-muted:var(--ui-fg,#9198a1);--_cc-line:var(--city-line,var(--ui-line,#3d444d));--_cc-accent:var(--city-accent,var(--ui-accent,#3fb950));--_cc-panel:color-mix(in srgb,var(--_cc-bg) 82%,transparent);position:relative;display:flex;flex-direction:column;width:100%;height:100%;min-height:220px;background:var(--_cc-bg);color:var(--_cc-fg);font:13px var(--sans,system-ui,sans-serif);overflow:hidden;box-sizing:border-box}
.ccity *{box-sizing:border-box}.ccity button{font:600 12px var(--sans,system-ui,sans-serif);color:inherit;background:var(--_cc-panel);border:1px solid var(--_cc-line);border-radius:10px;padding:5px 10px;min-height:32px;min-width:32px;cursor:pointer;transition:background .16s,box-shadow .16s}
.ccity button:hover{background:color-mix(in srgb,var(--_cc-accent) 14%,var(--_cc-bg));box-shadow:0 2px 10px color-mix(in srgb,var(--_cc-accent) 18%,transparent)}.ccity button[aria-pressed=true]{border-color:var(--_cc-accent)}
.ccity :focus-visible{outline:2px solid var(--_cc-accent);outline-offset:-2px}
.ccity-map{position:relative;flex:1;min-height:0;overflow:hidden}.ccity-map canvas{position:absolute;inset:0;display:block;width:100%;height:100%}.ccity-gl{touch-action:none;cursor:grab}.ccity-gl.ccity-drag{cursor:grabbing}.ccity-labels{pointer-events:none}
.ccity-hud{position:absolute;top:10px;left:10px;right:10px;display:flex;gap:8px;align-items:flex-start;justify-content:space-between;pointer-events:none}.ccity-hud>*{pointer-events:auto}
.ccity-head{display:flex;flex-direction:column;gap:6px;min-width:0;max-width:70%}
.ccity-title{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:7px 12px;border:1px solid var(--_cc-line);border-radius:12px;background:var(--_cc-panel);backdrop-filter:blur(10px);font-weight:700;font-size:15px;max-width:100%}
.ccity-title span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ccity-chip,.ccity-pill{display:inline-flex;align-items:center;gap:6px;font:600 11px var(--mono,ui-monospace,monospace);letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}
.ccity-pill{padding:2px 8px;border-radius:999px;border:1px solid currentColor}
.ccity-stats{display:flex;flex-wrap:wrap;gap:5px}.ccity-chip{padding:5px 9px;border:1px solid var(--_cc-line);border-radius:999px;background:var(--_cc-panel);backdrop-filter:blur(10px);color:var(--_cc-muted)}.ccity-chip b{color:var(--_cc-fg);font-size:12px}
.ccity-dot{display:inline-block;width:8px;height:8px;border-radius:2px;flex:none}.ccity-oct{display:inline-block;flex:none;vertical-align:-2px;margin-right:4px}.ccity-icons{display:inline-flex;gap:1px;flex:none}.ccity-icons .ccity-oct{margin:0}.ccity-face{width:15px;height:15px;border-radius:50%;border:1.5px solid;object-fit:cover;flex:none;vertical-align:-3px;box-sizing:border-box}.ccity-chip .ccity-icons{margin-right:4px;vertical-align:-3px}
.ccity a.ccity-gh{display:inline-flex;align-items:center;font:600 12px var(--mono,ui-monospace,monospace);color:var(--_cc-accent);background:var(--_cc-panel);border:1px solid var(--_cc-line);border-radius:10px;padding:5px 10px;min-height:32px;box-sizing:border-box;text-decoration:none;max-width:22ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ccity a.ccity-gh:hover,.ccity a.ccity-gh:focus-visible{text-decoration:underline}.ccity a.ccity-gh[hidden]{display:none}
.ccity-bar{display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-end;max-width:45%}
.ccity-foot{position:absolute;left:10px;right:10px;bottom:10px;display:flex;gap:8px;align-items:flex-end;justify-content:space-between;pointer-events:none}.ccity-foot>*{pointer-events:auto}
.ccity-legend{max-width:min(380px,60%);padding:6px 10px;border:1px solid var(--_cc-line);border-radius:12px;background:var(--_cc-panel);backdrop-filter:blur(10px);font-size:12px}
.ccity-legend summary{cursor:pointer;font:600 11px var(--mono,ui-monospace,monospace);letter-spacing:.08em;text-transform:uppercase;color:var(--_cc-muted)}
.ccity-legend ul{margin:6px 0 2px;padding:0;list-style:none;display:grid;gap:4px}.ccity-legend li{display:flex;gap:7px;align-items:center}.ccity-legend li .ccity-dot{transform:translateY(1px)}
.ccity-ticker{flex:1;min-width:0;max-width:520px;margin-left:auto;padding:7px 12px;border:1px solid var(--_cc-line);border-radius:12px;background:var(--_cc-panel);backdrop-filter:blur(10px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px}
.ccity-ticker[hidden]{display:none}.ccity-ticker b{font:600 11px var(--mono,ui-monospace,monospace);letter-spacing:.08em;text-transform:uppercase;color:var(--_cc-accent);margin-right:8px}
.ccity-info{padding:8px 12px;min-height:34px;flex-shrink:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-top:1px solid var(--_cc-line);font-size:12px;color:var(--_cc-muted)}
.ccity-tip{position:absolute;z-index:4;pointer-events:none;width:270px;max-width:calc(100% - 20px);padding:12px 14px;border:1px solid var(--_cc-line);border-radius:14px;background:var(--_cc-panel);backdrop-filter:blur(16px);box-shadow:0 10px 40px #0004;font-size:12px;line-height:1.45;overflow-wrap:anywhere}
.ccity-tip[hidden]{display:none}.ccity-tip strong{display:block;font-size:14px}.ccity-tip p{margin:2px 0 8px;font:600 10px var(--mono,ui-monospace,monospace);letter-spacing:.08em;text-transform:uppercase;color:var(--_cc-muted)}
.ccity-tip dl{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:0}.ccity-tip dt{color:var(--_cc-muted)}.ccity-tip dd{margin:0;text-align:right;font-weight:600}
.ccity-sr{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.ccity-sr:focus-within,.ccity-nogl .ccity-sr{z-index:5;inset:auto 10px 10px;width:calc(100% - 20px);height:auto;max-height:55%;overflow:auto;clip-path:none;white-space:normal;padding:6px;background:var(--_cc-bg);border:1px solid var(--_cc-line);border-radius:12px}
.ccity-sr button{display:block;width:100%;text-align:left;margin:2px 0}.ccity-sr h3{margin:4px 6px;font:600 11px var(--mono,ui-monospace,monospace);letter-spacing:.08em;text-transform:uppercase;color:var(--_cc-muted)}
.ccity-nogl-msg{position:absolute;inset:40% 10px auto;text-align:center;color:var(--_cc-muted)}
.ccity button.ccity-full{font-size:17px;line-height:1;padding:0 6px}
.ccity-screen{position:fixed;inset:0;display:grid}.ccity-screen .ccity-head,.ccity-screen .ccity-foot,.ccity-screen .ccity-full{display:none}.ccity-screen .ccity-hud{justify-content:flex-end}
.ccity-screen .ccity-info{position:absolute;width:1px;height:1px;min-height:0;padding:0;overflow:hidden;clip-path:inset(50%);border:0}
.ccity-fs{position:fixed;inset:0;z-index:2147483000;background:var(--city-bg,var(--ui-bg,#0d1117))}
@media(max-width:640px){.ccity-head{max-width:100%}.ccity-bar{max-width:100%}.ccity-hud{flex-direction:column}.ccity-legend{display:none}}
@media(prefers-reduced-motion:reduce){.ccity *{transition:none!important}}
`;

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hex = c => `#${c.slice(0, 3).map(v => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, "0")).join("")}`;

// Primer semantic colours: open (green), done (purple: merged, completed), closed/failing (red), attention (amber).
const DARK = { ok: "#3fb950", open: "#3fb950", done: "#ab7df8", run: "#d29922", fail: "#f85149", warn: "#db6d28", info: "#4493f8", agent: "#8957e5", idle: "#9198a1" };
const LIGHT = { ok: "#1a7f37", open: "#1a7f37", done: "#8250df", run: "#9a6700", fail: "#d1242f", warn: "#bc4c00", info: "#0969da", agent: "#8957e5", idle: "#59636e" };

module.exports = { CSS, DARK, LIGHT, mix, hex };
