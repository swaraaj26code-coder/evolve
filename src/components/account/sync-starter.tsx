"use client";

import { useEffect } from "react";

/** Loads the account code only in browsers that have signed in. */
export function SyncStarter() {
  useEffect(() => {
    try {
      if (localStorage.getItem("evolve.sync.v1")) void import("@/store/sync").then((m) => m.startSync());
    } catch { /* storage is blocked; StorageNotice says so */ }
  }, []);
  return null;
}
