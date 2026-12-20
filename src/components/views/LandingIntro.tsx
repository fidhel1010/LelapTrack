import React, { useEffect, useRef } from 'react';
import { Dict, useText } from '../../i18n/context.tsx';

/*
 * Opening shot of the front page, animated in the spirit of a feature-animation short:
 * a sleepy moon drops in, squashes and bounces, wakes up with a yawn, crouches, then leaps
 * into the sky and leaves the LelapTrack wordmark behind in a burst of stars.
 * About 3.6 s; a click, a key press or the Skip button ends it early.
 */

export const INTRO_MS = 3600;
const WORD = 'LELAPTRACK';

const TEXT: Dict<{ skip: string; label: string }> = {
  id: { skip: 'Lewati', label: 'Animasi pembuka: bulan mengantuk melompat ke langit dan memunculkan tulisan LelapTrack' },
  en: { skip: 'Skip', label: 'Opening animation: a sleepy moon jumps into the sky and reveals the LelapTrack name' },
};

export const LandingIntro: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const t = useText(TEXT);
  const done = useRef(false);
  const finish = useRef(onDone);
  finish.current = onDone;

  useEffect(() => {
    const end = () => {
      if (done.current) return;
      done.current = true;
      finish.current();
    };
    const timer = window.setTimeout(end, INTRO_MS + 500);
    window.addEventListener('keydown', end);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', end);
    };
  }, []);

  const skip = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };

  return (
    <div className="ln-intro" role="img" aria-label={t.label} onClick={skip}>
      <div className="ln-intro-stage" aria-hidden="true">
        <span className="ln-intro-shadow"></span>
        <div className="ln-intro-drop">
          <div className="ln-intro-leap">
            <svg className="ln-intro-body" viewBox="0 0 120 120">
              <defs>
                <radialGradient id="ln-moon-g" cx="38%" cy="34%" r="70%">
                  <stop offset="0" stopColor="#FFF8DC" />
                  <stop offset=".6" stopColor="#FDE68A" />
                  <stop offset="1" stopColor="#F2B84B" />
                </radialGradient>
              </defs>
              <circle cx="60" cy="60" r="54" fill="url(#ln-moon-g)" />
              <circle cx="34" cy="38" r="7" fill="#F5C451" opacity=".55" />
              <circle cx="86" cy="30" r="4.5" fill="#F5C451" opacity=".55" />
              <circle cx="90" cy="84" r="6" fill="#F5C451" opacity=".45" />
              {/* nightcap, which flops as the moon lands */}
              <g className="ln-intro-cap">
                <path d="M28 26 Q60 -12 98 22 Q70 14 44 30 Z" fill="#6366F1" />
                <path d="M96 22 Q112 34 108 52" stroke="#6366F1" strokeWidth="7" fill="none" strokeLinecap="round" />
                <circle cx="108" cy="54" r="7" fill="#fff" />
                <path d="M26 28 Q60 8 100 24" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" />
              </g>
              <circle cx="36" cy="72" r="8" fill="#FB923C" opacity=".35" />
              <circle cx="86" cy="72" r="8" fill="#FB923C" opacity=".35" />
              <g className="ln-intro-sleepy" stroke="#3B2A20" strokeWidth="3.5" fill="none" strokeLinecap="round">
                <path d="M38 60 q7 6 14 0" />
                <path d="M68 60 q7 6 14 0" />
              </g>
              <g className="ln-intro-awake" fill="#3B2A20">
                <ellipse cx="45" cy="59" rx="5" ry="6.5" />
                <ellipse cx="75" cy="59" rx="5" ry="6.5" />
                <circle cx="47" cy="57" r="1.8" fill="#fff" />
                <circle cx="77" cy="57" r="1.8" fill="#fff" />
              </g>
              <path className="ln-intro-smile" d="M52 78 q8 6 16 0" stroke="#3B2A20" strokeWidth="3.5" fill="none" strokeLinecap="round" />
              <ellipse className="ln-intro-yawn" cx="60" cy="80" rx="7" ry="9" fill="#7C2D12" />
            </svg>
          </div>
        </div>
        <span className="ln-intro-z z1">z</span>
        <span className="ln-intro-z z2">z</span>
        <div className="ln-intro-word">
          {WORD.split('').map((ch, i) => (
            <span key={i} className={i >= 5 ? 'b' : undefined} style={{ animationDelay: `${2.55 + i * 0.05}s` }}>
              {ch}
            </span>
          ))}
        </div>
        {Array.from({ length: 10 }, (_, i) => (
          <i key={i} className="ln-intro-spark" style={{ '--a': `${i * 36}deg`, animationDelay: `${2.45 + (i % 3) * 0.06}s` } as React.CSSProperties}></i>
        ))}
      </div>
      <button
        type="button"
        className="ln-intro-skip"
        onClick={(e) => {
          e.stopPropagation();
          skip();
        }}
      >
        {t.skip}
      </button>
    </div>
  );
};

