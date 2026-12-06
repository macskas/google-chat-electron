'use strict'

window.$ = window.jQuery = require('jquery');
window.Bootstrap = require('bootstrap')
require('bootstrap4-notify');
window.Handlebars = require('handlebars/runtime');
require('./tpl/compiled.js');

const { ipcRenderer } = require('electron');
const { formatLogMessage } = require('../../app/lib/logFormat.js');

const myView = new (function () {
    const self = this;

    let settings = {};
    let renderedMenu= false;
    let render_is_running = false;
    let renderMenuQueue = [];
    let logsInterval = false;
    let about = {
        extra: {},
        currentVersion: '-',
        update_available: false,
        downloaded: false,
        lastChecked: false,
        updateVersion: false,
        releaseDate: "",
        releaseSize: 0,
        releaseSizeMB: "0 MB",
        status: null
    };
    let disabled_categories = {};
    let renderTimer = null;

    this.updateSettings = function (input_settings) {
        settings = input_settings;
        return this;
    }

    this.renderQueue = function () {
        if (render_is_running) {
            if (renderTimer) {
                window.clearTimeout(renderTimer);
                renderTimer = null;
            }
            renderTimer = window.setTimeout(function () {
                self.renderQueue();
            }, 100);
            return false;
        }
        const mItem = renderMenuQueue.shift();
        if (mItem) {
            this.render(mItem);
        }
    }

    this.render = function (menuItem) {
        $(".nav-item").removeClass("active");
        $(`.nav-link[data-item="${menuItem}"]`).parent().addClass("active");

        if (logsInterval) {
            clearInterval(logsInterval);
            logsInterval = false;
        }

        if (renderedMenu) {
            $("#main-wrapper").html("");
        }

        switch (menuItem) {
            case 'settings':
                render_is_running = true;
                ipcRenderer.send("settings.request");
                break;
            case 'logs':
                ipcRenderer.send("logs.request");
                break;
            case 'about':
                render_is_running = true;
                self.renderModels.about();
                break;
            default:
                render_is_running = true;
                self.renderModels.about();
        }
        renderedMenu = menuItem;
    }

    this.notify = function(type, message) {
        $.notify(message, {
            type: type,
            placements: {
                from: "top",
                align: "right"
            },
            animate: {
                enter: 'animated fadeInDown',
                exit: 'animated fadeOutUp'
            },
            newest_on_top: false,
            spacing: 0,
            delay: 100,
            timer: 2000,
            width: '400px',
        });
    }

    const formatMB = (bytes) => (bytes / 1024 / 1024).toFixed(1) + " MB";

    const renderUpdateStatus = function () {
        const box = $("#update-status");
        if (!box.length) {
            return;
        }
        const st = about.status || { phase: "idle" };
        const busy = st.phase === "checking" || st.phase === "downloading";
        $(".btn-check-for-updates").prop("disabled", busy);
        $(".btn-download-update").prop("disabled", busy || st.phase === "downloaded" || !about.update_available);
        $(".btn-upgrade").prop("disabled", !(st.phase === "downloaded" || about.downloaded));

        box.toggleClass("d-none", st.phase === "idle");
        const tone = { error: "text-danger", downloaded: "text-success", "up-to-date": "text-success" }[st.phase] || "text-muted";
        box.find(".update-status-message").removeClass("text-danger text-success text-muted").addClass(tone).text(st.message || "");

        const bar = box.find(".progress-bar");
        const showBar = busy || st.phase === "downloaded";
        $("#download-progress").toggleClass("d-none", !showBar);
        const indeterminate = busy && (st.percent === null || st.percent === undefined);
        const percent = st.phase === "downloaded" ? 100 : (st.percent || 0);
        bar.toggleClass("progress-bar-striped progress-bar-animated", indeterminate)
            .toggleClass("bg-success", st.phase === "downloaded")
            .css({ width: (indeterminate ? 100 : percent) + "%" });

        let detail = "";
        if (st.phase === "downloading" && !indeterminate) {
            detail = `${percent.toFixed(0)}%`;
            if (st.total) {
                detail += ` \u00b7 ${formatMB(st.transferred)} / ${formatMB(st.total)}`;
            }
            if (st.bytesPerSecond) {
                detail += ` \u00b7 ${st.bytesPerSecond >= 1024 * 1024 ? (st.bytesPerSecond / 1024 / 1024).toFixed(1) + " MB/s" : (st.bytesPerSecond / 1024).toFixed(0) + " kB/s"}`;
            }
        } else if (st.phase === "downloaded") {
            detail = "100%";
        }
        $("#download-progress-text").text(detail);
    };

    this.renderModels = {
        about: function () {
            const myTemplate = Handlebars.templates["about.hbs"];
            $("#main-wrapper").html(myTemplate({ about: about }));

            $(".btn-check-for-updates").click(function (e) {
                self.uiEvents.checkForUpdatesClicked(e);
            });

            $(".btn-download-update").click(function (e) {
                self.uiEvents.downloadUpdateClicked(e);
            });

            $(".btn-upgrade").click(function (e) {
                self.uiEvents.upgradeClicked(e);
            });
            renderUpdateStatus();
            render_is_running = false;
        },
        logs: function (input_logs) {
            const myTemplate = Handlebars.templates["logs.hbs"];
            const logs = input_logs.map((entry) => ({ ...entry, message_html: formatLogMessage(entry.message) }));
            $("#main-wrapper").html(myTemplate({ logs: logs }));
            if (logsInterval) {
                clearInterval(logsInterval);
                logsInterval = false;
            }
            logsInterval = window.setInterval(function () {
                ipcRenderer.send("logs.request");
            }, 3000);
        },
        settings: function () {
            const myTemplate = Handlebars.templates["settings.hbs"];
            let categories = [];
            let keys_by_category = {};
            for (let k in settings) {
                if (settings[k].internal)
                    continue;
                const lCategory = settings[k].category;
                if (disabled_categories.hasOwnProperty(lCategory))
                    continue;

                if (categories.indexOf(lCategory) === -1) {
                    categories.push(lCategory);
                    keys_by_category[lCategory] = {};
                }
                keys_by_category[lCategory][k] = settings[k];
            }
            $("#main-wrapper").html(myTemplate({ categories: categories, keys: keys_by_category }));

            $(".btn-custom-save").click(function (e) {
                self.uiEvents.saveClicked(e);
            });
            render_is_running = false;
        }
    };

    this.uiEvents = {
        menuClicked: function (e) {
            e.preventDefault();
            const jtarget = $(e.currentTarget);
            const menuName = jtarget.attr("data-item");
            self.render(menuName);
        },
        checkForUpdatesClicked: function (e) {
            e.preventDefault();
            ipcRenderer.send("about.check-for-updates");
        },
        downloadUpdateClicked: function (e) {
            e.preventDefault();
            ipcRenderer.send("about.download-update");
        },
        upgradeClicked: function (e) {
            e.preventDefault();
            ipcRenderer.send("about.upgrade");
        },
        saveClicked: function (e) {
            e.preventDefault();
            let tmpSaveData = {};
            let sendSaveData = [];
            const jform = $("#main-wrapper .form-settings");
            const jinputs = $("INPUT", jform);
            const jselects = $("SELECT", jform);
            for (let i=0; i<jinputs.length; i++) {
                const curInput = jinputs.eq(i);
                const curVal = curInput.val();
                const curKey = curInput.attr("name");
                tmpSaveData[curKey] = curVal;
            }
            for (let i=0; i<jselects.length; i++) {
                const curInput = jselects.eq(i);
                const curVal = curInput.val();
                const curKey = curInput.attr("name");
                tmpSaveData[curKey] = curVal;
            }

            for (let curKey in tmpSaveData) {
                if (!settings.hasOwnProperty(curKey)) {
                    continue;
                }
                let old_value;
                const dtype = settings[curKey].type;
                if (settings[curKey].hasOwnProperty("value")) {
                    old_value = settings[curKey].value;
                } else {
                    old_value = settings[curKey].default;
                }
                let new_value = tmpSaveData[curKey];
                let restore_default = false;
                if (new_value === "") {
                    new_value = settings[curKey].default;
                    restore_default = true;
                }
                else if (settings[curKey].type === "number") {
                    new_value = parseInt(new_value);
                }
                else if (settings[curKey].type === "boolean") {
                    new_value = parseInt(new_value) ? 1 : 0;
                }

                if (new_value !== old_value) {
                    sendSaveData.push({
                        key: curKey,
                        old: old_value,
                        new: new_value,
                        restore_default: restore_default
                    });
                }
            }
            if (sendSaveData.length) {
                ipcRenderer.send("settings.save.request", sendSaveData);
            }
        }
    };

    const registerEvents = function () {
        ipcRenderer.on("settings.saved", function (event) {
            console.log("ipcRenderer::settings.saved");
            if (renderedMenu === "settings") {
                self.notify("success", "Configuration saved.");
            }
        });

        ipcRenderer.on("settings.update", function (event, mySettings) {
            console.log("ipcRenderer::settings.update");
            self.updateSettings(mySettings);
        });

        ipcRenderer.on("settings.response", function (event, mySettings) {
            console.log("ipcRenderer::settings.response");
            self.updateSettings(mySettings);
            self.renderModels.settings();
        });

        ipcRenderer.on("settings.save.response", function (event, rlist) {
            console.log("ipcRenderer::settings.save.response");
            const jform = $("#main-wrapper .form-settings");
            $(".feedback", jform).removeClass("valid-feedback").removeClass("invalid-feedback").html("");
            $("INPUT", jform).removeClass("is-valid").removeClass("is-invalid");
            $("SELECT", jform).removeClass("is-valid").removeClass("is-invalid");
            let isFocused = false;

            for (let i=0; i<rlist.length; i++) {
                let curdata = rlist[i];
                let form_input = $('[name="' + curdata.key + '"]');
                if (!form_input.length)
                    continue;

                const jfeedback = form_input.next();
                jfeedback.removeClass("valid-feedback").removeClass("invalid-feedback");
                form_input.removeClass("is-valid is-invalid");

                if (!isFocused) {
                    isFocused = true;
                    form_input.focus();
                }
                if (curdata.ret[0] === 1) {
                    form_input.addClass("is-valid");
                } else if (curdata.ret[0] === 0) {
                    form_input.addClass("is-invalid");
                    jfeedback.addClass("invalid-feedback").text(curdata.ret[1]);
                } else if (curdata.ret[0] === 2) {
                    form_input.addClass("is-valid");
                    jfeedback.addClass("valid-feedback").text(curdata.ret[1]);
                }
            }
        });

        ipcRenderer.on("renderMenu", function (event, menuName) {
            renderMenuQueue.push(menuName);
            self.renderQueue();
        });

        ipcRenderer.on("about.extra", function (event, info) {
            for (let i in info) {
                about.extra[i.replace(/\./, '_')] = info[i];
            }
        });

        ipcRenderer.on("about.status", function (event, status) {
            about.status = status;
            if (status && status.phase === "downloaded") {
                about.downloaded = true;
            }
            renderUpdateStatus();
        });

        ipcRenderer.on("about.update", function (event, subEventName, arg1) {
            switch (subEventName) {
                case 'update-downloaded':
                    about.downloaded = true;
                    self.renderModels.about();
                    break;
                case 'update-not-available':
                case 'update-available':
                    const versionAvailable = arg1;
                    about.lastChecked = new Date();
                    if (subEventName === "update-not-available") {
                        about.update_available = false;
                    }
                    if (versionAvailable) {
                        let filesMap = {};
                        about.releaseDate = versionAvailable.releaseDate || "-";
                        about.updateVersion = versionAvailable.version || "-";
                        if (versionAvailable.files && versionAvailable.files.length) {
                            for (let i = 0; i < versionAvailable.files.length; i++) {
                                const curFile = versionAvailable.files[i];
                                if (curFile.url) {
                                    filesMap[curFile.url] = curFile;
                                }
                                if (curFile.sha512) {
                                    filesMap[curFile.sha512] = curFile;
                                }
                            }
                        }
                        if (versionAvailable.sha512 && filesMap.hasOwnProperty(versionAvailable.sha512)) {
                            about.releaseSize = filesMap[versionAvailable.sha512].size;
                        } else if (versionAvailable.path && filesMap.hasOwnProperty(versionAvailable.path)) {
                            about.releaseSize = filesMap[versionAvailable.path].size;
                        }
                        about.releaseSizeMB = (about.releaseSize / 1024 / 1024).toFixed(1).toString() + " MB";
                        if (about.releaseSize) {
                            if (subEventName === "update-available") {
                                about.update_available = true;
                            }
                        }
                    }
                    self.renderModels.about();
                    break;
                case 'checking-for-update':
                    about.update_available = false;
                    renderUpdateStatus();
                    break;
            }
        });

        ipcRenderer.on("about.version", function (event, cver) {
            about.currentVersion = cver;
        });

        ipcRenderer.on("category.disable", function (event, disabledCategory) {
            if (typeof(disabledCategory) === "string") {
                disabled_categories[disabledCategory] = 1;
            }
        });

        ipcRenderer.on("ui.theme.response", function (event, state) {
            const next = { system: "light", light: "dark", dark: "system" };
            const label = state.theme === "system" ? `system (${state.dark ? "dark" : "light"})` : state.theme;
            $(".btn-theme").text(`theme: ${label}`).data("next", next[state.theme] || "system");
        });

        ipcRenderer.on("logs.response", function (event, myLogs) {
            console.log("ipcRenderer::logs.response");
            self.renderModels.logs(myLogs);
        });

        $(".nav-link").click(function (e) {
            self.uiEvents.menuClicked.call(self, e);
        });
    };

    const _handlebarHelpers = function () {
        Handlebars.registerHelper("ifEquals", function (arg1, arg2, options) {
            return (arg1 === arg2) ? options.fn(this) : options.inverse(this);
        });

        Handlebars.registerHelper("booleanMatch", function (arg1, options) {
            let matchVal = arg1;
            if (typeof matchVal !== "number") {
                matchVal = parseInt(matchVal);
            }
            if (this.hasOwnProperty("value")) {
                if (this.value === matchVal) {
                    return options.fn(this);
                }
            } else {
                if (this.default === matchVal) {
                    return options.fn(this);
                }
            }
        });

        Handlebars.registerHelper('switch', function(value, options) {
            this.switch_value = value;
            this.matched = false;
            return options.fn(this);
        });

        Handlebars.registerHelper('case', function(value, options) {
            if (value === this.switch_value) {
                this.matched = true;
                return options.fn(this);
            }
        });
        Handlebars.registerHelper('default', function(value, options) {
            if (!this.matched) {
                return options.fn(this);
            }
        });
    }
    const _init = function () {
        _handlebarHelpers();
        registerEvents();
        $(".btn-theme").click(function (e) {
            e.preventDefault();
            ipcRenderer.send("ui.theme.set", $(this).data("next") || "system");
        });
        ipcRenderer.send("ui.theme.request");
    }

    _init();
})();

window.$(window.document).ready(function () {
    myView.render("settings");
});

