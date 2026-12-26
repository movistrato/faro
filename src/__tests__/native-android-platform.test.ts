import { beforeEach, describe, expect, it, vi } from "vitest";

const capacitor = vi.hoisted(() => ({
  getPlatform: vi.fn(),
  isNativePlatform: vi.fn(),
}));

vi.mock("@capacitor/core", () => ({ Capacitor: capacitor }));

import { isNativeAndroidPlatform } from "@/lib/platform";

describe("isNativeAndroidPlatform", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("recognizes the native Android app", () => {
    capacitor.isNativePlatform.mockReturnValue(true);
    capacitor.getPlatform.mockReturnValue("android");

    expect(isNativeAndroidPlatform()).toBe(true);
  });

  it("does not mistake the Android browser for the native app", () => {
    capacitor.isNativePlatform.mockReturnValue(false);
    capacitor.getPlatform.mockReturnValue("android");

    expect(isNativeAndroidPlatform()).toBe(false);
  });

  it("does not classify other native platforms as Android", () => {
    capacitor.isNativePlatform.mockReturnValue(true);
    capacitor.getPlatform.mockReturnValue("ios");

    expect(isNativeAndroidPlatform()).toBe(false);
  });
});
