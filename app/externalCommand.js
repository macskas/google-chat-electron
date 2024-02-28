const path = require('path');
const globalEvents = require('./globalEvents');
const myLogger = require('./logger');
const UserSettings = require("./settings/usersettings");
const child_process = require("child_process");
const fs = require('fs');
const { powerMonitor } = require('electron');

const ExternalCommand = new (function () {
    const self = this;

    this.run_command = function (lCmd, lArgs, lEnv, lTimeoutSeconds) {
        const self = this;
        const env_prefix = "GC_";
        let newenv = {};
        let timeoutMs = 1000;
        let cmd_args = [];
        let cmd = "";

        const _run = function () {
            const controller = new AbortController();
            const { signal } = controller;

            let wc = child_process.spawn(cmd, cmd_args, {
                //stdio: [ 'ignore', 'ignore', 'ignore' ],
                signal: signal,
                timeout: timeoutMs,
                env: newenv,
                killSignal: 'SIGKILL'
            });

            wc.on('error', (err) => {
                // console.error("*error", err);
            });

            wc.on('exit', (rc, signal) => {
//                console.log("Exit", rc, signal);
            });

            wc.on('disconnect', () => {
//                console.log("disconnect");
            });

            wc.on('close', (code, signal) => {
                if (code !== 0) {
                    myLogger.warn(`Command exited abnormally (${cmd}) - (rc: ${code}, killed: ${wc.killed})`);
                }
            });

            wc.on('spawn', () => {
                console.debug(`Command spawned (${cmd})`);
                //controller.abort();
                //console.log(wc.killed, wc.connected);
            });
        }

        const init = function () {
            // copy old env
            for (let e in process.env) {
                newenv[e] = process.env[e];
            }

            if (lEnv && typeof(lEnv) === 'object') {
                // add env
                lEnv.REQUEST_TIME = Math.floor(new Date().getTime() / 1000);
                lEnv.PROCESS_PID = process.pid;
                lEnv.PROCESS_PARENT_PID = process.ppid;
                lEnv.CW_TITLE = UserSettings.get("chatwindow.title", "");
                lEnv.PROCESS_TIMEOUT_MS = timeoutMs;
                lEnv.CW_FAVICON = UserSettings.get("chatwindow.favicon", "");
                lEnv.APP_URL = UserSettings.get("app.url", "");
                lEnv.APP_VERSION = UserSettings.get("app.version", "");
                lEnv.SELF_EMAIL = UserSettings.get("chatwindow.email", "");
                lEnv.SELF_NAME = UserSettings.get("chatwindow.name", "");
                lEnv.SELF_USERPATH = UserSettings.get("chatwindow.userpath", "");
                lEnv.SELF_STATUS = UserSettings.get("chatwindow.status", "");
                lEnv.NOTIFICATION_ENABLED = UserSettings.get("notification.enabled", 1);
                lEnv.NOTIFICATION_THROTTLED = UserSettings.get("notification.throttled", 0);
                if (powerMonitor && powerMonitor.getSystemIdleTime) {
                    lEnv.IDLE_TIME = powerMonitor.getSystemIdleTime();
                } else {
                    lEnv.IDLE_TIME = -1;
                }

                for (let k in lEnv) {
                    newenv[env_prefix + k] = lEnv[k];
                }

            } else {
                console.warn("Invalid env parameter.");
                return false;
            }


            if (lTimeoutSeconds && typeof(lTimeoutSeconds) === 'number' && lTimeoutSeconds > 0) {
                timeoutMs = lTimeoutSeconds*1000;
            }

            if (typeof(lCmd) === "string") {
                try {
                    fs.accessSync(lCmd, fs.constants.X_OK);
                    cmd = lCmd;
                } catch (e) {
                    myLogger.add('warn', `Command runner failed. cmd: ${lCmd}, err: ${e.message}`);
                }
            } else {
                return false;
            }

            if (typeof(lArgs) === "object" && lArgs.length) {
                cmd_args = [];
                for (let i=0; i<lArgs.length; i++) {
                    if (typeof(lArgs[i]) === "string") {
                        cmd_args.push(lArgs[i]);
                    } else {
                        cmd_args = [];
                        break;
                    }
                }
            }

            _run();
        }

        init();
    }
})();

module.exports = ExternalCommand;
