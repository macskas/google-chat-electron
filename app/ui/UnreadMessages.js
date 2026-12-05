const { Tray, nativeImage, app, Menu, ipcMain} = require('electron');
const path = require('path');
const UserSettings = require("../settings/usersettings");
const globalEvents = require('../globalEvents');
const myTray = require('./Tray');


const myUnreadMessages = new (function () {
    const self = this;

    let chatWindow = null;
    let unreadCountAppBadgeMethod = "inherit";
    let unreadCountTrayBadgeMethod = "inherit";

    const HEALTH_GRACE_MS = 30000;
    const HEALTH_CHECK_INTERVAL_MS = 10000;

    let unreadCount_inherit = 0;
    let unreadCount_notification = 0;
    let unreadCount_previous = 0;
    let trayHasUnread_previous = null;
    let domSupported = false;
    let faviconState = "unknown";

    let problemCurrent = "";
    let problemSince = 0;
    let problemReported = "";

    const classifyFavicon = function (favicon) {
        if (favicon.match(/chat_offline/) || favicon.match(/chat_[0-9]+_logo_favicon_gray_[0-9]+/)) {
            return "offline";
        }
        if (favicon.match(/chat_new_notif/) || favicon.match(/chat_[0-9]+_logo_favicon_dot_[0-9]+/)) {
            return "unread";
        }
        if (favicon.match(/favicon_chat/) || favicon.match(/chat_[0-9]+_logo_favicon_no_dot_[0-9]+/)) {
            return "read";
        }
        return "unknown";
    };

    const isFaviconTrusted = function () {
        return faviconState === "unread" || faviconState === "read";
    };

    const detectProblem = function () {
        if (!domSupported) {
            if (isFaviconTrusted()) {
                return "dom";
            }
            return faviconState === "offline" ? "" : "dom+favicon";
        }
        if (faviconState === "unknown") {
            return "favicon";
        }
        if (faviconState === "read" && unreadCount_inherit > 0) {
            return "mismatch.dom_unread_favicon_read";
        }
        if (faviconState === "unread" && unreadCount_inherit === 0) {
            return "mismatch.dom_read_favicon_unread";
        }
        return "";
    };

    const getActiveProblem = function () {
        if (problemCurrent && Date.now() - problemSince >= HEALTH_GRACE_MS) {
            return problemCurrent;
        }
        return "";
    };

    const reportHealth = function () {
        const activeProblem = getActiveProblem();
        if (activeProblem === problemReported) {
            return;
        }
        problemReported = activeProblem;
        const health = {
            ok: !activeProblem,
            problem: activeProblem,
            domSupported: domSupported,
            domCount: unreadCount_inherit,
            favicon: UserSettings.get("chatwindow.favicon", ""),
            faviconState: faviconState
        };
        if (health.ok) {
            console.info("UnreadMessages::health::ok");
        } else {
            console.warn(`UnreadMessages::health::broken - ${activeProblem}`, JSON.stringify(health));
        }
        if (chatWindow && !chatWindow.isDestroyed()) {
            chatWindow.webContents.send('unreadcount.health', health);
        }
    };

    const evaluateHealth = function () {
        const problem = detectProblem();
        if (problem && !problemCurrent) {
            problemSince = Date.now();
        }
        problemCurrent = problem;
        reportHealth();
    };

    const getInheritUnreadCount = function () {
        switch (getActiveProblem()) {
            case "dom":
                return faviconState === "unread" ? 1 : 0;
            case "dom+favicon":
            case "mismatch.dom_unread_favicon_read":
                return 0;
            default:
                return unreadCount_inherit;
        }
    };

    const getAppUnreadCount = function () {
        if (unreadCountAppBadgeMethod === "inherit") {
            return getInheritUnreadCount();
        }
        return unreadCount_notification;
    };

    const updateUnreadCount = function () {
        evaluateHealth();
        const unreadCount = getAppUnreadCount();
        if (process.platform === "darwin") {
            console.debug(`updateUnreadCount() - uc: ${unreadCount}, (inherit: ${unreadCount_inherit}, notification: ${unreadCount_notification})`);
        }
        const rc_rbc = app.setBadgeCount(unreadCount);
        if (!rc_rbc) {
            console.warn(`app.setBadgeCount(${unreadCount}) failed.`);
        }
        if (unreadCount > 0 && chatWindow && !chatWindow.isVisible()) {
            if (process.platform !== "darwin") {
                chatWindow.showInactive();
                chatWindow.minimize();
            }
        }
        if (unreadCount !== unreadCount_previous && unreadCount > 0) {
            if (process.platform === "darwin") {
                app.dock.bounce("informational");
            }
        }
        unreadCount_previous = unreadCount;
    }

    const getTrayHasUnread = function () {
        if (unreadCountTrayBadgeMethod !== "inherit") {
            return unreadCount_notification > 0;
        }
        if (faviconState === "unknown") {
            return domSupported && unreadCount_inherit > 0;
        }
        return faviconState === "unread";
    };

    const updateTrayBadgeStatus = function () {
        const hasUnread = getTrayHasUnread();
        trayHasUnread_previous = hasUnread;
        if (hasUnread) {
            myTray.newMessage();
        } else {
            myTray.noNewMessage();
        }
    }

    const refreshBadges = function () {
        evaluateHealth();
        if (getAppUnreadCount() !== unreadCount_previous) {
            updateUnreadCount();
        }
        if (getTrayHasUnread() !== trayHasUnread_previous) {
            updateTrayBadgeStatus();
        }
    };

    const _init = function () {
        unreadCountAppBadgeMethod = UserSettings.get("unreadcount.app_badge_method");
        unreadCountTrayBadgeMethod = UserSettings.get("unreadcount.tray_badge_method");

        globalEvents.on('usersettings.modified.unreadcount.app_badge_method', function (key, oldValue, newValue) {
            unreadCountAppBadgeMethod = newValue;
            console.info(`UnreadMessages::AppBadgeMethod::changed to ${newValue}`);
        });

        globalEvents.on('usersettings.modified.unreadcount.tray_badge_method', function (key, oldValue, newValue) {
            unreadCountTrayBadgeMethod = newValue;
            console.info(`UnreadMessages::TrayBadgeMethod::changed to ${newValue}`);
        });


        globalEvents.on('window.create.chat', function (lChatWindow) {
            chatWindow = lChatWindow;
        });

        globalEvents.on('window.destroy.chat', function () {
            chatWindow = null;
        });

        globalEvents.on('window.focus.chat', function () {
            if (unreadCount_notification !== 0) {
                unreadCount_notification = 0;
                updateUnreadCount();
                updateTrayBadgeStatus();
            }
        });

        globalEvents.on('favicon.chat.changed', function (oldValue, newValue) {
            faviconState = classifyFavicon(newValue);
            refreshBadges();
            updateTrayBadgeStatus();
        });

        ipcMain.on('notification.new', function (event, arg) {
            if (!chatWindow || !chatWindow.isFocused()) {
                unreadCount_notification++;
                updateUnreadCount();
                updateTrayBadgeStatus();
            }
        });

        ipcMain.on('unreadcount.update', function (event, arg) {
            unreadCount_inherit = parseInt(arg, 10);
            updateUnreadCount();
        });

        ipcMain.on('unreadcount.support', function (event, supported) {
            domSupported = !!supported;
            refreshBadges();
        });

        ipcMain.on('preload.loaded', function (event, url, isFrame) {
            if (isFrame || !chatWindow || chatWindow.isDestroyed() || event.sender !== chatWindow.webContents) {
                return;
            }
            domSupported = false;
            problemReported = "";
            evaluateHealth();
        });

        setInterval(refreshBadges, HEALTH_CHECK_INTERVAL_MS);
    }

    app.whenReady().then(() => {
        _init();
    });
})();

module.exports = myUnreadMessages;
