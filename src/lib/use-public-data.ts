"use client";

import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { readPublicCollection, readPublicDocument, validDocumentId } from "@/lib/public-archive";

export function usePublicCollection<T>(
  collectionName: string,
  visibilityField: "published" | "visible" = "published",
  enabled = true,
  featuredCount = 0,
) {
  const key = `${collectionName}/${visibilityField}/${featuredCount}`;
  const [state, setState] = useState<{ key: string; items: T[]; cached: boolean; loaded: boolean; error: boolean }>();
  const [attempt, setAttempt] = useState(0);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    if (!db || !enabled) return;
    let active = true;

    readPublicCollection<T>(db, collectionName, visibilityField, featuredCount)
      .then((result) => {
        if (!active) return;
        setState({ key, items: result.items, cached: result.cached, loaded: true, error: false });
      })
      .catch(() => {
        if (!active) return;
        setState((previous) => previous?.key === key && previous.loaded
          ? { ...previous, cached: true, error: true }
          : { key, items: [], cached: false, loaded: false, error: true });
      })
      .finally(() => { if (active) setRetrying(false); });

    return () => { active = false; };
  }, [collectionName, visibilityField, enabled, attempt, featuredCount, key]);

  const retry = () => {
    setRetrying(true);
    setAttempt((value) => value + 1);
  };
  if (!db || !enabled) return { items: [] as T[], cached: false, loading: false, error: false, retry };
  const current = state?.key === key ? state : undefined;
  return {
    items: current?.items ?? ([] as T[]),
    cached: current?.cached ?? false,
    loading: !current || (retrying && !current.loaded),
    error: Boolean(current?.error && !current.loaded),
    retry,
  };
}

export function usePublicDocument<T>(collectionName: string, id: string | null, lookupSlug = false) {
  const [result, setResult] = useState<{ key: string; item?: T; error: boolean }>();
  const [attempt, setAttempt] = useState(0);
  const key = `${collectionName}/${lookupSlug ? "slug" : "id"}/${id ?? ""}`;

  useEffect(() => {
    if (!db || !validDocumentId(id)) return;

    let active = true;
    readPublicDocument<T>(db, collectionName, id, lookupSlug)
      .then((item) => {
        if (active) setResult({ key, item, error: false });
      })
      .catch(() => {
        if (active) setResult({ key, error: true });
      });

    return () => { active = false; };
  }, [collectionName, id, key, attempt, lookupSlug]);

  const retry = () => { setResult(undefined); setAttempt((value) => value + 1); };
  if (!db) return { item: undefined, loading: false, error: false, retry };
  if (!validDocumentId(id)) return { item: undefined, loading: false, error: false, retry };
  return {
    item: result?.key === key ? result.item : undefined,
    loading: result?.key !== key,
    error: result?.key === key && result.error,
    retry,
  };
}
