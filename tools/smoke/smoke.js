const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { sleep, freePorts, waitFor, devtools } = require('../lib/helpers');

const REPO = path.resolve(__dirname, '../..');
const ELECTRON = path.join(REPO, 'node_modules/electron/dist', process.platform === 'darwin' ? 'Electron.app/Contents/MacOS/Electron' : 'electron');
const args = process.argv.slice(2);
const appIndex = args.indexOf('--app');
const APP = appIndex >= 0 ? path.resolve(args[appIndex + 1]) : null;
const OUT = path.resolve(args.find((a, i) => !a.startsWith('--') && (appIndex < 0 || i !== appIndex + 1)) || 'smoke-out');
const VARIANT = APP ? `packaged app (${path.basename(APP)})` : 'source checkout';
const IS_LINUX = process.platform === 'linux';
const IS_MAC = process.platform === 'darwin';
const IS_APPIMAGE = Boolean(APP && /\.AppImage$/.test(APP));

if (!IS_LINUX && !IS_MAC) {
    console.error('linux and macOS only');
    process.exit(2);
}
if (!APP && !fs.existsSync(ELECTRON)) {
    console.error(`no electron binary at ${ELECTRON}, run: npx install-electron --no`);
    process.exit(2);
}

fs.mkdirSync(OUT, { recursive: true });
const base = fs.mkdtempSync(path.join(os.tmpdir(), 'gce-smoke-'));
const userData = path.join(base, 'userdata');
const dataHome = path.join(base, 'data');
const children = [];
const results = [];
const notes = [];

