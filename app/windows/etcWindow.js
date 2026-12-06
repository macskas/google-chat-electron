const globalEvents = require("../globalEvents");
const {nativeImage, app, BrowserWindow, ipcMain, nativeTheme} = require("electron");
const { themeSource, windowBackground } = require("../ui/themeSource");
const path = require("path");
const UserSettings = require("../settings/usersettings");
const url = require("url");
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

    this.remote_send = function (...args) {
        if (!myWindow || !myWindow.webContents)
            return false;
        myWindow.webContents.send(...args);
    }

    this.getWindow = function () {
        return myWindow;
    }

    this.show = function () {
        if (!myWindow)
            return;
        myWindow.show();
    }

    this.destroy = function () {
        if (myWindow) {
            myWindow.destroy();
            myWindow = null;
            globalEvents.emit(`window.destroyed.${windowType}`);
        }
        globalEvents.emit(`window.destroy.${windowType}`);
    }
    this.create = function () {
        self.destroy();
        const windowTitle = app.getName() + '-' + windowType;

        const icon = nativeImage.createFromPath(path.join(app.getAppPath(), 'resources/icons/normal/256.png'));
        myWindow = new BrowserWindow({
            width: UserSettings.get(`${windowType}Window.width`),
            height: UserSettings.get(`${windowType}Window.height`),
            backgroundColor: windowBackground(nativeTheme.shouldUseDarkColors),
            title: windowTitle,
            show: true,
            icon: icon,
            center: true,
            frame: true,
            menu: null,
            autoHideMenuBar: true,
            webPreferences: {
                nodeIntegration: true,
                contextIsolation: false,
                sandbox: false,
                defaultEncoding: 'UTF-8',
                autoplayPolicy: 'no-user-gesture-required',
                webgl: false,
                disableBlinkFeatures: 'Auxclick',
                spellcheck: false
            }
        });

        myWindow.setTitle(windowTitle);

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
            self.remote_send("about.version", UserSettings.get("app.version"));
            self.remote_send("about.extra", getDetailsAssoc());
            if (process.env.APP_ECMD !== "1") {
                self.remote_send("category.disable", "event", "");
            }
        });

        let resizeTimer = null;

        myWindow.on('resize', () => {
            if (resizeTimer) {
                clearTimeout(resizeTimer);
                resizeTimer = false;
            }
            resizeTimer = setTimeout(function () {
                if (myWindow) {
                    let {width, height} = myWindow.getBounds();
                    console.debug(`${windowType}Window::resize ${width}x${height}`);
                    UserSettings.set(`${windowType}Window.width`, width);
                    UserSettings.set(`${windowType}Window.height`, height);
                }
                resizeTimer = false;
            }, 500);
        });

        globalEvents.emit(`window.create.${windowType}`);

        myWindow.loadURL(url.format({
            pathname: path.join(__dirname, '../../resources/etc/index.html'),
            protocol: 'file:',
            slashes: true
        }));
    }

    globalEvents.on('devconsole.open', function () {
        if (!myWindow || !myWindow.webContents) {
            return false;
        }
        try {
            myWindow.webContents.openDevTools();
        } catch (e) {
            console.warn(`Failed to open developer console. ${e.code}`);
        }
    });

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
