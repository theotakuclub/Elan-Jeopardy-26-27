/**
 * Keeping a file on disk in step with the game.
 *
 * A page cannot write wherever it likes, so the host picks the file once and
 * the browser hands back a handle it can keep writing to. That handle is
 * remembered in IndexedDB, so after a refresh the same file is one click away
 * rather than a fresh pick — the browser still wants a gesture before it will
 * write again, which is why resuming is a button and not automatic.
 *
 * Everything here is browser plumbing. The game state itself is turned into
 * text by the engine (serializeSave / deserializeSave).
 */

/** The slice of the File System Access API this needs. */
interface WritableHandle {
  readonly name: string;
  createWritable(): Promise<{ write(data: string): Promise<void>; close(): Promise<void> }>;
  getFile(): Promise<File>;
  queryPermission?(descriptor: { mode: 'readwrite' }): Promise<PermissionState>;
  requestPermission?(descriptor: { mode: 'readwrite' }): Promise<PermissionState>;
}

interface FilePickerWindow {
  showSaveFilePicker?: (options: unknown) => Promise<WritableHandle>;
  showOpenFilePicker?: (options: unknown) => Promise<WritableHandle[]>;
}

const picker = window as unknown as FilePickerWindow;

/** Can this browser write to a file the host chooses? Chrome and Edge can. */
export function supportsFileSync(): boolean {
  return typeof picker.showSaveFilePicker === 'function';
}

const PICKER_OPTIONS = {
  suggestedName: 'jeopardy-save.json',
  types: [{ description: 'Jeopardy save', accept: { 'application/json': ['.json'] } }],
};

/** Ask the host where to keep the save. Returns null if they cancel. */
export async function pickSaveFile(suggestedName: string): Promise<WritableHandle | null> {
  if (!picker.showSaveFilePicker) return null;
  try {
    return await picker.showSaveFilePicker({ ...PICKER_OPTIONS, suggestedName });
  } catch {
    return null; // the host pressed cancel
  }
}

/** Ask the host for an existing save to open and then keep writing to. */
export async function pickOpenFile(): Promise<WritableHandle | null> {
  if (!picker.showOpenFilePicker) return null;
  try {
    const [handle] = await picker.showOpenFilePicker({
      types: PICKER_OPTIONS.types,
      multiple: false,
    });
    return handle ?? null;
  } catch {
    return null;
  }
}

/**
 * Is this handle still writable? A handle recalled after a refresh usually is
 * not until the host says so, and the browser only asks during a gesture.
 */
export async function ensureWritable(handle: WritableHandle, ask: boolean): Promise<boolean> {
  if (!handle.queryPermission) return true;
  if ((await handle.queryPermission({ mode: 'readwrite' })) === 'granted') return true;
  if (!ask || !handle.requestPermission) return false;
  return (await handle.requestPermission({ mode: 'readwrite' })) === 'granted';
}

export async function readHandle(handle: WritableHandle): Promise<string> {
  return (await handle.getFile()).text();
}

export async function writeHandle(handle: WritableHandle, text: string): Promise<void> {
  const writable = await handle.createWritable();
  try {
    await writable.write(text);
  } finally {
    await writable.close();
  }
}

/**
 * Hand the host a copy of the game as a file, with no picker and no handle.
 *
 * Autosave is the safety net during the Gala; this is the one before
 * something irreversible — Reset, or opening someone else's save. It works in
 * every browser, including the ones that cannot autosave at all, because an
 * <a download> is all it needs.
 *
 * The text comes from the engine's serializeSave, so a backup is the same
 * file the game writes itself and loads straight back.
 */
export function downloadSave(text: string, filename: string): void {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // Let the click start the download before the blob goes away.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export type { WritableHandle };

/* ------------------------------------------------------------------------ *
 * Remembering the handle across refreshes. A handle is structured-cloneable
 * in Chrome, so IndexedDB can hold it; localStorage cannot.
 * ------------------------------------------------------------------------ */

const DB_NAME = 'elan-jeopardy';
const STORE = 'file-handles';
const KEY = 'save';

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null);
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, 1);
    } catch {
      return resolve(null);
    }
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

function run<T>(db: IDBDatabase, mode: IDBTransactionMode, act: (store: IDBObjectStore) => IDBRequest): Promise<T | null> {
  return new Promise((resolve) => {
    try {
      const request = act(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result as T);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function rememberHandle(handle: WritableHandle): Promise<void> {
  const db = await openDb();
  if (db) await run(db, 'readwrite', (s) => s.put(handle, KEY));
}

export async function recallHandle(): Promise<WritableHandle | null> {
  const db = await openDb();
  if (!db) return null;
  return (await run<WritableHandle>(db, 'readonly', (s) => s.get(KEY))) ?? null;
}

export async function forgetHandle(): Promise<void> {
  const db = await openDb();
  if (db) await run(db, 'readwrite', (s) => s.delete(KEY));
}
