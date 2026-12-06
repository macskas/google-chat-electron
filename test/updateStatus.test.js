const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { nextStatus } = require('../app/lib/updateStatus');

const run = (...events) => events.reduce((st, e) => nextStatus(st, e), nextStatus(null, { type: 'init' }));

describe('update status shown on the About page', () => {
    it('starts idle', () => {
        assert.equal(run().phase, 'idle');
    });

    it('shows the download as started before the first progress event, then the progress', () => {
        const started = run({ type: 'check-start' }, { type: 'available', version: '1.1.5' }, { type: 'download-start' });
        assert.equal(started.phase, 'downloading');
        assert.equal(started.percent, null);
        assert.equal(started.message, 'Starting the download of version 1.1.5…');
        assert.equal(started.log, 'Update download started: version 1.1.5');
        const moving = nextStatus(started, { type: 'progress', info: { percent: 42.4, transferred: 42, total: 100, bytesPerSecond: 2048 } });
        assert.deepEqual([moving.phase, moving.percent, moving.transferred, moving.total, moving.bytesPerSecond, moving.log], ['downloading', 42.4, 42, 100, 2048, '']);
        assert.equal(moving.message, 'Downloading version 1.1.5…');
    });

    it('ends with success', () => {
        const done = run({ type: 'available', version: '1.1.5' }, { type: 'download-start' }, { type: 'progress', info: { percent: 99 } }, { type: 'downloaded', version: '1.1.5' });
        assert.equal(done.phase, 'downloaded');
        assert.equal(done.percent, 100);
        assert.match(done.message, /^Version 1\.1\.5 is downloaded\. Click Upgrade/);
        assert.equal(done.log, 'Update downloaded: version 1.1.5');
    });

    it('says what failed, once, when the error event and the rejected promise both report it', () => {
        const failed = run({ type: 'available', version: '1.1.5' }, { type: 'download-start' }, { type: 'error', message: 'net::ERR_CONNECTION_RESET' });
        assert.equal(failed.phase, 'error');
        assert.equal(failed.message, 'Download failed: net::ERR_CONNECTION_RESET');
        assert.equal(nextStatus(failed, { type: 'error', message: 'net::ERR_CONNECTION_RESET' }), failed);
        assert.equal(run({ type: 'check-start' }, { type: 'error', message: '404' }).message, 'Update check failed: 404');
        assert.equal(run({ type: 'error', message: 'x' }).message, 'Update failed: x');
    });

    it('ignores progress that arrives outside a download', () => {
        const done = run({ type: 'downloaded', version: '1.1.5' });
        assert.equal(nextStatus(done, { type: 'progress', info: { percent: 5 } }), done);
    });

    it('reports the latest version and a cancelled download', () => {
        assert.equal(run({ type: 'check-start' }, { type: 'not-available' }).message, 'You are on the latest version.');
        assert.equal(run({ type: 'download-start' }, { type: 'cancelled' }).message, 'Download cancelled.');
    });
});
