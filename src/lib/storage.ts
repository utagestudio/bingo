import type {
  AppState,
  BingoCell,
  BingoItem,
  BoardId,
  BoardState,
  Locale,
  Theme,
} from "../types/bingo";
import {
  BOARD_IDS,
  CELL_FONT_SCALE_DEFAULT,
  CELL_FONT_SCALE_MAX,
  CELL_FONT_SCALE_MIN,
} from "../types/bingo";
import { parseItemLine } from "./items";
import { buildLayout } from "./layout";

export const STORAGE_KEY = "achievement-bingo:v1";

const DEFAULT_BOARD_1_SAMPLES: Record<
  Locale,
  { name: string; lines: readonly string[] }
> = {
  ja: {
    name: "配信ビンゴ（サンプル）",
    lines: [
      "新規チャンネル登録 x5",
      "配信にいいね x10",
      "初見さんにコメントをもらう",
      "いつもの視聴者が遊びに来る",
      "「こんばんは」と挨拶をもらう x3",
      "コメントに質問をもらう",
      "コメントで絵文字をもらう x5",
      "配信をシェアしてもらう",
      "配信の見どころをクリップにしてもらう",
      "「おめでとう」とコメントをもらう",
      "視聴者から次回の企画案をもらう",
      "チャットで予想してもらう",
      "視聴者にアンケートで投票してもらう x3",
      "コメントでおすすめを教えてもらう",
      "視聴者の質問に答える x3",
      "チャットに「草」か「w」が流れる",
      "視聴者に次にやることを選んでもらう",
      "今日の配信の目標を宣言する",
      "今日の目標をひとつ達成する",
      "今日いちばんの見どころを振り返る",
      "予想外の出来事が起きる",
      "配信中に思わず笑う",
      "次回の配信予定を伝える",
      "「おつかれさま」とコメントをもらう",
    ],
  },
  en: {
    name: "Stream Bingo (Sample)",
    lines: [
      "Gain a new subscriber x5",
      "Get a like on the stream x10",
      "Get a comment from a first-time viewer",
      "A regular viewer drops by",
      "Get a “good evening” in chat x3",
      "Get a question in chat",
      "Get an emoji in chat x5",
      "A viewer shares the stream",
      "A viewer clips a highlight",
      "Get a “congrats” in chat",
      "Get a suggestion for a future stream",
      "Ask chat to make a prediction",
      "Get a vote in a viewer poll x3",
      "Get a recommendation in chat",
      "Answer a viewer question x3",
      "Someone says “LOL” in chat",
      "Let viewers choose what to do next",
      "Announce today’s stream goal",
      "Complete one of today’s goals",
      "Recap today’s biggest highlight",
      "Something unexpected happens",
      "Burst out laughing on stream",
      "Announce the next stream",
      "Get a “thanks for the stream” in chat",
    ],
  },
};

function createDefaultItems(id: BoardId, locale: Locale): BingoItem[] {
  if (id !== "board-1") {
    return [];
  }

  return DEFAULT_BOARD_1_SAMPLES[locale].lines.map((line, index) => ({
    id: `default-board-1-item-${index + 1}`,
    ...parseItemLine(line),
  }));
}

export function createDefaultBoard(id: BoardId, locale: Locale): BoardState {
  const now = new Date().toISOString();
  const items = createDefaultItems(id, locale);
  const rawInput =
    id === "board-1" ? DEFAULT_BOARD_1_SAMPLES[locale].lines.join("\n") : "";

  return {
    id,
    name:
      id === "board-1"
        ? DEFAULT_BOARD_1_SAMPLES[locale].name
        : `Board ${id.split("-")[1]}`,
    rawInput,
    items,
    layout: buildLayout(items),
    updatedAt: now,
    appearance: {
      transparentBackground: false,
      theme: "light",
      cellFontScale: CELL_FONT_SCALE_DEFAULT,
    },
  };
}

export function createDefaultState(locale: Locale): AppState {
  return {
    version: 4,
    activeBoardId: "board-1",
    arrangeMode: false,
    locale,
    boards: {
      "board-1": createDefaultBoard("board-1", locale),
      "board-2": createDefaultBoard("board-2", locale),
      "board-3": createDefaultBoard("board-3", locale),
    },
  };
}

export function getInitialLocale(language: string | undefined): Locale {
  return language?.toLowerCase().startsWith("ja") ? "ja" : "en";
}

export function parseLocale(value: string | null | undefined): Locale | null {
  if (value === "ja" || value === "en") {
    return value;
  }

  return null;
}

export function parseTheme(value: unknown): Theme {
  return value === "dark" ? "dark" : "light";
}

