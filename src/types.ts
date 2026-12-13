export type Page = 'profiles' | 'browse' | 'skins' | 'help' | 'settings';

export type ContentKind = 'mod' | 'resourcepack' | 'shader' | 'datapack';

/** Where content lives: a profile's mods/resourcepacks/shaderpacks, or a world's datapacks. */
export interface ContentTarget {
  profileId: string;
  kind: ContentKind;
  /** World folder name; data packs only. */
  world?: string;
}

export interface InstalledContent {
  /** File name in the content folder, without a ".disabled" suffix. */
  fileName: string;
  enabled: boolean;
  size: number;
  title: string;
  versionNumber: string | null;
  /** Modrinth version id, when identified. */
  versionId: string | null;
  /** Modrinth project, when the file was identified. */
  projectId: string | null;
  iconUrl: string | null;
  /** Version number of an available update, from the last update check. */
  updateVersion: string | null;
  /** Kept at this version: updates skip it in this profile. */
  held: boolean;
  /** Left behind when the profile was copied to another version; installed once it has a version for it. */
  waiting: boolean;
  /** When the file was added to the folder. */
  addedAt: string;
}

export interface InstallManyResult {
  items: InstalledContent[];
  installed: string[];
  skipped: { projectId: string; reason: string }[];
}

export interface PerformanceMod {
  projectId: string;
  title: string;
  iconUrl: string | null;
  /** What it does, in a sentence. */
  about: string;
  installed: boolean;
}

export interface ModSetEntry {
  projectId: string;
  kind: 'mod' | 'resourcepack' | 'shader';
  title: string;
  iconUrl: string | null;
}

export interface ModSet {
  id: string;
  name: string;
  entries: ModSetEntry[];
  createdAt: string;
}

export interface ConfigFile {
  /** Relative to the profile folder, like "config/sodium-options.json". */
  path: string;
  size: number;
  modifiedAt: string;
}

export interface ContentSearchHit {
  projectId: string;
  slug: string;
  kind: ContentKind;
  title: string;
  description: string;
  author: string;
  iconUrl: string | null;
  downloads: number;
  follows: number;
  updatedAt: string;
  /** Where it was found. */
  source?: ContentSource;
}

/** Where content comes from. Browse shows both at once by default. */
export type ContentSource = 'modrinth' | 'curseforge';
export type BrowseSource = ContentSource | 'both';

/** How far each source has been paged; null once a source has no more results. */
export interface SearchCursor {
  modrinth: number | null;
  curseforge: number | null;
}

export interface InstallClash {
  slug: string;
  /** The installed mod it clashes with. */
  with: string;
  /** That mod's file, so it can be turned off. */
  file: string;
  /** Has "{title}" where the new mod's name goes. */
  message: string;
}

export interface PendingUpdates {
  updates: { kind: ContentKind; fileName: string; title: string; iconUrl: string | null; from: string | null; to: string }[];
  /** Updates skipped because they're held. */
  held: number;
}

export interface ContentSearchResult {
  total: number;
  hits: ContentSearchHit[];
  /** Pass back to get the next page. */
  cursor: SearchCursor;
  more: boolean;
}

export type PackKind = 'workbench' | 'mrpack' | 'curseforge';

/** A pack file Workbench couldn't download, with the page to get it from. */
export interface MissingPackFile {
  name: string;
  fileName: string;
  url: string;
  /** 'author': the author doesn't allow launchers to download it; 'unsupported': not a mod, resource pack or shader. */
  reason: 'author' | 'unsupported';
}

/** A profile found in another launcher's folders (see launchers.cjs). */
export interface LauncherInstance {
  id: string;
  launcher: 'modrinth' | 'curseforge' | 'other';
  name: string;
  path: string;
  mcVersion: string | null;
  loader: Loader | null;
  loaderVersion: string | null;
  mods: number;
  worlds: number;
  lastPlayed: string | null;
  /** Worked out from logs or mods instead of read from the launcher; 'unsure' when nothing named a version. */
  guessed: 'guessed' | 'unsure' | null;
  /** E.g. a different loader version than the original, which isn't available. */
  note: string | null;
  /** Why it can't be imported; null when it can. */
  problem: string | null;
  /** Already copied into a Workbench profile. */
  imported: boolean;
}

