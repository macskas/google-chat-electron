const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { themeSource, THEMES } = require('../app/lib/themeSource');

describe('theme from the settings file', () => {
    it('passes the known values through', () => {
        assert.deepEqual(THEMES, ['system', 'light', 'dark']);
        for (const t of THEMES) {
            assert.equal(themeSource(t), t);
        }
    });

    it('falls back to the system theme for anything a hand edit can leave there', () => {
        for (const bad of ['Dark', 'blue', '', null, undefined, 1, {}]) {
            assert.equal(themeSource(bad), 'system', String(bad));
        }
    });
});

describe('window background before the page paints', () => {
    const { windowBackground } = require('../app/lib/themeSource');
    it('matches the page background of the theme', () => {
        assert.equal(windowBackground(true), '#1b1e24');
        assert.equal(windowBackground(false), '#ffffff');
    });
});
