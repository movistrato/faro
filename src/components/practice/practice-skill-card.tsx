import Link from "next/link";
import { type LucideIcon, ArrowRight } from "lucide-react";

interface PracticeSkillCardProps {
  href: string;
  title: string;
  description: string;
  badge?: string;
  icon: LucideIcon;
  color: {
    bg: string;
    border: string;
    shadow: string;
    glow: string;
    pill: string;
  };
  tags: string[];
}

export const PracticeSkillCard = ({
  href,
  title,
  description,
  badge,
  icon: Icon,
  color,
  tags,
}: PracticeSkillCardProps) => {
  return (
    <Link
      href={href}
      className="group relative flex flex-col justify-between p-6 sm:p-7 rounded-3xl bg-white dark:bg-slate-900 border-2 border-stone-200 dark:border-slate-800 border-b-[6px] transition-all hover:-translate-y-1 hover:border-b-[8px] active:translate-y-0.5 active:border-b-2 shadow-sm hover:shadow-xl overflow-hidden"
    >
      {/* Subtle hover gradient glow */}
      <div
        className={`absolute top-0 right-0 w-32 h-32 ${color.glow} rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none`}
      />

      <div>
        {/* Card Header: Icon + Badge */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center border-b-4 ${color.bg} ${color.border} shadow-md group-hover:scale-105 transition-transform shrink-0`}
          >
            <Icon
              className="h-7 w-7 text-white drop-shadow-sm"
              strokeWidth={2.5}
            />
          </div>

          {badge ? (
            <span className="bg-sky-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
              {badge}
            </span>
          ) : (
            <div className="w-8 h-8 rounded-full bg-stone-100 dark:bg-slate-800 flex items-center justify-center opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all">
              <ArrowRight className="w-4 h-4 text-stone-500 dark:text-slate-400" />
            </div>
          )}
        </div>

        {/* Title & Description */}
        <h3 className="text-xl font-black text-stone-800 dark:text-slate-100 tracking-tight">
          {title}
        </h3>
        <p className="mt-2 text-stone-500 dark:text-slate-400 font-bold text-xs sm:text-sm leading-relaxed">
          {description}
        </p>
      </div>

      {/* Feature tags */}
      <div className="mt-5 pt-4 border-t border-stone-100 dark:border-slate-800/80 flex items-center gap-1.5 flex-wrap">
        {tags.map((tag) => (
          <span
            key={tag}
            className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-lg ${color.pill}`}
          >
            {tag}
          </span>
        ))}
      </div>
    </Link>
  );
};