export interface LauncherImportResult {
  profiles: Profile[];
  failed: { name: string; error: string }[];
}

export interface ImportResult {
  profile: Profile;
  missing: MissingPackFile[];
}

/** Extra profile folders/files a .workbench export can include. */
export type ExportItem = 'config' | 'resourcepacks' | 'shaderpacks' | 'options.txt' | 'saves';

export interface ImportProgress {
  label: string;
  done: number;
  total: number;
}

/** `tab` opens a profile on a specific tab (see ProfileTab). */
export type Route =
  | { page: Page }
  | { page: 'profile'; id: string; tab?: string }
  /** `profileId`: start a bug report about that profile. */
  | { page: 'help'; profileId?: string }
  /** id null: a new skin, blank or starting from `base`. */
  | { page: 'skin-editor'; id: string | null; base?: SkinBase };

/** A picture to start a new skin from. */
export interface SkinBase {
  url: string;
  name: string;
  variant: SkinVariant;
}

export type ProfileFolder = 'saves' | 'screenshots' | 'logs' | 'resourcepacks' | 'shaderpacks' | 'mods' | 'crash-reports';

export interface World {
  folder: string;
  /** The name shown in game (level.dat), or the folder name. */
  name: string;
  lastPlayedAt: string;
  gameMode: 'survival' | 'creative' | 'adventure' | 'spectator' | null;
  hardcore: boolean;
  /** Minecraft version it was last played in. */
  version: string | null;
  sizeBytes: number;
  /** data: URL of the world's icon.png, if it has one. */
  icon: string | null;
  backupCount: number;
  lastBackupAt: string | null;
}

export interface WorldBackup {
  id: string;
  /** auto: after playing · manual · restore: taken before restoring another · update: before a modpack update */
  kind: 'auto' | 'manual' | 'restore' | 'update';
  createdAt: string;
  sizeBytes: number;
}

export interface ModpackUpdate {
  current: { versionId: string; versionNumber: string };
  latest: {
    versionId: string;
    versionNumber: string;
    date: string;
    gameVersions: string[];
    changelog: string;
    /** Versions between the current one and this. */
    newerCount: number;
  } | null;
}

export interface SharePreview {
  name: string;
  mcVersion: string;
  loader: Loader;
  loaderVersion: string | null;
  counts: Record<'mod' | 'resourcepack' | 'shader', number>;
}

export type ThemePreference = 'light' | 'dark' | 'system';

export type Loader = 'vanilla' | 'fabric' | 'quilt' | 'forge' | 'neoforge';
export type ModLoader = Exclude<Loader, 'vanilla'>;

export interface VersionSelection {
  mcVersion: string;
  loader: Loader;
  loaderVersion: string | null;
}

export interface Resolution {
  width: number;
  height: number;
}

/** Per-profile overrides; null/empty means "use the global setting". */
/** A profile's own game settings; null means it uses the one from Settings. */
export interface ProfileSettings {
  memoryMb: number | null;
  jvmArgs: string;
  resolution: Resolution | null;
  fullscreen: boolean | null;
  /** An empty string runs nothing for this profile, even if Settings has a command. */
  preLaunchCommand: string | null;
  postExitCommand: string | null;
}

export interface Profile extends VersionSelection {
  id: string;
  name: string;
  settings: ProfileSettings;
  createdAt: string;
  lastPlayedAt: string | null;
  /** When the custom icon was last set (used to refresh it), or null for the default. */
  icon: string | null;
  /** A screenshot's file name, shown on the profile's card in the grid view. */
  cover: string | null;
  playtimeMs: number;
  /** A folder on the profiles page; null when it isn’t in one. */
  group: string | null;
  /** Shown in the sidebar for quick access. */
  pinned: boolean;
  /** The other launcher's folder this profile was copied from. */
  importedFrom?: string | null;
  /** The Modrinth modpack this profile was installed from. */
  pack: { projectId: string; versionId: string; versionNumber: string; title: string } | null;
}

