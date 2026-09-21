import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";

interface FloatingSpeechBubble {
  flag: string;
  phrase: string;
  translation: string;
  className: string;
  delay: number;
}

const FLOATING_BUBBLES: FloatingSpeechBubble[] = [
  {
    flag: "🇫🇷",
    phrase: "Bonjour !",
    translation: "Olá!",
    className: "top-24 left-6 lg:left-20 rotate-[-5deg]",
    delay: 0,
  },
  {
    flag: "🇬🇧",
    phrase: "Hello, friend!",
    translation: "Olá, amigo!",
    className: "top-24 right-6 lg:right-20 rotate-[6deg]",
    delay: 1,
  },
  {
    flag: "🇪🇸",
    phrase: "¡Vamos!",
    translation: "Vamos lá!",
    className: "top-1/2 left-4 lg:left-14 -translate-y-1/2 rotate-[4deg]",
    delay: 2,
  },
  {
    flag: "🇮🇹",
    phrase: "Ciao, come stai?",
    translation: "Como estás?",
    className: "top-1/2 right-4 lg:right-14 -translate-y-1/2 rotate-[-6deg]",
    delay: 1.5,
  },
  {
    flag: "🇩🇪",
    phrase: "Guten Morgen!",
    translation: "Bom dia!",
    className: "bottom-24 left-8 lg:left-24 rotate-[-4deg]",
    delay: 0.5,
  },
  {
    flag: "🇯🇵",
    phrase: "こんにちは！",
    translation: "Boa tarde!",
    className: "bottom-24 right-8 lg:right-24 rotate-[5deg]",
    delay: 2.5,
  },
];

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen flex-col bg-white dark:bg-[#131f24] text-slate-700 dark:text-slate-200 overflow-hidden font-nunito">
      <style>{`
        @keyframes floatBubble {
          0%, 100% { transform: translateY(0px) rotate(var(--rot, 0deg)); }
          50% { transform: translateY(-9px) rotate(calc(var(--rot, 0deg) + 1deg)); }
        }
      `}</style>

      {/* Atmospheric Neutral Dot Matrix Pattern - Clean with NO green leaks */}
      <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1.5px,transparent_1.5px)] dark:bg-[radial-gradient(#1e293b_1.5px,transparent_1.5px)] [background-size:24px_24px] opacity-60 pointer-events-none" />

      {/* Floating Language Translation Speech Bubbles (Desktop & Tablet) */}
      <div className="absolute inset-0 pointer-events-none hidden md:block overflow-hidden">
        {FLOATING_BUBBLES.map((bubble, idx) => (
          <div
            key={idx}
            className={`absolute ${bubble.className} select-none transition-all duration-300`}
            style={{
              animation: `floatBubble 7s ease-in-out infinite`,
              animationDelay: `${bubble.delay}s`,
            }}
          >
            <div className="relative flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-white/95 dark:bg-[#18272e]/95 border-2 border-slate-200/90 dark:border-slate-800 shadow-[0_10px_25px_rgba(0,0,0,0.04)] dark:shadow-[0_10px_25px_rgba(0,0,0,0.35)] backdrop-blur-md">
              <span
                className="text-xl shrink-0"
                role="img"
                aria-label="Bandeira"
              >
                {bubble.flag}
              </span>
              <div className="flex flex-col">
                <span className="text-xs font-black text-slate-800 dark:text-slate-100 tracking-tight leading-snug">
                  {bubble.phrase}
                </span>
                <span className="text-[11px] font-bold text-slate-400 dark:text-slate-400 leading-none mt-0.5">
                  {bubble.translation}
                </span>
              </div>
              {/* Authentic speech bubble tail */}
              <div className="absolute -bottom-1.5 left-5 w-2.5 h-2.5 bg-white dark:bg-[#18272e] border-r-2 border-b-2 border-slate-200/90 dark:border-slate-800 rotate-45" />
            </div>
          </div>
        ))}
      </div>

      {/* Top Navbar */}
      <header className="relative z-20 w-full flex items-center justify-between px-6 sm:px-12 py-4 border-b-2 border-slate-100 dark:border-slate-800/80 bg-white/80 dark:bg-[#131f24]/80 backdrop-blur-md">
        <Link
          href="/"
          className="flex items-center gap-2.5 group transition-transform active:scale-95"
        >
          <Image
            src="/faro_icon.png"
            alt="FARO"
            width={36}
            height={36}
            className="object-contain"
            priority
          />
          <span className="text-2xl font-black tracking-wider text-slate-800 dark:text-white">
            FARO
          </span>
        </Link>

        <Link
          href="/"
          className="p-2 rounded-2xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
          aria-label="Voltar"
        >
          <X className="w-6 h-6" strokeWidth={3} />
        </Link>
      </header>

      {/* Centered Auth Card Container */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-[440px] flex items-center justify-center">
          {children}
        </div>
      </main>
    </div>
  );
}
