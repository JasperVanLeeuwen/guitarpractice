// Chord practice engine: music theory, timing scheduler, metronome and piano playback.
// The view layer subscribes via callbacks; the engine knows nothing about the DOM.

export const NOTES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

export const PROGRESSION_TYPES = [
  { id: 'ii-V-I',       name: 'ii–V–I',       steps: [
      { semitones: 2, quality: 'm7',   degree: 'ii' },
      { semitones: 7, quality: '7',    degree: 'V'  },
      { semitones: 0, quality: 'maj7', degree: 'I'  },
  ]},
  { id: 'ii-V-I-VI',    name: 'ii–V–I–VI',    steps: [
      { semitones: 2, quality: 'm7',   degree: 'ii' },
      { semitones: 7, quality: '7',    degree: 'V'  },
      { semitones: 0, quality: 'maj7', degree: 'I'  },
      { semitones: 9, quality: '7',    degree: 'VI' },
  ]},
  { id: 'I-IV-V',       name: 'I–IV–V',       steps: [
      { semitones: 0, quality: '', degree: 'I'  },
      { semitones: 5, quality: '', degree: 'IV' },
      { semitones: 7, quality: '', degree: 'V'  },
  ]},
  { id: 'I-IV-ii-V',    name: 'I–IV–ii–V',    steps: [
      { semitones: 0, quality: '',  degree: 'I'  },
      { semitones: 5, quality: '',  degree: 'IV' },
      { semitones: 2, quality: 'm', degree: 'ii' },
      { semitones: 7, quality: '',  degree: 'V'  },
  ]},
  { id: 'I-V-vi-IV',    name: 'I–V–vi–IV',    steps: [
      { semitones: 0, quality: '',  degree: 'I'  },
      { semitones: 7, quality: '',  degree: 'V'  },
      { semitones: 9, quality: 'm', degree: 'vi' },
      { semitones: 5, quality: '',  degree: 'IV' },
  ]},
  { id: 'I-vi-IV-V',    name: 'I–vi–IV–V',    steps: [
      { semitones: 0, quality: '',  degree: 'I'  },
      { semitones: 9, quality: 'm', degree: 'vi' },
      { semitones: 5, quality: '',  degree: 'IV' },
      { semitones: 7, quality: '',  degree: 'V'  },
  ]},
  { id: 'I-iii-IV-V',   name: 'I–iii–IV–V',   steps: [
      { semitones: 0, quality: '',  degree: 'I'   },
      { semitones: 4, quality: 'm', degree: 'iii' },
      { semitones: 5, quality: '',  degree: 'IV'  },
      { semitones: 7, quality: '',  degree: 'V'   },
  ]},
  { id: 'i-iv-V',       name: 'i–iv–V',       steps: [
      { semitones: 0, quality: 'm', degree: 'i'  },
      { semitones: 5, quality: 'm', degree: 'iv' },
      { semitones: 7, quality: '7', degree: 'V'  },
  ]},
  { id: 'i-VII-VI-V',   name: 'i–VII–VI–V',   steps: [
      { semitones:  0, quality: 'm', degree: 'i'   },
      { semitones: 10, quality: '',  degree: 'VII' },
      { semitones:  8, quality: '',  degree: 'VI'  },
      { semitones:  7, quality: '',  degree: 'V'   },
  ]},
  { id: 'i-VI-III-VII', name: 'i–VI–III–VII', steps: [
      { semitones:  0, quality: 'm', degree: 'i'   },
      { semitones:  8, quality: '',  degree: 'VI'  },
      { semitones:  3, quality: '',  degree: 'III' },
      { semitones: 10, quality: '',  degree: 'VII' },
  ]},
];

// Semitones above the root for each chord quality used in PROGRESSION_TYPES.
export const CHORD_INTERVALS = {
  '':     [0, 4, 7],
  'm':    [0, 3, 7],
  '7':    [0, 4, 7, 10],
  'maj7': [0, 4, 7, 11],
  'm7':   [0, 3, 7, 10],
};

export function buildProgression(typeId, keyIndex) {
  const type = PROGRESSION_TYPES.find(t => t.id === typeId);
  return {
    name:    type.name,
    key:     NOTES[keyIndex],
    chords:    type.steps.map(s => NOTES[(keyIndex + s.semitones) % 12] + s.quality),
    degrees:   type.steps.map(s => s.degree),
    roots:     type.steps.map(s => (keyIndex + s.semitones) % 12),   // pitch class, index into NOTES
    qualities: type.steps.map(s => s.quality),
  };
}

