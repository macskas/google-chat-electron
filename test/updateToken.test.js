const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const defaultSettings = require('../app/settings/default-settings');

describe('update.github_token setting', () => {
    const setting = defaultSettings['update.github_token'];
    const validate = (value) => setting.validator.call(setting, value)[0];

    it('is a persistent secret that is shown in the settings page', () => {
        assert.equal(setting.type, 'secret');
        assert.equal(setting.persistent, true);
        assert.equal(setting.internal, false);
        assert.equal(setting.default, '');
    });

    it('accepts an empty value and the GitHub token formats', () => {
        assert.equal(validate(''), 1);
        assert.equal(validate('github_pat_' + 'A1_b'.repeat(20)), 1);
        assert.equal(validate('ghp_' + 'a1B2'.repeat(9)), 1);
        assert.equal(validate('gho_' + 'a1B2'.repeat(9)), 1);
    });

    it('rejects anything else', () => {
        for (const value of ['token', 'ghp_short', 'github_pat_has space ' + 'a'.repeat(20), ' ghp_' + 'a'.repeat(36), 12345, null]) {
            assert.equal(validate(value), 0, String(value));
        }
    });
});