function parseCellFontScale(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.min(
      CELL_FONT_SCALE_MAX,
      Math.max(CELL_FONT_SCALE_MIN, Math.round(value)),
    );
  }

  return CELL_FONT_SCALE_DEFAULT;
}

function migrateDisplayScaleToCellFontScale(value: unknown): number {
  if (value === "compact") {
    return 90;
  }

  if (value === "fit") {
    return 110;
  }

  return CELL_FONT_SCALE_DEFAULT;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function sanitizeItems(value: unknown): BingoItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is Record<string, unknown> => isRecord(item))
    .filter((item) => typeof item.id === "string" && typeof item.label === "string")
    .map((item) => ({
      id: item.id as string,
      label: item.label as string,
      targetCount:
        typeof item.targetCount === "number" &&
        Number.isInteger(item.targetCount) &&
        item.targetCount > 1
          ? item.targetCount
          : undefined,
    }));
}

function sanitizeLayout(value: unknown): BingoCell[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((cell): cell is Record<string, unknown> => isRecord(cell))
    .filter(
      (cell) =>
        (cell.type === "item" || cell.type === "free") &&
        typeof cell.id === "string" &&
        typeof cell.label === "string",
    )
    .map((cell) => ({
      id: cell.id as string,
      type: cell.type as "item" | "free",
      itemId: typeof cell.itemId === "string" ? cell.itemId : undefined,
      label: cell.label as string,
      marked: typeof cell.marked === "boolean" ? cell.marked : false,
      targetCount:
        typeof cell.targetCount === "number" &&
        Number.isInteger(cell.targetCount) &&
        cell.targetCount > 1
          ? cell.targetCount
          : undefined,
      currentCount:
        typeof cell.currentCount === "number" &&
        Number.isInteger(cell.currentCount)
          ? Math.max(0, cell.currentCount)
          : undefined,
    }));
}

function sanitizeBoard(
  value: unknown,
  fallback: BoardState,
): BoardState {
  if (!isRecord(value)) {
    return fallback;
  }

  const rawInput =
    typeof value.rawInput === "string" ? value.rawInput : fallback.rawInput;
  const items = sanitizeItems(value.items);
  const previousLayout = sanitizeLayout(value.layout);
  const layout = buildLayout(items, previousLayout);
  const appearance = isRecord(value.appearance) ? value.appearance : {};

  return {
    ...fallback,
    name: typeof value.name === "string" ? value.name : fallback.name,
    rawInput,
    items,
    layout,
    updatedAt:
      typeof value.updatedAt === "string"
        ? value.updatedAt
        : fallback.updatedAt,
    appearance: {
      transparentBackground:
        typeof appearance.transparentBackground === "boolean"
          ? appearance.transparentBackground
          : fallback.appearance.transparentBackground,
      theme: parseTheme(appearance.theme),
      cellFontScale:
        typeof appearance.cellFontScale === "number"
          ? parseCellFontScale(appearance.cellFontScale)
          : migrateDisplayScaleToCellFontScale(appearance.displayScale),
    },
  };
}

export function sanitizeState(value: unknown, fallback: AppState): AppState {
  if (
    !isRecord(value) ||
    (value.version !== 1 &&
      value.version !== 2 &&
      value.version !== 3 &&
      value.version !== 4) ||
    !isRecord(value.boards)
  ) {
    return fallback;
  }

  const activeBoardId = BOARD_IDS.includes(value.activeBoardId as BoardId)
    ? (value.activeBoardId as BoardId)
    : fallback.activeBoardId;
  const locale = parseLocale(value.locale as string) ?? fallback.locale;
  const arrangeMode =
    (value.version === 2 || value.version === 3 || value.version === 4) &&
    typeof value.arrangeMode === "boolean"
      ? value.arrangeMode
      : false;

  return {
    ...fallback,
    version: 4,
    activeBoardId,
    // v1のeditModeは「初期から開ける」方針に合わないため移行時は通常操作に戻す。
    arrangeMode,
    locale,
    boards: {
      "board-1": sanitizeBoard(value.boards["board-1"], fallback.boards["board-1"]),
      "board-2": sanitizeBoard(value.boards["board-2"], fallback.boards["board-2"]),
      "board-3": sanitizeBoard(value.boards["board-3"], fallback.boards["board-3"]),
    },
  };
}

export function loadState(
  storage: Storage | undefined,
  fallback: AppState,
): AppState {
  if (!storage) {
    return fallback;
  }

  try {
    const storedValue = storage.getItem(STORAGE_KEY);

    if (!storedValue) {
      return fallback;
    }

    return sanitizeState(JSON.parse(storedValue), fallback);
  } catch {
    return fallback;
  }
}

export function saveState(storage: Storage | undefined, state: AppState): void {
  if (!storage) {
    return;
  }

  storage.setItem(STORAGE_KEY, JSON.stringify(state));
}