/** port: null for a plain copy; what moved over to the new version; or why that couldn't be done. */
export interface DuplicateResult {
  profile: Profile;
  port: null | { error: string } | { moved: number; missing: PortMissing[] };
}

export interface PortMissing {
  kind: 'mod' | 'resourcepack' | 'shader';
  title: string;
  /** no-version: none for the new version yet; unknown: not on Modrinth, so it couldn't be checked; loader: the copy has no mod loader. */
  reason: 'no-version' | 'unknown' | 'loader';
}

export interface LoaderVersion {
  version: string;
  stable: boolean;
  /** Forge's "recommended" build for this Minecraft version. */
  recommended?: boolean;
}

export interface McVersion {
  id: string;
  type: 'release' | 'snapshot';
  releaseTime: string;
}

export interface Account {
  id: string;
  name: string;
  skinUrl: string | null;
  /** Dev-build offline account (no Microsoft sign-in). */
  offline: boolean;
}

export interface AccountsState {
  configured: boolean;
  activeId: string | null;
  accounts: Account[];
}

export type LauncherOnLaunch = 'keep' | 'minimize' | 'hide';

export interface Settings {
  welcomed: boolean;
  memoryMb: number;
  /** Added before each profile's own Java arguments. */
  jvmArgs: string;
  /** Window size for profiles without their own; null is the game's default. */
  resolution: Resolution | null;
  fullscreen: boolean;
  /** Look over the mods when Play is pressed, and ask first if something’s wrong. */
  checkModsOnLaunch: boolean;
  onLaunch: LauncherOnLaunch;
  preLaunchCommand: string;
  postExitCommand: string;
  autoBackup: boolean;
  backupsToKeep: number;
  discordPresence: boolean;
  discordShowProfile: boolean;
  shareOptions: boolean;
  /** Counted, anonymously, in the number of people using Workbench shown on the website. */
  countMe: boolean;
  downloadThreads: number;
}

/** Bytes used in the data folder. */
export interface StorageUsage {
  profiles: number;
  backups: number;
  java: number;
  shared: number;
}

export interface SystemInfo {
  totalMemoryMb: number;
  dataDir: string;
  /** Whether a CurseForge API key is configured. */
  curseforge: boolean;
  /** Whether a Discord application id is configured, for Rich Presence. */
  discord: boolean;
  /** Whether reports can be sent (a support relay is configured). */
  support: boolean;
  version: string;
  os: string;
  electron: string;
}

export type GameState = 'idle' | 'installing' | 'running';

export interface Progress {
  stage: 'java' | 'loader' | 'files' | 'assets';
  label: string;
  done: number;
  total: number;
}

export interface LaunchStatus {
  state: Exclude<GameState, 'idle'>;
  progress?: Progress;
}

export type GameEvent =
  | { type: 'state'; profileId: string; state: GameState }
  | ({ type: 'progress'; profileId: string } & Progress)
  | { type: 'error'; profileId: string; message: string }
  | { type: 'profiles-changed' }
  | ({ type: 'import-progress' } & ImportProgress)
  | { type: 'crash'; profileId: string; report: CrashReport }
  | { type: 'worlds-backed-up'; profileId: string; count: number }
  | { type: 'open-pack'; path: string }
  | { type: 'support-changed' }
  | { type: 'content-caught-up'; profileId: string; profileName: string; mcVersion: string; titles: string[] }
  | ({ type: 'update' } & UpdateStatus);

export interface UpdateStatus {
  /** 'available': a new version is out but has to be downloaded by hand (Mac). */
  state: 'unsupported' | 'idle' | 'checking' | 'available' | 'downloading' | 'ready' | 'latest' | 'error';
  version?: string;
  percent?: number;
  message?: string;
}

