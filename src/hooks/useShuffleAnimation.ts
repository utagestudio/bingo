import { useLayoutEffect, useRef, useState } from "react";
import type { BingoCell, BoardId } from "../types/bingo";

function getItemSlots(stage: HTMLDivElement) {
  return stage.querySelectorAll<HTMLElement>("[data-item-slot]");
}

export function useShuffleAnimation(
  boardId: BoardId,
  cells: BingoCell[],
  shuffleBoard: () => void,
) {
  const stageRef = useRef<HTMLDivElement>(null);
  const pending = useRef<{ boardId: BoardId; positions: Map<string, DOMRect> } | null>(null);
  const [isShuffling, setIsShuffling] = useState(false);

  function shuffle() {
    if (isShuffling) return;

    const stage = stageRef.current;
    if (stage && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const slots = getItemSlots(stage);
      if (slots.length >= 2) {
        pending.current = {
          boardId,
          positions: new Map(Array.from(slots, (slot) => [
            slot.dataset.itemSlot!,
            slot.getBoundingClientRect(),
          ])),
        };
        setIsShuffling(true);
      }
    }
    shuffleBoard();
  }

  useLayoutEffect(() => {
    const snapshot = pending.current;
    pending.current = null;
    const stage = stageRef.current;
    const board = stage?.querySelector(".bingo-board")?.getBoundingClientRect();
    if (!snapshot || snapshot.boardId !== boardId || !stage || !board) {
      setIsShuffling(false);
      return;
    }

    // 並び替え後の枠を描画前に元の位置へ戻し、集合を経て新しい位置へ動かす。
    const animations = Array.from(getItemSlots(stage)).flatMap((slot, index) => {
      const previous = snapshot.positions.get(slot.dataset.itemSlot!);
      if (!previous) return [];

      const next = slot.getBoundingClientRect();
      const from = `translate(${previous.left - next.left}px, ${previous.top - next.top}px)`;
      const center = `translate(${board.left + board.width / 2 - next.left - next.width / 2}px, ${board.top + board.height / 2 - next.top - next.height / 2}px)`;
      const gatherDelay = (index % 7) * 0.02;
      const spreadDelay = ((index * 3 + 2) % 7) * 0.02;
      const zIndex = String(index + 1);
      return slot.animate(
        [
          { transform: from, zIndex, offset: 0 },
          { transform: from, zIndex, offset: gatherDelay, easing: "ease-in" },
          { transform: center, zIndex, offset: 0.36 + gatherDelay },
          { transform: center, zIndex, offset: 0.5 + spreadDelay, easing: "ease-out" },
          { transform: "translate(0, 0)", zIndex, offset: 0.88 + spreadDelay },
        ],
        { duration: 540 },
      );
    });

    let cancelled = false;
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      if (!cancelled) setIsShuffling(false);
    });
    return () => {
      cancelled = true;
      animations.forEach((animation) => animation.cancel());
    };
  }, [boardId, cells]);

  return { stageRef, isShuffling, shuffle };
}
