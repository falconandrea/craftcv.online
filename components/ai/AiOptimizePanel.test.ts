// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useCVStore } from "@/state/store";
import type { AiMessage } from "@/state/types";
import { AiOptimizePanel } from "./AiOptimizePanel";

const { sendAiMessage } = vi.hoisted(() => ({ sendAiMessage: vi.fn() }));
vi.mock("@/lib/ai-client", () => ({ sendAiMessage }));
vi.mock("@/lib/analytics", () => ({ markEditorStarted: vi.fn(), trackAnalyticsEvent: vi.fn() }));

beforeEach(() => {
  vi.stubGlobal("React", React);
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("records the affected sections as they were when the request was sent", async () => {
  useCVStore.setState({ summary: "Summary at request time" });
  sendAiMessage.mockImplementation(async () => {
    // The user keeps editing while the model answers.
    act(() => useCVStore.setState({ summary: "Edited while waiting" }));
    return { content: "Here you go", proposedChanges: { summary: "Proposal" }, groundingStatus: "validated" };
  });
  const onMessagesChange = vi.fn<(messages: AiMessage[]) => void>();
  render(React.createElement(AiOptimizePanel, { messages: [], onMessagesChange }));
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Improve my summary" } });
  fireEvent.click(screen.getByLabelText("Send message"));

  await waitFor(() => expect(onMessagesChange).toHaveBeenCalledTimes(2));
  expect(
    onMessagesChange.mock.lastCall?.[0].at(-1)?.baseSections,
    "set baseSections with snapshotPatchSections(proposedChanges, <CV sent to the model>): without it a stale proposal overwrites newer edits",
  ).toEqual({ summary: "Summary at request time" });
});
