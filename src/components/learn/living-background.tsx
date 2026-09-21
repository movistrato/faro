import { memo } from "react";

/**
 * High-performance atmospheric background.
 * Optimized with pure CSS hardware-accelerated radial gradients to eliminate
 * Framer Motion main-thread overhead, heavy runtime blur convolutions, and external network requests.
 */
export const LivingBackground = memo(function LivingBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none -z-20 overflow-hidden bg-white dark:bg-slate-900 transition-colors duration-300"
    >
      {/* Top-left ambient glow (pure CSS gradient, 0ms compute) */}
      <div className="absolute -top-[15%] -left-[10%] w-[55vw] h-[55vw] max-w-[650px] max-h-[650px] rounded-full bg-[radial-gradient(circle,rgba(88,204,2,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(88,204,2,0.035)_0%,transparent_70%)] will-change-transform" />

      {/* Bottom-right ambient glow */}
      <div className="absolute -bottom-[15%] -right-[10%] w-[60vw] h-[60vw] max-w-[700px] max-h-[700px] rounded-full bg-[radial-gradient(circle,rgba(14,165,233,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(14,165,233,0.03)_0%,transparent_70%)] will-change-transform" />

      {/* Subtle Dot Matrix Pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1.5px,transparent_1.5px)] dark:bg-[radial-gradient(#202f36_1.5px,transparent_1.5px)] [background-size:28px_28px] opacity-40 pointer-events-none" />
    </div>
  );
});