export interface WorkbenchApi {
  platform: string;
  profiles: {
    list(): Promise<Profile[]>;
    /** Moves a profile into a group (null for none) and/or pins it to the sidebar. */
    organize(id: string, patch: { group?: string | null; pinned?: boolean }): Promise<Profile>;
    /** Renames a group on every profile in it; null ungroups them. Resolves to all profiles. */
    renameGroup(from: string, to: string | null): Promise<Profile[]>;
    create(input: { name: string } & VersionSelection): Promise<Profile>;
    setVersion(id: string, selection: VersionSelection): Promise<Profile>;
    updateSettings(id: string, patch: Partial<ProfileSettings>): Promise<Profile>;
    delete(id: string): Promise<void>;
    rename(id: string, name: string): Promise<Profile>;
    worlds(id: string): Promise<World[]>;
    /** Tail of the last launch log, or null if never launched. */
    readLog(id: string): Promise<string | null>;
    openFolder(id: string, sub?: ProfileFolder): Promise<void>;
    /** Opens an image picker; resolves to the updated profile, or null if canceled. */
    setIcon(id: string): Promise<Profile | null>;
    removeIcon(id: string): Promise<Profile>;
    /** Copies the profile's folder and settings into a new profile. */
    /** With a selection, the copy is for that version, and its mods are moved over to their versions for it. */
    duplicate(id: string, name?: string, selection?: VersionSelection): Promise<DuplicateResult>;
  };
  modSets: {
    list(): Promise<ModSet[]>;
    create(name: string, entries: ModSetEntry[]): Promise<ModSet[]>;
    update(id: string, patch: { name?: string; entries?: ModSetEntry[] }): Promise<ModSet[]>;
    remove(id: string): Promise<ModSet[]>;
  };
  configs: {
    list(profileId: string): Promise<ConfigFile[]>;
    read(profileId: string, path: string): Promise<{ text: string; modifiedAt: number }>;
    /** Doesn't write (returns conflict) if the file changed on disk since it was read, unless forced. */
    write(profileId: string, path: string, text: string, baseModifiedAt: number | null, force?: boolean): Promise<{ conflict: boolean; modifiedAt?: number }>;
    reveal(profileId: string, path: string): Promise<void>;
  };
  screenshots: {
    list(profileId: string): Promise<Screenshot[]>;
    remove(profileId: string, fileName: string): Promise<Screenshot[]>;
    setCover(profileId: string, fileName: string | null): Promise<Profile>;
    copy(profileId: string, fileName: string): Promise<void>;
    reveal(profileId: string, fileName: string): Promise<void>;
  };
  diagnose: {
    /** Problems with the profile's enabled mods, read from their metadata. */
    scan(profileId: string): Promise<Problem[]>;
    /** Mods that would clash with what the profile has, by Modrinth slug. */
    installClashes(profileId: string): Promise<InstallClash[]>;
    /** Finds a mod on Modrinth by its mod id and installs it. */
    installDependency(profileId: string, modId: string): Promise<InstalledContent[]>;
    openCrashReport(profileId: string, fileName: string): Promise<void>;
  };
  skins: {
    state(): Promise<SkinState>;
    /** Back to the default skin. */
    reset(): Promise<SkinState>;
    /** null hides the cape. */
    setCape(capeId: string | null): Promise<SkinState>;
    /** The picture behind the 3D player. Each resolves to a version string for the image URL (null if canceled). */
    pickBackground(): Promise<string | null>;
    screenshotBackground(profileId: string, fileName: string): Promise<string>;
    removeBackground(): Promise<void>;
    /** Uploads a library skin as the account's skin. */
    wear(id: string): Promise<SkinState>;
    /** Switches the current skin between wide and slim arms. */
    setVariant(variant: SkinVariant): Promise<SkinState>;
    library(): Promise<LibrarySkin[]>;
    /** Opens a file picker; null if canceled. */
    pick(): Promise<LibrarySkin[] | null>;
    addFiles(filePaths: string[]): Promise<LibrarySkin[]>;
    saveCurrent(): Promise<LibrarySkin[]>;
    update(id: string, patch: { name?: string; variant?: SkinVariant; group?: string | null; capeId?: string | null }): Promise<LibrarySkin[]>;
    remove(id: string): Promise<LibrarySkin[]>;
    /** Renames a group, or ungroups its skins (to: null). */
    renameGroup(from: string, to: string | null): Promise<LibrarySkin[]>;
    /** Saves a PNG (base64) from the editor over a library skin, or as a new one (id null). */
    saveEdited(id: string | null, base64: string, name: string, variant: SkinVariant): Promise<{ id: string | null; library: LibrarySkin[] }>;
  };
  modpacks: {
    /** Modrinth, CurseForge or both (options.source); page on with the result's cursor. */
    search(options: ModpackSearchOptions): Promise<{ total: number; hits: ModpackHit[]; cursor: SearchCursor; more: boolean }>;
    versions(projectId: string): Promise<ModpackVersion[]>;
    /** Installs a version (the newest release by default) as a new profile. */
    install(projectId: string, versionId?: string): Promise<ImportResult>;
    /** For profiles installed from a Modrinth or CurseForge modpack; null for other profiles. */
    checkUpdate(profileId: string): Promise<ModpackUpdate | null>;
    /** Resolves to the updated profile and config files kept because the player edited them. */
    update(profileId: string, versionId: string): Promise<{ profile: Profile; kept: string[]; missing?: MissingPackFile[] }>;
  };
  worlds: {
    rename(profileId: string, folder: string, name: string): Promise<World[]>;
    /** Copies into the same profile (as "… (copy)") or another one. Resolves to the source profile's worlds. */
    copy(profileId: string, folder: string, targetProfileId?: string): Promise<World[]>;
    move(profileId: string, folder: string, targetProfileId: string): Promise<World[]>;
    /** Sends the world to the Recycle Bin. */
    remove(profileId: string, folder: string): Promise<World[]>;
    /** Opens a picker for a world folder or .zip; null if canceled. */
    import(profileId: string, kind: 'folder' | 'zip'): Promise<World[] | null>;
    importPath(profileId: string, filePath: string): Promise<World[]>;
    backups(profileId: string, folder: string): Promise<WorldBackup[]>;
    backup(profileId: string, folder: string): Promise<WorldBackup[]>;
    /** Backs up the world as it is now, then puts the backup in its place. */
    restore(profileId: string, folder: string, backupId: string): Promise<WorldBackup[]>;
    removeBackup(profileId: string, folder: string, backupId: string): Promise<WorldBackup[]>;
    revealBackups(profileId: string, folder: string): Promise<void>;
  };
  share: {
    /** skipped: titles of files that aren't on Modrinth, so can't be in a code. */
    create(profileId: string): Promise<{ code: string; included: number; skipped: string[] }>;
    preview(code: string): Promise<SharePreview>;
    /** failed: how many files couldn't be downloaded. */
    import(code: string): Promise<{ profile: Profile; failed: number }>;
  };
  serverPack: {
    /** Asks where to put it; null if canceled. */
    export(profileId: string): Promise<{ folder: string; modCount: number; clientOnly: string[] } | null>;
  };
  logs: {
    /** Uploads to mclo.gs; resolves to the link. */
    upload(text: string): Promise<string>;
    open(url: string): Promise<void>;
  };
  support: {
    /** Reports sent from this computer, most recent activity first. */
    list(): Promise<SupportTicket[]>;
    /** Exactly what a report sends besides what was typed, for showing before it goes. */
    attachments(options: { profileId?: string; includeLog?: boolean }): Promise<SupportAttachments>;
    create(input: SupportInput): Promise<SupportTicket>;
    send(id: string, text: string): Promise<SupportTicket>;
    /** Checks one report, or all open ones, for replies. */
    refresh(id?: string): Promise<SupportTicket[]>;
    markRead(id: string): Promise<SupportTicket>;
    /** Forgets a report on this computer. */
    remove(id: string): Promise<void>;
  };
  versions: {
    list(): Promise<McVersion[]>;
  };
  loaders: {
    /** Minecraft versions the loader supports. */
    games(loader: ModLoader): Promise<string[]>;
    versions(loader: ModLoader, mcVersion: string): Promise<LoaderVersion[]>;
  };
  accounts: {
    list(): Promise<AccountsState>;
    /** Resolves to null if the sign-in window was closed. */
    login(): Promise<AccountsState | null>;
    logout(id: string): Promise<AccountsState>;
    setActive(id: string): Promise<AccountsState>;
  };
  game: {
    /** `quickPlay` joins a server or opens a world (1.20+) as the game starts. */
    launch(profileId: string, quickPlay?: QuickPlay): Promise<void>;
    stop(profileId: string): Promise<void>;
    status(): Promise<Record<string, Exclude<GameState, 'idle'>>>;
    onEvent(callback: (event: GameEvent) => void): () => void;
  };
  settings: {
    get(): Promise<Settings>;
    set(patch: Partial<Settings>): Promise<Settings>;
    reset(): Promise<Settings>;
  };
  content: {
    list(target: ContentTarget): Promise<InstalledContent[]>;
    openFolder(target: ContentTarget): Promise<void>;
    search(target: ContentTarget, options: SearchOptions): Promise<ContentSearchResult>;
    /** Mods, resource packs and shaders at once, whichever the profile can use. */
    searchAll(profileId: string, options: SearchOptions): Promise<ContentSearchResult>;
    /** Everything on Modrinth, not filtered to any profile. */
    searchAnywhere(kind: ContentKind | 'all', options: SearchOptions): Promise<ContentSearchResult>;
    categories(kind: ContentKind | 'modpack'): Promise<ContentCategory[]>;
    /** Installs a version (the newest compatible one by default) plus required dependencies for mods. Replaces any other installed version. */
    install(target: ContentTarget, projectId: string, versionId?: string): Promise<InstalledContent[]>;
    /** Installs several projects at once; ones with no version for the profile come back in `skipped`. */
    installMany(target: ContentTarget, projectIds: string[]): Promise<InstallManyResult>;
    /** Well-known performance mods available for the profile. */
    performance(profileId: string): Promise<PerformanceMod[]>;
    /** Versions that work on the target, newest first. */
    versions(target: ContentTarget, projectId: string): Promise<ContentVersion[]>;
    /** Holds a file's project at its version (updates skip it), or releases it. */
    setHeld(target: ContentTarget, fileName: string, held: boolean): Promise<InstalledContent[]>;
    /** Checks a profile's mods, resource packs and shaders for updates. */
    pendingUpdates(profileId: string): Promise<PendingUpdates>;
    /** A project's full Modrinth page: description, gallery, links. */
    project(projectId: string): Promise<ProjectDetails>;
    /** Every version of a project, newest first; `fits` says which work on the target, when given. */
    allVersions(projectId: string, target?: ContentTarget): Promise<ProjectVersion[]>;
    /** One version's changelog, for versions listed without one (CurseForge's). */
    versionChangelog(projectId: string, versionId: string): Promise<string>;
    /** Asks Modrinth for newer compatible versions; fills in `updateVersion`. */
    checkUpdates(target: ContentTarget): Promise<InstalledContent[]>;
    /** Changelogs between the installed version and its update. */
    changelog(target: ContentTarget, fileName: string): Promise<Changelog>;
    /** Copies .jar/.zip files from disk into the target folder. */
    addFiles(target: ContentTarget, filePaths: string[]): Promise<InstalledContent[]>;
    /** Copies files of any kind into a profile, sorted by what they are. Resolves to counts per kind. */
    addAny(profileId: string, filePaths: string[]): Promise<Partial<Record<ContentKind, number>>>;
    /** Opens a file picker, then adds like addAny (or into `target`, for data packs); null if canceled. */
    pickFiles(profileId: string, target?: ContentTarget): Promise<Partial<Record<ContentKind, number>> | null>;
    /** Updates the given files, or every file with an update when fileNames is omitted. */
    update(target: ContentTarget, fileNames?: string[]): Promise<InstalledContent[]>;
    remove(target: ContentTarget, fileName: string): Promise<InstalledContent[]>;
    setEnabled(target: ContentTarget, fileName: string, enabled: boolean): Promise<InstalledContent[]>;
  };
  servers: {
    list(profileId: string): Promise<Server[]>;
    add(profileId: string, input: ServerInput): Promise<Server[]>;
    update(profileId: string, index: number, input: ServerInput): Promise<Server[]>;
    remove(profileId: string, index: number): Promise<Server[]>;
    ping(address: string): Promise<ServerStatus>;
  };
  packs: {
    /** Opens a file picker; resolves to the new profile, or null if canceled. */
    import(kind?: PackKind): Promise<ImportResult | null>;
    importFile(filePath: string): Promise<ImportResult>;
    /** Opens a save dialog; resolves to the written path, or null if canceled. */
    export(profileId: string, include: ExportItem[]): Promise<string | null>;
  };
  launchers: {
    /** Modrinth App and CurseForge profiles in their usual folders. */
    scan(): Promise<LauncherInstance[]>;
    /** Asks for a folder and scans it; null if canceled. */
    scanFolder(): Promise<LauncherInstance[] | null>;
    /** Copies scanned instances into new profiles. */
    import(ids: string[]): Promise<LauncherImportResult>;
  };
  /** Absolute path of a file dropped onto the window. */
  pathForFile(file: File): string;
  system: {
    info(): Promise<SystemInfo>;
    openDataFolder(): Promise<void>;
    /** Opens an https link in the browser. */
    openLink(url: string): Promise<void>;
    usage(): Promise<StorageUsage>;
    /** Deletes the downloaded Java runtimes so the next launch fetches them fresh. */
    openCurseForge(url: string): Promise<void>;
    removeJava(): Promise<void>;
    /** A pack file Workbench was opened with, before the window was ready; null after the first call. */
    takeOpenedFile(): Promise<string | null>;
  };
  updates: {
    status(): Promise<UpdateStatus>;
    check(): Promise<UpdateStatus>;
    /** Restarts into a downloaded update; on a Mac, opens the download page for an available one. */
    install(): Promise<void>;
  };
  window: {
    /** Title bar colors, window background and zoom; remembered for the next start. */
    setLook(look: WindowLook): Promise<void>;
  };
  appearance: {
    /** Opens a picker and stores the image; resolves to its version, or null if canceled. */
    pickBackground(): Promise<string | null>;
    removeBackground(): Promise<void>;
  };
}

