const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { ensureDesktopEntry, desktopEntryContent } = require('../app/lib/desktopEntry');

const haveValidator = spawnSync('sh', ['-c', 'command -v desktop-file-validate']).status === 0;
const haveGio = spawnSync('python3', ['-c', "import gi; gi.require_version('Gio', '2.0'); from gi.repository import Gio"]).status === 0;
const iconFile = path.join(__dirname, '..', 'resources', 'icons', 'normal', '512.png');

describe('desktop entry for the AppImage', { skip: process.platform === 'win32' && 'the desktop entry is linux only' }, () => {
    let home;
    let entryFile;
    let iconTarget;
    const env = {};

    beforeEach(() => {
        home = fs.mkdtempSync(path.join(os.tmpdir(), 'gce-desktop-'));
        entryFile = path.join(home, '.local', 'share', 'applications', 'google-chat-electron.desktop');
        iconTarget = path.join(home, '.local', 'share', 'icons', 'hicolor', '512x512', 'apps', 'google-chat-electron.png');
    });

    afterEach(() => fs.rmSync(home, { recursive: true, force: true }));

    const ensure = (appImage, extra = {}) => ensureDesktopEntry({ appImage, iconFile, env, home, ...extra });

    it('creates the entry named after the desktop-entry hint electron sends, and installs the icon', () => {
        const result = ensure('/home/me/Applications/google-chat-electron-1.0.8.AppImage');
        assert.deepEqual(result, { status: 'created', file: entryFile });
        const text = fs.readFileSync(entryFile, 'utf8');
        assert.match(text, /^Exec="\/home\/me\/Applications\/google-chat-electron-1\.0\.8\.AppImage"$/m);
        assert.equal(text.match(/^Icon=(.*)$/m)[1], iconTarget);
        assert.match(text, /^StartupWMClass=google-chat-electron$/m);
        assert.deepEqual(fs.readFileSync(iconTarget), fs.readFileSync(iconFile));
        assert.equal(fs.statSync(entryFile).mode & 0o111, 0);
    });

    it('moves an entry written with a themed icon name to the absolute icon path', () => {
        fs.mkdirSync(path.dirname(entryFile), { recursive: true });
        fs.writeFileSync(entryFile, desktopEntryContent('/home/me/Applications/google-chat-electron.AppImage'));
        assert.match(fs.readFileSync(entryFile, 'utf8'), /^Icon=google-chat-electron$/m);
        assert.equal(ensure('/home/me/Applications/google-chat-electron.AppImage').status, 'updated');
        assert.equal(fs.readFileSync(entryFile, 'utf8').match(/^Icon=(.*)$/m)[1], iconTarget);
    });

    it('leaves an up to date entry untouched', () => {
        ensure('/home/me/Applications/google-chat-electron.AppImage');
        const before = fs.statSync(entryFile).mtimeMs;
        assert.equal(ensure('/home/me/Applications/google-chat-electron.AppImage').status, 'unchanged');
        assert.equal(fs.statSync(entryFile).mtimeMs, before);
    });

    it('follows the AppImage to its new file name after an update', () => {
        ensure('/home/me/Applications/google-chat-electron-1.0.8.AppImage');
        assert.equal(ensure('/home/me/Applications/google-chat-electron-1.0.9.AppImage').status, 'updated');
        assert.match(fs.readFileSync(entryFile, 'utf8'), /^Exec="\/home\/me\/Applications\/google-chat-electron-1\.0\.9\.AppImage"$/m);
    });

    it('does not touch an entry it did not write', () => {
        fs.mkdirSync(path.dirname(entryFile), { recursive: true });
        fs.writeFileSync(entryFile, '[Desktop Entry]\nType=Application\nName=mine\nExec=/usr/bin/mine\n');
        assert.equal(ensure('/home/me/Applications/google-chat-electron.AppImage').status, 'foreign');
        assert.match(fs.readFileSync(entryFile, 'utf8'), /Name=mine/);
    });

    it('honours XDG_DATA_HOME', () => {
        const dataHome = path.join(home, 'data');
        const result = ensure('/home/me/Applications/google-chat-electron.AppImage', { env: { XDG_DATA_HOME: dataHome } });
        assert.equal(result.file, path.join(dataHome, 'applications', 'google-chat-electron.desktop'));
    });

    it('skips without an absolute AppImage path', () => {
        assert.equal(ensure('').status, 'skipped');
        assert.equal(ensure('relative/App.AppImage').status, 'skipped');
        assert.equal(fs.existsSync(entryFile), false);
    });

    it('escapes Exec twice, for the quoting rules and for the key file string', () => {
        ensure('/home/me/My Apps/$weird "name" `x` back\\slash.AppImage');
        const text = fs.readFileSync(entryFile, 'utf8');
        assert.equal(text.match(/^Exec=(.*)$/m)[1], '"/home/me/My Apps/\\\\$weird \\\\"name\\\\" \\\\`x\\\\` back\\\\\\\\slash.AppImage"');
        assert.equal(text.match(/^TryExec=(.*)$/m)[1], '/home/me/My Apps/$weird "name" `x` back\\\\slash.AppImage');
    });

    for (const bad of ['/home/me/100%/google-chat-electron.AppImage', '/home/me/a\nInjected=1/google-chat-electron.AppImage', '/home/me/a\rb.AppImage']) {
        it(`skips a path GLib cannot launch: ${JSON.stringify(bad)}`, () => {
            assert.equal(ensure(bad).status, 'skipped');
            assert.equal(fs.existsSync(entryFile), false);
        });
    }

    it('still writes the entry, with the themed icon name, when the icon cannot be installed', () => {
        const result = ensure('/home/me/Applications/google-chat-electron.AppImage', { iconFile: path.join(home, 'missing.png') });
        assert.equal(result.status, 'created');
        assert.ok(result.iconError);
        assert.match(fs.readFileSync(entryFile, 'utf8'), /^Icon=google-chat-electron$/m);
        assert.deepEqual(fs.readdirSync(path.dirname(entryFile)), ['google-chat-electron.desktop']);
    });

    for (const name of ['plain.AppImage', 'My Apps $weird "name" `x` back\\slash.AppImage']) {
        it(`GLib reads the AppImage path back from Exec: ${name}`, { skip: !haveGio && 'python3 gi (Gio) not installed' }, () => {
            const appImage = path.join(home, name);
            fs.writeFileSync(appImage, '#!/bin/sh\n', { mode: 0o755 });
            const file = path.join(home, 'gio-check.desktop');
            fs.writeFileSync(file, desktopEntryContent(appImage, iconTarget));
            const script = "import sys, gi\ngi.require_version('Gio', '2.0')\nfrom gi.repository import Gio, GLib\ninfo = Gio.DesktopAppInfo.new_from_filename(sys.argv[1])\nprint(GLib.shell_parse_argv(info.get_commandline())[1][0] if info else 'NULL', end='')";
            const res = spawnSync('python3', ['-c', script, file], { encoding: 'utf8' });
            assert.equal(res.stdout, appImage, res.stderr);
        });
    }

    for (const appImage of ['/home/me/Applications/google-chat-electron.AppImage', '/home/me/My Apps/$weird "name" `x` back\\slash.AppImage']) {
        it(`passes desktop-file-validate for ${appImage}`, { skip: !haveValidator && 'desktop-file-validate not installed' }, () => {
            const file = path.join(home, 'check.desktop');
            fs.writeFileSync(file, desktopEntryContent(appImage, '/home/me/.local/share/icons/hicolor/512x512/apps/google-chat-electron.png'));
            const res = spawnSync('desktop-file-validate', [file], { encoding: 'utf8' });
            assert.equal(res.status, 0, res.stdout + res.stderr);
            assert.equal(res.stdout.trim(), '');
        });
    }
});
