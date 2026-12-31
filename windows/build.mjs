// Bygger Windowsprogrammet och installationsfilen.
// Kräver Node 22, "npm i @electron/packager @electron/fuses" och makensis (NSIS).
// Kör: node build.mjs <arbetsmapp> [mapp med nedladdad electron-zip]
import { packager } from '@electron/packager';
import { flipFuses, FuseVersion, FuseV1Options as F } from '@electron/fuses';
import { cp, rm, mkdir, readdir, readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const here = import.meta.dirname, root = path.dirname(here), work = path.resolve(process.argv[2]), zips = process.argv[3];
const { version } = JSON.parse(await readFile(path.join(here, 'package.json'), 'utf8')), ELECTRON = '45.8.2';
const src = path.join(work, 'app'); await rm(src, { recursive: true, force: true }); await mkdir(path.join(src, 'game'), { recursive: true });
for (const f of ['main.js', 'preload.js', 'package.json']) await cp(path.join(here, f), path.join(src, f));
for (const f of ['index.html', 'js', 'vendor', 'fonts', 'ljud']) await cp(path.join(root, f), path.join(src, 'game', f), { recursive: true });

const [out] = await packager({
  dir: src, out: path.join(work, 'out'), overwrite: true, platform: 'win32', arch: 'x64', electronVersion: ELECTRON, electronZipDir: zips, asar: true, prune: false, quiet: true,
  name: 'Nattpasset', executableName: 'Nattpasset', icon: path.join(here, 'icon.ico'), appVersion: version, appCopyright: 'Nattpasset',
  win32metadata: { CompanyName: 'Nattpasset', FileDescription: 'Nattpasset', ProductName: 'Nattpasset', InternalName: 'Nattpasset', OriginalFilename: 'Nattpasset.exe' },
});
for (const f of await readdir(path.join(out, 'locales'))) if (!/^(sv|en-US)\.pak/.test(f)) await rm(path.join(out, 'locales', f));
await flipFuses(path.join(out, 'Nattpasset.exe'), { version: FuseVersion.V1, [F.RunAsNode]: false, [F.EnableNodeOptionsEnvironmentVariable]: false, [F.EnableNodeCliInspectArguments]: false, [F.OnlyLoadAppFromAsar]: true });
const exe = path.join(work, 'Nattpasset-installation.exe');
execFileSync('makensis', ['-V2', '-INPUTCHARSET', 'UTF8', `-DVER=${version}`, `-DSRC=${out}`, `-DOUT=${exe}`, 'installer.nsi'], { cwd: here, stdio: 'inherit' });
console.log(exe);
