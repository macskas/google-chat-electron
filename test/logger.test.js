const { it } = require('node:test');
const assert = require('node:assert/strict');

const myLogger = require('../app/logger');

it('keeps the newest entries up to the limit, with a local timestamp', () => {
    myLogger.setMaxLength(3);
    for (let i = 0; i < 5; i++) {
        myLogger.add('debug', `m${i}`);
    }
    const all = myLogger.getAll();
    assert.deepEqual(all.map((e) => e.message), ['m2', 'm3', 'm4']);
    assert.match(all[0].created_at, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    all.pop();
    assert.equal(myLogger.getAll().length, 3);
});
