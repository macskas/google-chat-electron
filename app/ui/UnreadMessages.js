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

    let unreadCount_inherit = 0;
    let unreadCount_notification = 0;
    let unreadCount_previous = 0;
    let hasUnread_favicon = false;

    const updateUnreadCount = function () {
        let unreadCount = 0;
        if (unreadCountAppBadgeMethod === "inherit") {
            unreadCount = unreadCount_inherit;
        } else {
            unreadCount = unreadCount_notification;
        }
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

    const updateTrayBadgeStatus = function () {
        if (unreadCountTrayBadgeMethod === "inherit") {
            if (hasUnread_favicon) {
                myTray.newMessage();
            } else {
                myTray.noNewMessage();
            }
        } else {
            if (unreadCount_notification > 0) {
                myTray.newMessage();
            } else {
                myTray.noNewMessage();
            }
        }
    }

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
            if (newValue.match(/chat_new_notif/)) {
                hasUnread_favicon = true;
                updateTrayBadgeStatus();
            } else {
                hasUnread_favicon = false;
                updateTrayBadgeStatus();
            }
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
    }

    app.whenReady().then(() => {
        _init();
    });
})();

module.exports = myUnreadMessages;
