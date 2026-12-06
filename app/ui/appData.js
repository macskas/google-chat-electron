const { app, dialog } = require('electron');
const fs = require('fs');
const path = require('path');
const UserSettings = require('../settings/usersettings');
const globalEvents = require('../globalEvents');
const myLogger = require('../logger');
const { ensureDesktopEntry } = require('../lib/desktopEntry');

const setupDesktopEntry = function () {
    if (process.platform === "linux" && app.isPackaged && process.env.APPIMAGE && UserSettings.get("desktop.create_entry", 1)) {
        try {
            const entry = ensureDesktopEntry({
                appImage: process.env.APPIMAGE,
                iconFile: path.join(app.getAppPath(), "resources/icons/normal/512.png"),
            });
            if (entry.status === "created" || entry.status === "updated") {
                myLogger.add("info", `desktop entry ${entry.status}: ${entry.file}`);
            } else if (entry.status === "foreign") {
                myLogger.add("info", `desktop entry left alone, it was not written by this app: ${entry.file}`);
            }
            if (entry.iconError) {
                myLogger.add("warn", `cannot install the desktop entry icon (${entry.iconError})`);
            }
        } catch (e) {
            myLogger.add("warn", `cannot write the desktop entry (${e.message})`);
        }
    }
}

const registerClearAppData = function () {
    globalEvents.on('ui.clear.appdata', function () {
        const userdataPath = app.getPath('userData');
        const indexedDB = path.join(userdataPath, "IndexedDB");
        if (!fs.existsSync(indexedDB)) {
            dialog.showErrorBox("remove aborted", `It is unsafe to delete userDataPath. Directory does not exist: ${indexedDB}`);
            return false;
        }
        fs.promises.rm(userdataPath, { recursive: true, force: true })
            .then(function () {
                app.relaunch();
                app.quit();
            })
            .catch(function (e) {
                dialog.showErrorBox("userData remove failed.", `Delete failed. Please close application and remove the userData(${userdataPath}) manually.`);
            });
    });
}

module.exports = { setupDesktopEntry, registerClearAppData };