export const INTRO_CSS = `
.ln-intro{position:fixed;inset:0;z-index:80;display:grid;place-items:center;cursor:pointer;
  background:radial-gradient(120% 90% at 50% 100%,#4a2b6e 0%,#241a52 45%,#0b0f2b 100%);
  animation:ln-intro-out .55s ease-in ${INTRO_MS - 450}ms forwards}
@keyframes ln-intro-out{to{opacity:0;visibility:hidden}}
.ln-intro-stage{position:relative;width:min(92vw,640px);height:360px}
.ln-intro-shadow{position:absolute;left:50%;top:300px;width:120px;height:18px;margin-left:-60px;border-radius:50%;background:rgba(0,0,0,.4);filter:blur(2px);
  transform:scale(.2);opacity:0;animation:ln-shadow 2.6s linear forwards}
@keyframes ln-shadow{
  0%{transform:scale(.2);opacity:0}16%{transform:scale(1.25);opacity:.9}28%{transform:scale(.6);opacity:.4}38%{transform:scale(1.15);opacity:.85}
  46%{transform:scale(.85);opacity:.6}52%,82%{transform:scale(1);opacity:.85}88%{transform:scale(1.2);opacity:.9}100%{transform:scale(.1);opacity:0}}
.ln-intro-drop{position:absolute;left:50%;top:180px;width:120px;height:120px;margin-left:-60px;animation:ln-drop 2.6s linear forwards}
/* drop, two bounces with squash & stretch, then rest */
@keyframes ln-drop{
  0%{transform:translateY(-520px);animation-timing-function:cubic-bezier(.55,0,1,.45)}
  16%{transform:translateY(0);animation-timing-function:cubic-bezier(0,.55,.45,1)}
  28%{transform:translateY(-120px);animation-timing-function:cubic-bezier(.55,0,1,.45)}
  38%{transform:translateY(0);animation-timing-function:cubic-bezier(0,.55,.45,1)}
  45%{transform:translateY(-36px);animation-timing-function:cubic-bezier(.55,0,1,.45)}
  52%,100%{transform:translateY(0)}}
.ln-intro-leap{width:100%;height:100%;animation:ln-leap 1.3s cubic-bezier(.5,-0.4,.7,1) 2.2s forwards}
@keyframes ln-leap{
  0%{transform:none}
  25%{transform:translateY(14px) scale(1.18,.78)}
  45%{transform:translateY(-60px) scale(.82,1.2)}
  100%{transform:translate(150px,-560px) scale(.45) rotate(18deg)}}
.ln-intro-body{width:100%;height:100%;overflow:visible;transform-origin:50% 100%;animation:ln-squash 2.6s linear forwards}
@keyframes ln-squash{
  0%{transform:scale(.9,1.15)}14%{transform:scale(.86,1.2)}16%{transform:scale(1.32,.66)}19%{transform:scale(.92,1.1)}
  22%,26%{transform:none}36%{transform:scale(.92,1.1)}38%{transform:scale(1.2,.8)}41%{transform:scale(.96,1.04)}
  45%{transform:none}52%{transform:scale(1.1,.9)}56%{transform:scale(.97,1.03)}60%,100%{transform:none}}
.ln-intro-cap{transform-origin:60px 26px;animation:ln-cap 2.6s ease-out forwards}
@keyframes ln-cap{0%{transform:rotate(-8deg)}16%{transform:rotate(14deg)}24%{transform:rotate(-6deg)}38%{transform:rotate(9deg)}46%{transform:rotate(-3deg)}56%,100%{transform:none}}
.ln-intro-awake,.ln-intro-yawn{opacity:0}
.ln-intro-awake{animation:ln-wake-eyes 3.6s steps(1) forwards}
@keyframes ln-wake-eyes{0%{opacity:0}60%{opacity:1}64%{opacity:0}67%{opacity:1}100%{opacity:1}}
.ln-intro-sleepy{animation:ln-sleepy-eyes 3.6s steps(1) forwards}
@keyframes ln-sleepy-eyes{0%{opacity:1}60%{opacity:0}64%{opacity:1}67%{opacity:0}100%{opacity:0}}
.ln-intro-yawn{transform-origin:60px 80px;animation:ln-yawn 3.6s ease-in-out forwards}
@keyframes ln-yawn{0%,42%{opacity:0;transform:scale(.3)}48%{opacity:1;transform:scale(1.1)}56%{opacity:1;transform:scale(1)}60%{opacity:0;transform:scale(.3)}100%{opacity:0}}
.ln-intro-smile{animation:ln-smile 3.6s steps(1) forwards}
@keyframes ln-smile{0%{opacity:1}43%{opacity:0}60%{opacity:1}100%{opacity:1}}
.ln-intro-z{position:absolute;left:calc(50% + 40px);top:150px;font:800 22px var(--font-display);color:#C7D2FE;opacity:0;animation:ln-z 1.2s ease-out forwards}
.ln-intro-z.z1{animation-delay:.95s}
.ln-intro-z.z2{animation-delay:1.25s;left:calc(50% + 62px);font-size:28px}
@keyframes ln-z{0%{opacity:0;transform:translate(0,0)}30%{opacity:1}100%{opacity:0;transform:translate(26px,-60px)}}
.ln-intro-word{position:absolute;left:0;right:0;top:150px;display:flex;justify-content:center;font:800 clamp(40px,9vw,76px) var(--font-display);letter-spacing:-.02em;color:#fff}
.ln-intro-word span{display:inline-block;opacity:0;transform:translateY(30px) scale(.3);animation:ln-letter .6s cubic-bezier(.3,1.7,.5,1) forwards}
.ln-intro-word span.b{color:#7DD3FC;background:linear-gradient(90deg,#5EEAD4,#A5B4FC);-webkit-background-clip:text;background-clip:text;color:transparent}
@keyframes ln-letter{to{opacity:1;transform:none}}
.ln-intro-spark{position:absolute;left:50%;top:200px;width:8px;height:8px;margin:-4px;border-radius:50%;background:#FDE68A;box-shadow:0 0 12px #FDE68A;opacity:0;
  animation:ln-spark .9s ease-out forwards}
@keyframes ln-spark{0%{opacity:0;transform:rotate(var(--a)) translateX(0)}20%{opacity:1}100%{opacity:0;transform:rotate(var(--a)) translateX(190px) scale(.3)}}
.ln-intro-skip{position:absolute;right:20px;bottom:20px;min-height:40px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);
  color:#fff;font:600 13px var(--font-sans);cursor:pointer}
@media (prefers-reduced-motion:reduce){.ln-intro{display:none}}
`;
