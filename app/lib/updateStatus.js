const IDLE = { phase: "idle", message: "", version: "", reason: "", percent: null, transferred: 0, total: 0, bytesPerSecond: 0, log: "" };

const FAILED_WHILE = { checking: "Update check failed", downloading: "Download failed" };

const nextStatus = function (prev, event) {
    const status = prev || IDLE;
    const version = (event && event.version) || status.version;
    const label = version ? `version ${version}` : "the update";
    switch (event && event.type) {
        case "check-start":
            return { ...IDLE, phase: "checking", message: "Checking for updates…" };
        case "available":
            return { ...IDLE, phase: "available", version: version, message: `Version ${version} is available.`, log: `Update available: ${version}` };
        case "not-available":
            return { ...IDLE, phase: "up-to-date", message: "You are on the latest version." };
        case "download-start":
            return { ...IDLE, phase: "downloading", version: version, message: `Starting the download of ${label}…`, log: `Update download started: ${label}` };
        case "progress": {
            if (status.phase !== "downloading") {
                return status;
            }
            const info = event.info || {};
            return {
                ...status,
                percent: typeof info.percent === "number" ? Math.max(0, Math.min(100, info.percent)) : status.percent,
                transferred: info.transferred || 0,
                total: info.total || 0,
                bytesPerSecond: info.bytesPerSecond || 0,
                message: `Downloading ${label}…`,
                log: "",
            };
        }
        case "downloaded":
            return { ...IDLE, phase: "downloaded", version: version, percent: 100, message: `${version ? `Version ${version}` : "The update"} is downloaded. Click Upgrade to restart now, or it installs when you quit.`, log: `Update downloaded: ${label}` };
        case "cancelled":
            return { ...IDLE, phase: "error", version: version, reason: "cancelled", message: "Download cancelled.", log: `Update download cancelled: ${label}` };
        case "error": {
            const reason = String((event && event.message) || "unknown error");
            if (status.phase === "error" && status.reason === reason) {
                return status;
            }
            const message = `${FAILED_WHILE[status.phase] || "Update failed"}: ${reason}`;
            return { ...IDLE, phase: "error", version: version, reason: reason, message: message, log: message };
        }
        default:
            return { ...IDLE };
    }
}

module.exports = { nextStatus };
