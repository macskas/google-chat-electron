const CHAT_URL = /^https:\/\/(mail\.google\.com\/chat|chat\.google\.com)\/u\/[0-9]+/;

const decideWindowOpen = function (url) {
    if (/^https:\/\/accounts\.google\.com/.test(url)) {
        return "load";
    }
    if (url.indexOf("https://meet.google.com") !== -1) {
        return "allow";
    }
    if (CHAT_URL.test(url)) {
        return url.indexOf("get_attachment_url") !== -1 ? "download" : "load";
    }
    return "external";
}

module.exports = { decideWindowOpen };
