import React, { useEffect, useState } from 'react';

interface SplashScreenProps {
  onComplete: () => void;
}

const SPLASH_DURATION_MS = 3300;
const FADE_OUT_MS = 520;

const LEFT_BARS = [0.42, 0.72, 0.95, 0.6, 0.85, 0.48, 0.3];
const RIGHT_BARS = [0.3, 0.48, 0.85, 0.6, 0.95, 0.72, 0.42];

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [exiting, setExiting] = useState(false);

  const dismiss = () => {
    setExiting((prev) => {
      if (prev) return prev;
      window.setTimeout(onComplete, FADE_OUT_MS);
      return true;
    });
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      dismiss();
    }, SPLASH_DURATION_MS);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        dismiss();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      role="dialog"
      aria-label="GE150 MAX LI startup screen"
      onClick={dismiss}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#06080b] select-none transition-all duration-500 ease-out cursor-pointer ${
        exiting ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Studio Backdrop Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(56, 189, 248, 0.14) 0%, rgba(16, 26, 36, 0.6) 36%, rgba(6, 8, 11, 1) 72%)',
        }}
      />

      {/* Subtle Horizontal Signal Grid Line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1px] bg-gradient-to-r from-transparent via-[#56ccf2]/30 to-transparent"
      />

      {/* Center Emblem Stage */}
      <div className="relative flex items-center justify-center gap-5 sm:gap-8 px-6">
        {/* Left Animated Audio Waveform Bars */}
        <div aria-hidden="true" className="hidden sm:flex items-center gap-1.5 h-24">
          {LEFT_BARS.map((height, i) => (
            <div
              key={i}
              className="splash-wave-bar w-1 rounded-full bg-gradient-to-b from-[#7dd3fc] via-[#38bdf8] to-[#0c4a6e]"
              style={{
                height: `${Math.round(height * 86)}px`,
                animationDelay: `${i * 0.11}s`,
              }}
            />
          ))}
        </div>

        {/* Emblem Container */}
        <div className="relative flex items-center justify-center">
          {/* Expanding Power-On Halo Ring */}
          <div
            aria-hidden="true"
            className="animate-splash-ring pointer-events-none absolute inset-[-10px] rounded-[26%] border border-[#7dd3fc]/50 opacity-0"
          />

          {/* Breathing Soft Cyan Aura Behind Pedal Emblem */}
          <div
            aria-hidden="true"
            className="animate-splash-aura pointer-events-none absolute inset-[-18px] rounded-[28%] blur-2xl"
            style={{
              background:
                'radial-gradient(circle, rgba(56, 189, 248, 0.34) 0%, rgba(14, 116, 144, 0.12) 55%, transparent 78%)',
            }}
          />

          {/* Masked Squircle Frame (cleanly removes white outer margin of JPEG) */}
          <div
            className="animate-splash-emblem relative w-[290px] h-[290px] sm:w-[370px] sm:h-[370px] md:w-[410px] md:h-[410px] rounded-[24%] overflow-hidden bg-[#131b23]"
            style={{
              boxShadow:
                '0 28px 70px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(125, 211, 252, 0.28), 0 0 42px rgba(56, 189, 248, 0.18)',
            }}
          >
            <img
              src="/assets/aistudio/image_e049240f_ffab3e0f.jpg"
              alt="Mooer GE150 Max Li with AI Generated Tones"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-[1.24] select-none pointer-events-none"
            />

            {/* Diagonal Metallic Light Sheen Sweep */}
            <div
              aria-hidden="true"
              className="animate-splash-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 opacity-0"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(186, 230, 253, 0.28) 50%, transparent 100%)',
              }}
            />

            {/* Subtle Edge Vignette to Blend Corner Rim */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[24%]"
              style={{
                boxShadow: 'inset 0 0 18px 4px rgba(10, 16, 23, 0.82)',
              }}
            />
          </div>
        </div>

        {/* Right Animated Audio Waveform Bars */}
        <div aria-hidden="true" className="hidden sm:flex items-center gap-1.5 h-24">
          {RIGHT_BARS.map((height, i) => (
            <div
              key={i}
              className="splash-wave-bar w-1 rounded-full bg-gradient-to-b from-[#7dd3fc] via-[#38bdf8] to-[#0c4a6e]"
              style={{
                height: `${Math.round(height * 86)}px`,
                animationDelay: `${i * 0.11}s`,
              }}
            />
          ))}
        </div>
      </div>

      {/* Bottom Minimal Progress Line */}
      <div className="mt-10 w-56 sm:w-64 flex flex-col items-center gap-3">
        <div className="w-full h-[2px] rounded-full bg-white/10 overflow-hidden">
          <div className="animate-splash-progress w-full h-full bg-gradient-to-r from-[#38bdf8] via-[#bae6fd] to-[#9bc708]" />
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            dismiss();
          }}
          className="text-[11px] font-display font-semibold tracking-[0.12em] uppercase text-[#93a4b5] hover:text-white transition-colors cursor-pointer"
        >
          Skip Intro
        </button>
      </div>
    </div>
  );
};
