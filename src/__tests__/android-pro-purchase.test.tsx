import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import messages from "../../messages/en.json";
import { ProModal } from "@/components/modals/pro-modal";
import { ManageSubscriptionButton } from "@/app/(main)/settings/subscription/manage-button";
import * as platform from "@/lib/platform";

vi.mock("@/actions/user-subscription", () => ({
  createStripeUrl: vi.fn(),
}));

vi.mock("@/store/use-pro-modal-store", () => ({
  useProModalStore: () => ({ isOpen: true, closeModal: vi.fn() }),
}));

const renderWithMessages = (element: React.ReactNode) =>
  renderToStaticMarkup(
    createElement(NextIntlClientProvider, { locale: "en", messages }, element),
  );

describe("Android PRO purchase availability", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("replaces the PRO purchase CTA with an explanation in the native Android app", () => {
    vi.spyOn(platform, "isNativeAndroidPlatform").mockReturnValue(true);

    const markup = renderWithMessages(createElement(ProModal));

    expect(markup).toContain("PRO purchases aren");
    expect(markup).not.toContain("SUBSCRIBE TO PRO");
  });

  it("keeps the PRO purchase CTA available outside the native Android app", () => {
    vi.spyOn(platform, "isNativeAndroidPlatform").mockReturnValue(false);

    const markup = renderWithMessages(createElement(ProModal));

    expect(markup).toContain("SUBSCRIBE TO PRO");
    expect(markup).not.toContain("PRO purchases aren");
  });

  it("replaces Stripe subscription management with an explanation on native Android", () => {
    vi.spyOn(platform, "isNativeAndroidPlatform").mockReturnValue(true);

    const markup = renderWithMessages(
      createElement(ManageSubscriptionButton, { isPro: false }),
    );

    expect(markup).toContain("subscription in the Android app");
    expect(markup).not.toContain("SUBSCRIBE NOW");
  });
});
