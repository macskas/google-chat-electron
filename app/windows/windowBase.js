const { app, nativeImage, nativeTheme } = require("electron");
const path = require("path");
const globalEvents = require("../globalEvents");
const UserSettings = require("../settings/usersettings");
const { windowBackground } = require("../lib/themeSource");

const attachBase = function (self, windowType, getWindow, setWindow) {
    self.remote_send = function (...args) {
        const win = getWindow();
        if (!win || win.isDestroyed())
            return false;
        win.webContents.send(...args);
    }

    self.getWindow = function () {
        return getWindow();
    }

    self.show = function () {
        const win = getWindow();
        if (win)
            win.show();
    }

    self.destroy = function () {
        const win = getWindow();
        if (!win)
            return;
        setWindow(null);
        if (!win.isDestroyed())
            win.destroy();
        globalEvents.emit(`window.destroy.${windowType}`);
    }

    globalEvents.on('devconsole.open', function () {
        const win = getWindow();
        if (!win || win.isDestroyed())
            return;
        try {
            win.webContents.openDevTools();
        } catch (e) {
            console.warn(`Failed to open developer console. ${e.code}`);
        }
    });
}

const persistSize = function (win, windowType) {
    let resizeTimer = null;
    win.on('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
            if (win.isDestroyed())
                return;
            const { width, height } = win.getBounds();
            console.debug(`${windowType}Window::resize ${width}x${height}`);
            UserSettings.set(`${windowType}Window.width`, width);
            UserSettings.set(`${windowType}Window.height`, height);
        }, 500);
    });
}

const windowIcon = () => nativeImage.createFromPath(path.join(app.getAppPath(), 'resources/icons/normal/256.png'));

const windowOptions = function (windowType, overrides) {
    return {
        width: UserSettings.get(`${windowType}Window.width`),
        height: UserSettings.get(`${windowType}Window.height`),
        backgroundColor: windowBackground(nativeTheme.shouldUseDarkColors),
        icon: windowIcon(),
        center: true,
        frame: true,
        menu: null,
        autoHideMenuBar: true,
        ...overrides,
    };
}

const localPageOptions = function (windowType) {
    return windowOptions(windowType, {
        title: `${app.getName()}-${windowType}`,
        show: true,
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
}

module.exports = { attachBase, persistSize, windowOptions, localPageOptions };
