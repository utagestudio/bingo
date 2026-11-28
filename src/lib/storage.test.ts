import { describe, expect, it } from "vitest";
import { createDefaultBoard, createDefaultState, sanitizeState } from "./storage";

describe("storage defaults", () => {
  it.each([
    ["ja", "配信ビンゴ（サンプル）", "新規チャンネル登録", "配信にいいね", "初見さんにコメントをもらう"],
    ["en", "Stream Bingo (Sample)", "Gain a new subscriber", "Get a like on the stream", "Get a comment from a first-time viewer"],
  ] as const)("creates a localized stream bingo sample for %s", (locale, title, subscription, like, comment) => {
    const state = createDefaultState(locale);
    const board = state.boards["board-1"];

    expect(board.name).toBe(title);
    expect(board.items).toHaveLength(24);
    expect(board.rawInput.split("\n").slice(0, 3)).toEqual([
      `${subscription} x5`,
      `${like} x10`,
      comment,
    ]);
    expect(board.layout).toHaveLength(25);
    expect(board.layout[0]).toMatchObject({ label: subscription, currentCount: 0, targetCount: 5 });
    expect(board.layout[1]).toMatchObject({ label: like, currentCount: 0, targetCount: 10 });
    expect(board.layout[2].targetCount).toBeUndefined();
    expect(board.layout[12]).toMatchObject({ type: "free", marked: true });
    expect(board.appearance.cellFontScale).toBe(100);
    expect(state.boards["board-2"].items).toEqual([]);
    expect(state.boards["board-3"].items).toEqual([]);
    expect(state.version).toBe(4);
    expect(state.arrangeMode).toBe(false);
  });

  it("restores an existing Board 1 with a previous sample title and progress", () => {
    const fallback = createDefaultState("en");
    const board = {
      ...fallback.boards["board-1"],
      name: "Faaast Penguin (Sample)",
      rawInput: "Finish 1st in a Tour x3",
      items: [{ id: "default-board-1-item-1", label: "Finish 1st in a Tour", targetCount: 3 }],
      layout: [{
        id: "cell-default-board-1-item-1",
        type: "item",
        itemId: "default-board-1-item-1",
        label: "Finish 1st in a Tour",
        marked: false,
        currentCount: 2,
        targetCount: 3,
      }],
    };

    const restored = sanitizeState(
      { ...fallback, boards: { ...fallback.boards, "board-1": board } },
      fallback,
    );

    expect(restored.boards["board-1"]).toEqual(board);
    expect(createDefaultBoard("board-1", "en").name).toBe("Stream Bingo (Sample)");
  });

  it("migrates v1 edit mode state to v4 arrange mode without losing board data", () => {
    const fallback = createDefaultState("ja");
    const migrated = sanitizeState(
      {
        version: 1,
        activeBoardId: "board-2",
        editMode: true,
        locale: "en",
        boards: {
          "board-1": fallback.boards["board-1"],
          "board-2": {
            ...fallback.boards["board-2"],
            name: "Custom board",
            rawInput: "Alpha\nBeta\nGamma",
            items: [
              { id: "item-a", label: "Alpha" },
              { id: "item-b", label: "Beta" },
              { id: "item-c", label: "Gamma" },
            ],
            layout: [
              {
                id: "cell-item-a",
                type: "item",
                itemId: "item-a",
                label: "Alpha",
                marked: true,
              },
              {
                id: "cell-item-b",
                type: "item",
                itemId: "item-b",
                label: "Beta",
                marked: false,
              },
              {
                id: "cell-item-c",
                type: "item",
                itemId: "item-c",
                label: "Gamma",
                marked: false,
              },
              {
                id: "free-3",
                type: "free",
                label: "Free Space",
                marked: true,
              },
            ],
            appearance: {
              transparentBackground: true,
              theme: "dark",
              displayScale: "compact",
            },
          },
          "board-3": fallback.boards["board-3"],
        },
      },
      fallback,
    );

    expect(migrated.version).toBe(4);
    expect(migrated.activeBoardId).toBe("board-2");
    expect(migrated.locale).toBe("en");
    expect(migrated.arrangeMode).toBe(false);
    expect(migrated.boards["board-2"].name).toBe("Custom board");
    expect(
      migrated.boards["board-2"].layout.find((cell) => cell.itemId === "item-a"),
    ).toMatchObject({
      itemId: "item-a",
      marked: true,
    });
    expect(migrated.boards["board-2"].appearance).toMatchObject({
      transparentBackground: true,
      theme: "dark",
      cellFontScale: 90,
    });
  });

  it("clamps restored cell font scale to the supported range", () => {
    const fallback = createDefaultState("ja");
    const restored = sanitizeState(
      {
        version: 4,
        activeBoardId: "board-1",
        arrangeMode: true,
        locale: "ja",
        boards: {
          "board-1": {
            ...fallback.boards["board-1"],
            appearance: {
              ...fallback.boards["board-1"].appearance,
              cellFontScale: 200,
            },
          },
          "board-2": {
            ...fallback.boards["board-2"],
            appearance: {
              ...fallback.boards["board-2"].appearance,
              cellFontScale: 40,
            },
          },
          "board-3": fallback.boards["board-3"],
        },
      },
      fallback,
    );

    expect(restored.arrangeMode).toBe(true);
    expect(restored.boards["board-1"].appearance.cellFontScale).toBe(140);
    expect(restored.boards["board-2"].appearance.cellFontScale).toBe(80);
  });

  it("restores count cell progress from v4 data", () => {
    const fallback = createDefaultState("ja");
    const restored = sanitizeState(
      {
        version: 4,
        activeBoardId: "board-2",
        arrangeMode: false,
        locale: "ja",
        boards: {
          "board-1": fallback.boards["board-1"],
          "board-2": {
            ...fallback.boards["board-2"],
            rawInput: "Greeting x3",
            items: [{ id: "item-a", label: "Greeting", targetCount: 3 }],
            layout: [
              {
                id: "cell-item-a",
                type: "item",
                itemId: "item-a",
                label: "Greeting",
                marked: false,
                targetCount: 3,
                currentCount: 2,
              },
            ],
          },
          "board-3": fallback.boards["board-3"],
        },
      },
      fallback,
    );

    expect(restored.boards["board-2"].layout[0]).toMatchObject({
      label: "Greeting",
      targetCount: 3,
      currentCount: 2,
      marked: false,
    });
  });
});