export interface WindowLook {
  dark: boolean;
  /** #rrggbb */
  background: string;
  sidebar: string;
  text: string;
  zoom: number;
}

declare global {
  interface Window {
    workbench: WorkbenchApi;
  }
}

export type ContentSort = 'relevance' | 'downloads' | 'follows' | 'newest' | 'updated';

export interface SearchOptions {
  query: string;
  offset: number;
  sort?: ContentSort;
  /** A Modrinth category name, e.g. "optimization". */
  category?: string;
  /** Modrinth, CurseForge or both (the default when CurseForge is set up). */
  source?: BrowseSource;
  /** Browsing with no profile: only things for this Minecraft version. */
  gameVersion?: string;
  /** Browsing with no profile: only things for this mod loader. */
  loader?: Exclude<Loader, 'vanilla'>;
  /** From the previous page's result; replaces offset. */
  cursor?: SearchCursor;
}

/** A Modrinth project's page, for the details view. */
export interface ProjectDetails {
  projectId: string;
  slug: string;
  type: string;
  title: string;
  description: string;
  /** Markdown, often with images and some HTML. */
  body: string;
  author: string | null;
  iconUrl: string | null;
  downloads: number;
  follows: number;
  publishedAt: string;
  updatedAt: string;
  categories: string[];
  loaders: string[];
  gameVersions: string[];
  clientSide: 'required' | 'optional' | 'unsupported' | 'unknown';
  serverSide: 'required' | 'optional' | 'unsupported' | 'unknown';
  license: { id: string; name: string; url: string | null } | null;
  /** url is a preview; fullUrl the original image. */
  gallery: { url: string; fullUrl: string; title: string | null; description: string | null }[];
  /** links.modrinth is the project's own page: on CurseForge for CurseForge projects. */
  links: { modrinth: string; source: string | null; issues: string | null; wiki: string | null; discord: string | null };
  source?: ContentSource;
}

