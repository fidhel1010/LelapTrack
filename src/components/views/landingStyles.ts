/*
 * Styles for the "Satu Malam" front page. Kept here as one scoped stylesheet (every rule sits
 * under .ln) because the page leans on keyframes and CSS variables that the scroll handler
 * updates every frame.
 */
export const LANDING_CSS = `
.ln{--sky-top:#241a52;--sky-mid:#4a2b6e;--sky-bottom:#e07a5f;--stars:0;--moon-x:44%;--moon-y:17%;--moon-o:1;--sun-y:112%;--sun-o:0;--p:0;
  position:relative;min-height:100vh;display:flex;flex-direction:column;color:#F2F4FB;background:#050816;overflow-x:clip;font-family:var(--font-sans)}
.ln :focus-visible{outline:3px solid #5EEAD4;outline-offset:3px;border-radius:12px}
.ln-sky{position:fixed;inset:0;z-index:0;pointer-events:none;background:linear-gradient(180deg,var(--sky-top) 0%,var(--sky-mid) 55%,var(--sky-bottom) 100%)}
.ln-stars{position:absolute;inset:0;opacity:var(--stars)}
.ln-stars i{position:absolute;width:2px;height:2px;border-radius:50%;background:#fff;animation:ln-tw 3.2s ease-in-out infinite}
.ln-stars i.big{width:3px;height:3px}
@keyframes ln-tw{50%{opacity:.25}}
.ln-moon{position:absolute;width:clamp(56px,7.5vw,104px);left:var(--moon-x);top:var(--moon-y);opacity:var(--moon-o);transform:translate(-50%,-50%);
  filter:drop-shadow(0 0 26px rgba(253,230,138,.45))}
.ln-moon svg{display:block;width:100%;height:auto;overflow:visible}
@media (max-width:640px){.ln-moon{width:46px;margin-top:26px}}
.ln-sun{position:absolute;left:90%;width:clamp(90px,12vw,170px);aspect-ratio:1;border-radius:50%;top:var(--sun-y);opacity:var(--sun-o);transform:translate(-50%,-50%);
  background:radial-gradient(circle,#FFE6A8,#FDBA74 60%,#FB923C);box-shadow:0 0 120px 40px rgba(253,186,116,.35)}
.ln-town{position:absolute;left:0;right:0;bottom:0;width:100%;height:auto;display:block;transition:opacity .8s}
.ln.day .ln-town{opacity:0}
.ln-town .win{fill:#FCD34D;transition:opacity .6s}
.ln-town .win.off{opacity:0}

.ln-head{position:fixed;top:0;left:0;right:0;z-index:20;display:flex;align-items:center;justify-content:space-between;gap:12px;
  padding:14px clamp(16px,4vw,48px);background:linear-gradient(180deg,rgba(5,8,22,.6),transparent)}
.ln-head-actions{display:flex;align-items:center;gap:8px}
.ln-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 20px;border-radius:999px;border:0;cursor:pointer;white-space:nowrap;
  font:700 12px var(--font-sans);letter-spacing:.08em;text-transform:uppercase;transition:transform .2s,background-color .2s}
.ln-btn:hover{transform:translateY(-1px)}
.ln-btn-light{background:#fff;color:#1E1B4B}
.ln-btn-ghost{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.24);color:#fff;backdrop-filter:blur(6px)}
.ln-btn-dark{background:#1E1B4B;color:#fff}
.ln-btn-soft{background:rgba(255,255,255,.6);color:#1E1B4B}
.ln-lang{min-height:40px;padding:0 12px;border-radius:12px;border:1px solid rgba(255,255,255,.24);background:rgba(255,255,255,.06);color:#fff;font:700 12px var(--font-sans);cursor:pointer}
.ln.day .ln-head{background:none}
.ln.day .ln-btn-ghost,.ln.day .ln-lang{color:#1E1B4B;border-color:rgba(30,27,75,.35)}
.ln.day .ln-brand .text-white{color:#1E1B4B}

.ln-rail{position:fixed;right:clamp(12px,2.4vw,32px);top:50%;transform:translateY(-50%);z-index:15;display:flex;flex-direction:column;gap:6px;
  padding:10px 8px;border-radius:999px;background:rgba(5,8,22,.35);backdrop-filter:blur(8px)}
.ln-rail::before,.ln-rail::after{content:"";position:absolute;left:50%;top:22px;width:2px;transform:translateX(-50%)}
.ln-rail::before{bottom:22px;background:rgba(255,255,255,.14)}
.ln-rail::after{height:calc((100% - 44px) * var(--p));background:linear-gradient(#5EEAD4,#FDBA74)}
.ln-rail button{position:relative;z-index:1;display:grid;place-items:center;width:44px;height:44px;border:0;border-radius:50%;background:none;cursor:pointer;color:#B9C0D6}
.ln-rail button i{width:10px;height:10px;border-radius:50%;background:#1E2547;border:2px solid rgba(255,255,255,.35);transition:.3s}
.ln-rail button span{position:absolute;right:52px;white-space:nowrap;padding:4px 10px;border-radius:999px;background:rgba(5,8,22,.75);font:600 12px var(--font-sans);opacity:0;transform:translateX(6px);transition:.25s;pointer-events:none}
.ln-rail button:hover span,.ln-rail button:focus-visible span,.ln-rail button[aria-current] span{opacity:1;transform:none}
.ln-rail button[aria-current] i{background:#5EEAD4;border-color:#5EEAD4;box-shadow:0 0 0 5px rgba(94,234,212,.2)}

.ln-main{position:relative;z-index:5;flex:1}
.ln-ch{position:relative;min-height:100vh;padding:clamp(100px,14vh,150px) clamp(20px,7vw,110px) clamp(60px,10vh,100px)}
.ln-hour{display:inline-flex;align-items:center;gap:10px;font:700 12px var(--font-sans);letter-spacing:.22em;text-transform:uppercase;color:#5EEAD4}
.ln-hour::before{content:"";width:28px;height:2px;background:currentColor;border-radius:2px}
.ln h1,.ln h2{font-family:var(--font-display);font-weight:800;letter-spacing:-.025em;margin:16px 0 18px;line-height:1.04}
.ln h1{font-size:clamp(42px,7vw,100px)}
.ln h2{font-size:clamp(32px,5vw,66px)}
.ln-grad{background:linear-gradient(90deg,#5EEAD4,#A5B4FC 60%,#F0ABFC);-webkit-background-clip:text;background-clip:text;color:transparent}
.ln-lead{font-size:clamp(16px,1.5vw,20px);line-height:1.6;color:#C3C9DD;max-width:34em;margin:0}
.ln-small{font-size:13px;color:#B9C0D6;line-height:1.5}
.ln-small b{color:#fff}
.ln-split{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:clamp(28px,5vw,80px);align-items:center}

.ln-wake{justify-self:center;width:min(100%,440px);text-align:center}
.ln-dial{position:relative;width:min(78vw,320px);aspect-ratio:1;margin:0 auto}
.ln-dial svg{width:100%;height:100%;overflow:visible}
.ln-dial-time{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
.ln-dial-time small{font:700 11px var(--font-sans);letter-spacing:.2em;text-transform:uppercase;color:#B9C0D6}
.ln-dial-time output{font:800 clamp(50px,8vw,72px) var(--font-display);letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.ln-steps{display:flex;justify-content:center;gap:10px;margin-top:6px}
.ln-round{width:52px;height:52px;border-radius:50%;border:1px solid rgba(255,255,255,.26);background:rgba(255,255,255,.08);color:#fff;cursor:pointer;display:grid;place-items:center;backdrop-filter:blur(6px)}
.ln-round:hover{background:rgba(255,255,255,.16)}
.ln-cap{margin:22px 0 10px;font:700 12px var(--font-sans);letter-spacing:.18em;text-transform:uppercase;color:#B9C0D6}
.ln-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;list-style:none;margin:0;padding:0}
.ln-chip{display:flex;flex-direction:column;align-items:center;min-width:100px;padding:12px;border-radius:22px;border:1px solid rgba(255,255,255,.16);background:rgba(10,14,34,.38);backdrop-filter:blur(6px)}
.ln-chip strong{font:800 26px var(--font-display);font-variant-numeric:tabular-nums}
.ln-chip span{font-size:12px;color:#B9C0D6}
.ln-chip.best{border-color:rgba(94,234,212,.6);background:rgba(20,184,166,.16)}
.ln-chip.best span{color:#99F6E4}
.ln-cue{position:absolute;left:50%;bottom:24px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:8px;font-size:13px;color:#B9C0D6;background:none;border:0;cursor:pointer}
.ln-cue i{width:22px;height:34px;border:2px solid rgba(255,255,255,.4);border-radius:12px;position:relative}
.ln-cue i::after{content:"";position:absolute;left:50%;top:6px;width:4px;height:7px;border-radius:2px;background:#fff;transform:translateX(-50%);animation:ln-cue 1.6s ease-in-out infinite}
@keyframes ln-cue{60%{transform:translate(-50%,10px);opacity:0}}

.ln-night{min-height:250vh;padding:0}
.ln-stage{position:sticky;top:0;min-height:100vh;display:flex;flex-direction:column;justify-content:center;padding:100px clamp(20px,7vw,110px) 60px}
.ln-wave{margin-top:clamp(16px,4vh,40px)}
.ln-wave svg{width:100%;height:auto;overflow:visible}
.ln-wave .grid line{stroke:rgba(255,255,255,.08)}
.ln-wave .lvl{font:600 12px var(--font-sans);fill:#8A93AB}
.ln-wave .path{fill:none;stroke:url(#ln-wg);stroke-width:5;stroke-linecap:round;stroke-linejoin:round}
.ln-wave .ghost{fill:none;stroke:rgba(255,255,255,.14);stroke-width:2;stroke-dasharray:3 7}
.ln-wave .cyc{font:700 13px var(--font-sans);fill:#59607A;transition:fill .3s}
.ln-wave .cyc.on{fill:#E0E7FF}
.ln-wave .alarm{opacity:0;transition:opacity .5s}
.ln-wave .alarm.on{opacity:1}
.ln-wave.narrow .lvl{font-size:17px}
.ln-wave.narrow .cyc{font-size:18px}
.ln-wave.narrow .path{stroke-width:6}
.ln-note{margin-top:18px;display:flex;flex-wrap:wrap;gap:8px 26px;font-size:14px;color:#B9C0D6}
.ln-note b{color:#fff}

.ln-room{position:relative;aspect-ratio:1.15;width:100%;max-width:540px;justify-self:center}
.ln-thing{position:absolute;display:flex;flex-direction:column;align-items:center;gap:8px;border:0;background:none;color:#fff;cursor:pointer;padding:6px;border-radius:24px;animation:ln-float 5s ease-in-out infinite}
.ln-thing:nth-child(2){animation-delay:-1.2s}.ln-thing:nth-child(3){animation-delay:-2.4s}.ln-thing:nth-child(4){animation-delay:-3.6s}
@keyframes ln-float{50%{transform:translateY(-10px)}}
.ln-orb{width:clamp(80px,10vw,116px);aspect-ratio:1;border-radius:50%;display:grid;place-items:center;
  background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.22),rgba(255,255,255,.04) 60%);border:1px solid rgba(255,255,255,.18);transition:.25s}
.ln-orb .material-symbols-outlined{font-size:clamp(34px,4vw,46px)}
.ln-thing:hover .ln-orb{transform:scale(1.06);border-color:rgba(255,255,255,.4)}
.ln-thing b{font:700 14px var(--font-sans)}
.ln-thing[aria-pressed="true"] .ln-orb{background:radial-gradient(circle at 35% 30%,rgba(94,234,212,.5),rgba(20,184,166,.12) 65%);border-color:#5EEAD4;box-shadow:0 0 40px rgba(94,234,212,.35)}
.ln-tape{position:relative;margin-top:26px;padding-top:22px}
.ln-tape::before{content:"";position:absolute;left:0;right:0;top:9px;height:2px;background:rgba(255,255,255,.15)}
.ln-tape ol{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:10px;min-height:46px}
.ln-tape li{position:relative;display:flex;align-items:center;gap:8px;padding:9px 14px;border-radius:999px;background:rgba(20,184,166,.16);border:1px solid rgba(94,234,212,.45);font-size:14px;animation:ln-pop .35s cubic-bezier(.3,1.5,.6,1)}
.ln-tape li::before{content:"";position:absolute;left:50%;top:-17px;width:8px;height:8px;border-radius:50%;background:#5EEAD4;transform:translateX(-50%)}
.ln-tape time{font-variant-numeric:tabular-nums;color:#99F6E4;font-weight:700}
.ln-tape p{margin:0;padding:12px 0;font-size:14px;color:#B9C0D6}
@keyframes ln-pop{from{transform:scale(.6);opacity:0}}

.ln-faces{display:flex;flex-wrap:wrap;gap:8px;margin-top:26px}
.ln-face{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:72px;max-width:96px;padding:12px 8px;border-radius:22px;border:1px solid rgba(255,255,255,.2);background:rgba(10,14,34,.28);color:#fff;cursor:pointer;backdrop-filter:blur(6px);transition:.2s}
.ln-face .material-symbols-outlined{font-size:34px}
.ln-face span:last-child{font-size:12px;font-weight:600;text-align:center;line-height:1.25}
.ln-face:hover{transform:translateY(-2px)}
.ln-face[aria-pressed="true"]{background:#fff;color:#1E1B4B;border-color:#fff}
.ln-week{position:relative;padding-top:26px}
.ln-week .tag{position:absolute;top:0;right:0;font-size:12px;color:#C3C9DD}
.ln-bars{display:flex;align-items:flex-end;gap:clamp(8px,2vw,18px);height:220px;border-bottom:2px solid rgba(255,255,255,.22);list-style:none;margin:0;padding:0}
.ln-bars li{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:8px;height:100%}
.ln-bars i{display:block;width:100%;max-width:44px;border-radius:14px 14px 4px 4px;background:rgba(255,255,255,.24);transition:height .7s cubic-bezier(.3,1.3,.5,1)}
.ln-bars li.today i{background:linear-gradient(#5EEAD4,#818CF8)}
.ln-bars span{font-size:12px;color:#D5DAEA}
.ln-said{min-height:24px;margin-top:16px;font-size:15px}

.ln-cta{display:flex;flex-direction:column;align-items:center;text-align:center;justify-content:center;color:#1E1B4B;padding-bottom:clamp(140px,22vw,280px)}
.ln-cta .ln-hour{color:#9A3412}
.ln-cta .ln-lead{color:#33305E;margin:0 auto}
.ln-row{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:28px}
.ln-facts{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 22px;margin-top:20px;font-size:14px;font-weight:600}
.ln-facts span::before{content:"✓ ";color:#0F766E}
.ln-menus{margin-top:clamp(48px,8vh,80px);width:100%;max-width:1100px}
.ln-menus h2{font-size:clamp(22px,2.4vw,30px);margin:0 0 18px}
.ln-menus ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));text-align:left}
.ln-menus li{padding:4px 18px;border-left:1px solid rgba(30,27,75,.18)}
.ln-menus li:first-child{border-left:0}
.ln-menus h3{display:flex;align-items:center;gap:8px;margin:0 0 6px;font:800 16px var(--font-display)}
.ln-menus h3 .material-symbols-outlined{font-size:22px;color:#4338CA}
.ln-menus p{margin:0;font-size:13.5px;line-height:1.5;color:#3F3B6B}
.ln-faq{margin-top:clamp(40px,7vh,70px);width:100%;max-width:760px;text-align:left}
.ln-faq details{border-top:1px solid rgba(30,27,75,.18);padding:14px 2px}
.ln-faq details:last-child{border-bottom:1px solid rgba(30,27,75,.18)}
.ln-faq summary{cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:12px;font-weight:700}
.ln-faq summary::-webkit-details-marker{display:none}
.ln-faq details[open] summary .material-symbols-outlined{transform:rotate(180deg)}
.ln-faq p{margin:10px 0 0;font-size:14px;line-height:1.6;color:#3F3B6B}
.ln-foot{position:relative;z-index:5}

.ln-wake{position:relative}
.ln-steps{position:relative}
.ln-chip{position:relative}
.ln-room,.ln-faces-wrap,.ln-row{position:relative}
.ln-faces-wrap{margin-top:26px}
.ln-faces-wrap .ln-faces{margin-top:0}
.ln-sk-dial-m{left:50%;top:-60px;width:260px;height:64px;transform:translateX(-50%)}
.ln-wake{margin-top:56px}
.ln-sk-steps{left:calc(50% + 64px);top:-10px;width:150px;height:70px}
.ln-sk-ring{left:-14px;right:-14px;top:-12px;bottom:-12px;width:calc(100% + 28px);height:calc(100% + 24px)}
.ln-sk-tap{left:28%;top:3%;width:170px;height:90px}
.ln-sk-pick{left:300px;top:-50px;width:170px;height:64px}
.ln-sk-today{right:40px;top:24px;width:190px;height:72px}
.ln-sk-start{right:calc(50% + 240px);top:-30px;width:170px;height:70px}
.ln-wave .ln-sk{position:static}
@media (max-width:1180px){.ln-rail{display:none}}
@media (max-width:560px){.ln-sk-steps{width:118px}.ln-sk-pick{left:150px}.ln-sk-start{display:none}.ln-sk-tap{left:34%}}
@media (max-width:900px){
  .ln-split{grid-template-columns:1fr}
  .ln-menus ul{grid-template-columns:1fr 1fr}
  .ln-menus li{border-left:0;border-top:1px solid rgba(30,27,75,.18);padding:12px 8px}
  .ln-cue{display:none}
}
@media (max-width:560px){
  .ln-head .ln-btn-ghost{display:none}
  .ln-head .ln-btn{padding:0 14px;min-height:40px}
  .ln-head-actions{gap:6px}
  .ln-menus ul{grid-template-columns:1fr}
  .ln-room{max-width:380px}
}
@media (prefers-reduced-motion:reduce){
  .ln *,.ln *::before,.ln *::after{animation:none!important;transition:none!important}
}
`;
