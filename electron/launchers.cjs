const fsp = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { createHash } = require('node:crypto');
const profiles = require('./profiles.cjs');
const icons = require('./icons.cjs');
const recover = require('./recover.cjs');
const { getManifest } = require('./launcher/versions.cjs');
const { exists } = require('./store.cjs');

// Profiles made in other launchers, found where those launchers keep them, and copied into new
// Workbench profiles. The other launcher's folders are only ever read.
//
//   Modrinth App   %APPDATA%\ModrinthApp\profiles\<folder>; versions live in app.db (SQLite)
//   CurseForge     %USERPROFILE%\curseforge\minecraft\Instances\<folder>\minecraftinstance.json
//
// Any other folder of instances can be picked by hand; folders without either launcher's
// details get their version worked out from logs and mods, as recover.cjs does.

const LOADERS = new Set(['vanilla', 'fabric', 'quilt', 'forge', 'neoforge']);

// Left behind: per-launch output, the other launcher's own files, and anything Workbench keeps
// in a profile folder (a stray snapshot would confuse rebuilding the profile list).
const SKIP = new Set(['logs', 'crash-reports', '.mixin.out', 'minecraftinstance.json', 'profile.json']);
const skipped = (name) => SKIP.has(name) || name.startsWith('workbench-') || /^hs_err_pid\d+\.log$/.test(name);

const appData = () => process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
const MODRINTH_ROOTS = () => [path.join(appData(), 'ModrinthApp'), path.join(appData(), 'com.modrinth.theseus')];
const CURSEFORGE_INSTANCES = () => path.join(os.homedir(), 'curseforge', 'minecraft', 'Instances');

const readJsonFile = (file) => fsp.readFile(file, 'utf8').then(JSON.parse, () => null);
const subfolders = async (dir) =>
  (await fsp.readdir(dir, { withFileTypes: true }).catch(() => [])).filter((e) => e.isDirectory()).map((e) => path.join(dir, e.name));

// ---------- Reading Modrinth App's database ----------

let sqlPromise = null;
const sql = () => {
  sqlPromise ??= require('sql.js')({ locateFile: (file) => require.resolve(`sql.js/dist/${file}`) });
  return sqlPromise;
};

/** The database as SQLite would see it: committed pages from the write-ahead log laid over the main file. */
function withWal(db, wal) {
  const out = (buf) => {
    // Rollback-journal mode, so sql.js doesn't look for a log of its own.
    buf[18] = 1;
    buf[19] = 1;
    return buf;
  };
  if (!wal || wal.length < 32) return out(Buffer.from(db));
  const magic = wal.readUInt32BE(0);
  if (magic !== 0x377f0682 && magic !== 0x377f0683) return out(Buffer.from(db));
  const bigEndian = magic & 1;
  const pageSize = wal.readUInt32BE(8);
  const [salt1, salt2] = [wal.readUInt32BE(16), wal.readUInt32BE(20)];
  const word = (i) => (bigEndian ? wal.readUInt32BE(i) : wal.readUInt32LE(i));
  // Checksums run on from frame to frame, so a torn or stale frame ends the log.
  let s0 = wal.readUInt32BE(24);
  let s1 = wal.readUInt32BE(28);
  const sum = (from, to) => {
    for (let i = from; i < to; i += 8) {
      s0 = (s0 + word(i) + s1) >>> 0;
      s1 = (s1 + word(i + 4) + s0) >>> 0;
    }
  };
  const pages = new Map();
  let pending = [];
  let size = 0;
  for (let at = 32; at + 24 + pageSize <= wal.length; at += 24 + pageSize) {
    if (wal.readUInt32BE(at + 8) !== salt1 || wal.readUInt32BE(at + 12) !== salt2) break;
    sum(at, at + 8);
    sum(at + 24, at + 24 + pageSize);
    if (wal.readUInt32BE(at + 16) !== s0 || wal.readUInt32BE(at + 20) !== s1) break;
    pending.push([wal.readUInt32BE(at), at + 24]);
    const commit = wal.readUInt32BE(at + 4);
    if (commit) {
      for (const [page, from] of pending) pages.set(page, from);
      pending = [];
      size = commit;
    }
  }
  if (!size) return out(Buffer.from(db));
  const buf = Buffer.alloc(size * pageSize);
  db.copy(buf, 0, 0, Math.min(db.length, buf.length));
  for (const [page, from] of pages) if (page <= size) wal.copy(buf, (page - 1) * pageSize, from, from + pageSize);
  return out(buf);
}

