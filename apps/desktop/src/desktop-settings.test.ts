import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import {
  readSettings,
  saveSettings,
  updateSettings,
} from './desktop-settings.ts';

let folder = '';
let file = '';

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), 'filmfile-settings-'));
  file = path.join(folder, 'settings.json');
});

afterEach(() => {
  rmSync(folder, { recursive: true, force: true });
});

test('has no folder before one is chosen', async () => {
  expect(await readSettings(file)).toEqual({});
});

test('remembers the FilmFile folder chosen', async () => {
  await saveSettings(file, { folder: '/Volumes/Photos/FilmFile' });

  expect(await readSettings(file)).toEqual({
    folder: '/Volumes/Photos/FilmFile',
  });
  expect(readFileSync(file, 'utf8')).toBe(
    '{\n  "folder": "/Volumes/Photos/FilmFile"\n}\n',
  );
});

test('ignores the archive an earlier version remembered', async () => {
  writeFileSync(file, '{ "archive": "/Volumes/Photos/archive" }');

  expect(await readSettings(file)).toEqual({});
});

test('starts afresh from settings it can’t read', async () => {
  writeFileSync(file, '{ "folder": 12 ');

  expect(await readSettings(file)).toEqual({});
});

test('remembers the folder downloads were last saved to, beside the FilmFile folder', async () => {
  await saveSettings(file, { folder: '/Volumes/Photos/FilmFile' });

  await updateSettings(file, { downloadFolder: '/Users/ben/Pictures/Iceland' });
  await updateSettings(file, { exportFolder: '/Volumes/Prints' });
  await updateSettings(file, { folder: '/Volumes/Other/FilmFile' });

  expect(await readSettings(file)).toEqual({
    folder: '/Volumes/Other/FilmFile',
    downloadFolder: '/Users/ben/Pictures/Iceland',
    exportFolder: '/Volumes/Prints',
  });
});

test('keeps the sync settings beside the rest, and drops only those it can’t read', async () => {
  const sync = {
    bucket: 'backup-pirt',
    computerName: 'Studio',
    lastSync: { sync: 2, at: '2026-11-16T14:02:00.000Z' },
  };
  await saveSettings(file, { folder: '/Volumes/Photos/FilmFile' });
  await updateSettings(file, { sync });

  expect(await readSettings(file)).toEqual({
    folder: '/Volumes/Photos/FilmFile',
    sync,
  });

  writeFileSync(
    file,
    JSON.stringify({ folder: '/Volumes/Photos/FilmFile', sync: { bucket: 3 } }),
  );
  expect(await readSettings(file)).toEqual({
    folder: '/Volumes/Photos/FilmFile',
  });
});

test('remembers the window’s place, and drops only that if it can’t be read', async () => {
  const window = {
    bounds: { x: -900, y: 40, width: 1100, height: 700 },
    maximised: true,
  };
  await saveSettings(file, { folder: '/Volumes/Photos/FilmFile', window });
  expect(await readSettings(file)).toEqual({
    folder: '/Volumes/Photos/FilmFile',
    window,
  });

  for (const nonsense of [
    7,
    { bounds: { x: 0 } },
    { ...window, bounds: { ...window.bounds, width: 0 } },
  ]) {
    writeFileSync(
      file,
      JSON.stringify({ folder: '/Volumes/Photos/FilmFile', window: nonsense }),
    );
    expect(await readSettings(file)).toEqual({
      folder: '/Volumes/Photos/FilmFile',
    });
  }
});

test('keeps every change made at once', async () => {
  await Promise.all([
    updateSettings(file, { folder: '/Volumes/Photos/FilmFile' }),
    updateSettings(file, { downloadFolder: '/Volumes/Prints' }),
    updateSettings(file, { exportFolder: '/Volumes/Web' }),
  ]);

  expect(await readSettings(file)).toEqual({
    folder: '/Volumes/Photos/FilmFile',
    downloadFolder: '/Volumes/Prints',
    exportFolder: '/Volumes/Web',
  });
});
