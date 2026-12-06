const { it } = require('node:test');
const assert = require('node:assert/strict');

const { frameScript } = require('../app/windows/chat/frameScripts');

it('reads the injected frame scripts and fills in the parent origin', () => {
    for (const name of ['audioframe', 'unreadcountframe']) {
        const code = frameScript(name, 'https://chat.google.com');
        assert.ok(code.length > 1000, name);
        assert.ok(code.includes('https://chat.google.com'), name);
        assert.ok(!code.includes('{PARENT_ORIGIN}'), name);
    }
    assert.equal(frameScript('missing', 'x'), '');
});
