const { it, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const UserSettings = require('../app/settings/usersettings');
const myLogger = require('../app/logger');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gce-settings-'));
after(() => fs.rmSync(dir, { recursive: true, force: true }));

it('moves a corrupt settings file aside and starts from the defaults, so it can still log and save', () => {
    fs.writeFileSync(path.join(dir, 'default.json'), '{"app.url": "https://x/", broken');
    UserSettings.setUserDataPath('default', dir);
    const backups = fs.readdirSync(dir).filter((f) => f.startsWith('default.json.corrupt-'));
    assert.equal(backups.length, 1);
    assert.equal(fs.readFileSync(path.join(dir, backups[0]), 'utf8'), '{"app.url": "https://x/", broken');
    assert.equal(UserSettings.isConfigLoaded(), true);
    assert.ok(myLogger.getAll().some((e) => e.message.includes('started from the defaults')));
});

it('stores numbers as numbers and rejects NaN', () => {
    assert.deepEqual(UserSettings.set('loadurl.chat.timeout', '30'), [1, 'OK']);
    assert.equal(UserSettings.get('loadurl.chat.timeout'), 30);
    assert.equal(UserSettings.set('loadurl.chat.timeout', NaN)[0], 0);
    assert.equal(UserSettings.set('loadurl.chat.timeout', 1)[0], 0);
    assert.equal(UserSettings.get('loadurl.chat.timeout'), 30);
});

it('answers an unknown key in restore_default instead of throwing', () => {
    assert.deepEqual(UserSettings.restore_default('no.such.key'), [0, 'Invalid key']);
});

it('reads the stored values once the file is loaded', () => {
    UserSettings.save();
    const saved = JSON.parse(fs.readFileSync(path.join(dir, 'default.json'), 'utf8'));
    assert.equal(saved['loadurl.chat.timeout'], 30);
});

it('does not announce a value that did not change', () => {
    const globalEvents = require('../app/globalEvents');
    let fired = 0;
    globalEvents.on('usersettings.modified.ui.theme', () => fired++);
    UserSettings.set('ui.theme', 'dark');
    UserSettings.set('ui.theme', 'dark');
    assert.equal(fired, 1);
    assert.equal(UserSettings.set('ui.theme', 'blue')[0], 0);
    assert.equal(UserSettings.set('unreadcount.app_badge_method', 'x')[0], 0);
    assert.equal(UserSettings.set('chatWindow.width', 3840)[0], 1);
    assert.equal(UserSettings.set('chatWindow.width', -1)[0], 0);
});
