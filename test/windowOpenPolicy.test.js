const { it } = require('node:test');
const assert = require('node:assert/strict');

const { decideWindowOpen } = require('../app/lib/windowOpenPolicy');

it('keeps Google sign-in and chat links in the chat window, downloads attachments, opens Meet, sends the rest out', () => {
    const cases = [
        ['https://accounts.google.com/ServiceLogin?x=1', 'load'],
        ['https://meet.google.com/abc-defg-hij', 'allow'],
        ['https://chat.google.com/u/0/app/chat/AAAA', 'load'],
        ['https://mail.google.com/chat/u/1/#chat/dm/x', 'load'],
        ['https://chat.google.com/u/0/api/get_attachment_url?url_type=DOWNLOAD_URL', 'download'],
        ['https://mail.google.com/chat/u/0/api/get_attachment_url?x', 'download'],
        ['https://lh3.googleusercontent.com/abc', 'external'],
        ['https://drive.google.com/file/d/x', 'external'],
        ['https://example.com/', 'external'],
        ['https://chat.google.com.evil.example/u/0/', 'external'],
    ];
    for (const [url, want] of cases) {
        assert.equal(decideWindowOpen(url), want, url);
    }
});
