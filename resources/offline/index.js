(function () {
  const {ipcRenderer} = require('electron');

  let loadurl = {
    'interval': null,
    'left': 0,
    'url': null,
    'timeout': 0,
    'errors': 0
  };

  let autoretry = {
    interval: null,
    seconds: 30,
    left: 0,
    running: false
  };

  const loadurl_stop = function () {
    if (loadurl.interval) {
      clearInterval(loadurl.interval);
      loadurl.interval = null;
    }
  }

  const autoretry_stop = function () {
    if (autoretry.interval) {
      clearInterval(autoretry.interval);
      autoretry.interval = null;
    }
    autoretry.left = autoretry.seconds;
    document.getElementById('retry-btn').innerHTML = "Retry";

  }

  const autoretry_job = function () {
    const retry_btn = document.getElementById('retry-btn');
    if (autoretry.left > 0) {
      retry_btn.innerHTML = `autoretry in ${autoretry.left}s ...`;
    }
    autoretry.left--;
    if (autoretry.left <= 0) {
      autoretry_stop();
      retry_btn.click();
    }
  }

  const autoretry_start = function ()
  {
    autoretry_stop();
    autoretry.interval = window.setInterval(function () {
      autoretry_job();
    }, 1000);
  }

  const clearErrors = function () {
    const offlinePage = document.getElementById('offline-page');
    if (!offlinePage)
      return false;
    const oMessage = document.getElementById('section-loader').getElementsByClassName('message')[0];
    const oCountDown = document.getElementById('section-loader').getElementsByClassName('countdown')[0];
    const oError = document.getElementById('error-container');
    oCountDown.innerHTML = "";
    oMessage.innerHTML = "×× Chat loader ××";
    oError.innerText = '';
  }

  ipcRenderer.send('offline.loaded', document.location.href);

  ipcRenderer.on("load.error", function (event, last_error) {
    const retry_btn = document.getElementById('retry-btn');
    retry_btn.removeAttribute('disabled');

    loadurl.errors++;
    const oMessage = document.getElementById('section-loader').getElementsByClassName('message')[0];
    const oCountDown = document.getElementById('section-loader').getElementsByClassName('countdown')[0];
    oMessage.innerHTML = `Failed to load: ${last_error.url} <small>(${loadurl.errors}x)</small>`;
    oCountDown.innerHTML = '';
    const errmessage = `(${last_error.code}, '${last_error.message}', ${last_error.type})`;
    const oError = document.getElementById('error-container');
    oError.innerText = errmessage;
    loadurl_stop();
    autoretry_start();
  });


  ipcRenderer.on("load.url", function (event, url, loadTimeout) {
    const offlinePage = document.getElementById('offline-page');
    if (!offlinePage)
      return false;
    const retry_btn = document.getElementById('retry-btn')?.setAttribute('disabled', 'disabled');
    const oMessage = document.getElementById('section-loader').getElementsByClassName('message')[0];
    const oCountDown = document.getElementById('section-loader').getElementsByClassName('countdown')[0];
    loadurl.url = url;
    loadurl.timeout = loadTimeout;
    loadurl.left = parseInt(loadTimeout, 10);
    loadurl_stop();
    oMessage.innerHTML = `Loading ${url} ...`
    oCountDown.innerHTML = ` (${loadTimeout}s)`;

    loadurl.interval = window.setInterval(function () {
      if (loadurl.left <= 0) {
        loadurl_stop();
      }
      loadurl.left -= 1;
      oCountDown.innerHTML = ` (${loadurl.left}s)`;
    }, 1000);
  });


  ipcRenderer.on("chat.loaded", function (event, url, loadTimeout) {
    loadurl_stop();
  });

  ipcRenderer.send('offline.dom-ready', document.location.href);

  const bind_buttons = function () {
    const retry_btn = document.getElementById('retry-btn');
    retry_btn.addEventListener('click', function (e) {
      autoretry_stop();
      clearErrors();
      window.setTimeout(function () {
        ipcRenderer.send('offline.retry.clicked');
      }, 1000);
    });
  }

  bind_buttons();
})();
