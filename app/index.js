require('console-stamp')(console, {
    format: ':date(yyyy/mm/dd HH:MM:ss) :label'
});

if (!process.env.APP_ENV && process.env.APP_ENV !== "dev") {
    console["log"] = console["info"] = console["debug"] = console["warn"] = function () {
        return false;
    }
}

const UserSettings = require('./settings/usersettings');
const globalEvents = require('./globalEvents');

if (process.env.APP_ENV === "dev") {
    require('./update-fileserver');
}

require('./ui');
