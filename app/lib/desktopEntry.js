const fs = require("fs");
const os = require("os");
const path = require("path");

const DESKTOP_ID = "google-chat-electron";
const MARKER = "X-GoogleChatElectron-Generated=true";

const escapeValue = (value) => value.replace(/\\/g, "\\\\");
const quoteExec = (file) => escapeValue(`"${file.replace(/(["`$\\])/g, "\\$1")}"`);
const UNSUPPORTED_PATH = /[%\r\n]/;

const desktopEntryContent = function (appImage, iconPath) {
    return [
        "[Desktop Entry]",
        "Type=Application",
        "Name=Google Chat",
        "Comment=Unofficial Google Chat desktop client",
        `TryExec=${escapeValue(appImage)}`,
        `Exec=${quoteExec(appImage)}`,
        `Icon=${iconPath ? escapeValue(iconPath) : DESKTOP_ID}`,
        "Terminal=false",
        "Categories=Network;Chat;",
        `StartupWMClass=${DESKTOP_ID}`,
        MARKER,
        "",
    ].join("\n");
}

const writeIfChanged = function (file, content) {
    let current = null;
    try {
        current = fs.readFileSync(file);
    } catch (e) {
        current = null;
    }
    if (current && Buffer.compare(current, Buffer.from(content)) === 0) {
        return false;
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    try {
        fs.writeFileSync(tmp, content);
        fs.renameSync(tmp, file);
    } catch (e) {
        fs.rmSync(tmp, { force: true });
        throw e;
    }
    return current === null ? "created" : "updated";
}

const ensureDesktopEntry = function ({ appImage, iconFile, env = process.env, home = os.homedir() }) {
    if (!appImage || !path.isAbsolute(appImage) || UNSUPPORTED_PATH.test(appImage)) {
        return { status: "skipped" };
    }
    const dataHome = env.XDG_DATA_HOME && path.isAbsolute(env.XDG_DATA_HOME) ? env.XDG_DATA_HOME : path.join(home, ".local", "share");
    const desktopFile = path.join(dataHome, "applications", `${DESKTOP_ID}.desktop`);

    let existing = null;
    try {
        existing = fs.readFileSync(desktopFile, "utf8");
    } catch (e) {
        existing = null;
    }
    if (existing !== null && !existing.includes(MARKER)) {
        return { status: "foreign", file: desktopFile };
    }

    let iconPath = null;
    let iconError = null;
    if (iconFile) {
        const target = path.join(dataHome, "icons", "hicolor", "512x512", "apps", `${DESKTOP_ID}.png`);
        try {
            writeIfChanged(target, fs.readFileSync(iconFile));
            iconPath = target;
        } catch (e) {
            iconError = e.message;
        }
    }
    const result = writeIfChanged(desktopFile, desktopEntryContent(appImage, iconPath));
    return { status: result || "unchanged", file: desktopFile, ...(iconError ? { iconError } : {}) };
}

module.exports = { ensureDesktopEntry, desktopEntryContent, DESKTOP_ID };
