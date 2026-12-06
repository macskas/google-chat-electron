const { it, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const UserSettings = require('../app/settings/usersettings');
const myLogger = require('../app/logger');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gce-settings-'));
after(() => fs.rmSync(dir, { recursive: true, force: true }));

it('logs that the update token changed, never the token itself', () => {
    const token = 'github_pat_' + 'A'.repeat(40);
    UserSettings.setUserDataPath('default', dir);
    assert.equal(UserSettings.set('update.github_token', token)[0], 1);
    UserSettings.set('update.github_token', '');
    UserSettings.save();
    const lines = myLogger.getAll().map((e) => e.message).filter((m) => m.includes('update.github_token'));
    assert.deepEqual(lines, [
        'settings.modified: key="update.github_token", old value="(not set)" new value="(set)"',
        'settings.modified: key="update.github_token", old value="(set)" new value="(not set)"',
    ]);
});
