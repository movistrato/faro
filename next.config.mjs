import { withSentryConfig } from "@sentry/nextjs";
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();
/* CSP (Content Security Policy) - Bloqueia iframes de domínios não confiáveis (Um dia futuro preciso colocar o link aqui)*/
/** @type {import('next').NextConfig} */
const nextConfig = {
    experimental: {
        optimizePackageImports: ['lucide-react', 'framer-motion', 'use-sound', 'canvas-confetti', 'date-fns'],
    },
    images: {
        remotePatterns: [
            {
                protocol: "https",
                hostname: "bjoddfyvixlyrhpyxylr.supabase.co",
            },
            {
                protocol: "https",
                hostname: "img.clerk.com",
            },
            {
                protocol: "https",
                hostname: "images.clerk.dev",
            },
            {
                protocol: "https",
                hostname: "res.cloudinary.com",
            },
            {
                protocol: "https",
                hostname: "*.giphy.com",
            },
        ],
    },
    async headers() {
        return [
            {
                source: "/(.*)",
                headers: [
                    {
                        key: "X-Frame-Options",
                        value: "SAMEORIGIN",
                    },
                    {
                        key: "X-Content-Type-Options",
                        value: "nosniff",
                    },
                    {
                        key: "Referrer-Policy",
                        value: "strict-origin-when-cross-origin",
                    },
                    {
                        key: "Strict-Transport-Security",
                        value: "max-age=63072000; includeSubDomains; preload",
                    },
                    {
                        key: "Content-Security-Policy",
                        value: "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline' https://unpkg.com https://*.clerk.com https://*.clerk.accounts.dev https://challenges.cloudflare.com https://cdn.onesignal.com https://api.onesignal.com https://js.stripe.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; worker-src 'self' blob:; img-src 'self' blob: data: https://*.clerk.com https://*.clerk.dev https://*.clerk.accounts.dev https://bjoddfyvixlyrhpyxylr.supabase.co https://res.cloudinary.com https://*.giphy.com https://grainy-gradients.vercel.app; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://unpkg.com https://challenges.cloudflare.com https://*.clerk.com https://*.clerk.dev https://*.clerk.accounts.dev https://*.clerk.services https://clerk-telemetry.com https://*.clerk-telemetry.com https://bjoddfyvixlyrhpyxylr.supabase.co wss://bjoddfyvixlyrhpyxylr.supabase.co https://*.sentry.io https://api.giphy.com https://onesignal.com https://api.onesignal.com https://cdn.onesignal.com https://api.stripe.com; frame-src 'self' https://challenges.cloudflare.com https://js.stripe.com;",
                    },
                ],
            },
        ];
    },
};

const intlConfig = withNextIntl(nextConfig);

const isDev = process.env.NODE_ENV === "development";

export default isDev
  ? intlConfig
  : withSentryConfig(intlConfig, {
      org: "imperador1k",
      project: "duolingo-clone",
      silent: !process.env.CI,
      widenClientFileUpload: true,
      tunnelRoute: "/monitoring",
      webpack: {
        automaticVercelMonitors: true,
        treeshake: {
          removeDebugLogging: true,
        },
      },
    });
