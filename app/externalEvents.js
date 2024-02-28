const globalEvents = require('./globalEvents');
const UserSettings = require("./settings/usersettings");
let externalCommand = function () { this.run_command = function () {} };
if (process.env.APP_ECMD === "1") {
    externalCommand = require('./externalCommand');
}

const ExternalEvents = new (function () {
    const self = this;

    const ev_triggered = function (event_name, event_opts) {
        if (!UserSettings.get("event.script_enabled")) {
            return false;
        }
        const script_path = UserSettings.get("event.script_path");
        if (!script_path || script_path.length === 0)
            return false;
        let script_timeout = parseInt(UserSettings.get("event.script_timeout"), 10);

        let newenv = {};
        newenv.EVENT_NAME = event_name;
        newenv.EV_TITLE =  event_opts.title || "";
        newenv.EV_BODY =  event_opts.body || "";
        newenv.EV_TAG =  event_opts.tag || "";
        newenv.EV_ICON =  event_opts.icon || "";
        externalCommand.run_command(script_path, [], newenv, script_timeout);
    }

    const register_events = function () {
        globalEvents.on('notification.new', function (nopts) {
            ev_triggered("notification.new", nopts);
        });
    }
    const init = function () {
        register_events();
    }

    init();
})();

module.exports = ExternalEvents;
