(function() {
    if (window.NativeAudio) {
        return false;
    }
    const channel = createFrameChannel(FRAME_PARENT_ORIGIN);
    window._AudioPlayEnabled = true;
    window.NativeAudio = window.Audio;



    const setAudioPlayStatus = function (lStatus) {
        if (window._AudioPlayEnabled !== lStatus) {
            window._AudioPlayEnabled = lStatus;
            if (lStatus) {
                channel.send({ 'action': 'audioframe.setAudioPlayStatus', 'status': 'unmute' });
            } else {
                channel.send({ 'action': 'audioframe.setAudioPlayStatus', 'status': 'mute' });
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
                channel.send({ 'action': 'audioframe.play', 'status': 'muted' });
                console.debug("Audio.play", new Date().getTime(), "muted");
            } else {
                channel.send({ 'action': 'audioframe.play', 'status': 'unmuted' });
                console.debug("Audio.play", new Date().getTime(), "unmuted");
            }
            return na.nativePlay();
        };
        return na;
    }

    const _init = function () {
        channel.listen(function (cem) {
            if (cem.action === 'mute') {
                setAudioPlayStatus(false);
            } else if (cem.action === 'unmute') {
                setAudioPlayStatus(true);
            }
        });

        console.log("preload.audioframe.js loaded in " + window.location.origin + ".");
        channel.send({ 'action': 'frame.loaded.audio' });
    }

    _init();
})();
