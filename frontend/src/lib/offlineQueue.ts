/**
 * Offline Mode & Queued Reports Manager.
 *
 * Stores reports created during offline / edge mode in localStorage and
 * synchronizes them when connectivity restores.
 */

import { apiPost } from "@/lib/api";
import type { Report, ReportCreate } from "@/lib/types";

export interface QueuedReportItem {
  id: string;
  payload: ReportCreate;
  queuedAt: string;
  status: "queued" | "syncing" | "failed";
  error?: string;
  acousticSummary?: string;
}

const STORAGE_KEY = "citypulse_offline_queue_v1";
const MODE_KEY = "citypulse_edge_mode_pref";

export type EdgeModePreference = "auto" | "edge" | "cloud";

export function getEdgeModePreference(): EdgeModePreference {
  if (typeof window === "undefined") return "auto";
  return (localStorage.getItem(MODE_KEY) as EdgeModePreference) || "auto";
}

export function setEdgeModePreference(mode: EdgeModePreference) {
  if (typeof window === "undefined") return;
  localStorage.setItem(MODE_KEY, mode);
}

export function getOfflineQueue(): QueuedReportItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function queueOfflineReport(payload: ReportCreate, acousticSummary?: string): QueuedReportItem {
  const queue = getOfflineQueue();
  const item: QueuedReportItem = {
    id: `queue-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    payload,
    queuedAt: new Date().toISOString(),
    status: "queued",
    acousticSummary: acousticSummary || payload.audio_event || "Local Acoustic Report",
  };
  queue.unshift(item);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  window.dispatchEvent(new CustomEvent("offline-queue-changed", { detail: queue }));
  return item;
}

export function removeQueuedItem(id: string) {
  const queue = getOfflineQueue().filter((item) => item.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  window.dispatchEvent(new CustomEvent("offline-queue-changed", { detail: queue }));
}

export function clearOfflineQueue() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new CustomEvent("offline-queue-changed", { detail: [] }));
}

export async function syncOfflineQueue(): Promise<{ synced: number; failed: number }> {
  const queue = getOfflineQueue();
  if (queue.length === 0) return { synced: 0, failed: 0 };

  let synced = 0;
  let failed = 0;
  const remaining: QueuedReportItem[] = [];

  for (const item of queue) {
    try {
      await apiPost<Report>("/reports", item.payload);
      synced++;
    } catch (e) {
      failed++;
      remaining.push({
        ...item,
        status: "failed",
        error: e instanceof Error ? e.message : "Sync network error",
      });
    }
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
  window.dispatchEvent(new CustomEvent("offline-queue-changed", { detail: remaining }));
  return { synced, failed };
}
