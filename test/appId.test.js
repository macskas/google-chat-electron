const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

it('the AppUserModelID matches the electron-builder appId', () => {
    assert.equal(require('../app/appId'), require('../package.json').build.appId);
});

it('app code does not read package.json "build", electron-builder strips it from the packaged copy', () => {
    const offenders = [];
    const walk = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const file = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                walk(file);
            } else if (file.endsWith('.js') && /package\.json['"]\)\s*\.build\b|\.build\.appId\b/.test(fs.readFileSync(file, 'utf8'))) {
                offenders.push(path.relative(path.join(__dirname, '..'), file));
            }
        }
    };
    walk(path.join(__dirname, '..', 'app'));
    assert.deepEqual(offenders, []);
});
