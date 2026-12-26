import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@clerk/nextjs/server", () => ({
  auth: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/notifications", () => ({
  createNotification: vi.fn(),
}));

vi.mock("@/lib/subscription", () => ({
  calculateIsPro: vi.fn().mockReturnValue(false),
}));

vi.mock("@/db/drizzle", () => ({
  db: {
    query: {
      conversationParticipants: {
        findFirst: vi.fn(),
      },
      messages: {
        findFirst: vi.fn(),
      },
      messageReactions: {
        findFirst: vi.fn(),
      },
    },
    update: vi.fn(),
    insert: vi.fn(),
    delete: vi.fn(),
  },
}));

import { auth } from "@clerk/nextjs/server";
import { db } from "@/db/drizzle";
import { clearHistory, markAsRead, toggleReaction } from "@/actions/messages";

describe("message side-effect authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({ userId: "user-outsider" } as never);
    vi.mocked(db.query.conversationParticipants.findFirst).mockResolvedValue(
      undefined,
    );
    vi.mocked(db.query.messages.findFirst).mockResolvedValue({
      conversationId: "private-conversation",
    } as never);
    vi.mocked(db.insert).mockReturnValue({
      values: vi.fn().mockResolvedValue([]),
    } as never);
    vi.mocked(db.update).mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([]),
      }),
    } as never);
    vi.mocked(db.delete).mockReturnValue({
      where: vi.fn().mockResolvedValue([]),
    } as never);
  });

  it("does not allow a non-participant to react to a message", async () => {
    await expect(toggleReaction(15, "like")).rejects.toThrow("Forbidden");

    expect(db.query.messageReactions.findFirst).not.toHaveBeenCalled();
    expect(db.insert).not.toHaveBeenCalled();
    expect(db.delete).not.toHaveBeenCalled();
  });

  it("allows a participant to react to a message", async () => {
    vi.mocked(db.query.conversationParticipants.findFirst).mockResolvedValue({
      userId: "user-outsider",
    } as never);

    await expect(toggleReaction(15, "like")).resolves.toEqual({
      success: true,
    });

    expect(db.insert).toHaveBeenCalledOnce();
  });

  it("does not allow a non-participant to change read status", async () => {
    await expect(markAsRead("private-conversation")).rejects.toThrow(
      "Forbidden",
    );

    expect(db.update).not.toHaveBeenCalled();
  });

  it("allows a participant to change read status", async () => {
    vi.mocked(db.query.conversationParticipants.findFirst).mockResolvedValue({
      userId: "user-outsider",
    } as never);

    await expect(markAsRead("private-conversation")).resolves.toEqual({
      success: true,
    });

    expect(db.update).toHaveBeenCalledOnce();
  });

  it("does not allow a non-participant to clear conversation history", async () => {
    await expect(clearHistory("private-conversation")).rejects.toThrow(
      "Forbidden",
    );

    expect(db.update).not.toHaveBeenCalled();
  });

  it("allows a participant to clear conversation history", async () => {
    vi.mocked(db.query.conversationParticipants.findFirst).mockResolvedValue({
      userId: "user-outsider",
    } as never);

    await expect(clearHistory("private-conversation")).resolves.toEqual({
      success: true,
    });

    expect(db.update).toHaveBeenCalledOnce();
  });
});