export interface ContentCategory {
  name: string;
  /** Group, e.g. "categories", "features", "resolutions", "performance impact". */
  header: string;
}

export type SupportType = 'bug' | 'suggestion' | 'help';

export interface SupportInput {
  type: SupportType;
  title: string;
  text: string;
  contact?: string;
  profileId?: string;
  includeLog?: boolean;
}

export interface SupportAttachments {
  details: string;
  log: { name: string; text: string } | null;
}

export interface SupportMessage {
  id: string;
  from: 'you' | 'staff';
  /** Who replied, for replies from Workbench. */
  name: string | null;
  text: string;
  at: string;
  attachments: { name: string; url: string }[];
}

export interface SupportTicket {
  id: string;
  type: SupportType;
  title: string;
  /** The first message. */
  text: string;
  contact: string;
  details: string;
  logSent: boolean;
  createdAt: string;
  /** Closed on Discord: no more replies. */
  closed: boolean;
  messages: SupportMessage[];
  unread: number;
}

export type QuickPlay = { server: string } | { world: string };

export interface Server {
  /** Position in servers.dat; pass back to update/remove. */
  index: number;
  name: string;
  address: string;
  icon: string | null;
}

export interface ServerInput {
  name: string;
  address: string;
}

export interface ServerStatus {
  latencyMs: number;
  version: string | null;
  players: { online: number; max: number } | null;
  motd: string;
  icon: string | null;
}

