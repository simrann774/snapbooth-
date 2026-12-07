import { useState } from 'react';
import { ArrowRight, Camera, Lock, Sparkles, Terminal, User, Zap } from 'lucide-react';

interface LandingScreenProps {
  guestName: string;
  onGuestNameChange: (name: string) => void;
  onStart: () => void;
}

export function LandingScreen({
  guestName,
  onGuestNameChange,
  onStart,
}: LandingScreenProps) {
  const [nameError, setNameError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) {
      setNameError(true);
      return;
    }
    setNameError(false);
    onStart();
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#FFFDF9] text-[#202124]">
      {/* Subtle tech dot-grid background */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: 'radial-gradient(#C7D2E5 1.2px, transparent 1.2px)',
          backgroundSize: '24px 24px',
        }}
        aria-hidden="true"
      />

      {/* Vibrant Google DevFest gradient glow orbs */}
      <div
        className="pointer-events-none absolute -top-28 -left-24 h-[28rem] w-[28rem] rounded-full bg-[#4285F4]/25 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-1/4 -right-24 h-[28rem] w-[28rem] rounded-full bg-[#EA4335]/20 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 left-1/4 h-[24rem] w-[24rem] rounded-full bg-[#FBBC04]/25 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute right-1/4 -bottom-20 h-[20rem] w-[20rem] rounded-full bg-[#34A853]/20 blur-3xl"
        aria-hidden="true"
      />

      {/* Minimal Header */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 pt-6 pb-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4285F4] via-[#EA4335] to-[#FBBC04] p-[2px] shadow-md">
            <span className="flex h-full w-full items-center justify-center rounded-[14px] bg-[#202124] text-white">
              <Camera className="h-4 w-4" />
            </span>
          </span>
          <div className="flex items-baseline gap-2">
            <span className="font-serif-editorial text-xl font-bold tracking-tight">SnapBooth</span>
            <span className="hidden rounded-full bg-[#E8F0FE] px-2.5 py-0.5 text-[11px] font-bold text-[#174EA6] sm:inline-block">
              DevFest &apos;26
            </span>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5F5] bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-[#3C4043] shadow-2xs backdrop-blur-sm">
          <Lock className="h-3.5 w-3.5 text-[#34A853]" />
          <span>100% Browser-Local</span>
        </div>
      </header>

      {/* Main Hero */}
      <main className="relative z-10 mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-6 pt-8 pb-16 lg:grid-cols-12 lg:pt-10">
        {/* Left: Flashy Hook + Guest Name CTA */}
        <div className="lg:col-span-6">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#D4E2FA] bg-white/95 px-4 py-1.5 text-xs font-bold tracking-wider text-[#174EA6] uppercase shadow-sm">
            <Zap className="h-3.5 w-3.5 fill-[#FBBC04] text-[#FBBC04]" />
            <span>Google DevFest 2026</span>
            <span className="flex items-center gap-1 pl-1" aria-hidden="true">
              <span className="h-2 w-2 rounded-full bg-[#4285F4]" />
              <span className="h-2 w-2 rounded-full bg-[#EA4335]" />
              <span className="h-2 w-2 rounded-full bg-[#FBBC04]" />
              <span className="h-2 w-2 rounded-full bg-[#34A853]" />
            </span>
          </div>

          <h1 className="font-serif-editorial text-5xl leading-[1.03] font-bold tracking-tight text-[#202124] sm:text-6xl lg:text-[4rem]">
            Snap. Slay.{' '}
            <span className="bg-gradient-to-r from-[#4285F4] via-[#EA4335] to-[#FBBC04] bg-clip-text italic text-transparent">
              Main Character Energy.
            </span>
          </h1>

          <p className="mt-5 max-w-md text-base leading-relaxed font-medium text-[#4A4F55] sm:text-lg">
            Four iconic poses. Instant studio glow. Drop your name and step into the DevFest &apos;26
            spotlight.
          </p>

          {/* Vibrant Name Prompt + Start Photobooth */}
          <form
            onSubmit={handleSubmit}
            className="mt-8 max-w-lg rounded-[28px] border border-[#DCE5F5] bg-white/95 p-5 shadow-[0_20px_50px_-15px_rgba(66,133,244,0.22)] backdrop-blur-md"
          >
            <label
              htmlFor="guest-name-input"
              className="mb-2.5 flex items-center gap-2 text-xs font-bold tracking-wider text-[#1A73E8] uppercase"
            >
              <User className="h-3.5 w-3.5" />
              <span>First, what&apos;s your name?</span>
            </label>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                id="guest-name-input"
                type="text"
                maxLength={40}
                placeholder="Drop your name (e.g. Alex)"
                value={guestName}
                onChange={(e) => {
                  onGuestNameChange(e.target.value);
                  if (nameError && e.target.value.trim()) setNameError(false);
                }}
                className={`min-w-0 flex-1 rounded-full border bg-[#F8FAFF] px-5 py-3.5 text-sm font-semibold text-[#202124] outline-none transition focus:bg-white ${
                  nameError
                    ? 'border-[#EA4335] ring-2 ring-[#FCE8E6]'
                    : 'border-[#D5E1F5] focus:border-[#4285F4]'
                }`}
              />

              <button
                type="submit"
                className="group inline-flex shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#4285F4] via-[#2F6FE4] to-[#1A73E8] px-7 py-3.5 text-sm font-bold text-white shadow-[0_14px_30px_-8px_rgba(66,133,244,0.65)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0"
              >
                <Camera className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
                <span>Try Photobooth</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>

            {nameError && (
              <p className="mt-2.5 text-xs font-semibold text-[#C5221F]">
                Please enter your name before stepping into the booth!
              </p>
            )}
          </form>
        </div>

        {/* Right: Vibrant Tech & Code Photo Strip Preview */}
        <div className="relative flex items-center justify-center lg:col-span-6">
          <div className="relative flex items-center justify-center py-4">
            {/* Back tilted tech collage card */}
            <div className="animate-float-slow-alt absolute -right-10 bottom-2 hidden w-60 rounded-[26px] border border-[#C6DAF9] bg-gradient-to-br from-[#1A73E8] to-[#0D47A1] p-4 text-white shadow-2xl sm:block">
              <div className="grid grid-cols-2 gap-2">
                {/* Mini Circuit / Node art */}
                <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-[#0B224B]">
                  <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
                    <circle cx="22" cy="24" r="5" fill="#4285F4" />
                    <circle cx="58" cy="22" r="5" fill="#FBBC04" />
                    <circle cx="40" cy="48" r="7" fill="#34A853" />
                    <circle cx="20" cy="60" r="4" fill="#EA4335" />
                    <path
                      d="M22 24 L40 48 L58 22 M40 48 L20 60"
                      stroke="#8AB4F8"
                      strokeWidth="2.2"
                      fill="none"
                    />
                  </svg>
                </div>
                {/* Mini Code Bracket art */}
                <div className="flex aspect-square items-center justify-center rounded-xl bg-gradient-to-br from-[#EA4335] to-[#FBBC04]">
                  <span className="font-mono-stamp text-xl font-bold text-white">&lt;/&gt;</span>
                </div>
                {/* Mini Terminal art */}
                <div className="flex aspect-square flex-col justify-center rounded-xl bg-[#112B1C] p-2 font-mono-stamp text-[9px] text-[#7CE39B]">
                  <span>$ ship --now</span>
                  <span className="text-white">✓ 200 OK</span>
                </div>
                {/* Mini AI Spark art */}
                <div className="flex aspect-square items-center justify-center rounded-xl bg-gradient-to-br from-[#7B61FF] to-[#4285F4]">
                  <Sparkles className="h-7 w-7 text-[#FFE082]" />
                </div>
              </div>
              <div className="mt-3 text-center">
                <p className="font-handwritten text-xl font-bold tracking-wide text-white">
                  build &amp; shine ⚡
                </p>
                <p className="font-mono-stamp text-[9px] tracking-widest text-[#BBDEFB]">
                  GOOGLE DEVFEST 2026
                </p>
              </div>
            </div>

            {/* Front vibrant 4-frame Tech & Code Photo Strip */}
            <div className="animate-float-slow relative w-64 rounded-[28px] border-2 border-[#D6E4FA] bg-white p-4 shadow-[0_28px_65px_-16px_rgba(32,33,36,0.3)] sm:w-72">
              <div className="space-y-2.5">
                {/* Picture 1: Dark-mode Code Editor Snapshot */}
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#1E1E2E] p-3 text-left shadow-inner">
                  <div className="mb-2 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#EA4335]" />
                    <span className="h-2 w-2 rounded-full bg-[#FBBC04]" />
                    <span className="h-2 w-2 rounded-full bg-[#34A853]" />
                    <span className="font-mono-stamp ml-1 text-[8px] text-[#94A3B8]">
                      devfest.tsx
                    </span>
                  </div>
                  <div className="font-mono-stamp space-y-1 text-[9.5px] leading-tight">
                    <p>
                      <span className="text-[#C792EA]">const</span>{' '}
                      <span className="text-[#82AAFF]">vibe</span> ={' '}
                      <span className="text-[#C3E88D]">&quot;DevFest 26&quot;</span>;
                    </p>
                    <p>
                      <span className="text-[#C792EA]">await</span>{' '}
                      <span className="text-[#FFCB6B]">snapBooth</span>(
                      <span className="text-[#F78C6C]">4</span>);
                    </p>
                    <p className="text-[#89DDFF]">// ship memories ✨</p>
                  </div>
                  <span className="absolute right-1.5 bottom-1.5 rounded-full bg-black/65 px-2 py-0.5 text-[7px] font-semibold text-white">
                    Google DevFest 2026
                  </span>
                </div>

                {/* Picture 2: Vibrant AI Neural Network Graphic */}
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-[#1A73E8] via-[#4285F4] to-[#6C5CE7]">
                  <svg viewBox="0 0 240 160" className="h-full w-full" aria-hidden="true">
                    <defs>
                      <radialGradient id="nodeGlow" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
                        <stop offset="100%" stopColor="#8AB4F8" stopOpacity="0" />
                      </radialGradient>
                    </defs>
                    <g stroke="rgba(255,255,255,0.45)" strokeWidth="1.8" fill="none">
                      <line x1="36" y1="45" x2="110" y2="35" />
                      <line x1="36" y1="45" x2="108" y2="85" />
                      <line x1="42" y1="118" x2="108" y2="85" />
                      <line x1="42" y1="118" x2="112" y2="128" />
                      <line x1="110" y1="35" x2="188" y2="62" />
                      <line x1="108" y1="85" x2="188" y2="62" />
                      <line x1="108" y1="85" x2="188" y2="112" />
                      <line x1="112" y1="128" x2="188" y2="112" />
                    </g>
                    <circle cx="108" cy="85" r="26" fill="url(#nodeGlow)" />
                    <circle cx="36" cy="45" r="7" fill="#FBBC04" />
                    <circle cx="42" cy="118" r="7" fill="#34A853" />
                    <circle cx="110" cy="35" r="8" fill="#FFFFFF" />
                    <circle cx="108" cy="85" r="10" fill="#EA4335" stroke="#FFFFFF" strokeWidth="2.5" />
                    <circle cx="112" cy="128" r="7" fill="#FBBC04" />
                    <circle cx="188" cy="62" r="8" fill="#34A853" stroke="#FFFFFF" strokeWidth="2" />
                    <circle cx="188" cy="112" r="8" fill="#FFFFFF" />
                  </svg>
                  <span className="font-mono-stamp absolute top-2 left-2.5 rounded-full bg-white/20 px-2 py-0.5 text-[8px] font-bold text-white backdrop-blur-xs">
                    AI · CLOUD · WEB
                  </span>
                  <span className="absolute right-1.5 bottom-1.5 rounded-full bg-black/55 px-2 py-0.5 text-[7px] font-semibold text-white">
                    Google DevFest 2026
                  </span>
                </div>

                {/* Picture 3: Terminal Build Success Snapshot */}
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-[#0D2818] via-[#133C25] to-[#1E5E3A] p-3 text-left">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[#81C995]">
                    <Terminal className="h-3 w-3" />
                    <span className="font-mono-stamp text-[8px] font-bold uppercase">
                      Cloud Shell
                    </span>
                  </div>
                  <div className="font-mono-stamp space-y-1 text-[9px] text-[#E6F4EA]">
                    <p className="text-[#A8DAB5]">$ npx devfest-2026</p>
                    <p className="font-bold text-[#34A853]">✓ Build passed in 0.4s</p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                      <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-[#34A853] to-[#FBBC04]" />
                    </div>
                  </div>
                  <span className="absolute right-1.5 bottom-1.5 rounded-full bg-black/55 px-2 py-0.5 text-[7px] font-semibold text-white">
                    Google DevFest 2026
                  </span>
                </div>

                {/* Picture 4: Electric Coral & Gold DevFest Stage Art */}
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-[#EA4335] via-[#F46B45] to-[#FBBC04] p-3">
                  <svg viewBox="0 0 220 130" className="h-full w-full" aria-hidden="true">
                    <circle cx="176" cy="34" r="24" fill="rgba(255,255,255,0.22)" />
                    <circle cx="44" cy="96" r="18" fill="rgba(255,255,255,0.18)" />
                    <rect
                      x="58"
                      y="24"
                      width="104"
                      height="68"
                      rx="16"
                      fill="rgba(32,33,36,0.86)"
                    />
                    <text
                      x="110"
                      y="56"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="15"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      {'{ DEVFEST }'}
                    </text>
                    <text
                      x="110"
                      y="76"
                      textAnchor="middle"
                      fill="#FBBC04"
                      fontSize="11"
                      fontWeight="700"
                      fontFamily="sans-serif"
                    >
                      2026 EDITION
                    </text>
                  </svg>
                  <span className="absolute right-1.5 bottom-1.5 rounded-full bg-black/55 px-2 py-0.5 text-[7px] font-semibold text-white">
                    Google DevFest 2026
                  </span>
                </div>
              </div>

              <div className="mt-3.5 text-center">
                <p className="font-serif-editorial text-base font-bold tracking-tight text-[#202124]">
                  Google DevFest 2026
                </p>
                <p className="font-mono-stamp mt-0.5 text-[9.5px] font-semibold tracking-widest text-[#1A73E8]">
                  SNAPBOOTH STUDIO
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