function rows(db, query) {
  const result = db.exec(query)[0];
  if (!result) return [];
  return result.values.map((values) => Object.fromEntries(result.columns.map((c, i) => [c, values[i]])));
}

/** Folder name → { name, mcVersion, loader, loaderVersion, icon, lastPlayed } from app.db; empty if unreadable. */
async function modrinthDetails(root) {
  const file = path.join(root, 'app.db');
  const main = await fsp.readFile(file).catch(() => null);
  if (!main) return new Map();
  const wal = await fsp.readFile(`${file}-wal`).catch(() => null);
  let db;
  try {
    db = new (await sql()).Database(withWal(main, wal));
    const tables = new Set(rows(db, "SELECT name FROM sqlite_master WHERE type = 'table'").map((r) => r.name));
    let found = [];
    if (tables.has('instances') && tables.has('instance_content_sets')) {
      // Newer app versions: an instance can hold several content sets; the applied one, else the newest.
      found = rows(
        db,
        `SELECT i.path, i.name, i.icon_path AS icon, i.last_played AS lastPlayed, i.applied_content_set_id AS applied,
                s.id AS setId, s.game_version AS mcVersion, s.loader, s.loader_version AS loaderVersion, s.modified
           FROM instances i JOIN instance_content_sets s ON s.instance_id = i.id
          ORDER BY s.modified DESC`,
      );
      const best = new Map();
      for (const r of found) {
        const current = best.get(r.path);
        if (!current || (r.setId === r.applied && current.setId !== current.applied)) best.set(r.path, r);
      }
      found = [...best.values()];
    } else if (tables.has('profiles')) {
      found = rows(
        db,
        `SELECT path, name, icon_path AS icon, last_played AS lastPlayed, game_version AS mcVersion,
                mod_loader AS loader, mod_loader_version AS loaderVersion FROM profiles`,
      );
    }
    return new Map(found.map((r) => [String(r.path), r]));
  } catch (err) {
    console.warn(`[launchers] Couldn't read ${file}: ${err.message}`);
    return new Map();
  } finally {
    db?.close();
  }
}

/** Older Modrinth App versions kept each profile's details in profile.json. */
async function legacyModrinthDetails(dir) {
  const meta = (await readJsonFile(path.join(dir, 'profile.json')))?.metadata;
  if (!meta?.game_version) return null;
  return {
    name: meta.name,
    mcVersion: meta.game_version,
    loader: meta.loader,
    loaderVersion: meta.loader_version?.id ?? null,
    icon: meta.icon ?? null,
  };
}

// ---------- CurseForge ----------

async function curseforgeDetails(dir) {
  const info = await readJsonFile(path.join(dir, 'minecraftinstance.json'));
  if (!info) return null;
  const base = info.baseModLoader;
  // "neoforge-21.1.77", "forge-47.3.0", "fabric-0.16.9-1.21.1"
  const match = /^(forge|neoforge|fabric|quilt)-(.+)$/.exec(String(base?.name ?? ''));
  let loaderVersion = match?.[2] ?? null;
  const mcVersion = base?.minecraftVersion || info.gameVersion;
  if (match && (match[1] === 'fabric' || match[1] === 'quilt') && mcVersion) loaderVersion = loaderVersion.replace(`-${mcVersion}`, '');
  return {
    name: info.name,
    mcVersion,
    loader: match?.[1] ?? 'vanilla',
    loaderVersion,
    icon: typeof info.profileImagePath === 'string' ? info.profileImagePath : null,
    lastPlayed: info.lastPlayed ?? null,
  };
}

