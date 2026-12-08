import { describe, expect, it } from 'vitest';
import type { StudioQueryFile, StudioSource } from '../../../shared/native-contracts';
import { deriveRecentFolders, mapQuickAccessRow } from '../home-quick-access';

const source: StudioSource = {
  id: 'src-1',
  label: 'studio-source',
  path: 'K:\\fixtures\\studio-source',
  status: 'ready',
  addedAt: '2026-12-08T12:00:00.000Z',
  lastScanned: '2026-12-08T12:05:00.000Z',
  fileCount: 7,
  folderCount: 3,
  fileTypesCount: 4,
  totalBytes: 800_000,
  categories: [],
  partial: false,
  warnings: [],
};

function row(partial: Partial<StudioQueryFile>): StudioQueryFile {
  return {
    id: 1,
    name: 'readme.md',
    relative: 'nested/readme.md',
    category: 'text',
    uiCategory: 'document',
    size: 21,
    ext: 'md',
    modifiedAt: '2026-12-08T12:05:00.000Z',
    hasThumbnail: false,
    ...partial,
  };
}

describe('home quick access mapping', () => {
  it('maps a measured row without inventing a path or size', () => {
    const item = mapQuickAccessRow(row({}), source);
    expect(item.id).toBe('native-1');
    expect(item.name).toBe('readme.md');
    expect(item.path).toBe('studio-source\\nested');
    expect(item.size).toBe('21 B');
    expect(item.category).toBe('document');
    expect(item.extension).toBe('MD');
    expect(item.isPinned).toBe(false);
  });

  it('keeps the real icon category for spreadsheets, code and images', () => {
    expect(mapQuickAccessRow(row({ uiCategory: 'spreadsheet', ext: 'csv' }), source).category).toBe(
      'spreadsheet'
    );
    expect(mapQuickAccessRow(row({ uiCategory: 'code', ext: 'ts' }), source).category).toBe('code');
    expect(mapQuickAccessRow(row({ uiCategory: 'image', ext: 'png' }), source).category).toBe(
      'picture'
    );
  });

  it('derives recent folders from measured paths only', () => {
    const folders = deriveRecentFolders([
      mapQuickAccessRow(row({ id: 1, relative: 'nested/readme.md' }), source),
      mapQuickAccessRow(row({ id: 2, relative: 'nested/app.ts', modifiedAt: '2026-12-08T12:06:00.000Z' }), source),
      mapQuickAccessRow(row({ id: 3, relative: 'images/image.png' }), source),
    ]);
    expect(folders).toHaveLength(2);
    expect(folders[0].name).toBe('nested');
    expect(folders[0].fileCount).toBe(2);
    expect(folders[1].name).toBe('images');
    expect(folders[1].fileCount).toBe(1);
    expect(folders.every((folder) => folder.category === 'folder')).toBe(true);
  });
});