export class ChordEngine {
  constructor() {
    this.state = {
      bpm: 80,
      beatsPerMeasure: 4,
      measuresPerChord: 2,
      progressionTypeId: 'ii-V-I',
      keyIndex: 0,
      isRunning: false,
      metronomeEnabled: false,
      chordsHidden: false,
      pianoEnabled: false,
    };
    this.audioCtx = null;
    this.scheduler = null;
    // Changes on every start() and stop(). A beat queued by _scheduler() carries the id of the
    // run that queued it and is dropped if that run has ended, so Stop takes effect at once.
    this._runId = 0;
    // Gain nodes of metronome clicks handed to Web Audio and not yet finished; stop() cuts them off.
    this._clickGains = new Set();
    // Stop functions (returned by piano.start()) of the chord now sounding; released at the next change.
    this._heldNotes = [];
    this.nextBeatTime = 0;
    this.currentBeat = 0;
    this.measureCount = 0;   // bars played on the current chord, including the one in progress
    this.currentProgression = null;
    this.currentChordIndex = -1;
    this.piano = null;
    this.pianoReady = false;
    this.pianoLoading = false;
    this.listeners = { beat: [], chord: [], state: [], pianoStatus: [] };
  }

  on(event, fn) {
    this.listeners[event].push(fn);
    return () => {
      this.listeners[event] = this.listeners[event].filter(l => l !== fn);
    };
  }

  emit(event, payload) {
    (this.listeners[event] || []).forEach(fn => fn(payload));
  }

  setBpm(bpm) {
    this.state.bpm = Math.max(40, Math.min(200, parseInt(bpm) || 80));
    this.emit('state', this.state);
  }
  // While running, the bar in progress takes the new length: _scheduler() wraps the beat number
  // when it queues a beat, against the signature in force then.
  setBeatsPerMeasure(n) {
    this.state.beatsPerMeasure = n;
    this.emit('state', this.state);
  }
  // While running, the bars already played on the current chord count toward the new setting.
  setMeasuresPerChord(n) {
    this.state.measuresPerChord = n;
    this.emit('state', this.state);
  }
  setMetronomeEnabled(v) {
    this.state.metronomeEnabled = v;
    this.emit('state', this.state);
  }
  setChordsHidden(v) {
    this.state.chordsHidden = v;
    this.emit('state', this.state);
    if (this.currentProgression && this.currentChordIndex >= 0) {
      const c = this.currentProgression;
      this.emit('chord', {
        chord: v ? c.degrees[this.currentChordIndex] : c.chords[this.currentChordIndex],
        roman: v,
        index: this.currentChordIndex,
        progression: c,
        transition: false,
      });
    }
  }
  async setPianoEnabled(v) {
    this.state.pianoEnabled = v;
    this.emit('state', this.state);
    if (v) {
      this._ensureAudio();
      await this._initPiano();
    }
  }

  selectProgression(typeId, keyIndex) {
    this.state.progressionTypeId = typeId;
    this.state.keyIndex = keyIndex;
    this.emit('state', this.state);
    if (this.state.isRunning) {
      this.currentProgression = buildProgression(typeId, keyIndex);
      this.currentChordIndex = -1;
      this.measureCount = 0;
      this.emit('chord', {
        chord: null, index: -1, progression: this.currentProgression, transition: false,
      });
    }
  }

  selectRandom() {
    const t = PROGRESSION_TYPES[Math.floor(Math.random() * PROGRESSION_TYPES.length)].id;
    const k = Math.floor(Math.random() * 12);
    this.selectProgression(t, k);
  }

  _ensureAudio() {
    // Looked up here, not at import, so the module also loads where there is no Web Audio (Node tests).
    if (!this.audioCtx) {
      const Ctor = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      this.audioCtx = new Ctor();
    }
    if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
  }

  async _initPiano() {
    if (this.piano || this.pianoLoading) return;
    this.pianoLoading = true;
    this.emit('pianoStatus', { ready: false, loading: true });
    try {
      const mod = await import('https://cdn.jsdelivr.net/npm/smplr/+esm');
      this.piano = new mod.SplendidGrandPiano(this.audioCtx);
      await this.piano.load;
      this.pianoReady = true;
      this.pianoLoading = false;
      this.emit('pianoStatus', { ready: true, loading: false });
    } catch (err) {
      console.warn('Piano failed to load', err);
      this.pianoLoading = false;
      this.emit('pianoStatus', { ready: false, loading: false, error: true });
    }
  }

  // root: pitch class (0 = C); quality: a key of CHORD_INTERVALS. Voiced upward from C3 (MIDI 48).
  // No fixed duration: the chord is held until _releaseChord() at the next change (or Stop), so a
  // mid-chord change of tempo, Time or Bars / chord can't cut it short or let it overlap the next.
  _playChord(root, quality) {
    if (!this.pianoReady || !this.state.pianoEnabled) return;
    const ivs = CHORD_INTERVALS[quality];
    const base = 48 + root;
    this._heldNotes = ivs.map(s => this.piano.start({ note: base + s, velocity: 80 }));
  }

