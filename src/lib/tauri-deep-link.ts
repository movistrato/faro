export interface TauriDeepLinkEvents {
  getCurrent: () => Promise<string[] | null>;
  onOpenUrl: (handler: (urls: string[]) => void) => Promise<() => void>;
}

export function getTauriDeepLinkTarget(
  deepLink: string,
  appOrigin: string,
): string | null {
  let parsedUrl: URL;

  try {
    parsedUrl = new URL(deepLink);
  } catch {
    return null;
  }

  if (parsedUrl.protocol !== "myduolingo:") return null;

  const route = [parsedUrl.hostname, parsedUrl.pathname.replace(/^\/+/, "")]
    .filter(Boolean)
    .join("/");

  if (!route) return null;

  const targetUrl = new URL(appOrigin);
  targetUrl.pathname = `/${route}`;
  targetUrl.search = parsedUrl.search;
  targetUrl.hash = parsedUrl.hash;

  return targetUrl.toString();
}

export function createTauriDeepLinkHandler(
  appOrigin: string,
  navigate: (targetUrl: string) => void,
): (urls: string[]) => void {
  let lastTarget: string | null = null;

  return (urls) => {
    for (const url of urls) {
      const target = getTauriDeepLinkTarget(url, appOrigin);
      if (target && target !== lastTarget) {
        lastTarget = target;
        navigate(target);
        return;
      }
    }
  };
}

export async function registerTauriDeepLinkHandler(
  events: TauriDeepLinkEvents,
  handler: (urls: string[]) => void,
): Promise<() => void> {
  const unlisten = await events.onOpenUrl(handler);

  try {
    const currentUrls = await events.getCurrent();
    if (currentUrls) handler(currentUrls);
  } catch (error) {
    unlisten();
    throw error;
  }

  return unlisten;
}
