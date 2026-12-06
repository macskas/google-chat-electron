var Handlebars = require("handlebars/runtime");  var template = Handlebars.template, templates = Handlebars.templates = Handlebars.templates || {};
templates["about.hbs"] = template({"0":function(container,depth0,helpers,partials,data) {
    var stack1, alias1=container.lambda, alias2=container.escapeExpression, lookupProperty = container.lookupProperty || function(parent, propertyName) {
        if (Object.prototype.hasOwnProperty.call(parent, propertyName)) {
          return parent[propertyName];
        }
        return undefined
    };

  return "    <table class=\"table table-sm table-bordered table-hover table-striped\">\n        <tr><th>last checked</th><td>"
    + alias2(alias1(((stack1 = (depth0 != null ? lookupProperty(depth0,"about") : depth0)) != null ? lookupProperty(stack1,"lastChecked") : stack1), depth0))
    + "</td></tr>\n        <tr><th>release version</th><td>"
    + alias2(alias1(((stack1 = (depth0 != null ? lookupProperty(depth0,"about") : depth0)) != null ? lookupProperty(stack1,"updateVersion") : stack1), depth0))
    + "</td></tr>\n        <tr><th>release date</th><td>"
    + alias2(alias1(((stack1 = (depth0 != null ? lookupProperty(depth0,"about") : depth0)) != null ? lookupProperty(stack1,"releaseDate") : stack1), depth0))
    + "</td></tr>\n        <tr><th>release size</th><td>"
    + alias2(alias1(((stack1 = (depth0 != null ? lookupProperty(depth0,"about") : depth0)) != null ? lookupProperty(stack1,"releaseSizeMB") : stack1), depth0))
    + "</td></tr>\n        <tr><th>download.state</th><td>"
    + alias2(alias1(((stack1 = (depth0 != null ? lookupProperty(depth0,"about") : depth0)) != null ? lookupProperty(stack1,"state") : stack1), depth0))
    + "</td></tr>\n    </table>\n    <div class=\"row\">\n        <div class=\"col-sm-10\">\n            <div class=\"progress fade\" id=\"download-progress\">\n                <div class=\"progress-bar\" style=\"width: 0;\"></div>\n            </div>\n        </div>\n        <div class=\"col-sm-2\">\n            <div class=\"text-center text-muted small\" id=\"download-progress-text\"></div>\n        </div>\n    </div>\n";
},"1":function(container,depth0,helpers,partials,data) {
    return "    <span class=\"text-muted\">-</span>\n";
},"2":function(container,depth0,helpers,partials,data) {
    return "disabled=\"disabled\"";
},"compiler":[8,">= 4.3.0"],"main":function(container,depth0,helpers,partials,data) {
    var stack1, alias1=container.lambda, alias2=container.escapeExpression, alias3=depth0 != null ? depth0 : (container.nullContext || {}), lookupProperty = container.lookupProperty || function(parent, propertyName) {
        if (Object.prototype.hasOwnProperty.call(parent, propertyName)) {
          return parent[propertyName];
        }
        return undefined
    };

  return "<div id=\"about-version-wrapper\" class=\"p-3\">\n    <p>Current version:</p>\n    <table class=\"table table-sm table-bordered table-hover table-condensed small\">\n        <tbody>\n        <tr><th>app.version</th><td>"
    + alias2(alias1(((stack1 = ((stack1 = (depth0 != null ? lookupProperty(depth0,"about") : depth0)) != null ? lookupProperty(stack1,"extra") : stack1)) != null ? lookupProperty(stack1,"app_version") : stack1), depth0))
    + "</td></tr>\n        <tr><th>app.locale</th><td>"
    + alias2(alias1(((stack1 = ((stack1 = (depth0 != null ? lookupProperty(depth0,"about") : depth0)) != null ? lookupProperty(stack1,"extra") : stack1)) != null ? lookupProperty(stack1,"app_locale") : stack1), depth0))
    + "</td></tr>\n        <tr><th>electron</th><td>"
    + alias2(alias1(((stack1 = ((stack1 = (depth0 != null ? lookupProperty(depth0,"about") : depth0)) != null ? lookupProperty(stack1,"extra") : stack1)) != null ? lookupProperty(stack1,"electron") : stack1), depth0))
    + "</td></tr>\n        <tr><th>chrome</th><td>"
    + alias2(alias1(((stack1 = ((stack1 = (depth0 != null ? lookupProperty(depth0,"about") : depth0)) != null ? lookupProperty(stack1,"extra") : stack1)) != null ? lookupProperty(stack1,"chrome") : stack1), depth0))
    + "</td></tr>\n        <tr><th>os.type</th><td>"
    + alias2(alias1(((stack1 = ((stack1 = (depth0 != null ? lookupProperty(depth0,"about") : depth0)) != null ? lookupProperty(stack1,"extra") : stack1)) != null ? lookupProperty(stack1,"os_type") : stack1), depth0))
    + "</td></tr>\n        <tr><th>os.release</th><td>"
    + alias2(alias1(((stack1 = ((stack1 = (depth0 != null ? lookupProperty(depth0,"about") : depth0)) != null ? lookupProperty(stack1,"extra") : stack1)) != null ? lookupProperty(stack1,"os_release") : stack1), depth0))
    + "</td></tr>\n        <tr><th>os.arch</th><td>"
    + alias2(alias1(((stack1 = ((stack1 = (depth0 != null ? lookupProperty(depth0,"about") : depth0)) != null ? lookupProperty(stack1,"extra") : stack1)) != null ? lookupProperty(stack1,"os_arch") : stack1), depth0))
    + "</td></tr>\n        <tr><th>os.version</th><td>"
    + alias2(alias1(((stack1 = ((stack1 = (depth0 != null ? lookupProperty(depth0,"about") : depth0)) != null ? lookupProperty(stack1,"extra") : stack1)) != null ? lookupProperty(stack1,"os_version") : stack1), depth0))
    + "</td></tr>\n        <tr><th>update.source</th><td>"
    + alias2(alias1(((stack1 = ((stack1 = (depth0 != null ? lookupProperty(depth0,"about") : depth0)) != null ? lookupProperty(stack1,"extra") : stack1)) != null ? lookupProperty(stack1,"update_source") : stack1), depth0))
    + "</td></tr>\n        </tbody>\n    </table>\n\n    <p>Available version:\n"
    + ((stack1 = lookupProperty(helpers,"if").call(alias3,((stack1 = (depth0 != null ? lookupProperty(depth0,"about") : depth0)) != null ? lookupProperty(stack1,"lastChecked") : stack1),{"name":"if","hash":{},"fn":container.program(0, data, 0),"inverse":container.program(1, data, 0),"data":data,"loc":{"start":{"line":18,"column":8},"end":{"line":38,"column":11}}})) != null ? stack1 : "")
    + "    </p>\n    <div class=\"row\">\n        <div class=\"col-sm-1\"></div>\n        <button class=\"btn btn-primary btn-check-for-updates btn-sm col-sm-3 m-1\">Check for updates</button>\n        <button class=\"btn btn-success btn-download-update btn-sm col-sm-3 m-1\" "
    + ((stack1 = lookupProperty(helpers,"unless").call(alias3,((stack1 = (depth0 != null ? lookupProperty(depth0,"about") : depth0)) != null ? lookupProperty(stack1,"update_available") : stack1),{"name":"unless","hash":{},"fn":container.program(2, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":43,"column":80},"end":{"line":43,"column":144}}})) != null ? stack1 : "")
    + ">Download update</button>\n        <button class=\"btn btn-danger btn-upgrade btn-sm col-sm-3 m-1\" "
    + ((stack1 = lookupProperty(helpers,"unless").call(alias3,((stack1 = (depth0 != null ? lookupProperty(depth0,"about") : depth0)) != null ? lookupProperty(stack1,"downloaded") : stack1),{"name":"unless","hash":{},"fn":container.program(2, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":44,"column":71},"end":{"line":44,"column":129}}})) != null ? stack1 : "")
    + ">Upgrade</button>\n        <div class=\"col-sm-1\"></div>\n    </div>\n    <div id=\"update-feedback\"></div>\n</div>\n";
},"useData":true});
templates["settings.hbs"] = template({"0":function(container,depth0,helpers,partials,data,blockParams,depths) {
    var stack1, alias1=depth0 != null ? depth0 : (container.nullContext || {}), lookupProperty = container.lookupProperty || function(parent, propertyName) {
        if (Object.prototype.hasOwnProperty.call(parent, propertyName)) {
          return parent[propertyName];
        }
        return undefined
    };

  return "    <fieldset class=\"no-bootstrap\">\n        <legend class=\"no-bootstrap\">"
    + container.escapeExpression(container.lambda(blockParams[0][0], depth0))
    + "</legend>\n"
    + ((stack1 = (lookupProperty(helpers,"ifEquals")||(depth0 && lookupProperty(depth0,"ifEquals"))||container.hooks.helperMissing).call(alias1,blockParams[0][0],"event",{"name":"ifEquals","hash":{},"fn":container.program(1, data, 0, blockParams, depths),"inverse":container.noop,"data":data,"blockParams":blockParams,"loc":{"start":{"line":4,"column":8},"end":{"line":38,"column":21}}})) != null ? stack1 : "")
    + "            <form class=\"form-settings\">\n"
    + ((stack1 = lookupProperty(helpers,"each").call(alias1,lookupProperty(helpers,"lookup").call(alias1,(depths[1] != null ? lookupProperty(depths[1],"keys") : depths[1]),blockParams[0][0],{"name":"lookup","hash":{},"data":data,"blockParams":blockParams,"loc":{"start":{"line":40,"column":24},"end":{"line":40,"column":49}}}),{"name":"each","hash":{},"fn":container.program(2, data, 0, blockParams, depths),"inverse":container.noop,"data":data,"blockParams":blockParams,"loc":{"start":{"line":40,"column":16},"end":{"line":146,"column":25}}})) != null ? stack1 : "")
    + "        </form>\n    </fieldset>\n";
},"1":function(container,depth0,helpers,partials,data) {
    return "        <p><small class=\"form-text text-muted\">you can run external command on events</small></p>\n        <p>\n            <small class=\"form-text text-muted\">\n                The communication is done by environments variables.<br/>\n                Following environment variables might be set (examples):<br/>\n\n                <code>GC_EVENT_NAME=\"notification.new\"</code><br/>\n                <code>GC_APP_URL=\"https://mail.google.com/chat/u/0/\"</code><br/>\n                <code>GC_APP_VERSION=\"1.0.0\"</code><br/>\n\n                <code>GC_CW_FAVICON=\"https://ssl.gstatic.com/ui/v1/icons/mail/images/favicon_chat_new_notif_r4.ico\"</code><br/>\n                <code>GC_CW_TITLE=\"Firstname Lastname messaged you - Chat\"</code><br/>\n\n                <code>GC_NOTIFICATION_ENABLED=\"1\"</code><br/>\n                <code>GC_NOTIFICATION_THROTTLED=\"0\"</code><br/>\n                <code>GC_PROCESS_PARENT_PID=\"271964\"</code><br/>\n                <code>GC_PROCESS_PID=\"271971\"</code><br/>\n                <code>GC_PROCESS_TIMEOUT_MS=\"1000\"</code><br/>\n                <code>GC_REQUEST_TIME=\"1707987513\"</code><br/>\n                <code>GC_IDLE_TIME=\"6\"</code><br/>\n\n                <code>GC_SELF_EMAIL=\"my@email\"</code><br/>\n                <code>GC_SELF_NAME=\"my username\"</code><br/>\n                <code>GC_SELF_STATUS=\"Status: Active\"</code><br/>\n                <code>GC_SELF_USERPATH=\"/chat/u/0\"</code><br/>\n\n                <br/>\n                <code>GC_EV_BODY=\"test message\"</code><br/>\n                <code>GC_EV_ICON=\"https://lh3.googleusercontent.com/a/...=s192-k-no\"</code><br/>\n                <code>GC_EV_TAG=\"ASD7yGm/13123123123\"</code><br/>\n                <code>GC_EV_TITLE=\"Firstname Lastname\"</code><br/>\n            </small>\n        </p>\n";
},"2":function(container,depth0,helpers,partials,data) {
    var stack1, lookupProperty = container.lookupProperty || function(parent, propertyName) {
        if (Object.prototype.hasOwnProperty.call(parent, propertyName)) {
          return parent[propertyName];
        }
        return undefined
    };

  return ((stack1 = lookupProperty(helpers,"unless").call(depth0 != null ? depth0 : (container.nullContext || {}),(depth0 != null ? lookupProperty(depth0,"internal") : depth0),{"name":"unless","hash":{},"fn":container.program(3, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":41,"column":20},"end":{"line":145,"column":31}}})) != null ? stack1 : "");
},"3":function(container,depth0,helpers,partials,data) {
    var stack1, lookupProperty = container.lookupProperty || function(parent, propertyName) {
        if (Object.prototype.hasOwnProperty.call(parent, propertyName)) {
          return parent[propertyName];
        }
        return undefined
    };

  return ((stack1 = (lookupProperty(helpers,"switch")||(depth0 && lookupProperty(depth0,"switch"))||container.hooks.helperMissing).call(depth0 != null ? depth0 : (container.nullContext || {}),(data && lookupProperty(data,"key")),{"name":"switch","hash":{},"fn":container.program(4, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":42,"column":24},"end":{"line":144,"column":35}}})) != null ? stack1 : "");
},"4":function(container,depth0,helpers,partials,data) {
    var stack1, alias1=depth0 != null ? depth0 : (container.nullContext || {}), alias2=container.hooks.helperMissing, lookupProperty = container.lookupProperty || function(parent, propertyName) {
        if (Object.prototype.hasOwnProperty.call(parent, propertyName)) {
          return parent[propertyName];
        }
        return undefined
    };

  return ((stack1 = (lookupProperty(helpers,"case")||(depth0 && lookupProperty(depth0,"case"))||alias2).call(alias1,"unreadcount.app_badge_method",{"name":"case","hash":{},"fn":container.program(5, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":43,"column":28},"end":{"line":71,"column":37}}})) != null ? stack1 : "")
    + ((stack1 = (lookupProperty(helpers,"case")||(depth0 && lookupProperty(depth0,"case"))||alias2).call(alias1,"unreadcount.tray_badge_method",{"name":"case","hash":{},"fn":container.program(7, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":72,"column":28},"end":{"line":100,"column":37}}})) != null ? stack1 : "")
    + ((stack1 = (lookupProperty(helpers,"case")||(depth0 && lookupProperty(depth0,"case"))||alias2).call(alias1,"ui.theme",{"name":"case","hash":{},"fn":container.program(8, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":101,"column":28},"end":{"line":112,"column":37}}})) != null ? stack1 : "")
    + ((stack1 = (lookupProperty(helpers,"default")||(depth0 && lookupProperty(depth0,"default"))||alias2).call(alias1,"",{"name":"default","hash":{},"fn":container.program(9, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":113,"column":28},"end":{"line":143,"column":40}}})) != null ? stack1 : "");
},"5":function(container,depth0,helpers,partials,data) {
    var stack1, helper, alias1=container.lambda, alias2=container.escapeExpression, alias3=depth0 != null ? depth0 : (container.nullContext || {}), alias4=container.hooks.helperMissing, lookupProperty = container.lookupProperty || function(parent, propertyName) {
        if (Object.prototype.hasOwnProperty.call(parent, propertyName)) {
          return parent[propertyName];
        }
        return undefined
    };

  return "                                <div class=\"form-group row\">\n                                    <label class=\"col-sm-7 col-form-label col-form-label-sm\">"
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"description") : depth0), depth0))
    + "</label>\n                                    <div class=\"col-sm-5\">\n                                        <select class=\"form-control form-control-sm\" data-type=\""
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"type") : depth0), depth0))
    + "\" name=\""
    + alias2(((helper = (helper = lookupProperty(helpers,"key") || (data && lookupProperty(data,"key"))) != null ? helper : alias4),(typeof helper === "function" ? helper.call(alias3,{"name":"key","hash":{},"data":data,"loc":{"start":{"line":47,"column":119},"end":{"line":47,"column":129}}}) : helper)))
    + "\">\n                                            <option value=\"inherit\" "
    + ((stack1 = (lookupProperty(helpers,"ifEquals")||(depth0 && lookupProperty(depth0,"ifEquals"))||alias4).call(alias3,(depth0 != null ? lookupProperty(depth0,"value") : depth0),"inherit",{"name":"ifEquals","hash":{},"fn":container.program(6, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":48,"column":68},"end":{"line":48,"column":123}}})) != null ? stack1 : "")
    + ">inherit</option>\n                                            <option value=\"notification\" "
    + ((stack1 = (lookupProperty(helpers,"ifEquals")||(depth0 && lookupProperty(depth0,"ifEquals"))||alias4).call(alias3,(depth0 != null ? lookupProperty(depth0,"value") : depth0),"notification",{"name":"ifEquals","hash":{},"fn":container.program(6, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":49,"column":73},"end":{"line":49,"column":133}}})) != null ? stack1 : "")
    + ">notification</option>\n                                        </select>\n                                    </div>\n                                </div>\n                                <div class=\"row\">\n                                    <div class=\"col-sm-12\">\n                                        <table class=\"table table-condensed small text-muted form-text table-sm table-borderless\">\n                                            <colgroup>\n                                                <col width=\"1%\">\n                                                <col>\n                                            </colgroup>\n                                            <tr>\n                                                <td><b>inherit:</b></td>\n                                                <td>use unread count parsed from google chat</td>\n                                            </tr>\n                                            <tr>\n                                                <td><b>notification:</b></td>\n                                                <td>calculate notification count based on new notifications and focus changes</td>\n                                            </tr>\n                                        </table>\n                                    </div>\n                                </div>\n";
},"6":function(container,depth0,helpers,partials,data) {
    return "SELECTED";
},"7":function(container,depth0,helpers,partials,data) {
    var stack1, helper, alias1=container.lambda, alias2=container.escapeExpression, alias3=depth0 != null ? depth0 : (container.nullContext || {}), alias4=container.hooks.helperMissing, lookupProperty = container.lookupProperty || function(parent, propertyName) {
        if (Object.prototype.hasOwnProperty.call(parent, propertyName)) {
          return parent[propertyName];
        }
        return undefined
    };

  return "                                <div class=\"form-group row\">\n                                    <label class=\"col-sm-7 col-form-label col-form-label-sm\">"
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"description") : depth0), depth0))
    + "</label>\n                                    <div class=\"col-sm-5\">\n                                        <select class=\"form-control form-control-sm\" data-type=\""
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"type") : depth0), depth0))
    + "\" name=\""
    + alias2(((helper = (helper = lookupProperty(helpers,"key") || (data && lookupProperty(data,"key"))) != null ? helper : alias4),(typeof helper === "function" ? helper.call(alias3,{"name":"key","hash":{},"data":data,"loc":{"start":{"line":76,"column":119},"end":{"line":76,"column":129}}}) : helper)))
    + "\">\n                                            <option value=\"inherit\" "
    + ((stack1 = (lookupProperty(helpers,"ifEquals")||(depth0 && lookupProperty(depth0,"ifEquals"))||alias4).call(alias3,(depth0 != null ? lookupProperty(depth0,"value") : depth0),"inherit",{"name":"ifEquals","hash":{},"fn":container.program(6, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":77,"column":68},"end":{"line":77,"column":123}}})) != null ? stack1 : "")
    + ">inherit</option>\n                                            <option value=\"notification\" "
    + ((stack1 = (lookupProperty(helpers,"ifEquals")||(depth0 && lookupProperty(depth0,"ifEquals"))||alias4).call(alias3,(depth0 != null ? lookupProperty(depth0,"value") : depth0),"notification",{"name":"ifEquals","hash":{},"fn":container.program(6, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":78,"column":73},"end":{"line":78,"column":133}}})) != null ? stack1 : "")
    + ">notification</option>\n                                        </select>\n                                    </div>\n                                </div>\n                                <div class=\"row\">\n                                    <div class=\"col-sm-12\">\n                                        <table class=\"table table-condensed small text-muted form-text table-sm table-borderless\">\n                                            <colgroup>\n                                                <col width=\"1%\">\n                                                <col>\n                                            </colgroup>\n                                            <tr>\n                                                <td><b>inherit:</b></td>\n                                                <td>use tray unread badge parsed from chat favicon</td>\n                                            </tr>\n                                            <tr>\n                                                <td><b>notification:</b></td>\n                                                <td>tray icon set by notification events and window focus</td>\n                                            </tr>\n                                        </table>\n                                    </div>\n                                </div>\n";
},"8":function(container,depth0,helpers,partials,data) {
    var stack1, helper, alias1=container.lambda, alias2=container.escapeExpression, alias3=depth0 != null ? depth0 : (container.nullContext || {}), alias4=container.hooks.helperMissing, lookupProperty = container.lookupProperty || function(parent, propertyName) {
        if (Object.prototype.hasOwnProperty.call(parent, propertyName)) {
          return parent[propertyName];
        }
        return undefined
    };

  return "                                <div class=\"form-group row\">\n                                    <label class=\"col-sm-7 col-form-label col-form-label-sm\">"
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"description") : depth0), depth0))
    + "</label>\n                                    <div class=\"col-sm-5\">\n                                        <select class=\"form-control form-control-sm\" data-type=\""
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"type") : depth0), depth0))
    + "\" name=\""
    + alias2(((helper = (helper = lookupProperty(helpers,"key") || (data && lookupProperty(data,"key"))) != null ? helper : alias4),(typeof helper === "function" ? helper.call(alias3,{"name":"key","hash":{},"data":data,"loc":{"start":{"line":105,"column":119},"end":{"line":105,"column":129}}}) : helper)))
    + "\">\n                                            <option value=\"system\" "
    + ((stack1 = (lookupProperty(helpers,"ifEquals")||(depth0 && lookupProperty(depth0,"ifEquals"))||alias4).call(alias3,(depth0 != null ? lookupProperty(depth0,"value") : depth0),"system",{"name":"ifEquals","hash":{},"fn":container.program(6, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":106,"column":67},"end":{"line":106,"column":121}}})) != null ? stack1 : "")
    + ">system</option>\n                                            <option value=\"light\" "
    + ((stack1 = (lookupProperty(helpers,"ifEquals")||(depth0 && lookupProperty(depth0,"ifEquals"))||alias4).call(alias3,(depth0 != null ? lookupProperty(depth0,"value") : depth0),"light",{"name":"ifEquals","hash":{},"fn":container.program(6, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":107,"column":66},"end":{"line":107,"column":119}}})) != null ? stack1 : "")
    + ">light</option>\n                                            <option value=\"dark\" "
    + ((stack1 = (lookupProperty(helpers,"ifEquals")||(depth0 && lookupProperty(depth0,"ifEquals"))||alias4).call(alias3,(depth0 != null ? lookupProperty(depth0,"value") : depth0),"dark",{"name":"ifEquals","hash":{},"fn":container.program(6, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":108,"column":65},"end":{"line":108,"column":117}}})) != null ? stack1 : "")
    + ">dark</option>\n                                        </select>\n                                    </div>\n                                </div>\n";
},"9":function(container,depth0,helpers,partials,data) {
    var stack1, lookupProperty = container.lookupProperty || function(parent, propertyName) {
        if (Object.prototype.hasOwnProperty.call(parent, propertyName)) {
          return parent[propertyName];
        }
        return undefined
    };

  return "                                <div class=\"form-group row\">\n                                    <label class=\"col-sm-7 col-form-label col-form-label-sm\">"
    + container.escapeExpression(container.lambda((depth0 != null ? lookupProperty(depth0,"description") : depth0), depth0))
    + "</label>\n                                    <div class=\"col-sm-5\">\n"
    + ((stack1 = (lookupProperty(helpers,"switch")||(depth0 && lookupProperty(depth0,"switch"))||container.hooks.helperMissing).call(depth0 != null ? depth0 : (container.nullContext || {}),(depth0 != null ? lookupProperty(depth0,"type") : depth0),{"name":"switch","hash":{},"fn":container.program(10, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":117,"column":40},"end":{"line":140,"column":51}}})) != null ? stack1 : "")
    + "                                    </div>\n                                </div>\n";
},"10":function(container,depth0,helpers,partials,data) {
    var stack1, alias1=depth0 != null ? depth0 : (container.nullContext || {}), alias2=container.hooks.helperMissing, lookupProperty = container.lookupProperty || function(parent, propertyName) {
        if (Object.prototype.hasOwnProperty.call(parent, propertyName)) {
          return parent[propertyName];
        }
        return undefined
    };

  return ((stack1 = (lookupProperty(helpers,"case")||(depth0 && lookupProperty(depth0,"case"))||alias2).call(alias1,"boolean",{"name":"case","hash":{},"fn":container.program(11, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":118,"column":44},"end":{"line":123,"column":53}}})) != null ? stack1 : "")
    + ((stack1 = (lookupProperty(helpers,"case")||(depth0 && lookupProperty(depth0,"case"))||alias2).call(alias1,"key",{"name":"case","hash":{},"fn":container.program(12, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":124,"column":44},"end":{"line":127,"column":53}}})) != null ? stack1 : "")
    + ((stack1 = (lookupProperty(helpers,"case")||(depth0 && lookupProperty(depth0,"case"))||alias2).call(alias1,"number",{"name":"case","hash":{},"fn":container.program(13, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":128,"column":44},"end":{"line":131,"column":53}}})) != null ? stack1 : "")
    + ((stack1 = (lookupProperty(helpers,"case")||(depth0 && lookupProperty(depth0,"case"))||alias2).call(alias1,"secret",{"name":"case","hash":{},"fn":container.program(14, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":132,"column":44},"end":{"line":135,"column":53}}})) != null ? stack1 : "")
    + ((stack1 = (lookupProperty(helpers,"case")||(depth0 && lookupProperty(depth0,"case"))||alias2).call(alias1,"string",{"name":"case","hash":{},"fn":container.program(15, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":136,"column":44},"end":{"line":139,"column":53}}})) != null ? stack1 : "");
},"11":function(container,depth0,helpers,partials,data) {
    var stack1, helper, alias1=container.escapeExpression, alias2=depth0 != null ? depth0 : (container.nullContext || {}), alias3=container.hooks.helperMissing, lookupProperty = container.lookupProperty || function(parent, propertyName) {
        if (Object.prototype.hasOwnProperty.call(parent, propertyName)) {
          return parent[propertyName];
        }
        return undefined
    };

  return "                                                <select class=\"form-control form-control-sm\" data-type=\""
    + alias1(container.lambda((depth0 != null ? lookupProperty(depth0,"type") : depth0), depth0))
    + "\" name=\""
    + alias1(((helper = (helper = lookupProperty(helpers,"key") || (data && lookupProperty(data,"key"))) != null ? helper : alias3),(typeof helper === "function" ? helper.call(alias2,{"name":"key","hash":{},"data":data,"loc":{"start":{"line":119,"column":127},"end":{"line":119,"column":137}}}) : helper)))
    + "\">\n                                                    <option value=\"1\" "
    + ((stack1 = (lookupProperty(helpers,"booleanMatch")||(depth0 && lookupProperty(depth0,"booleanMatch"))||alias3).call(alias2,1,{"name":"booleanMatch","hash":{},"fn":container.program(6, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":120,"column":70},"end":{"line":120,"column":114}}})) != null ? stack1 : "")
    + ">yes</option>\n                                                    <option value=\"0\" "
    + ((stack1 = (lookupProperty(helpers,"booleanMatch")||(depth0 && lookupProperty(depth0,"booleanMatch"))||alias3).call(alias2,0,{"name":"booleanMatch","hash":{},"fn":container.program(6, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":121,"column":70},"end":{"line":121,"column":114}}})) != null ? stack1 : "")
    + ">no</option>\n                                                </select>\n";
},"12":function(container,depth0,helpers,partials,data) {
    var helper, alias1=container.lambda, alias2=container.escapeExpression, lookupProperty = container.lookupProperty || function(parent, propertyName) {
        if (Object.prototype.hasOwnProperty.call(parent, propertyName)) {
          return parent[propertyName];
        }
        return undefined
    };

  return "                                                <input type=\"text\" class=\"form-control form-control-sm\" placeholder=\"default: "
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"default") : depth0), depth0))
    + "\" name=\""
    + alias2(((helper = (helper = lookupProperty(helpers,"key") || (data && lookupProperty(data,"key"))) != null ? helper : container.hooks.helperMissing),(typeof helper === "function" ? helper.call(depth0 != null ? depth0 : (container.nullContext || {}),{"name":"key","hash":{},"data":data,"loc":{"start":{"line":125,"column":152},"end":{"line":125,"column":162}}}) : helper)))
    + "\" data-type=\""
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"type") : depth0), depth0))
    + "\" value=\""
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"default") : depth0), depth0))
    + "\" />\n                                                <div class=\"feedback\"></div>\n";
},"13":function(container,depth0,helpers,partials,data) {
    var helper, alias1=container.lambda, alias2=container.escapeExpression, lookupProperty = container.lookupProperty || function(parent, propertyName) {
        if (Object.prototype.hasOwnProperty.call(parent, propertyName)) {
          return parent[propertyName];
        }
        return undefined
    };

  return "                                                <input type=\"number\" min=\""
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"min") : depth0), depth0))
    + "\" max=\""
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"max") : depth0), depth0))
    + "\" class=\"form-control form-control-sm\" placeholder=\"default: "
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"default") : depth0), depth0))
    + "\" name=\""
    + alias2(((helper = (helper = lookupProperty(helpers,"key") || (data && lookupProperty(data,"key"))) != null ? helper : container.hooks.helperMissing),(typeof helper === "function" ? helper.call(depth0 != null ? depth0 : (container.nullContext || {}),{"name":"key","hash":{},"data":data,"loc":{"start":{"line":129,"column":196},"end":{"line":129,"column":206}}}) : helper)))
    + "\" data-type=\""
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"type") : depth0), depth0))
    + "\" value=\""
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"value") : depth0), depth0))
    + "\" />\n                                                <div class=\"feedback\"></div>\n";
},"14":function(container,depth0,helpers,partials,data) {
    var helper, alias1=container.escapeExpression, alias2=container.lambda, lookupProperty = container.lookupProperty || function(parent, propertyName) {
        if (Object.prototype.hasOwnProperty.call(parent, propertyName)) {
          return parent[propertyName];
        }
        return undefined
    };

  return "                                                <input type=\"password\" autocomplete=\"off\" spellcheck=\"false\" class=\"form-control form-control-sm\" placeholder=\"not set\" name=\""
    + alias1(((helper = (helper = lookupProperty(helpers,"key") || (data && lookupProperty(data,"key"))) != null ? helper : container.hooks.helperMissing),(typeof helper === "function" ? helper.call(depth0 != null ? depth0 : (container.nullContext || {}),{"name":"key","hash":{},"data":data,"loc":{"start":{"line":133,"column":174},"end":{"line":133,"column":184}}}) : helper)))
    + "\" data-type=\""
    + alias1(alias2((depth0 != null ? lookupProperty(depth0,"type") : depth0), depth0))
    + "\" value=\""
    + alias1(alias2((depth0 != null ? lookupProperty(depth0,"value") : depth0), depth0))
    + "\" />\n                                                <div class=\"feedback\"></div>\n";
},"15":function(container,depth0,helpers,partials,data) {
    var helper, alias1=container.lambda, alias2=container.escapeExpression, lookupProperty = container.lookupProperty || function(parent, propertyName) {
        if (Object.prototype.hasOwnProperty.call(parent, propertyName)) {
          return parent[propertyName];
        }
        return undefined
    };

  return "                                                <input class=\"form-control form-control-sm\" placeholder=\"default: "
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"default") : depth0), depth0))
    + "\" name=\""
    + alias2(((helper = (helper = lookupProperty(helpers,"key") || (data && lookupProperty(data,"key"))) != null ? helper : container.hooks.helperMissing),(typeof helper === "function" ? helper.call(depth0 != null ? depth0 : (container.nullContext || {}),{"name":"key","hash":{},"data":data,"loc":{"start":{"line":137,"column":140},"end":{"line":137,"column":150}}}) : helper)))
    + "\" data-type=\""
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"type") : depth0), depth0))
    + "\" value=\""
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"value") : depth0), depth0))
    + "\" />\n                                                <div class=\"feedback\"></div>\n";
},"compiler":[8,">= 4.3.0"],"main":function(container,depth0,helpers,partials,data,blockParams,depths) {
    var stack1, lookupProperty = container.lookupProperty || function(parent, propertyName) {
        if (Object.prototype.hasOwnProperty.call(parent, propertyName)) {
          return parent[propertyName];
        }
        return undefined
    };

  return ((stack1 = lookupProperty(helpers,"each").call(depth0 != null ? depth0 : (container.nullContext || {}),(depth0 != null ? lookupProperty(depth0,"categories") : depth0),{"name":"each","hash":{},"fn":container.program(0, data, 1, blockParams, depths),"inverse":container.noop,"data":data,"blockParams":blockParams,"loc":{"start":{"line":1,"column":4},"end":{"line":149,"column":13}}})) != null ? stack1 : "")
    + "    <fieldset class=\"no-bootstrap\">\n        <legend class=\"no-bootstrap\">action</legend>\n        <form class=\"\">\n            <div class=\"form-group row\">\n                <div class=\"col-sm-2\">\n                    <button class=\"btn btn-success btn-block btn-custom-save\">save</button>\n                </div>\n            </div>\n        </form>\n    </fieldset>";
},"useData":true,"useDepths":true,"useBlockParams":true});
templates["logs.hbs"] = template({"0":function(container,depth0,helpers,partials,data) {
    var stack1, alias1=container.lambda, alias2=container.escapeExpression, lookupProperty = container.lookupProperty || function(parent, propertyName) {
        if (Object.prototype.hasOwnProperty.call(parent, propertyName)) {
          return parent[propertyName];
        }
        return undefined
    };

  return "        <tr>\n            <td class=\"text-nowrap\">"
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"created_at") : depth0), depth0))
    + "</td>\n            <td class=\"text-nowrap log-level-"
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"level") : depth0), depth0))
    + "\">"
    + alias2(alias1((depth0 != null ? lookupProperty(depth0,"level") : depth0), depth0))
    + "</td>\n            <td class=\"log-message\">"
    + ((stack1 = alias1((depth0 != null ? lookupProperty(depth0,"message_html") : depth0), depth0)) != null ? stack1 : "")
    + "</td>\n        </tr>\n";
},"compiler":[8,">= 4.3.0"],"main":function(container,depth0,helpers,partials,data) {
    var stack1, lookupProperty = container.lookupProperty || function(parent, propertyName) {
        if (Object.prototype.hasOwnProperty.call(parent, propertyName)) {
          return parent[propertyName];
        }
        return undefined
    };

  return "    <table class=\"table table-striped table-hover table-sm log-table\">\n        <thead>\n        <tr>\n            <th>created&nbsp;at</th>\n            <th>level</th>\n            <th>message</th>\n        </tr>\n        </thead>\n        <tbody>\n"
    + ((stack1 = lookupProperty(helpers,"each").call(depth0 != null ? depth0 : (container.nullContext || {}),(depth0 != null ? lookupProperty(depth0,"logs") : depth0),{"name":"each","hash":{},"fn":container.program(0, data, 0),"inverse":container.noop,"data":data,"loc":{"start":{"line":10,"column":8},"end":{"line":16,"column":17}}})) != null ? stack1 : "")
    + "        </tbody>\n    </table>\n";
},"useData":true});
