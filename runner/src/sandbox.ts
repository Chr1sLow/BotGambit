import { execFile } from 'node:child_process';
import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { Prepare, Slot } from './app.ts';
import type { LaunchSpec } from './uciEngine.ts';

const run = promisify(execFile);

/** System users created in runner/Dockerfile. They have no capabilities and own nothing else. */
const SLOT_UID: Record<Slot, number> = { white: 2001, black: 2002, check: 2003 };

/** In-memory folder (see docker-compose.yml). The rest of the container is read-only. */
const WORK_DIR = '/work';
/** A ready-made Wine folder of about 770 MB, built into the image and never written to. */
const WINE_TEMPLATE = '/opt/wine-template';

/**
 * Makes a Wine folder in `dir` whose files are links into the template. It takes about 2 MB and a
 * moment to create, so every launch starts from a clean Windows and nothing carries over.
 */
const LINK_WINE_FOLDER = `
set -e
cp -as ${WINE_TEMPLATE} prefix
rm -rf prefix/*.reg prefix/.update-timestamp prefix/dosdevices
cp ${WINE_TEMPLATE}/*.reg ${WINE_TEMPLATE}/.update-timestamp prefix/
mkdir prefix/dosdevices
ln -s ../drive_c prefix/dosdevices/c:
ln -s / prefix/dosdevices/z:
`;

export const prepare: Prepare = async (slot, platform, file) => {
  const uid = SLOT_UID[slot];
  // mkdtemp makes the folder readable by its owner only.
  const dir = await mkdtemp(join(WORK_DIR, `${slot}-`));

  const cleanup = async () => {
    // As the slot's user, "every process" (-1) means every process of that user.
    await run('sh', ['-c', 'kill -9 -1'], { uid, gid: uid }).catch(() => {});
    await run('find', ['/tmp', '-mindepth', '1', '-user', String(uid), '-delete']).catch(() => {});
    await rm(dir, { recursive: true, force: true });
  };

  try {
    const program = join(dir, platform === 'windows' ? 'engine.exe' : 'engine');
    await writeFile(program, file);
    await chmod(program, 0o755);

    const env: Record<string, string> = { PATH: '/usr/local/bin:/usr/bin:/bin', HOME: dir, LANG: 'C.UTF-8' };
    if (platform === 'windows') {
      await run('sh', ['-c', LINK_WINE_FOLDER], { cwd: dir });
      Object.assign(env, {
        WINEPREFIX: join(dir, 'prefix'),
        WINEDEBUG: '-all',
        // Turns off .NET and the browser, which would try to download themselves, and the crash
        // debugger, which would keep a crashed engine around instead of letting it exit.
        WINEDLLOVERRIDES: 'mscoree,mshtml,winedbg.exe=',
        XDG_RUNTIME_DIR: '/tmp',
      });
    }
    // -h changes the links themselves, not the template files they point to.
    await run('chown', ['-hR', `${uid}:${uid}`, dir]);

    const base = { cwd: dir, env, uid, gid: uid };
    const spec: LaunchSpec =
      platform === 'windows' ? { ...base, command: 'wine', args: [program] } : { ...base, command: program, args: [] };
    return { spec, cleanup };
  } catch (error) {
    await cleanup();
    throw error;
  }
};
