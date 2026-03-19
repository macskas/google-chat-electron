const { autoUpdater } = require('electron-updater');
const globalEvents = require('../globalEvents');
const path = require('path');

autoUpdater.autoDownload = false;

const myUpdater = new (function () {
    const self = this;

    if (process.env.APP_ENV === "dev") {
        autoUpdater.forceDevUpdateConfig = true;
    }

    this.downloadUpdate = function (token) {
        autoUpdater.downloadUpdate(token).catch((err) => {
            console.warn('AutoUpdater::downloadUpdate error:', err?.message || err);
        });
    }

    this.checkForUpdates = function () {
        autoUpdater.checkForUpdates().catch((err) => {
            console.warn('AutoUpdater::checkForUpdates error:', err?.message || err);
        });
    }

    this.upgrade = function () {
        setImmediate(() => autoUpdater.quitAndInstall());
    }

    const _init = function () {

        if (process.env.APP_ENV === "dev" && process.env.UPDATE_TEST_VERSION) {
            autoUpdater.currentVersion = process.env.UPDATE_TEST_VERSION;
            console.log(`AutoUpdater: version overridden to ${process.env.UPDATE_TEST_VERSION} for testing`);
        }

        autoUpdater.on('error', (error) => {
            globalEvents.emit("autoupdater.error", error == null ? "unknown" : error.message);
        });

        autoUpdater.on('checking-for-update', () => {
            globalEvents.emit("autoupdater.checking-for-update");
        });

        // updateInfo
        autoUpdater.on('update-available', (availableVersion) => {
            globalEvents.emit("autoupdater.update-available", availableVersion);
        });

        autoUpdater.on('update-cancelled', () => {
            globalEvents.emit("autoupdater.update-cancelled");
        });

        // updateInfo

        autoUpdater.on('update-not-available', (availableVersion) => {
            globalEvents.emit("autoupdater.update-not-available", availableVersion);
        });

        // updateInfo
        autoUpdater.on('update-downloaded', (availableVersion) => {
            globalEvents.emit("autoupdater.update-downloaded", availableVersion);
        });

        autoUpdater.on('download-progress', (info) => {
            globalEvents.emit('autoupdater.download-progress', info);
        });
    }

    _init();
});

module.exports = myUpdater;
