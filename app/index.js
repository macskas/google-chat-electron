require('console-stamp')(console, {
    format: ':date(yyyy/mm/dd HH:MM:ss) :label'
});

if (!process.env.APP_ENV && process.env.APP_ENV !== "dev") {
    console["log"] = console["info"] = console["debug"] = console["warn"] = function () {
        return false;
    }
}

try {
    require.resolve("./externalCommand.js");
    process.env.APP_ECMD = "1";
} catch (e) {
    process.env.APP_ECMD = "0";
}

const UserSettings = require('./settings/usersettings');
const globalEvents = require('./globalEvents');

if (process.env.APP_ENV === "dev") {
    let uf_resolve_ok = false;
    try {
        require.resolve('./update-fileserver');
        uf_resolve_ok = true;
    } catch (e) {
        console.warn(`update-fileserver.js issue (${e.code}).`);
    }
    if (uf_resolve_ok) {
        require('./update-fileserver');
    }
}

require('./ui');