  _releaseChord() {
    this._heldNotes.forEach(release => release?.());
    this._heldNotes = [];
  }

  _scheduleClick(time, isDownbeat) {
    const ctx = this.audioCtx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    this._clickGains.add(gain);
    osc.onended = () => this._clickGains.delete(gain);
    osc.frequency.value = isDownbeat ? 1000 : 750;
    gain.gain.setValueAtTime(isDownbeat ? 0.4 : 0.25, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);
    osc.start(time); osc.stop(time + 0.04);
  }

  // beatsPerMeasure is the time signature the beat was queued under, which a Time change made
  // while it waited in the queue doesn't alter.
  _onBeatVisual(beat, runId, beatsPerMeasure) {
    if (runId !== this._runId) return;
    this.emit('beat', { beat, beatsPerMeasure });
    if (beat === 0) {
      // No chord yet (just started, or a new form/key selected) or the chord has had its bars.
      if (this.currentChordIndex < 0 || this.measureCount >= this.state.measuresPerChord) {
        this._transitionToNextChord();
        this.measureCount = 0;
      }
      this.measureCount++;
    }
  }

  // Where the next chord change will go: the one place that decides it, for both
  // peekUpcoming() and _advanceChord(). While running with a chord playing, the next chord of
  // the live progression; otherwise (stopped, just started, or a new form/key selected while
  // running) the first chord of the selection. When stopped, stop() has already cleared
  // currentProgression and the run id keeps late beats from rebuilding it; the isRunning
  // check is only a safety net.
  _nextChordPosition() {
    const live = this.state.isRunning ? this.currentProgression : null;
    if (live && this.currentChordIndex >= 0) {
      return { progression: live, index: (this.currentChordIndex + 1) % live.chords.length };
    }
    return {
      progression: live ?? buildProgression(this.state.progressionTypeId, this.state.keyIndex),
      index: 0,
    };
  }

  // The chord the next chord change will play.
  peekUpcoming() {
    const { progression: p, index } = this._nextChordPosition();
    const chord  = p.chords[index];
    const degree = p.degrees[index];
    return { label: this.state.chordsHidden ? degree : chord, chord, degree, index };
  }

  _advanceChord() {
    const { progression, index } = this._nextChordPosition();
    this.currentProgression = progression;
    this.currentChordIndex = index;
  }

  _transitionToNextChord() {
    this._advanceChord();
    const p = this.currentProgression;
    const i = this.currentChordIndex;
    this._releaseChord();
    this._playChord(p.roots[i], p.qualities[i]);
    this.emit('chord', {
      chord:   this.state.chordsHidden ? p.degrees[i] : p.chords[i],
      roman:   this.state.chordsHidden,
      index:   i,
      progression: p,
      transition: true,
    });
  }

  _scheduler() {
    const lookAhead = 0.1;
    const runId = this._runId;
    while (this.nextBeatTime < this.audioCtx.currentTime + lookAhead) {
      const delay = Math.max(0, (this.nextBeatTime - this.audioCtx.currentTime) * 1000);
      // Wrap against the time signature in force now, so a switch to fewer beats ends the bar
      // in progress at once (it is never given a beat number the new signature doesn't have).
      if (this.currentBeat >= this.state.beatsPerMeasure) this.currentBeat = 0;
      const beat = this.currentBeat;
      const beatsPerMeasure = this.state.beatsPerMeasure;
      setTimeout(() => this._onBeatVisual(beat, runId, beatsPerMeasure), delay);
      if (this.state.metronomeEnabled) this._scheduleClick(this.nextBeatTime, beat === 0);
      this.nextBeatTime += 60 / this.state.bpm;
      this.currentBeat++;
    }
  }

  start() {
    this._ensureAudio();
    if (this.state.pianoEnabled) this._initPiano();
    this._runId++;
    this.currentBeat = 0;
    this.currentProgression = null;
    this.currentChordIndex = -1;
    this.measureCount = 0;
    this.nextBeatTime = this.audioCtx.currentTime + 0.05;
    this.scheduler = setInterval(() => this._scheduler(), 25);
    this.state.isRunning = true;
    this.emit('state', this.state);
  }

  stop() {
    clearInterval(this.scheduler);
    this.scheduler = null;
    this._runId++;
    // Silence what Web Audio already holds: clicks scheduled ahead and the sounding piano chord.
    this._clickGains.forEach(g => g.disconnect());
    this._clickGains.clear();
    this.piano?.stop();
    this._heldNotes = [];
    this.state.isRunning = false;
    this.currentProgression = null;
    this.currentChordIndex = -1;
    this.emit('state', this.state);
    this.emit('beat', { beat: -1, beatsPerMeasure: this.state.beatsPerMeasure });
    this.emit('chord', { chord: null, index: -1, progression: null, transition: false });
  }

  toggle() {
    if (this.state.isRunning) this.stop(); else this.start();
  }
}
