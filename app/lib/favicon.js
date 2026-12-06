const classifyFavicon = function (favicon) {
    const url = String(favicon || "");
    if (/chat_offline/.test(url) || /chat_[0-9]+_logo_favicon_gray_[0-9]+/.test(url)) {
        return "offline";
    }
    if (/chat_new_notif/.test(url) || /chat_[0-9]+_logo_favicon_dot_[0-9]+/.test(url)) {
        return "unread";
    }
    if (/favicon_chat/.test(url) || /chat_[0-9]+_logo_favicon_no_dot_[0-9]+/.test(url)) {
        return "read";
    }
    return "unknown";
}

const isOnlineFavicon = (favicon) => ["unread", "read"].includes(classifyFavicon(favicon));

module.exports = { classifyFavicon, isOnlineFavicon };
