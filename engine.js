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

// Random mode is selected as this form id. It is not in PROGRESSION_TYPES, so the fixed-form
// list (and "Roll the dice", which picks from it) stays as it is.
export const RANDOM_FORM_ID = 'random';

// The chords Random mode can play in a major key, in staff order (a triad before its seventh
// chord). Degree labels carry the seventh suffix so that, say, V and V7 look different.
// The diminished vii is left out.
export const DIATONIC_CHORDS = [
  { semitones: 0, quality: '',     degree: 'I'      },
  { semitones: 0, quality: 'maj7', degree: 'Imaj7'  },
  { semitones: 2, quality: 'm',    degree: 'ii'     },
  { semitones: 2, quality: 'm7',   degree: 'iim7'   },
  { semitones: 4, quality: 'm',    degree: 'iii'    },
  { semitones: 4, quality: 'm7',   degree: 'iiim7'  },
  { semitones: 5, quality: '',     degree: 'IV'     },
  { semitones: 5, quality: 'maj7', degree: 'IVmaj7' },
  { semitones: 7, quality: '',     degree: 'V'      },
  { semitones: 7, quality: '7',    degree: 'V7'     },
  { semitones: 9, quality: 'm',    degree: 'vi'     },
  { semitones: 9, quality: 'm7',   degree: 'vim7'   },
];

// The chords Random mode can play for a key and a set of qualities, in the same shape as
// buildProgression(), so the chord event, the staff, the Show toggle and the piano work unchanged.
export function buildRandomPool(keyIndex, qualities) {
  const steps = DIATONIC_CHORDS.filter(s => qualities.includes(s.quality));
  return {
    name:      'Random',
    key:       NOTES[keyIndex],
    chords:    steps.map(s => NOTES[(keyIndex + s.semitones) % 12] + s.quality),
    degrees:   steps.map(s => s.degree),
    roots:     steps.map(s => (keyIndex + s.semitones) % 12),
    qualities: steps.map(s => s.quality),
    random:    true,
  };
}

// A chord name picked uniformly from the pool, other than `exclude` (the chord playing now),
// so the same chord never comes twice in a row. A one-chord pool always returns its chord.
export function pickRandomChord(pool, exclude, rand = Math.random) {
  const choices = pool.chords.length > 1 ? pool.chords.filter(c => c !== exclude) : pool.chords;
  return choices[Math.floor(rand() * choices.length)];
}

// The piano library, pinned to an exact version (tests/engine-dependencies.test.mjs checks it).
// This is the only place the version is written.
const SMPLR_URL = 'https://cdn.jsdelivr.net/npm/smplr@1.3.0/+esm';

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
      randomQualities: ['', 'm', '7'],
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
    // Random mode: the chord name drawn for the next change (null until someone asks), the chord
    // playing now (null when stopped), and how many chords this run has played.
    this.random = Math.random;
    this._randomNext = null;
    this._lastChord = null;
    this.playedCount = 0;
    this.piano = null;
    this.pianoReady = false;
    this.pianoLoading = false;
    // Loads the smplr module. Pinned: upgrade on purpose, re-checking the smplr API this class uses
    // (see AGENTS.md). Tests replace it with a fake module.
    this.loadSmplr = url => import(url);
    this._smplr = null;              // the smplr module, once imported
    this._smplrImportFailures = 0;   // gives each retry of a failed import a fresh address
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

  // The name of the chord playing now, or null when stopped or before the first change.
  get currentChord() {
    return this._lastChord;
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
        count: this.playedCount,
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

  // Switches one Random-mode chord quality on or off. The last one stays on; `state` is emitted
  // either way, so the view re-syncs a chip it toggled.
  toggleRandomQuality(q) {
    const qs = this.state.randomQualities;
    if (!qs.includes(q)) this.state.randomQualities = [...qs, q];
    else if (qs.length > 1) this.state.randomQualities = qs.filter(x => x !== q);
    // redraw the upcoming chord from the new pool; tapping the last quality changes nothing
    if (this.state.randomQualities !== qs) this._randomNext = null;
    this.emit('state', this.state);
  }

  // The progression of the current selection: the Random pool, or the fixed form in the key.
  selectedProgression() {
    const { progressionTypeId, keyIndex, randomQualities } = this.state;
    return progressionTypeId === RANDOM_FORM_ID
      ? buildRandomPool(keyIndex, randomQualities)
      : buildProgression(progressionTypeId, keyIndex);
  }

  selectProgression(typeId, keyIndex) {
    this.state.progressionTypeId = typeId;
    this.state.keyIndex = keyIndex;
    this._randomNext = null;   // redraw the upcoming chord from the new selection
    this.emit('state', this.state);
    if (this.state.isRunning) {
      this.currentProgression = this.selectedProgression();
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
      if (!this._smplr) {
        // A browser may remember a failed import() and fail every later one of the same URL
        // without fetching, so a retry asks for the same pinned version at a fresh address.
        const n = this._smplrImportFailures;
        try { this._smplr = await this.loadSmplr(n ? `${SMPLR_URL}?retry=${n}` : SMPLR_URL); }
        catch (err) { this._smplrImportFailures++; throw err; }
      }
      this.piano = this._smplr.SplendidGrandPiano(this.audioCtx);
      await this.piano.ready;
      this.pianoReady = true;
      this.pianoLoading = false;
      this.emit('pianoStatus', { ready: true, loading: false });
    } catch (err) {
      console.warn('Piano failed to load', err);
      // Drop a broken instrument so switching the piano on again retries, and switch it off so
      // the toggle shows off when the view shows the error.
      this.piano?.disconnect?.();
      this.piano = null;
      this.pianoLoading = false;
      this.state.pianoEnabled = false;
      this.emit('state', this.state);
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
  //
  // In Random mode the next chord can't be worked out twice, so it is drawn once, on the first
  // ask, into _randomNext and kept until _advanceChord() plays it or the selection changes.
  // The pool is always the current selection's, so a key or quality change reaches the next
  // chord change; excluding the playing chord by name keeps "no chord twice in a row" right
  // across such a change.
  _nextChordPosition() {
    if (this.state.progressionTypeId === RANDOM_FORM_ID) {
      const pool = this.selectedProgression();
      if (!this._randomNext || !pool.chords.includes(this._randomNext)) {
        this._randomNext = pickRandomChord(pool, this._lastChord, this.random);
      }
      return { progression: pool, index: pool.chords.indexOf(this._randomNext) };
    }
    const live = this.state.isRunning ? this.currentProgression : null;
    if (live && this.currentChordIndex >= 0) {
      return { progression: live, index: (this.currentChordIndex + 1) % live.chords.length };
    }
    return {
      progression: live ?? this.selectedProgression(),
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
    this._randomNext = null;   // Random mode: drawn chord played; the next ask draws a new one
    this._lastChord = progression.chords[index];
    this.playedCount++;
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
      count:   this.playedCount,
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
    // _randomNext is kept: in Random mode the run starts with the chord previewed before Play.
    this._lastChord = null;
    this.playedCount = 0;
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
    this._lastChord = null;
    this._randomNext = null;   // a fresh draw for the next run, previewed while stopped
    this.emit('state', this.state);
    this.emit('beat', { beat: -1, beatsPerMeasure: this.state.beatsPerMeasure });
    this.emit('chord', { chord: null, index: -1, progression: null, transition: false });
  }

  toggle() {
    if (this.state.isRunning) this.stop(); else this.start();
  }
}
