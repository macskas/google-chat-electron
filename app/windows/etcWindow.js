const globalEvents = require("../globalEvents");
const { app, BrowserWindow, ipcMain, nativeTheme } = require("electron");
const { themeSource, windowBackground } = require("../lib/themeSource");
const { attachBase, persistSize, localPageOptions } = require("./windowBase");
const path = require("path");
const UserSettings = require("../settings/usersettings");
const os = require("os");
const myLogger = require("../logger");
const AutoUpdater = require("../ui/AutoUpdater");
const windowType = 'etc';

const getDetailsAssoc = function () {
    return {
        'app.version': app.getVersion(),
        'electron': process.versions.electron,
        'chrome': process.versions.chrome,
        'os.type': os.type(),
        'os.release': os.release(),
        'os.arch': os.arch(),
        'os.version': os.version(),
        'app.locale': app.getLocale(),
        'update.source': AutoUpdater.describeSource()
    }
}

const _myWindow = new (function() {
    const self = this;
    let myWindow = null;

    attachBase(self, windowType, () => myWindow, (w) => { myWindow = w; });

    this.create = function () {
        self.destroy();
        const options = localPageOptions(windowType);
        myWindow = new BrowserWindow(options);
        myWindow.setTitle(options.title);

        if (process.env.APP_ENV === "dev") {
            myWindow.webContents.openDevTools()
        }

        myWindow.on('closed', function () {
            console.debug(`${windowType}Window::closed`);
            self.destroy();
        });

        myWindow.on('close', function (evt) {
            console.debug(`${windowType}Window::close`);
            evt.preventDefault();
            self.destroy();
        });

        myWindow.webContents.on('dom-ready', function () {
            const url = myWindow.webContents.getURL();
            const title = myWindow.webContents.getTitle();
            const type = myWindow.webContents.getType();
            console.debug(`${windowType}Window::dom-ready ${url} ${title} ${type}`);
            if (process.env.APP_MENU) {
                self.remote_send("renderMenu", process.env.APP_MENU);
            }
        });

        myWindow.once('ready-to-show', function () {
            myWindow.setMenu(null);
            myWindow.show();
            self.remote_send("about.version", app.getVersion());
            self.remote_send("about.extra", getDetailsAssoc());
            self.remote_send("about.status", AutoUpdater.getStatus());
            if (process.env.APP_ECMD !== "1") {
                self.remote_send("category.disable", "event", "");
            }
        });

        persistSize(myWindow, windowType);

        globalEvents.emit(`window.create.${windowType}`, myWindow);

        myWindow.loadFile(path.join(__dirname, '../../resources/etc/index.html'));
    }


    globalEvents.on("usersettings.saved", function() {
        self.remote_send("settings.saved");
    });

    globalEvents.on("autoupdater.update-available", function (availableVersion) {
        self.remote_send("about.update", "update-available", availableVersion);
    });

    globalEvents.on("autoupdater.checking-for-update", function () {
        self.remote_send("about.update", "checking-for-update");
    });

    globalEvents.on("autoupdater.download-progress", function (info) {
        self.remote_send("about.update", "download-progress", info);
    });

    globalEvents.on("autoupdater.update-not-available", function (availableVersion) {
        self.remote_send("about.update", "update-not-available", availableVersion);
    });

    globalEvents.on("autoupdater.update-downloaded", function (availableVersion) {
        self.remote_send("about.update", "update-downloaded", availableVersion);
    });

    globalEvents.on("autoupdater.status", function (status) {
        self.remote_send("about.status", status);
    });

    globalEvents.on("autoupdater.error", function (errorString) {
        self.remote_send("about.update", "error",errorString);
    });

    const themeState = () => ({ theme: themeSource(UserSettings.get("ui.theme", "system")), dark: nativeTheme.shouldUseDarkColors });

    ipcMain.on("ui.theme.request", function (event) {
        event.reply("ui.theme.response", themeState());
    });

    ipcMain.on("ui.theme.set", function (event, theme) {
        UserSettings.set("ui.theme", theme);
        event.reply("ui.theme.response", themeState());
    });

    nativeTheme.on("updated", function () {
        if (myWindow) {
            myWindow.setBackgroundColor(windowBackground(nativeTheme.shouldUseDarkColors));
        }
        self.remote_send("ui.theme.response", themeState());
    });

    ipcMain.on("logs.request", function (event, arg) {
        event.reply("logs.response", myLogger.getAll());
    });

    ipcMain.on("settings.request", function (event, arg) {
        event.reply("settings.response", UserSettings.getAll());
    });

    ipcMain.on("about.check-for-updates", function (event) {
        AutoUpdater.checkForUpdates();
    });

    ipcMain.on("about.download-update", function (event) {
        AutoUpdater.downloadUpdate();
    });

    ipcMain.on("about.upgrade", function (event) {
        AutoUpdater.upgrade();
    });

    ipcMain.on("settings.save.request", function (event, save_list) {
        let response = [];
        for (let i=0; i<save_list.length; i++) {
            if (save_list[i].restore_default) {
                response.push( {
                    key: save_list[i].key,
                    ret: UserSettings.restore_default(save_list[i].key),
                } );
            } else {
                response.push( {
                    key: save_list[i].key,
                    ret: UserSettings.set(save_list[i].key, save_list[i].new)
                } );
            }
        }
        event.reply("settings.save.response", response);
        event.reply("settings.update", UserSettings.getAll());
    });
})();


module.exports = _myWindow;
