import { LOADER_LABELS } from '../loaders';
import { timeAgo } from '../time';
import type { LauncherInstance } from '../types';

const LAUNCHER_LABELS: Record<LauncherInstance['launcher'], string> = {
  modrinth: 'Modrinth App',
  curseforge: 'CurseForge',
  other: 'Folder',
};

export const importable = (i: LauncherInstance) => !i.problem;

function details(i: LauncherInstance) {
  const version = i.mcVersion ? `${i.loader && i.loader !== 'vanilla' ? LOADER_LABELS[i.loader] : 'Minecraft'} ${i.mcVersion}` : null;
  return [
    version,
    i.mods > 0 && `${i.mods} ${i.mods === 1 ? 'mod' : 'mods'}`,
    i.worlds > 0 && `${i.worlds} ${i.worlds === 1 ? 'world' : 'worlds'}`,
    i.lastPlayed && `played ${timeAgo(i.lastPlayed)}`,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** Instances found in other launchers, with a checkbox each. */
export default function LauncherInstances({
  instances,
  picked,
  onToggle,
}: {
  instances: LauncherInstance[];
  picked: Set<string>;
  onToggle: (id: string, on: boolean) => void;
}) {
  // Two instances can share a name (Modrinth App adds " (1)" only to the folder).
  const names = instances.map((i) => i.name);
  const shared = (name: string) => names.indexOf(name) !== names.lastIndexOf(name);

  return (
    <div className="launcher-instances">
      {instances.map((i) => (
        <label key={i.id} className="checkbox launcher-instance" data-disabled={!importable(i) || undefined} title={i.path}>
          <input type="checkbox" checked={picked.has(i.id)} disabled={!importable(i)} onChange={(e) => onToggle(i.id, e.target.checked)} />
          <span className="launcher-instance-text">
            <span className="launcher-instance-name">
              <strong>{i.name}</strong>
              {shared(i.name) && <code>{i.path.split(/[\\/]/).pop()}</code>}
              {i.imported && <span className="launcher-instance-tag">Imported</span>}
            </span>
            <small>{details(i) || 'Empty'}</small>
            {i.problem ? (
              <small className="launcher-instance-problem">{i.problem}</small>
            ) : i.guessed === 'unsure' ? (
              <small className="launcher-instance-note">Couldn’t tell its version, so this is a guess. You can change it after importing.</small>
            ) : i.guessed ? (
              <small className="launcher-instance-note">Version worked out from its logs and mods.</small>
            ) : (
              i.note && <small className="launcher-instance-note">{i.note}</small>
            )}
          </span>
          <span className={`launcher-pill launcher-pill-${i.launcher}`}>{LAUNCHER_LABELS[i.launcher]}</span>
        </label>
      ))}
    </div>
  );
}
