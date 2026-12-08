/**
 * Quick Access backed by the measured, read-only Files inventory.
 *
 * Nothing here invents a file. Before a source is authorized the panel is
 * empty; after the source is indexed, the five most recent files are mapped
 * with their real relative path, byte size and modified time. Pins are a local
 * UI preference stored on this machine, and the Pinned tab only lists items the
 * user actually pinned.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { StudioQueryFile, StudioSource } from '../../shared/native-contracts';
import { getFilesShell, listFilesSources, queryFilesInventory } from '../files/native';
import { formatBytes } from './home-telemetry';
import type { QuickAccessItem } from './home-ui';

export type QuickAccessRange = '7d' | '30d';

const PIN_STORAGE_KEY = 'knoux.home.quickAccess.pins.v1';
const QUERY_LIMIT = 40;

const CATEGORY_MAP: Record<string, QuickAccessItem['category']> = {
  image: 'picture',
  video: 'video',
  audio: 'audio',
  document: 'document',
  spreadsheet: 'spreadsheet',
  presentation: 'document',
  pdf: 'document',
  ebook: 'document',
  archive: 'archive',
  application: 'archive',
  code: 'code',
  web: 'code',
  design: 'picture',
  font: 'document',
  system: 'document',
  other: 'document',
};

function relativeParts(modifiedAt: string): { en: string; ar: string; ms: number } {
  const ms = new Date(modifiedAt).getTime();
  if (!Number.isFinite(ms)) {
    return { en: 'Unknown date', ar: 'تاريخ غير معروف', ms: 0 };
  }
  const delta = Math.max(0, Date.now() - ms);
  const minutes = Math.floor(delta / 60_000);
  if (minutes < 1) return { en: 'Just now', ar: 'الآن', ms };
  if (minutes < 60) return { en: `${minutes}m ago`, ar: `منذ ${minutes} د`, ms };
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { en: `${hours}h ago`, ar: `منذ ${hours} س`, ms };
  const days = Math.floor(hours / 24);
  if (days < 7) return { en: `${days}d ago`, ar: `منذ ${days} أيام`, ms };
  const date = new Date(ms);
  return {
    en: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    ar: date.toLocaleDateString('ar-EG', { month: 'short', day: 'numeric' }),
    ms,
  };
}

export function mapQuickAccessRow(
  row: StudioQueryFile,
  source: StudioSource
): QuickAccessItem {
  const relative = String(row.relative || row.name || '').replace(/\//g, '\\');
  const segments = relative.split('\\').filter(Boolean);
  segments.pop();
  const parent = segments.join('\\');
  const modified = relativeParts(row.modifiedAt);
  const ext = String(row.ext || '').replace(/^\./, '').toUpperCase();
  return {
    id: `native-${row.id}`,
    name: row.name || relative || `File ${row.id}`,
    path: parent ? `${source.label}\\${parent}` : source.label,
    category: CATEGORY_MAP[row.uiCategory] || 'document',
    size: formatBytes(row.size),
    lastModified: modified.en,
    lastModifiedAr: modified.ar,
    isPinned: false,
    extension: ext || undefined,
    modifiedAtMs: modified.ms,
  };
}

export function deriveRecentFolders(items: QuickAccessItem[]): QuickAccessItem[] {
  const folders = new Map<string, QuickAccessItem & { fileCount: number; latestMs: number }>();
  for (const item of items) {
    const key = item.path;
    const existing = folders.get(key);
    const at = item.modifiedAtMs ?? 0;
    if (existing) {
      existing.fileCount += 1;
      if (at > existing.latestMs) {
        existing.latestMs = at;
        existing.lastModified = item.lastModified;
        existing.lastModifiedAr = item.lastModifiedAr;
      }
      continue;
    }
    const segments = key.split('\\').filter(Boolean);
    folders.set(key, {
      id: `folder:${key}`,
      name: segments[segments.length - 1] || key,
      path: key,
      category: 'folder',
      size: '1 file',
      lastModified: item.lastModified,
      lastModifiedAr: item.lastModifiedAr,
      isPinned: false,
      modifiedAtMs: at,
      fileCount: 1,
      latestMs: at,
    });
  }
  return Array.from(folders.values())
    .sort((a, b) => b.latestMs - a.latestMs)
    .map(({ fileCount, latestMs, ...folder }) => ({
      ...folder,
      fileCount,
    }));
}

function readPins(): Record<string, QuickAccessItem> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PIN_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const pins: Record<string, QuickAccessItem> = {};
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') continue;
      const item = value as Partial<QuickAccessItem>;
      if (typeof item.name !== 'string' || typeof item.path !== 'string') continue;
      pins[id] = {
        id,
        name: item.name,
        path: item.path,
        category: item.category || 'document',
        size: item.size || '—',
        lastModified: item.lastModified || 'Pinned locally',
        lastModifiedAr: item.lastModifiedAr || 'مثبت محليًا',
        isPinned: true,
        extension: typeof item.extension === 'string' ? item.extension : undefined,
        modifiedAtMs: typeof item.modifiedAtMs === 'number' ? item.modifiedAtMs : 0,
      };
    }
    return pins;
  } catch {
    return {};
  }
}

function writePins(pins: Record<string, QuickAccessItem>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      PIN_STORAGE_KEY,
      JSON.stringify(
        Object.fromEntries(
          Object.entries(pins).map(([id, item]) => [
            id,
            {
              name: item.name,
              path: item.path,
              category: item.category,
              size: item.size,
              lastModified: item.lastModified,
              lastModifiedAr: item.lastModifiedAr,
              extension: item.extension,
              modifiedAtMs: item.modifiedAtMs,
            },
          ])
        )
      )
    );
  } catch {
    // A blocked localStorage only loses the personal pin; it never blocks the
    // measured listing.
  }
}

export interface HomeQuickAccess {
  loading: boolean;
  error: string | null;
  hasSource: boolean;
  sourceLabel: string | null;
  files: QuickAccessItem[];
  folders: QuickAccessItem[];
  pinned: QuickAccessItem[];
  togglePin: (item: QuickAccessItem) => void;
  retry: () => void;
}

export function useHomeQuickAccess(range: QuickAccessRange): HomeQuickAccess {
  const [loading, setLoading] = useState(getFilesShell() !== null);
  const [error, setError] = useState<string | null>(null);
  const [hasSource, setHasSource] = useState(false);
  const [sourceLabel, setSourceLabel] = useState<string | null>(null);
  const [files, setFiles] = useState<QuickAccessItem[]>([]);
  const [folders, setFolders] = useState<QuickAccessItem[]>([]);
  const [pins, setPins] = useState<Record<string, QuickAccessItem>>(() => readPins());
  const [retryToken, setRetryToken] = useState(0);
  const sequence = useRef(0);

  useEffect(() => {
    if (!getFilesShell()) {
      setLoading(false);
      return;
    }
    let active = true;
    const run = async () => {
      const ticket = ++sequence.current;
      setLoading(true);
      setError(null);
      try {
        const listed = await listFilesSources();
        if (!active || ticket !== sequence.current) return;
        if (!listed || listed.status !== 'complete' || !Array.isArray(listed.data)) {
          setHasSource(false);
          setSourceLabel(null);
          setFiles([]);
          setFolders([]);
          setError(listed?.error?.message || null);
          return;
        }
        const source =
          listed.data.find((entry) => entry.status === 'ready' || entry.status === 'partial') ??
          null;
        if (!source) {
          setHasSource(false);
          setSourceLabel(null);
          setFiles([]);
          setFolders([]);
          return;
        }
        const days = range === '7d' ? 7 : 30;
        const queried = await queryFilesInventory({
          sourceId: source.id,
          modifiedAfterMs: Date.now() - days * 86_400_000,
          sort: 'modified',
          desc: true,
          limit: QUERY_LIMIT,
        });
        if (!active || ticket !== sequence.current) return;
        if (!queried || queried.status !== 'complete' || !queried.data) {
          setHasSource(true);
          setSourceLabel(source.label);
          setFiles([]);
          setFolders([]);
          setError(queried?.error?.message || 'The measured file query could not be completed.');
          return;
        }
        const rows = queried.data.rows.map((row) => mapQuickAccessRow(row, source));
        setHasSource(true);
        setSourceLabel(source.label);
        setFiles(rows);
        setFolders(deriveRecentFolders(rows));
      } catch (reason) {
        if (!active || ticket !== sequence.current) return;
        setHasSource(false);
        setFiles([]);
        setFolders([]);
        setError(reason instanceof Error ? reason.message : 'The Files index is unavailable.');
      } finally {
        if (active && ticket === sequence.current) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [range, retryToken]);

  const togglePin = useCallback((item: QuickAccessItem) => {
    setPins((previous) => {
      const next = { ...previous };
      if (next[item.id]) delete next[item.id];
      else next[item.id] = { ...item, isPinned: true };
      writePins(next);
      return next;
    });
  }, []);

  const pinned = useMemo(
    () => Object.values(pins).sort((a, b) => (b.modifiedAtMs ?? 0) - (a.modifiedAtMs ?? 0)),
    [pins]
  );

  const decoratedFiles = useMemo(
    () => files.map((file) => ({ ...file, isPinned: Boolean(pins[file.id]) })),
    [files, pins]
  );

  return {
    loading,
    error,
    hasSource,
    sourceLabel,
    files: decoratedFiles,
    folders,
    pinned,
    togglePin,
    retry: () => setRetryToken((value) => value + 1),
  };
}
