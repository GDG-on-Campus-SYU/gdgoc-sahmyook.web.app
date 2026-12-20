"use client";

import { doc, getDoc, getDocFromServer } from "firebase/firestore";
import { db } from "@/lib/firebase";

export type CurrentGeneration = { generationId: string; label: string };

export const fallbackGeneration: CurrentGeneration = {
  generationId: "2026-2027",
  label: "2026–2027",
};

let currentGenerationRequest: Promise<CurrentGeneration> | null = null;

function parseGenerationPointer(data: Record<string, unknown> | undefined): CurrentGeneration | null {
  if (typeof data?.generationId !== "string" || !data.generationId.trim()) return null;
  const generationId = data.generationId.trim();
  return {
    generationId,
    label: typeof data.label === "string" && data.label.trim() ? data.label.trim() : generationId,
  };
}

export function loadCurrentGeneration() {
  if (!db) return Promise.resolve(fallbackGeneration);
  if (!currentGenerationRequest) {
    currentGenerationRequest = getDoc(doc(db, "generations", "current"))
      .then((snapshot) => (snapshot.exists() ? parseGenerationPointer(snapshot.data()) : null) ?? fallbackGeneration)
      .finally(() => { currentGenerationRequest = null; });
  }
  return currentGenerationRequest;
}

export async function loadAdminCurrentGeneration(): Promise<CurrentGeneration | null> {
  if (!db) return null;
  const snapshot = await getDocFromServer(doc(db, "generations", "current"));
  return snapshot.exists() ? parseGenerationPointer(snapshot.data()) : null;
}