export type ProblemFix =
  | { type: 'disable'; fileName: string; label: string }
  | { type: 'install'; modId: string; label: string }
  | { type: 'settings'; label: string };

/** A mod problem found ahead of time, or a likely cause of a crash. */
export interface Problem {
  id: string;
  message: string;
  /** Mod files involved. */
  files: string[];
  fixes: ProblemFix[];
}

export interface CrashReport {
  exitCode: number | null;
  problems: Problem[];
  /** File name in crash-reports/, if the game wrote one. */
  crashReport: string | null;
}

export interface Screenshot {
  fileName: string;
  takenAt: string;
  size: number;
}

export type SkinVariant = 'classic' | 'slim';

export interface Cape {
  id: string;
  alias: string;
  url: string;
  active: boolean;
}

export interface SkinState {
  account: { id: string; name: string };
  /** null when wearing a default skin. */
  skin: { url: string; variant: SkinVariant } | null;
  capes: Cape[];
}

export interface LibrarySkin {
  id: string;
  name: string;
  variant: SkinVariant;
  group: string | null;
  /** Cape worn with this skin: null for none; missing leaves the cape alone. */
  capeId?: string | null;
  addedAt: string;
  /** Set when the editor changed the picture. */
  updatedAt?: string;
}

export interface ChangelogEntry {
  versionNumber: string;
  type: 'release' | 'beta' | 'alpha';
  date: string;
  /** Markdown. */
  changelog: string;
}

export interface Changelog {
  title: string;
  from: string | null;
  to: string | null;
  entries: ChangelogEntry[];
  /** Versions left out of `entries`. */
  more: number;
}

export interface ModpackSearchOptions extends Omit<SearchOptions, 'loader'> {
  loader?: ModLoader;
  gameVersion?: string;
}

export interface ModpackHit {
  projectId: string;
  title: string;
  description: string;
  author: string;
  iconUrl: string | null;
  downloads: number;
  follows: number;
  updatedAt: string;
  loaders: ModLoader[];
  gameVersions: string[];
  source?: ContentSource;
}

export interface ModpackVersion {
  id: string;
  name: string;
  versionNumber: string;
  type: 'release' | 'beta' | 'alpha';
  gameVersions: string[];
  loaders: string[];
  date: string;
}

export interface ContentVersion {
  id: string;
  name: string;
  versionNumber: string;
  type: 'release' | 'beta' | 'alpha';
  date: string;
  downloads: number;
  gameVersions: string[];
  loaders: string[];
  /** Markdown. */
  changelog: string;
}

export interface ProjectVersion extends ContentVersion {
  /** Whether it works on the profile the page was opened from; null when there isn't one. */
  fits: boolean | null;
}