const check = (name, ok, detail = '') => {
    results.push({ name, ok: Boolean(ok), detail });
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`);
};
const note = (text) => {
    notes.push(text);
    console.log(`NOTE ${text}`);
};

const haveCommand = (cmd) => spawnSync('sh', ['-c', `command -v ${cmd}`]).status === 0;
const busAvailable = IS_LINUX && Boolean(process.env.DBUS_SESSION_BUS_ADDRESS) && haveCommand('dbus-monitor');
const fuseAvailable = IS_LINUX && fs.existsSync('/dev/fuse') && /libfuse\.so\.2/.test(spawnSync('ldconfig', ['-p'], { encoding: 'utf8' }).stdout || '');

const notificationServerOnBus = () => ['ListNames', 'ListActivatableNames'].some((method) => {
    const r = spawnSync('dbus-send', ['--session', '--print-reply', '--dest=org.freedesktop.DBus', '/org/freedesktop/DBus', `org.freedesktop.DBus.${method}`], { encoding: 'utf8' });
    return r.status === 0 && r.stdout.includes('"org.freedesktop.Notifications"');
});

const dbusMonitor = (rule) => {
    const proc = spawn('dbus-monitor', ['--session', rule], { stdio: ['ignore', 'pipe', 'ignore'] });
    let text = '';
    proc.stdout.on('data', (d) => { text += d; });
    children.push(proc);
    return { text: () => text };
};

const appEnv = () => {
    const env = { ...process.env, XDG_DATA_HOME: dataHome };
    delete env.APP_ENV;
    delete env.CHROME_DESKTOP;
    if (appRun) {
        env.APPIMAGE = APP;
    }
    return env;
};

let appRun = null;
const extractAppImage = () => {
    const r = spawnSync(APP, ['--appimage-extract'], { cwd: base, stdio: 'ignore' });
    if (r.status !== 0) {
        throw new Error(`${APP} --appimage-extract failed with ${r.status}`);
    }
    return path.join(base, 'squashfs-root', 'AppRun');
};

const launch = (extra, logName) => {
    const flags = [`--user-data-dir=${userData}`, ...(IS_LINUX ? ['--no-sandbox'] : []), ...extra];
    const proc = spawn(appRun || APP || ELECTRON, APP ? flags : [REPO, ...flags], {
        env: appEnv(),
        stdio: ['ignore', fs.openSync(path.join(OUT, `${logName}.log`), 'w'), fs.openSync(path.join(OUT, `${logName}.err`), 'w')],
    });
    children.push(proc);
    return proc;
};

const screenshot = async (page, name) => {
    try {
        const r = await page.send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(OUT, `${name}.png`), Buffer.from(r.result.data, 'base64'));
    } catch (e) {
        note(`screenshot ${name} failed: ${e.message}`);
    }
};

(async () => {
    if (IS_APPIMAGE && !fuseAvailable) {
        appRun = extractAppImage();
        note('no FUSE: the AppImage runs extracted, with APPIMAGE set by the test');
    }
    fs.mkdirSync(userData, { recursive: true });
    fs.writeFileSync(path.join(userData, 'default.json'), JSON.stringify({ 'app.first_run': 0, 'app.version': '0.0.1', 'app.url': 'https://mail.google.com/chat/u/1/' }));

    const notifyMonitor = busAvailable ? dbusMonitor("interface='org.freedesktop.Notifications',member='Notify'") : null;
    const badgeMonitor = busAvailable ? dbusMonitor("interface='com.canonical.Unity.LauncherEntry'") : null;
    if (!busAvailable && IS_LINUX) {
        note('no session bus or dbus-monitor: the D-Bus checks are skipped');
    }

    const [cdpPort, inspectPort] = await freePorts(2);
    launch([`--remote-debugging-port=${cdpPort}`, `--inspect=${inspectPort}`], 'app');

    await waitFor(async () => (await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json()).some((t) => t.type === 'page'), 60000);
    const main = await devtools(inspectPort, () => true);
    const appModule = (rel) => `process.mainModule.require(require('path').join(require('electron').app.getAppPath(), 'app', ${JSON.stringify(rel)}))`;
    const windows = async () => JSON.parse(await main.evaluate("JSON.stringify(require('electron').BrowserWindow.getAllWindows().map(w => ({ id: w.id, url: w.webContents.getURL(), title: w.getTitle(), visible: w.isVisible(), minimized: w.isMinimized() })))"));
    const chatWindow = async () => (await windows()).find((w) => /^https?:/.test(w.url));
    const logs = async () => JSON.parse(await main.evaluate(`JSON.stringify(${appModule('logger')}.getAll().map(x => x.level + ' ' + x.message))`));

    await main.evaluate(`(() => {
        const { app, webContents } = require('electron');
        globalThis.__smokeErrors = [];
        const watch = (wc) => {
            wc.on('preload-error', (e, p, err) => globalThis.__smokeErrors.push('preload-error ' + p + ' ' + (err && err.message)));
            wc.on('render-process-gone', (e, d) => globalThis.__smokeErrors.push('render-process-gone ' + wc.getURL() + ' ' + d.reason));
        };
        webContents.getAllWebContents().forEach(watch);
        app.on('web-contents-created', (e, wc) => watch(wc));
        return true;
    })()`);
    const versions = JSON.parse(await main.evaluate(`JSON.stringify({ app: require('electron').app.getVersion(), stored: ${appModule('settings/usersettings')}.get('app.version') })`));
    check('the stored app.version is the running version, not the one left in default.json', versions.stored === versions.app, JSON.stringify(versions));
    note(`electron ${await main.evaluate('process.versions.electron')}, app ${await main.evaluate("require('electron').app.getVersion()")}`);

    const visibleChatWindow = async () => { const w = await chatWindow(); return w && w.visible ? w : null; };
    const chat = await waitFor(visibleChatWindow, 45000).catch(() => chatWindow());
    check('the chat window opens', chat && chat.visible, JSON.stringify(await windows()).slice(0, 300));
    check('the chat window loads app.url from default.json', !!chat && /chat\/u\/1\//.test(decodeURIComponent(chat.url)), chat ? chat.url : '');

    const page = await devtools(cdpPort, (t) => t.type === 'page' && /^https?:/.test(t.url));
    await waitFor(() => page.evaluate("document.readyState === 'complete'"), 30000).catch(() => null);
    const override = JSON.parse(await waitFor(() => page.evaluate("JSON.stringify({ native: /\\[native code\\]/.test(Function.prototype.toString.call(window.Notification)), permission: window.Notification && window.Notification.permission, requestPermission: typeof (window.Notification && window.Notification.requestPermission) })"), 15000));
    check('the preload replaces window.Notification and permission is granted', !override.native && override.permission === 'granted' && override.requestPermission === 'function', JSON.stringify(override));
    await screenshot(page, '1-chat');

    await waitFor(() => page.evaluate("new Notification('smoke-title', { body: 'smoke-body', silent: true }), true"), 15000);
    const reached = await waitFor(async () => (await logs()).find((l) => l.includes('new notification from smoke-title')), 5000).catch(() => null);
    check('a web notification reaches the main process', reached, reached || '');
    const failure = await waitFor(async () => (await logs()).find((l) => l.includes('cannot show notifications')), 9000).catch(() => null);
    const hasServer = notifyMonitor && haveCommand('dbus-send') ? notificationServerOnBus() : null;
    if (hasServer === false) {
        check('without a notification server the failure is reported', failure, failure || 'no failure log');
    }
    if (hasServer) {
        const text = notifyMonitor.text();
        check('no notification failure is reported while a notification server runs', !failure, failure || '');
        const sent = text.includes('smoke-title');
        check('the notification is sent over D-Bus', sent);
        if (sent) {
            const hint = text.match(/string "desktop-entry"\s+variant\s+string "([^"]*)"/);
            check('the notification carries the desktop-entry hint google-chat-electron', hint && hint[1] === 'google-chat-electron', hint ? hint[1] : 'no desktop-entry hint');
        }
    }
    if (hasServer === null && failure) {
        note(`notification failure reported: ${failure}`);
    }
    if (IS_MAC) {
        const history = await main.evaluate("require('electron').Notification.getHistory().then(h => JSON.stringify(h.map(n => n.title)))").catch((e) => `error: ${e.message}`);
        if (APP) {
            check('the notification reaches the Notification Center', /smoke-title/.test(history), history);
        } else {
            note(`delivered to the Notification Center: ${history}`);
        }
    }

    const badgeOk = await main.evaluate("require('electron').app.setBadgeCount(7)");
    check('app.setBadgeCount() succeeds', badgeOk === true, String(badgeOk));

    const frameCheck = await (async () => {
        const origin = await page.evaluate('location.origin');
        await page.evaluate("globalThis.__frameMsgs = [], window.addEventListener('message', (e) => { if (typeof e.data === 'string' && e.data.startsWith('CUSTOM_ELECTRON_MESSAGE,{')) globalThis.__frameMsgs.push(JSON.parse(e.data.slice(24)).action); }), true");
        for (const name of ['unreadcountframe', 'audioframe']) {
            const code = await main.evaluate(`${appModule('windows/chat/frameScripts')}.frameScript(${JSON.stringify(name)}, ${JSON.stringify(origin)})`);
            await page.evaluate(code);
        }
        await sleep(300);
        const post = (action) => page.evaluate(`window.postMessage('CUSTOM_ELECTRON_MESSAGE,' + JSON.stringify({ action: ${JSON.stringify(action)}, origin: location.origin }), location.origin), true`);
        await post('mute');
        await sleep(200);
        const muted = await page.evaluate("(() => { const a = new Audio(); a.play().catch(() => {}); return JSON.stringify({ enabled: window._AudioPlayEnabled, elementMuted: a.muted }); })()").then(JSON.parse);
        await post('unmute');
        await sleep(200);
        const unmuted = await page.evaluate('window._AudioPlayEnabled');
        return { messages: await page.evaluate('globalThis.__frameMsgs'), muted, unmuted };
    })().catch((e) => ({ error: e.message }));
    check('the injected frame scripts report in, and mute and unmute the page audio', !!frameCheck.messages && frameCheck.messages.includes('frame.loaded.unreadcount') && frameCheck.messages.includes('frame.loaded.audio')
        && frameCheck.muted.enabled === false && frameCheck.muted.elementMuted === true && frameCheck.unmuted === true, JSON.stringify(frameCheck));
    if (badgeMonitor) {
        const signal = await waitFor(() => badgeMonitor.text().split(/^signal /m).some((block) => block.includes('"application://google-chat-electron.desktop"') && /"count"\s+variant\s+int64 7\b/.test(block)), 3000).catch(() => false);
        check('the dock badge signal names google-chat-electron.desktop', signal);
    }

    if (IS_APPIMAGE) {
        const entryFile = path.join(dataHome, 'applications', 'google-chat-electron.desktop');
        const entry = fs.existsSync(entryFile) ? fs.readFileSync(entryFile, 'utf8') : '';
        const exec = (entry.match(/^Exec=(.*)$/m) || [])[1] || '';
        check('the AppImage writes its desktop entry', entry && exec.includes(path.basename(APP)) && /^StartupWMClass=google-chat-electron$/m.test(entry), exec || 'missing');
        if (entry && haveCommand('desktop-file-validate')) {
            const v = spawnSync('desktop-file-validate', [entryFile], { encoding: 'utf8' });
            check('the desktop entry passes desktop-file-validate', v.status === 0 && !v.stdout.trim(), (v.stdout + v.stderr).trim());
        }
    }

    await main.evaluate("require('electron').BrowserWindow.getAllWindows().find(w => /^https?:/.test(w.webContents.getURL())).hide(), true");
    await sleep(500);
    const second = launch([], 'second-instance');
    const secondExit = await new Promise((resolve) => {
        const timer = setTimeout(() => resolve('still running'), 15000);
        second.on('exit', (code) => { clearTimeout(timer); resolve(code); });
    });
    const restored = await waitFor(visibleChatWindow, 5000).catch(() => chatWindow());
    check('a second launch exits and brings back the hidden chat window', secondExit === 0 && restored && restored.visible, `exit=${secondExit} ${JSON.stringify(restored)}`);

    await main.evaluate(`process.env.APP_MENU = 'settings', ${appModule('globalEvents')}.emit('window.init.etc'), true`);
    const etc = await devtools(cdpPort, (t) => t.type === 'page' && t.url.includes('/resources/etc/index.html'));
    const ui = await waitFor(() => etc.evaluate("document.querySelector('[name=\"desktop.create_entry\"]') ? JSON.stringify({ jq: jQuery.fn.jquery, notify: typeof jQuery.notify, modal: typeof jQuery.fn.modal, templates: Object.keys(Handlebars.templates || {}).length, inputs: document.querySelectorAll('input,select').length, tokenField: (document.querySelector('[name=\"update.github_token\"]') || {}).type }) : ''"), 15000)
        .then(JSON.parse).catch((e) => ({ error: e.message }));
    check('the settings page renders with jQuery 3, bootstrap and the templates', ui && /^3\./.test(ui.jq) && ui.notify === 'function' && ui.modal === 'function' && ui.templates >= 3, JSON.stringify(ui));
    check('the update token is a password field', ui && ui.tokenField === 'password', ui ? String(ui.tokenField) : '');
    await etc.evaluate("jQuery.notify({ message: 'smoke' }, { type: 'success' }), true").catch(() => null);
    await sleep(500);
    const notifyEls = await etc.evaluate("document.querySelectorAll('[data-notify=\"container\"]').length").catch(() => 0);
    check('bootstrap4-notify shows a toast', notifyEls > 0, `toasts=${notifyEls}`);
    await screenshot(etc, '2-settings');

    const themeNow = async () => JSON.parse(await main.evaluate(`JSON.stringify({ source: require('electron').nativeTheme.themeSource, setting: ${appModule('settings/usersettings')}.get('ui.theme') })`));
    const themeStart = await themeNow();
    check('the theme follows the system by default', themeStart.source === 'system' && themeStart.setting === 'system', JSON.stringify(themeStart));
    const themeSteps = [];
    for (const want of ['light', 'dark', 'system']) {
        await etc.evaluate("document.querySelector('.btn-theme').click(), true");
        const got = await waitFor(async () => { const t = await themeNow(); return t.source === want ? t : null; }, 5000).catch(() => null);
        const pageState = await etc.evaluate("JSON.stringify({ label: document.querySelector('.btn-theme').textContent, dark: matchMedia('(prefers-color-scheme: dark)').matches, bg: getComputedStyle(document.body).backgroundColor })");
        themeSteps.push({ want, got, ...JSON.parse(pageState) });
        if (want !== 'system') {
            await screenshot(etc, `3-theme-${want}`);
        }
    }
    check('the theme button cycles light, dark, system and the page follows', themeSteps.every((s) => s.got && s.got.setting === s.want && s.label.startsWith(`theme: ${s.want}`))
        && themeSteps[0].dark === false && themeSteps[1].dark === true && themeSteps[0].bg !== themeSteps[1].bg, JSON.stringify(themeSteps));

    await etc.evaluate("document.querySelector('[data-item=\"logs\"]').click(), true");
    const logMarkup = await waitFor(() => etc.evaluate("document.querySelector('.log-table') ? JSON.stringify({ rows: document.querySelectorAll('.log-table tbody tr').length, keys: document.querySelectorAll('.log-table .log-key').length, levels: document.querySelectorAll('.log-table [class*=\"log-level-\"]').length }) : ''"), 10000).then(JSON.parse).catch((e) => ({ error: e.message }));
    await screenshot(etc, '4-logs');
    await main.evaluate(`${appModule('settings/usersettings')}.set('ui.theme', 'dark'), true`);
    await sleep(800);
    await screenshot(etc, '4-logs-dark');
    await main.evaluate(`${appModule('settings/usersettings')}.set('ui.theme', 'system'), true`);
    check('the logs page colours levels and message parts', logMarkup.rows > 0 && logMarkup.keys > 0 && logMarkup.levels === logMarkup.rows, JSON.stringify(logMarkup));
    await etc.evaluate("document.querySelector('[data-item=\"settings\"]').click(), true").catch(() => null);

    if (APP) {
        await main.evaluate(`(() => { globalThis.__updateEvents = []; const ge = ${appModule('globalEvents')}; for (const n of ['update-available', 'update-not-available', 'error']) ge.on('autoupdater.' + n, (a) => globalThis.__updateEvents.push(n + ' ' + (typeof a === 'string' ? a : (a && a.version) || ''))); ${appModule('ui/AutoUpdater')}.checkForUpdates(); return true; })()`);
        const updateEvent = await waitFor(async () => JSON.parse(await main.evaluate('JSON.stringify(globalThis.__updateEvents)'))[0], 30000).catch(() => '');
        check('the update check without a token either finds the public release or explains the token', /^update-(not-)?available|set the update token/.test(updateEvent), updateEvent);
    }

    const errors = JSON.parse(await main.evaluate('JSON.stringify(globalThis.__smokeErrors)'));
    check('no preload error and no renderer crash', errors.length === 0, errors.join('; '));

    fs.writeFileSync(path.join(OUT, 'app-log.txt'), (await logs()).join('\n'));
    etc.close();
    page.close();
    await main.evaluate("setTimeout(() => require('electron').app.exit(0), 100), true").catch(() => null);
    main.close();
})().catch((e) => {
    check('smoke test ran to the end', false, e.message);
}).finally(() => {
    const summary = [`## smoke test (${process.platform}): ${VARIANT}`, '', ...results.map((r) => `- ${r.ok ? '✅' : '❌'} ${r.name}${r.detail ? ` — \`${String(r.detail).slice(0, 200)}\`` : ''}`),
        '', ...notes.map((n) => `- ℹ️ ${n}`), ''].join('\n');
    fs.writeFileSync(path.join(OUT, 'summary.md'), summary);
    if (process.env.GITHUB_STEP_SUMMARY) {
        fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
    }
    setTimeout(() => {
        for (const c of children) {
            try { c.kill(); } catch (e) {}
        }
        setTimeout(() => {
            try {
                fs.rmSync(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
            } catch (e) {
                console.log(`NOTE cannot remove ${base}: ${e.message}`);
            }
            process.exit(results.length && results.every((r) => r.ok) ? 0 : 1);
        }, 1000);
    }, 500);
});
