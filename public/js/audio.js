// Handles YouTube background music + romantic Web Audio fallback melody

export class MusicController {
  constructor() {
    this.isPlaying = false;
    this.youtubeId = '';
    this.preset = 'romantic_pad';
    this.ytPlayer = null;
    this.ytReady = false;
    this.audioCtx = null;
    this.loopTimer = null;
    this.onChange = null;
  }

  init({ youtubeId, preset, onChange }) {
    this.youtubeId = youtubeId || '';
    this.preset = preset || 'romantic_pad';
    this.onChange = onChange;

    if (this.youtubeId) {
      this._loadYouTubeApi();
    }
  }

  _loadYouTubeApi() {
    if (window.YT && window.YT.Player) {
      this._createYtPlayer();
      return;
    }
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === 'function') prevReady();
      this._createYtPlayer();
    };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.onerror = () => {
      // Offline / blocked fallback will automatically use Web Audio synth
      this.ytReady = false;
    };
    document.head.appendChild(tag);
  }

  _createYtPlayer() {
    const holder = document.getElementById('yt-player-holder');
    if (!holder || !this.youtubeId) return;
    this.ytPlayer = new window.YT.Player('yt-player-holder', {
      height: '200',
      width: '200',
      videoId: this.youtubeId,
      playerVars: {
        autoplay: 0,
        controls: 0,
        loop: 1,
        playlist: this.youtubeId,
        playsinline: 1
      },
      events: {
        onReady: () => {
          this.ytReady = true;
          if (this.isPlaying) {
            this.ytPlayer.playVideo();
          }
        },
        onError: () => {
          this.ytReady = false;
          if (this.isPlaying) this._startSynth();
        }
      }
    });
  }

  start() {
    if (this.preset === 'none' && !this.youtubeId) {
      this.isPlaying = false;
      this.onChange?.(false);
      return;
    }
    this.isPlaying = true;
    this.onChange?.(true);

    if (this.youtubeId && this.ytReady && this.ytPlayer?.playVideo) {
      try {
        this.ytPlayer.unMute?.();
        this.ytPlayer.playVideo();
        return;
      } catch {
        // fall back to synth
      }
    }
    this._startSynth();
  }

  stop() {
    this.isPlaying = false;
    this.onChange?.(false);
    if (this.ytReady && this.ytPlayer?.pauseVideo) {
      try {
        this.ytPlayer.pauseVideo();
      } catch {}
    }
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  toggle() {
    if (this.isPlaying) this.stop();
    else this.start();
  }

  _startSynth() {
    if (this.loopTimer) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.audioCtx) this.audioCtx = new AudioCtx();
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }

    const birthdayNotes = [261.63, 261.63, 293.66, 261.63, 349.23, 329.63, 261.63, 261.63, 293.66, 261.63, 392.0, 349.23];
    const romanticNotes = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 220.0, 261.63, 329.63, 392.0, 329.63, 261.63, 174.61, 220.0, 261.63, 349.23];
    const notes = this.preset === 'happy_birthday' ? birthdayNotes : romanticNotes;
    let idx = 0;

    const playNote = () => {
      if (!this.isPlaying || !this.audioCtx) return;
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[idx % notes.length], now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.06, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.9);
      idx++;
    };

    playNote();
    this.loopTimer = setInterval(playNote, 580);
  }
}
