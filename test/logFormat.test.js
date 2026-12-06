const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { formatLogMessage } = require('../app/lib/logFormat');

describe('log message formatting', () => {
    it('escapes html before adding any markup', () => {
        assert.equal(formatLogMessage('<img src=x onerror=alert(1)> & "q"'), '&lt;img src=x onerror=alert(1)&gt; &amp; &quot;q&quot;');
        assert.equal(formatLogMessage('settings.modified: key="<b>"'), '<span class="log-key">settings.modified:</span> <span class="log-key">key=</span><span class="log-val">&quot;&lt;b&gt;&quot;</span>');
    });

    it('sets keys apart from their values', () => {
        assert.equal(
            formatLogMessage('settings.modified: key="ui.theme", old value="system" new value="dark"'),
            '<span class="log-key">settings.modified:</span> <span class="log-key">key=</span><span class="log-val">&quot;ui.theme&quot;</span>, '
            + '<span class="log-key">old value=</span><span class="log-val">&quot;system&quot;</span> <span class="log-key">new value=</span><span class="log-val">&quot;dark&quot;</span>'
        );
        assert.equal(formatLogMessage("Proxy settings applied. proxyRules='http://p:3128'"), 'Proxy settings <span class="log-ok">applied</span>. <span class="log-key">proxyRules=</span><span class="log-val">&#39;http://p:3128&#39;</span>');
    });

    it('marks urls without the punctuation that ends the sentence', () => {
        assert.equal(
            formatLogMessage('Failed to load url: https://mail.google.com/chat/u/0/. error: timeout, code: 0'),
            '<span class="log-bad">Failed</span> to load url: <span class="log-url">https://mail.google.com/chat/u/0/</span>. <span class="log-bad">error</span>: timeout, code: 0'
        );
    });

    it('colours good and bad news', () => {
        assert.equal(formatLogMessage('Google Chat is online.'), 'Google Chat <span class="log-ok">is online</span>.');
        assert.equal(formatLogMessage('Google Chat is offline.'), 'Google Chat <span class="log-bad">is offline</span>.');
        assert.equal(formatLogMessage('cannot show notifications: x'), '<span class="log-bad">cannot</span> show notifications: x');
    });

    it('dims the module prefix only at the start', () => {
        assert.equal(formatLogMessage('chatWindow::clear::cache::done'), '<span class="log-key">chatWindow::clear::cache::done</span>');
        assert.equal(formatLogMessage('see chatWindow::x'), 'see chatWindow::x');
    });

    it('leaves plain messages alone', () => {
        assert.equal(formatLogMessage('new notification from Tom Selleck'), 'new notification from Tom Selleck');
        assert.equal(formatLogMessage(undefined), '');
        assert.equal(formatLogMessage(42), '42');
    });
});
