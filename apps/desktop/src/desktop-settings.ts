import { readFile, rename, writeFile } from 'node:fs/promises';
import { z } from 'zod';
import type { WindowPlace } from './where-to-open.ts';

/** What the app remembers on this computer, not in the archive (D52). */
export interface DesktopSettings {
  /** The FilmFile folder, as chosen (FF-105). */
  readonly folder?: string;
  /** The folder a download was last saved to (FF-166). */
  readonly downloadFolder?: string;
  /** The folder an export of several frames was last written into (FF-176). */
  readonly exportFolder?: string;
  /** This computer's sync settings, kept here for the service (D120). */
  readonly sync?: SyncSettings;
  /** Where the window was when it was last closed (FF-255). */
  readonly window?: WindowPlace;
}

/** This computer's bucket, name and last finished sync (D120), each null until set. */
export interface SyncSettings {
  readonly bucket: string | null;
  readonly computerName: string | null;
  readonly lastSync: { readonly sync: number; readonly at: string } | null;
}

/** What the service sends to be kept, and what's kept: checked, since it crosses from another process. */
export const syncSettings = z.object({
  bucket: z.string().min(1).nullable(),
  computerName: z.string().min(1).nullable(),
  lastSync: z
    .object({ sync: z.number().int().min(0), at: z.string() })
    .nullable(),
});

const windowPlace = z.object({
  bounds: z.object({
    x: z.number().int(),
    y: z.number().int(),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  }),
  maximised: z.boolean(),
});

// An `archive` from before the FilmFile folder isn't read: the folder is chosen again.
const settingsFile = z.object({
  folder: z.string().min(1).optional(),
  downloadFolder: z.string().min(1).optional(),
  exportFolder: z.string().min(1).optional(),
  // Sync settings that can't be read are set up again, not the rest lost.
  sync: syncSettings.optional().catch(undefined),
  // Nor is a place for the window worth losing the rest for.
  window: windowPlace.optional().catch(undefined),
});

/** The settings saved in `file`, or none if it isn't there or can't be read. */
export async function readSettings(file: string): Promise<DesktopSettings> {
  let text: string;
  try {
    text = await readFile(file, 'utf8');
  } catch {
    return {};
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    // Settings only save a choice, made again by asking.
    return {};
  }
  const parsed = settingsFile.safeParse(json);
  if (!parsed.success) {
    return {};
  }
  const { folder, downloadFolder, exportFolder, sync, window } = parsed.data;
  // An `archive` from before the FilmFile folder says nothing, but a download folder still stands.
  return {
    ...(folder === undefined ? {} : { folder }),
    ...(downloadFolder === undefined ? {} : { downloadFolder }),
    ...(exportFolder === undefined ? {} : { exportFolder }),
    ...(sync === undefined ? {} : { sync }),
    ...(window === undefined ? {} : { window }),
  };
}

/** Saves the settings to `file` in one step, so a crash never leaves half a file. */
export async function saveSettings(
  file: string,
  settings: DesktopSettings,
): Promise<void> {
  const temporary = `${file}.tmp`;
  await writeFile(temporary, `${JSON.stringify(settings, null, 2)}\n`);
  await rename(temporary, file);
}

let updating: Promise<void> = Promise.resolve();

/** Changes some of the settings saved in `file`, keeping the rest. One change at a time, so two at once both last. */
export function updateSettings(
  file: string,
  change: DesktopSettings,
): Promise<void> {
  const updated = updating.then(async () => {
    await saveSettings(file, { ...(await readSettings(file)), ...change });
  });
  // One that fails says so to its own caller, and doesn't stop the next.
  updating = updated.catch(() => undefined);
  return updated;
}
