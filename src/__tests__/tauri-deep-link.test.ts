import { describe, expect, it, vi } from "vitest";
import {
  createTauriDeepLinkHandler,
  getTauriDeepLinkTarget,
  registerTauriDeepLinkHandler,
} from "@/lib/tauri-deep-link";

describe("Tauri deep links", () => {
  it("maps a custom-scheme host to an app route and preserves its query", () => {
    expect(
      getTauriDeepLinkTarget(
        "myduolingo://desktop-auth?token=one-time-token",
        "https://faro.example",
      ),
    ).toBe("https://faro.example/desktop-auth?token=one-time-token");
  });

  it("accepts a path-style deep link and preserves its fragment", () => {
    expect(
      getTauriDeepLinkTarget(
        "myduolingo:///native-callback?state=123#done",
        "https://faro.example",
      ),
    ).toBe("https://faro.example/native-callback?state=123#done");
  });

  it("ignores unsupported schemes and links without a route", () => {
    expect(
      getTauriDeepLinkTarget(
        "https://faro.example/desktop-auth?token=abc",
        "https://faro.example",
      ),
    ).toBeNull();
    expect(
      getTauriDeepLinkTarget("myduolingo://", "https://faro.example"),
    ).toBeNull();
  });

  it("handles a deep link that launched the app before listeners were mounted", async () => {
    let openHandler: ((urls: string[]) => void) | undefined;
    const onOpenUrl = vi.fn(async (handler: (urls: string[]) => void) => {
      openHandler = handler;
      return vi.fn();
    });
    const getCurrent = vi.fn(async () => [
      "myduolingo://desktop-auth?token=initial-token",
    ]);
    const navigate = vi.fn();
    const handler = createTauriDeepLinkHandler(
      "https://faro.example",
      navigate,
    );

    await registerTauriDeepLinkHandler({ getCurrent, onOpenUrl }, handler);

    expect(onOpenUrl).toHaveBeenCalledOnce();
    expect(getCurrent).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith(
      "https://faro.example/desktop-auth?token=initial-token",
    );

    openHandler?.(["myduolingo://desktop-auth?token=initial-token"]);
    expect(navigate).toHaveBeenCalledOnce();
  });
});