// ---------- Scanning ----------

// What the last scan found, by id, so imports can only copy folders a scan turned up.
const found = new Map();
const idFor = (dir) => createHash('sha1').update(path.resolve(dir).toLowerCase()).digest('hex').slice(0, 16);

/** A version Workbench can install: unknown Minecraft versions and loaders are reported, not guessed. */
async function checkVersion(details) {
  const loader = String(details.loader ?? 'vanilla').toLowerCase();
  const manifest = await getManifest();
  if (!details.mcVersion || !manifest.versions.some((v) => v.id === details.mcVersion)) {
    return { problem: details.mcVersion ? `Minecraft ${details.mcVersion} isn’t available.` : 'Its Minecraft version is unknown.' };
  }
  if (!LOADERS.has(loader)) return { problem: `Workbench doesn’t support the ${details.loader} loader.` };
  if (loader === 'vanilla') return { selection: { mcVersion: details.mcVersion, loader, loaderVersion: null } };
  const loaderVersion = await recover.realLoaderVersion(loader, details.mcVersion, details.loaderVersion);
  if (!loaderVersion) return { problem: `There’s no ${loader} for Minecraft ${details.mcVersion}.` };
  const swapped = details.loaderVersion && !loaderVersion.endsWith(details.loaderVersion);
  return {
    selection: { mcVersion: details.mcVersion, loader, loaderVersion },
    note: swapped ? `Uses ${loaderVersion} (${details.loaderVersion} isn’t available).` : null,
  };
}

async function describe(dir, launcher, details) {
  const guessed = !details;
  details ??= await recover.guess(dir).catch(() => null);
  const mods = (await fsp.readdir(path.join(dir, 'mods')).catch(() => [])).filter((n) => /\.jar$/i.test(n)).length;
  const worlds = (await subfolders(path.join(dir, 'saves'))).length;
  const checked = details ? await checkVersion(details).catch((err) => ({ problem: err.message })) : { problem: 'Its Minecraft version is unknown.' };
  const id = idFor(dir);
  const entry = {
    id,
    launcher,
    name: String(details?.name || path.basename(dir)).trim().slice(0, 48),
    path: dir,
    ...(checked.selection ?? { mcVersion: details?.mcVersion ?? null, loader: details?.loader ?? null, loaderVersion: null }),
    mods,
    worlds,
    lastPlayed: details?.lastPlayed ? new Date(typeof details.lastPlayed === 'number' && details.lastPlayed < 1e12 ? details.lastPlayed * 1000 : details.lastPlayed).toISOString() : null,
    // Worked out from logs or mods rather than read from the launcher; unsure when nothing named a version.
    guessed: guessed ? (details?.sure ? 'guessed' : 'unsure') : null,
    note: checked.note ?? null,
    problem: checked.problem ?? null,
  };
  found.set(id, { ...entry, selection: checked.selection ?? null, icon: details?.icon ?? null });
  return entry;
}

async function scanModrinth() {
  const results = [];
  for (const root of MODRINTH_ROOTS()) {
    const dirs = await subfolders(path.join(root, 'profiles'));
    if (!dirs.length) continue;
    const details = await modrinthDetails(root);
    for (const dir of dirs) {
      const d = details.get(path.basename(dir)) ?? (await legacyModrinthDetails(dir));
      results.push(await describe(dir, 'modrinth', d));
    }
  }
  return results;
}

async function scanCurseForge(root = CURSEFORGE_INSTANCES()) {
  const results = [];
  for (const dir of await subfolders(root)) {
    const details = await curseforgeDetails(dir);
    if (details) results.push(await describe(dir, 'curseforge', details));
  }
  return results;
}

