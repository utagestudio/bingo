import {
  DndContext,
  pointerWithin,
  rectIntersection,
  type CollisionDetection,
  type DragEndEvent,
} from "@dnd-kit/core";
import type { CSSProperties } from "react";
import type { BingoCell, CellVisualStatus } from "../../types/bingo";
import { BoardCell } from "../BoardCell/BoardCell";

const findDropTarget: CollisionDetection = (args) =>
  args.pointerCoordinates ? pointerWithin(args) : rectIntersection(args);

type BingoBoardProps = {
  boardSize: number;
  cells: BingoCell[];
  visualStatuses: Record<string, CellVisualStatus>;
  arrangeMode: boolean;
  isShuffling: boolean;
  cellFontScale: number;
  onReorder: (activeCellId: string, overCellId: string) => void;
  onAdvanceCell: (cell: BingoCell) => void;
  onDecrementCell: (cell: BingoCell) => void;
};

function getFontSettings(boardSize: number): { fontSize: number; maxLines: number } {
  if (boardSize <= 1) {
    return { fontSize: 48, maxLines: 3 };
  }

  if (boardSize === 2) {
    return { fontSize: 38, maxLines: 3 };
  }

  if (boardSize === 3) {
    return { fontSize: 30, maxLines: 3 };
  }

  if (boardSize === 4) {
    return { fontSize: 24, maxLines: 3 };
  }

  if (boardSize === 5) {
    return { fontSize: 20, maxLines: 3 };
  }

  return { fontSize: 16, maxLines: 2 };
}

export function BingoBoard({
  boardSize,
  cells,
  visualStatuses,
  arrangeMode,
  isShuffling,
  cellFontScale,
  onReorder,
  onAdvanceCell,
  onDecrementCell,
}: BingoBoardProps) {
  const { fontSize, maxLines } = getFontSettings(boardSize);
  const scaledFontSize = Math.round(fontSize * (cellFontScale / 100));
  const boardStyle = {
    "--board-size": boardSize,
  } as CSSProperties;

  function handleDragEnd(event: DragEndEvent) {
    if (!arrangeMode || isShuffling || !event.over || event.active.id === event.over.id) {
      return;
    }

    onReorder(String(event.active.id), String(event.over.id));
  }

  return (
    <DndContext
      key={isShuffling ? "shuffling" : "ready"}
      collisionDetection={findDropTarget}
      onDragEnd={handleDragEnd}
    >
      <section
        className="bingo-board"
        style={boardStyle}
        aria-label="Bingo board"
        inert={isShuffling}
      >
        {cells.map((cell) => (
          <BoardCell
            key={cell.id}
            cell={cell}
            visualStatus={visualStatuses[cell.id] ?? "normal"}
            arrangeMode={arrangeMode}
            dragDisabled={isShuffling}
            fontSize={scaledFontSize}
            maxLines={maxLines}
            onAdvanceCell={onAdvanceCell}
            onDecrementCell={onDecrementCell}
          />
        ))}
      </section>
    </DndContext>
  );
}
