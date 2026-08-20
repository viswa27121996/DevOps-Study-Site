"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import clsx from "clsx";
import { Icon } from "@/components/ui/Icon";
import { setFlashcardStatus } from "@/lib/progress/store";
import { useProgress } from "@/lib/progress/useProgress";
import type { FlashcardEntry } from "@/content/schema";

export function Flashcard({ chapterId, card }: { chapterId: string; card: FlashcardEntry }) {
  const [flipped, setFlipped] = useState(false);
  const progress = useProgress();
  const cardId = `${chapterId}:${card.id}`;
  const status = progress.flashcards[cardId]?.status ?? "new";

  return (
    <div className="flex flex-col gap-2">
      <motion.button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        className="relative flex min-h-[9rem] items-center justify-center rounded-xl border border-border-strong bg-surface p-5 text-center"
        style={{ perspective: 800 }}
      >
        <span
          className={clsx(
            "absolute left-3 top-3 h-2 w-2 rounded-full",
            status === "know" && "bg-green",
            status === "revise" && "bg-yellow",
            status === "new" && "bg-fg-subtle/40",
          )}
        />
        <motion.p
          key={flipped ? "back" : "front"}
          initial={{ opacity: 0, rotateX: -90 }}
          animate={{ opacity: 1, rotateX: 0 }}
          transition={{ duration: 0.25 }}
          className={clsx("text-sm", flipped ? "text-fg-muted" : "font-medium text-fg")}
        >
          {flipped ? card.back : card.front}
        </motion.p>
      </motion.button>
      <div className="flex items-center justify-between text-xs">
        <button
          onClick={() => setFlipped((f) => !f)}
          className="flex items-center gap-1 text-fg-subtle hover:text-fg"
        >
          <Icon name="RotateCcw" size={12} /> Flip
        </button>
        <div className="flex gap-2">
          <button
            onClick={() => setFlashcardStatus(cardId, "revise")}
            className="rounded-md border border-yellow/30 px-2 py-1 text-yellow hover:bg-yellow/10"
          >
            Need revision
          </button>
          <button
            onClick={() => setFlashcardStatus(cardId, "know")}
            className="rounded-md border border-green/30 px-2 py-1 text-green hover:bg-green/10"
          >
            I know this
          </button>
        </div>
      </div>
    </div>
  );
}
