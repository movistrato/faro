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
        findMany: vi.fn(),
      },
    },
    insert: vi.fn(),
  },
}));

import { auth } from "@clerk/nextjs/server";
import { db } from "@/db/drizzle";
import { createNotification } from "@/lib/notifications";
import { sendMessage } from "@/actions/messages";

describe("sendMessage authorization", () => {
  const insertedMessage = {
    id: 1,
    conversationId: "private-conversation",
    senderId: "user-outsider",
    content: "message",
    imageUrl: null,
    type: "text",
    parentMessageId: null,
    createdAt: new Date(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({ userId: "user-outsider" } as never);
    vi.mocked(db.query.conversationParticipants.findFirst).mockResolvedValue(
      undefined,
    );
    vi.mocked(db.query.conversationParticipants.findMany).mockResolvedValue([]);

    const returning = vi.fn().mockResolvedValue([insertedMessage]);
    vi.mocked(db.insert).mockReturnValue({
      values: vi.fn().mockReturnValue({ returning }),
    } as never);
  });

  it("does not insert or notify when the sender is not a participant", async () => {
    await expect(
      sendMessage("private-conversation", "unauthorized"),
    ).rejects.toThrow("Forbidden");

    expect(db.insert).not.toHaveBeenCalled();
    expect(createNotification).not.toHaveBeenCalled();
  });

  it("still sends a message for a conversation participant", async () => {
    vi.mocked(db.query.conversationParticipants.findFirst).mockResolvedValue({
      userId: "user-outsider",
    } as never);

    await expect(
      sendMessage("private-conversation", "message"),
    ).resolves.toMatchObject({ ...insertedMessage, reactions: [] });
    expect(db.insert).toHaveBeenCalledOnce();
  });
});
