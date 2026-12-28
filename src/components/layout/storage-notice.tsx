"use client";

import { loadExample } from "@/store/actions";
import { useEvolve } from "@/store/use-evolve";

/** Speaks up only when something about saved entries needs saying. */
export function StorageNotice() {
  const { ready, health, state } = useEvolve();
  if (!ready) return null;

  if (health === "unavailable") {
    return (
      <p role="alert" className="mb-6 rounded-lg bg-terracotta-soft px-4 py-3 text-sm">
        This browser is blocking storage, so nothing you enter will be kept after you close the page. Allow site data for this address to save your entries.
      </p>
    );
  }

  if (health === "corrupt") {
    return (
      <p role="alert" className="mb-6 rounded-lg bg-terracotta-soft px-4 py-3 text-sm">
        Your saved entries could not be read. They have not been deleted. To restore them, import your last backup on the{" "}
        <a href="/profile#backup" className="link">
          Profile page
        </a>
        . Any new entry will replace the unreadable copy.
      </p>
    );
  }

  if (state.sample) {
    return (
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-line-strong px-4 py-2.5 text-sm">
        <p>
          <strong className="font-semibold">Example entries are showing.</strong> They are made up to show how the charts work and are not your data.
        </p>
        <button
          type="button"
          className="min-h-10 font-medium text-forest underline underline-offset-4"
          onClick={() => loadExample(null)}
        >
          Remove the example entries
        </button>
      </div>
    );
  }

  return null;
}
