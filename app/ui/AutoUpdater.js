const { autoUpdater } = require('electron-updater');
const globalEvents = require('../globalEvents');
const UserSettings = require('../settings/usersettings');
const myLogger = require('../logger');
const { nextStatus } = require('../lib/updateStatus');
const appPackage = require('../../package.json');

autoUpdater.autoDownload = false;

const myUpdater = new (function () {
    const self = this;

    let configuredKey = null;
    let status = nextStatus(null, { type: "init" });

    const report = function (event) {
        const previous = status;
        status = nextStatus(status, event);
        if (status.log && status !== previous) {
            myLogger.add(status.phase === "error" ? "warn" : "info", status.log);
        }
        globalEvents.emit("autoupdater.status", status);
    }

    this.getStatus = function () {
        return status;
    }

    if (process.env.APP_ENV === "dev") {
        autoUpdater.forceDevUpdateConfig = true;
    }

    const packageRepository = function () {
        const repositoryUrl = String((appPackage.repository && appPackage.repository.url) || "");
        const m = repositoryUrl.match(/github\.com[\/:]([^\/]+)\/([^\/]+?)(\.git)?$/);
        return m ? { owner: m[1], repo: m[2] } : null;
    }

    const envRepository = function () {
        const value = String(process.env.GCE_UPDATE_REPO || "").trim();
        if (!value) {
            return null;
        }
        const m = value.match(/^(?:https:\/\/github\.com\/)?([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/);
        return m ? { owner: m[1], repo: m[2] } : false;
    }

    const updateSource = function () {
        const envToken = String(process.env.GCE_UPDATE_TOKEN || "").trim();
        const settingsToken = UserSettings.get("update.github_token", "");
        const envRepo = envRepository();
        return {
            token: envToken || settingsToken,
            tokenSource: envToken ? "GCE_UPDATE_TOKEN" : (settingsToken ? "settings" : ""),
            envRepo: envRepo,
            target: envRepo || packageRepository(),
        };
    }

    this.describeSource = function () {
        const source = updateSource();
        if (source.envRepo === false) {
            return "invalid GCE_UPDATE_REPO (expected owner/repo)";
        }
        if (!source.token && !source.envRepo && process.env.APP_ENV === "dev") {
            return "dev-app-update.yml";
        }
        if (!source.target) {
            return "unknown";
        }
        const mode = source.token ? `private, token from ${source.tokenSource}` : "public";
        const origin = source.envRepo ? ", repository from GCE_UPDATE_REPO" : "";
        return `github ${source.target.owner}/${source.target.repo} (${mode}${origin})`;
    }

    const configureFeed = function () {
        const source = updateSource();
        if (source.envRepo === false) {
            return "GCE_UPDATE_REPO must look like owner/repo.";
        }
        if (!source.token && !source.envRepo && process.env.APP_ENV === "dev") {
            return "";
        }
        if (!source.target) {
            return "Cannot read the GitHub repository from package.json.";
        }
        const key = JSON.stringify([source.token, source.target.owner, source.target.repo]);
        if (key !== configuredKey) {
            const feed = { provider: "github", owner: source.target.owner, repo: source.target.repo };
            if (source.token) {
                feed.private = true;
                feed.token = source.token;
            }
            autoUpdater.setFeedURL(feed);
            configuredKey = key;
        }
        return "";
    }

    const describeError = function (error) {
        let message = error == null ? "unknown" : String(error.message || error);
        const token = updateSource().token;
        if (token) {
            message = message.split(token).join("***");
            if (/\b401\b|Bad credentials/i.test(message)) {
                return "GitHub rejected the update token (expired or revoked?).";
            }
            if (/\b40[34]\b/.test(message)) {
                return "No access to the releases with this token (it needs Contents: read on this repository), or there is no published release.";
            }
        } else if (/\b404\b/.test(message)) {
            return "No published release found. If the repository is private, set the update token in Settings.";
        }
        return message.split("\n")[0];
    }

    this.downloadUpdate = function (cancellationToken) {
        if (status.phase === "downloading") {
            return;
        }
        const problem = configureFeed();
        if (problem) {
            report({ type: "error", message: problem });
            globalEvents.emit("autoupdater.error", problem);
            return;
        }
        report({ type: "download-start" });
        autoUpdater.downloadUpdate(cancellationToken).catch((err) => {
            report({ type: "error", message: describeError(err) });
        });
    }

    this.checkForUpdates = function () {
        if (status.phase === "checking" || status.phase === "downloading") {
            return;
        }
        const problem = configureFeed();
        if (problem) {
            report({ type: "error", message: problem });
            globalEvents.emit("autoupdater.error", problem);
            return;
        }
        report({ type: "check-start" });
        autoUpdater.checkForUpdates().then((result) => {
            if (result === null) {
                report({ type: "error", message: "Updates are off when running from source; start with APP_ENV=dev to test them." });
            }
        }).catch((err) => {
            report({ type: "error", message: describeError(err) });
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
            const message = describeError(error);
            report({ type: "error", message: message });
            globalEvents.emit("autoupdater.error", message);
        });

        autoUpdater.on('checking-for-update', () => {
            globalEvents.emit("autoupdater.checking-for-update");
        });

        // updateInfo
        autoUpdater.on('update-available', (availableVersion) => {
            report({ type: "available", version: availableVersion && availableVersion.version });
            globalEvents.emit("autoupdater.update-available", availableVersion);
        });

        autoUpdater.on('update-cancelled', () => {
            report({ type: "cancelled" });
        });

        // updateInfo

        autoUpdater.on('update-not-available', (availableVersion) => {
            report({ type: "not-available" });
            globalEvents.emit("autoupdater.update-not-available", availableVersion);
        });

        // updateInfo
        autoUpdater.on('update-downloaded', (availableVersion) => {
            report({ type: "downloaded", version: availableVersion && availableVersion.version });
            globalEvents.emit("autoupdater.update-downloaded", availableVersion);
        });

        autoUpdater.on('download-progress', (info) => {
            report({ type: "progress", info: info });
            globalEvents.emit('autoupdater.download-progress', info);
        });
    }

    _init();
})();

module.exports = myUpdater;
