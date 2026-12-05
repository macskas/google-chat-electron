const { Notification, ipcMain, app} = require('electron');
const UserSettings = require("../settings/usersettings");
const globalEvents = require('../globalEvents');
const myLogger = require('../logger');

const myNotification = new (function () {
    let limit_bucket = [];
    let notification_limit_reached = false;
    let interval = null;

    let popup_limit = 0;
    let popup_limit_interval = 0;
    let failure_logged = false;

    const notificationFailed = function (error) {
        if (failure_logged) {
            return false;
        }
        failure_logged = true;
        const hint = process.platform === "darwin" ? " (macOS shows notifications only for signed builds, with notifications allowed in System Settings)" : "";
        console.warn(`cannot show notifications: ${error}${hint}`);
        myLogger.add("warn", `cannot show notifications: ${error}${hint}`);
    }

    const setNotificationLimitReached = function (lStatus) {
        if (notification_limit_reached === lStatus) {
            return false;
        }
        notification_limit_reached = lStatus;
        if (lStatus) {
            console.log('Notification limit reached.');
            myLogger.add("info", "Notification limited reached.");
            globalEvents.emit('notification.throttle', true);
            UserSettings.set("notification.throttled", 1);
        } else {
            console.log('Notification limit is back to normal.');
            myLogger.add("info", "Notification limit is back to normal.");
            globalEvents.emit('notification.throttle', false);
            UserSettings.set("notification.throttled", 0);
        }
    }

    const setLimitsFromConfig = function () {
        const us_popup_limit = UserSettings.get("notification.limit_count", 0);
        const us_popup_limit_interval = UserSettings.get("notification.limit_interval", 0);

        let lPopupLimit = 0;
        let lPopupLimitInterval = 0;
        if (us_popup_limit && typeof us_popup_limit === "number" && us_popup_limit_interval && typeof us_popup_limit_interval === "number") {
            lPopupLimitInterval = parseInt(us_popup_limit_interval);
            lPopupLimit = parseInt(us_popup_limit);
            if (lPopupLimitInterval > 0 && lPopupLimitInterval < 3600 && lPopupLimit > 0 && lPopupLimit < 1000) {
                popup_limit = lPopupLimit;
                popup_limit_interval = lPopupLimitInterval;
                limit_bucket = [];
                setNotificationLimitReached(false);
            }
        }
        // console.log(`limit: ${popup_limit} - limit_interval: ${popup_limit_interval}`);
    }

    const checkBucketCron = function () {
        const now = Math.floor(new Date().getTime() / 1000);
        if (limit_bucket.length === 0) {
            setNotificationLimitReached(false);
            return true;
        }

        let expiredCount = 0;
        if (limit_bucket.length) {
            for (let i=0; i<limit_bucket.length; i++) {
                const ldiff = now - limit_bucket[i];
                if (ldiff > popup_limit_interval) {
                    expiredCount++;
                }
            }
            if (expiredCount) {
                limit_bucket.splice(0, expiredCount);
            }
        }
        //console.log(`checkBucketCron(${limit_bucket.length}, ${popup_limit}, ${notification_limit_reached})`);

        if (limit_bucket.length >= popup_limit) {
            setNotificationLimitReached(true);
        } else {
            setNotificationLimitReached(false);
        }
    }

    const notification_shown = function () {
        const now = Math.floor(new Date().getTime() / 1000);
        limit_bucket.push(now);
    }


    const _init = function () {
        globalEvents.on('usersettings.modified.notification.limit_count', function () {
            setLimitsFromConfig();
        });

        globalEvents.on('usersettings.modified.notification.limit_interval', function () {
            setLimitsFromConfig();
        });

        ipcMain.on('notification.new', function (event, arg) {
            console.debug("notification.new");
            let noptions = {};
            noptions.title = arg.title;
            noptions.body = arg.options.body;
            noptions.tag = arg.options.tag;
            noptions.icon = arg.options.icon;
            if (arg.options.hasOwnProperty('silent')) {
                noptions.silent = arg.options.silent;
            } else {
                noptions.silent = false;
            }
            console.debug(arg, noptions);
            globalEvents.emit('notification.new', noptions);
            myLogger.add("info", `new notification from ${arg.title}`);
        });
        ipcMain.on('notification.failed', function (event, error) {
            notificationFailed(error);
        });
        globalEvents.on('notification.failed', notificationFailed);
        ipcMain.on('notification.shown', function (event, arg) {
            console.debug("notification.shown");
            notification_shown();
        });

        setLimitsFromConfig();
        if (interval) {
            clearInterval(interval);
        }
        interval = setInterval(function () {
            checkBucketCron();
        }, 1000);
    }

    app.whenReady().then(() => {
        _init();
    });
})();

module.exports = myNotification;
