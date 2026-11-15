'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fgOn = (c) => ((parseInt(c.slice(1, 3), 16) * 299 + parseInt(c.slice(3, 5), 16) * 587 + parseInt(c.slice(5, 7), 16) * 114) / 1000 > 149 ? '#000' : '#fff');

function offlineMarkup(profile) {
  const o = profile.offline;
  const vars = (bg, a) => `--bg:${bg};--fg:${fgOn(bg)};--ac:${a};--on:${fgOn(a)}`;
  return `<style>
.w{${vars(o.background, profile.themeColor.slice(0, 7))};position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;box-sizing:border-box;padding:max(24px,env(safe-area-inset-top)) 32px max(24px,env(safe-area-inset-bottom));text-align:center;color:var(--fg);background:radial-gradient(120% 70% at 50% 0,color-mix(in srgb,var(--ac) 18%,var(--bg)),var(--bg) 70%);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased;touch-action:none}
.w.d{${vars(o.backgroundDark, (profile.themeColorDark || profile.themeColor).slice(0, 7))}}
.l{position:relative;width:96px;height:96px;margin-bottom:14px}
.l:before,.l:after{content:"";position:absolute;inset:0;border:2px solid var(--ac);border-radius:28px;opacity:0;animation:twa-p 2.6s ease-out infinite}
.l:after{animation-delay:1.3s}
.l img{position:relative;display:block;width:100%;height:100%;border-radius:24px;object-fit:cover;background:var(--bg);box-shadow:0 14px 34px color-mix(in srgb,var(--ac) 32%,transparent)}
.b{position:absolute;right:-10px;bottom:-10px;width:38px;height:38px;border:3px solid var(--bg);border-radius:50%;background:var(--ac);color:var(--on);display:flex;align-items:center;justify-content:center}
.b svg{width:18px;height:18px}
.t{margin:0;font-size:26px;font-weight:700;letter-spacing:-.02em}
.m{margin:0;max-width:300px;opacity:.7}
.r{margin-top:14px;min-width:168px;padding:14px 28px;border:0;border-radius:999px;background:var(--ac);color:var(--on);font:inherit;font-weight:600;box-shadow:0 8px 20px color-mix(in srgb,var(--ac) 35%,transparent);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .15s}
.r:active{transform:scale(.96)}
.r:disabled{opacity:.6}
.s{display:flex;align-items:center;gap:8px;margin-top:6px;font-size:13px;opacity:.6}
.s i{width:8px;height:8px;border-radius:50%;background:var(--ac);animation:twa-b 1.2s ease-in-out infinite}
.x .r{animation:twa-s .4s}
@keyframes twa-p{0%{transform:scale(1);opacity:.5}100%{transform:scale(1.55);opacity:0}}
@keyframes twa-b{50%{opacity:.25;transform:scale(.7)}}
@keyframes twa-s{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
@media(prefers-reduced-motion:reduce){.l:before,.l:after,.s i{animation:none}}
</style><div class="w"><div class="l"><img src="${esc(profile.iconUrl)}" alt=""><span class="b"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h.01"/><path d="M8.5 16.43a5 5 0 0 1 7 0"/><path d="M5 12.86a10 10 0 0 1 5.17-2.69"/><path d="M19 12.86a10 10 0 0 0-2.01-1.52"/><path d="M2 8.82a15 15 0 0 1 4.18-2.64"/><path d="M22 8.82a15 15 0 0 0-11.29-3.76"/><path d="m2 2 20 20"/></svg></span></div><h1 class="t">${esc(o.title)}</h1><p class="m">${esc(o.message)}</p><button class="r" type="button">${esc(o.button)}</button><div class="s"><i></i>${esc(o.status)}</div></div>`;
}

function offlineAssets(profile) {
  const markup = offlineMarkup(profile);
  const config = { page: '/twa-offline.html', logo: profile.iconUrl, cache: 'twa-offline-' + crypto.createHash('sha1').update(markup).digest('hex').slice(0, 8) };
  return {
    markup,
    files: {
      'twa-offline.html': `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="${profile.viewport}"><meta name="theme-color" content="${profile.themeColor}"><title>${esc(profile.offline.title)}</title></head><body style="margin:0">${markup}<script>var w=document.querySelector('.w');matchMedia('(prefers-color-scheme:dark)').matches&&w.classList.add('d');w.querySelector('button').onclick=function(){location.reload()};addEventListener('online',function(){location.reload()})</script></body></html>\n`,
      'twa-sw.js': `self.__TWA_OFFLINE__=${JSON.stringify(config)};\n` + fs.readFileSync(path.join(__dirname, 'twa-sw.js'), 'utf8'),
    },
  };
}

module.exports = { offlineAssets };