/** Instances in a folder the player picked: the folder itself, or each folder inside it. */
async function scanFolder(root) {
  const isInstance = async (dir) => (await exists(path.join(dir, 'mods'))) || (await exists(path.join(dir, 'options.txt'))) || (await exists(path.join(dir, 'saves')));
  const describeAny = async (dir) => {
    const cf = await curseforgeDetails(dir);
    if (cf) return describe(dir, 'curseforge', cf);
    const legacy = await legacyModrinthDetails(dir);
    return describe(dir, legacy ? 'modrinth' : 'other', legacy);
  };
  if (await isInstance(root)) return [await describeAny(root)];
  // Prism and MultiMC keep the game one level down, in .minecraft or minecraft.
  const results = [];
  for (const dir of await subfolders(root)) {
    const game = (await isInstance(dir))
      ? dir
      : (await Promise.all(['.minecraft', 'minecraft'].map(async (n) => ((await isInstance(path.join(dir, n))) ? path.join(dir, n) : null)))).find(Boolean);
    if (game) results.push(await describeAny(game));
  }
  return results;
}

/** Everything found, with `imported` set on instances already copied into a profile. */
async function scan(folder = null) {
  found.clear();
  const list = folder ? await scanFolder(folder) : [...(await scanModrinth()), ...(await scanCurseForge())];
  const importedFrom = new Set((await profiles.list()).map((p) => p.importedFrom).filter(Boolean).map((p) => path.resolve(p).toLowerCase()));
  return list
    .map((entry) => ({ ...entry, imported: importedFrom.has(path.resolve(entry.path).toLowerCase()) }))
    .sort((a, b) => String(b.lastPlayed ?? '').localeCompare(String(a.lastPlayed ?? '')) || a.name.localeCompare(b.name));
}

// ---------- Importing ----------

async function copyInto(dir, dest, onProgress, label) {
  const entries = (await fsp.readdir(dir)).filter((name) => !skipped(name));
  let done = 0;
  for (const name of entries) {
    onProgress({ label, done, total: entries.length });
    await fsp.cp(path.join(dir, name), path.join(dest, name), { recursive: true, errorOnExist: false, force: true });
    done++;
  }
  onProgress({ label, done, total: entries.length });
}

/** Copies one scanned instance into a new profile. */
async function importOne(id, onProgress, label) {
  const entry = found.get(id);
  if (!entry) throw new Error('Scan again: that instance wasn’t in the last scan.');
  if (!entry.selection) throw new Error(`${entry.name}: ${entry.problem}`);
  const profile = await profiles.create({ name: entry.name, ...entry.selection });
  try {
    await copyInto(entry.path, profiles.gameDir(profile.id), onProgress, label);
    await profiles.update(profile.id, { importedFrom: entry.path });
    if (entry.icon) {
      const icon = await fsp.readFile(entry.icon).catch(() => null);
      if (icon) await icons.setFromBuffer(profile.id, icon).catch(() => {});
    }
    return profiles.get(profile.id);
  } catch (err) {
    await profiles.remove(profile.id).catch(() => {});
    throw err;
  }
}

/** Imports several scanned instances. Resolves to { profiles, failed: [{ name, error }] }. */
async function importInstances(ids, onProgress) {
  const list = [...new Set(ids.map(String))];
  const imported = [];
  const failed = [];
  for (const [i, id] of list.entries()) {
    const name = found.get(id)?.name ?? 'instance';
    const label = list.length > 1 ? `Copying ${name} (${i + 1} of ${list.length})` : `Copying ${name}`;
    try {
      imported.push(await importOne(id, onProgress, label));
    } catch (err) {
      failed.push({ name, error: err.message });
    }
  }
  return { profiles: imported, failed };
}

module.exports = { scan, importInstances, withWal };
