(function() {
    if (window.NativeAudio) {
        return false;
    }
    const mParentOrigin = '{PARENT_ORIGIN}';
    window._AudioPlayEnabled = true;
    window.NativeAudio = window.Audio;

    const _sendParentMessage = function (lMsg) {
        if (mParentOrigin.indexOf('PARENT_ORIGIN') !== -1) {
            return false;
        }
        if (typeof(lMsg) !== 'object') {
            return false;
        }
        lMsg.origin = document.location.origin;
        window.parent.postMessage('CUSTOM_ELECTRON_MESSAGE,' + JSON.stringify(lMsg), mParentOrigin);
    }


    const setAudioPlayStatus = function (lStatus) {
        if (window._AudioPlayEnabled !== lStatus) {
            window._AudioPlayEnabled = lStatus;
            if (lStatus) {
                _sendParentMessage({ 'action': 'audioframe.setAudioPlayStatus', 'status': 'unmute' });
            } else {
                _sendParentMessage({ 'action': 'audioframe.setAudioPlayStatus', 'status': 'mute' });
            }
            console.log("myAudioFrame.status", lStatus);
        }
    }

    const nativeMediaPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
        if (this instanceof HTMLAudioElement && !this.isConnected && !this.srcObject) {
            if (!window._AudioPlayEnabled) {
                this.muted = true;
                this._electronMuted = true;
            } else if (this._electronMuted) {
                this.muted = false;
                this._electronMuted = false;
            }
        }
        return nativeMediaPlay.apply(this, args);
    };

    window.Audio = function(...args) {
        console.debug("Audio object created", ...args);
        let na = new window.NativeAudio(...args);
        na.nativePlay = na.play;
        na.play = function() {
            if (!window._AudioPlayEnabled) {
                _sendParentMessage({ 'action': 'audioframe.play', 'status': 'muted' });
                console.debug("Audio.play", new Date().getTime(), "muted");
            } else {
                _sendParentMessage({ 'action': 'audioframe.play', 'status': 'unmuted' });
                console.debug("Audio.play", new Date().getTime(), "unmuted");
            }
            return na.nativePlay();
        };
        return na;
    }

    const _init = function () {
        window.addEventListener('message', function (e) {
            if (!e.data || typeof(e.data) !== 'string' || e.data.length < 25)
                return false;
            if (e.source !== window.parent || e.origin !== mParentOrigin)
                return false;

            let cem = false;
            if (e.data.indexOf('CUSTOM_ELECTRON_MESSAGE,{') === 0) {
                e.preventDefault();
                try {
                    cem = JSON.parse(e.data.substring(24));
                } catch (e) {
                    return false;
                }
            }

            if (typeof(cem) !== 'object')
                return false;

            if (!cem.hasOwnProperty('action'))
                return false;

            if (cem.action === 'mute') {
                setAudioPlayStatus(false);
            }
            else if (cem.action === 'unmute') {
                setAudioPlayStatus(true);
            }

            if (cem.action === 'origin.set' && cem.hasOwnProperty('url') && typeof(cem.url) === 'string') {
                console.log("origin.set", cem.url);
            }
        });

        console.log("preload.audioframe.js loaded in " + window.location.origin + ".");
        _sendParentMessage({ 'action': 'frame.loaded.audio' });
    }

    _init();
})();
