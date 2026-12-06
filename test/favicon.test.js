const { it } = require('node:test');
const assert = require('node:assert/strict');

const { classifyFavicon, isOnlineFavicon } = require('../app/lib/favicon');

const cases = [
    ['https://ssl.gstatic.com/ui/v1/icons/mail/images/favicon_chat_new_notif_r4.ico', 'unread'],
    ['https://ssl.gstatic.com/ui/v1/icons/mail/images/favicon_chat_r4.ico', 'read'],
    ['https://ssl.gstatic.com/ui/v1/icons/mail/images/chat_offline_r4.ico', 'offline'],
    ['https://www.gstatic.com/chat/favicon/chat_2023_logo_favicon_dot_32.png', 'unread'],
    ['https://www.gstatic.com/chat/favicon/chat_2023_logo_favicon_no_dot_32.png', 'read'],
    ['https://www.gstatic.com/chat/favicon/chat_2023_logo_favicon_gray_32.png', 'offline'],
    ['https://accounts.google.com/favicon.ico', 'unknown'],
    [undefined, 'unknown'],
];

it('classifies the chat favicons, online means read or unread', () => {
    for (const [url, want] of cases) {
        assert.equal(classifyFavicon(url), want, url);
        assert.equal(isOnlineFavicon(url), want === 'read' || want === 'unread', url);
    }
});
