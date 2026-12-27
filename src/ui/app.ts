import { Session, activeChecks, evaluateStill, type RepRecord } from '../engine/session';
import type { Check, Exercise } from '../engine/types';
import { EXERCISES, findExercises } from '../exercises';
import { Detector } from '../pose/detector';
import { PoseFilter } from '../pose/filter';
import type { View } from '../pose/features';
import { h } from './dom';
import { drawSkeleton } from './overlay';
import { Voice } from './voice';

const GOOD = '#b6f24a';
const WARN = '#ffb020';
const BAD = '#ff5a4f';

const METRIC_LABEL: Record<string, (v: number) => string> = {
  knee: (v) => `Knee angle ${v.toFixed(0)}°`,
  thigh: (v) => (v >= 0 ? `Thigh ${v.toFixed(0)}° above parallel` : `Thigh ${(-v).toFixed(0)}° below parallel`),
  torsoLean: (v) => `Torso ${v.toFixed(0)}° from upright`,
  hipSag: (v) => `Hips ${(Math.abs(v) * 100).toFixed(0)}% of body length ${v >= 0 ? 'below' : 'above'} the shoulder-ankle line`,
  elbow: (v) => `Elbow angle ${v.toFixed(0)}°`,
  shoulder: (v) => `Arm raised ${v.toFixed(0)}° from the torso`,
  kneeOverAnkle: (v) => `Knees ${(v * 100).toFixed(0)}% as wide as the feet`,
};

export class App {
  private readonly voice = new Voice();
  private detector: Promise<Detector> | null = null;
  private stopCurrent: (() => void) | null = null;

  constructor(private readonly root: HTMLElement) {}

  start(): void {
    this.home();
  }

  private show(...nodes: Node[]): void {
    this.stopCurrent?.();
    this.stopCurrent = null;
    this.root.replaceChildren(...nodes);
    window.scrollTo(0, 0);
  }

  /** The model is loaded on first use and kept. */
  private getDetector(): Promise<Detector> {
    this.detector ??= Detector.create();
    this.detector.catch(() => (this.detector = null));
    return this.detector;
  }

  // ---------- Home: name the exercise ----------

  private home(): void {
    const list = h('div', { class: 'cards' });
    const render = (q: string): void => {
      const found = findExercises(q);
      list.replaceChildren(
        ...(found.length
          ? found.map((e) =>
              h('button', { class: 'card', onclick: () => this.exercise(e) },
                h('span', { class: 'card-name' }, e.name),
                h('span', { class: 'card-sub' }, e.kind === 'hold' ? 'Timed hold' : 'Counts reps'),
              ))
          : [h('p', { class: 'muted' }, `No rules for "${q}" yet. Available: ${EXERCISES.map((e) => e.name).join(', ')}.`)]),
      );
    };
    const input = h('input', {
      class: 'search', type: 'search', placeholder: 'Name the exercise, e.g. squat', 'aria-label': 'Exercise name', autocomplete: 'off',
      oninput: () => render(input.value),
    });
    render('');
    this.show(
      h('header', { class: 'top' }, h('h1', {}, 'FormCheck'), h('p', { class: 'muted' }, 'Name the exercise, then use the camera, a video or a picture. Everything is analysed on this device; nothing is uploaded.')),
      input,
      list,
      h('footer', { class: 'foot muted' },
        'Apache-2.0 · ',
        h('a', { href: `${import.meta.env.BASE_URL}licenses/NOTICE.txt` }, 'Notice'), ' · ',
        h('a', { href: `${import.meta.env.BASE_URL}licenses/THIRD_PARTY_NOTICES.md` }, 'Third-party licences'), ' · ',
        h('a', { href: 'https://github.com/SatvikPraveen/formcheck', rel: 'noopener noreferrer' }, 'Source')),
    );
  }

  // ---------- Exercise: how to do it, and choose the input ----------

  private exercise(ex: Exercise): void {
    const status = h('p', { class: 'status', role: 'status' });
    const pickFile = (accept: string, then: (f: File) => void): HTMLInputElement =>
      h('input', { type: 'file', accept, class: 'hidden', onchange: (e) => {
        const f = (e.target as HTMLInputElement).files?.[0];
        if (f) then(f);
      } });
    const videoInput = pickFile('video/*', (f) => void this.run(ex, { kind: 'file', file: f }, status));
    const imageInput = pickFile('image/*', (f) => void this.picture(ex, f, status));
    const voiceToggle = h('input', { type: 'checkbox', checked: this.voice.enabled, onchange: () => (this.voice.enabled = voiceToggle.checked) });

    this.show(
      h('header', { class: 'top' },
        h('button', { class: 'link', onclick: () => this.home() }, '‹ Exercises'),
        h('h1', {}, ex.name)),
      h('section', { class: 'panel' }, h('h2', {}, 'How to do it'), h('ol', {}, ex.howTo.map((s) => h('li', {}, s)))),
      h('section', { class: 'panel' }, h('h2', {}, 'Breathing'), h('p', {}, ex.breathing),
        h('p', { class: 'muted' }, 'The app cannot see or hear your breathing. It prompts the pattern in time with your movement.')),
      h('section', { class: 'panel' }, h('h2', {}, 'Camera'), h('p', {}, ex.camera)),
      h('section', { class: 'actions' },
        h('button', { class: 'primary', onclick: () => { this.voice.unlock(); void this.run(ex, { kind: 'camera' }, status); } }, 'Use camera'),
        h('button', { class: 'secondary', onclick: () => { this.voice.unlock(); videoInput.click(); } }, 'Upload a video'),
        h('button', { class: 'secondary', onclick: () => imageInput.click() }, 'Upload a picture'),
        h('p', { class: 'muted' }, `For a picture, show: ${ex.picture.charAt(0).toLowerCase()}${ex.picture.slice(1)}`),
        this.voice.supported && h('label', { class: 'toggle' }, voiceToggle, ' Spoken cues'),
        videoInput, imageInput, status),
      h('details', { class: 'panel' },
        h('summary', {}, `What it checks (${ex.checks.length}) and what it cannot see`),
        h('ul', { class: 'rules' }, ex.checks.map((c) => h('li', {},
          h('strong', {}, c.cue), h('span', { class: 'why' }, c.why),
          h('span', { class: 'tag' }, basisLabel(ex, c) + (c.views ? ` · ${c.views.join(' or ')} view only` : ''))))),
        h('h2', {}, 'Cannot see'),
        h('ul', {}, ex.cannotSee.map((t) => h('li', {}, t))),
        ex.sources.length > 0 && h('h2', {}, 'Sources'),
        ex.sources.length > 0 && h('ul', {}, ex.sources.map((src) => h('li', {},
          h('a', { href: src.url, target: '_blank', rel: 'noopener noreferrer' }, src.citation),
          ex.sourceNotes?.[src.id] ? h('span', { class: 'why' }, ex.sourceNotes[src.id]) : null)))),
    );
  }

  // ---------- Live camera or uploaded video ----------

  private async run(ex: Exercise, source: { kind: 'camera' } | { kind: 'file'; file: File }, status: HTMLElement): Promise<void> {
    status.textContent = 'Loading the pose model…';
    let detector: Detector;
    try {
      detector = await this.getDetector();
    } catch (e) {
      status.textContent = `The pose model could not be loaded: ${e instanceof Error ? e.message : String(e)}`;
      return;
    }

    const video = h('video', { playsinline: true, muted: true, class: 'media' });
    video.muted = true;
    let stream: MediaStream | null = null;
    let url: string | null = null;
    let facing: 'user' | 'environment' = 'environment';
    const openCamera = async (): Promise<void> => {
      stream?.getTracks().forEach((t) => t.stop());
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } } });
      video.srcObject = stream;
      const actual = stream.getVideoTracks()[0]?.getSettings().facingMode;
      stage.classList.toggle('mirror', (actual ?? facing) === 'user');
      await video.play();
    };

    const canvas = h('canvas', { class: 'overlay' });
    const stage = h('div', { class: 'stage' }, video, canvas);
    const count = h('div', { class: 'count' }, '0');
    const countLabel = h('div', { class: 'count-label' }, ex.kind === 'hold' ? 'seconds held' : 'reps');
    const breath = h('div', { class: 'breath' }, '');
    const cue = h('div', { class: 'cue', role: 'status' }, 'Get into position.');
    const watching = h('p', { class: 'muted watching' });
    const session = new Session(ex);
    const filter = new PoseFilter();
    let alive = true;
    let shownView: View | null = null;
    let wake: WakeLockSentinel | null = null;
    let breathSpoken = 0;

    const finish = (): void => {
      if (!alive) return;
      this.summary(ex, session);
    };
    this.stopCurrent = (): void => {
      alive = false;
      stream?.getTracks().forEach((t) => t.stop());
      video.pause();
      if (url) URL.revokeObjectURL(url);
      void wake?.release();
      this.voice.stop();
    };

    try {
      if (source.kind === 'camera') {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser gives no camera access here. Camera needs HTTPS or localhost.');
        await openCamera();
      } else {
        url = URL.createObjectURL(source.file);
        video.src = url;
        video.addEventListener('ended', finish);
        await video.play();
      }
    } catch (e) {
      // Assigned inside openCamera, which the compiler cannot follow.
      (stream as MediaStream | null)?.getTracks().forEach((t) => t.stop());
      if (url) URL.revokeObjectURL(url);
      status.textContent = `Could not open the ${source.kind === 'camera' ? 'camera' : 'video'}: ${e instanceof Error ? e.message : String(e)}`;
      return;
    }
    const keep = this.stopCurrent;
    this.stopCurrent = null; // show() must not tear down the stream we just opened
    this.show(
      h('header', { class: 'top slim' },
        h('button', { class: 'link', onclick: () => this.exercise(ex) }, '‹ Back'),
        h('h1', {}, ex.name),
        source.kind === 'camera' && h('button', { class: 'link', onclick: () => { facing = facing === 'user' ? 'environment' : 'user'; void openCamera().catch(() => undefined); } }, 'Flip camera')),
      stage,
      h('section', { class: 'hud' }, h('div', { class: 'count-box' }, count, countLabel), h('div', { class: 'hud-right' }, breath, cue)),
      watching,
      h('section', { class: 'actions' }, h('button', { class: 'primary', onclick: finish }, 'Finish set')),
    );
    this.stopCurrent = keep;
    try {
      wake = (await navigator.wakeLock?.request('screen')) ?? null;
    } catch { /* the screen may dim; analysis is unaffected */ }

    const setCue = (text: string, colour: string): void => {
      cue.textContent = text;
      cue.style.borderColor = colour;
    };

    const frame = async (): Promise<void> => {
      if (!alive) return;
      if (video.readyState >= 2 && video.videoWidth > 0 && !video.paused) {
        const det = await detector.video(video);
        if (!alive) return;
        const w = video.videoWidth, hgt = video.videoHeight;
        stage.style.aspectRatio = `${w} / ${hgt}`;
        const t = source.kind === 'camera' ? performance.now() : video.currentTime * 1000;
        if (!det) {
          drawSkeleton(canvas, null, w, hgt, GOOD);
          setCue('I cannot see anyone. Step into the frame.', WARN);
        } else {
          const events = session.update(filter.apply(det.world, t), t);
          drawSkeleton(canvas, det.image, w, hgt, session.blocked ? WARN : session.current.length ? BAD : GOOD);
          for (const e of events) {
            if (e.type === 'blocked') this.voice.say(e.message, { urgent: true, cooldownMs: 8000 });
            else if (e.type === 'fault') this.voice.say(e.check.cue, { urgent: true, cooldownMs: 5000 });
            else if (e.type === 'rep') this.voice.say(e.faults[0]?.cue ?? String(e.n), { urgent: true });
            else if (e.type === 'phase' && e.breath && breathSpoken < 4) {
              breathSpoken++;
              this.voice.say(e.breath === 'inhale' ? 'Breathe in' : 'Breathe out');
            }
          }
          if (session.blocked) setCue(session.blocked, WARN);
          else if (session.current.length) setCue(session.current.map((c) => c.cue).join(' '), BAD);
          else setCue(ex.kind === 'hold' ? 'Good line. Hold it.' : session.reps.length ? 'Good rep.' : 'Ready. Start when you are.', GOOD);
          const b = session.breathFor(session.phase);
          breath.textContent = b === 'inhale' ? 'Breathe in' : b === 'exhale' ? 'Breathe out' : ex.kind === 'hold' ? 'Keep breathing' : '';
          breath.dataset['breath'] = b ?? '';
          count.textContent = ex.kind === 'hold' ? String(Math.floor(session.holdMs / 1000)) : String(session.reps.length);
          if (!session.blocked && session.view !== shownView && session.view !== 'oblique') {
            shownView = session.view;
            const all = ex.checks.length + (ex.kind === 'reps' ? 1 : 0);
            const on = activeChecks(ex, shownView, false);
            watching.textContent = `From the ${shownView === 'side' ? 'side' : 'front'} I am checking: ${on.map((c) => c.id).join(', ')}.` +
              (on.length < all ? ` Not visible from here: ${ex.checks.filter((c) => !on.includes(c)).map((c) => c.id).join(', ')}.` : '');
          }
        }
      }
      if (!alive) return;
      if ('requestVideoFrameCallback' in video && source.kind === 'file') video.requestVideoFrameCallback(() => void frame());
      else requestAnimationFrame(() => void frame());
    };
    void frame();
  }

  // ---------- A single picture ----------

  private async picture(ex: Exercise, file: File, status: HTMLElement): Promise<void> {
    status.textContent = 'Loading the pose model…';
    const url = URL.createObjectURL(file);
    const img = h('img', { class: 'media', alt: `Your ${ex.name.toLowerCase()} picture` });
    img.src = url;
    try {
      await img.decode();
      const det = await (await this.getDetector()).image(img);
      const canvas = h('canvas', { class: 'overlay' });
      const stage = h('div', { class: 'stage' }, img, canvas);
      stage.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
      const result = det ? evaluateStill(ex, det.world) : null;
      drawSkeleton(canvas, det?.image ?? null, img.naturalWidth, img.naturalHeight, !result?.ok ? WARN : result.faults.length ? BAD : GOOD);
      const body: Node[] = [];
      if (!det || !result) body.push(h('p', { class: 'cue warn' }, 'I could not find a person in this picture.'));
      else if (!result.ok) body.push(h('p', { class: 'cue warn' }, result.message));
      else {
        body.push(result.faults.length
          ? h('section', { class: 'panel' }, h('h2', {}, 'Fix'), h('ul', { class: 'faults' }, result.faults.map((c) => faultItem(c))))
          : h('p', { class: 'cue good' }, 'Nothing wrong that a picture can show.'));
        if (result.passed.length) body.push(h('section', { class: 'panel' }, h('h2', {}, 'Looks right'), h('ul', {}, result.passed.map((c) => h('li', {}, c.id)))));
        body.push(h('section', { class: 'panel' }, h('h2', {}, 'Measured'),
          h('ul', {}, Object.entries(result.metrics).filter(([, v]) => Number.isFinite(v)).map(([k, v]) => h('li', {}, METRIC_LABEL[k]?.(v) ?? `${k}: ${v.toFixed(2)}`))),
          h('p', { class: 'muted' }, `Seen from the ${result.view}. A picture shows one moment: it should be ${ex.picture.charAt(0).toLowerCase()}${ex.picture.slice(1)} Tempo and anything that needs movement is not judged.`)));
      }
      this.show(
        h('header', { class: 'top slim' }, h('button', { class: 'link', onclick: () => this.exercise(ex) }, '‹ Back'), h('h1', {}, ex.name)),
        stage, ...body);
      this.stopCurrent = (): void => URL.revokeObjectURL(url);
    } catch (e) {
      URL.revokeObjectURL(url);
      status.textContent = `Could not read that picture: ${e instanceof Error ? e.message : String(e)}`;
    }
  }

  // ---------- Set summary ----------

  private summary(ex: Exercise, session: Session): void {
    const body: Node[] = [];
    if (ex.kind === 'hold') {
      body.push(h('p', { class: 'big' }, `${Math.floor(session.holdMs / 1000)} s held with a good line`));
    } else if (session.reps.length === 0) {
      body.push(h('p', { class: 'cue warn' }, session.blocked || 'No complete reps were seen.'));
    } else {
      const clean = session.reps.filter((r) => r.faults.length === 0).length;
      body.push(h('p', { class: 'big' }, `${session.reps.length} reps, ${clean} clean`));
      const tally = new Map<Check, number[]>();
      for (const r of session.reps) for (const c of r.faults) tally.set(c, [...(tally.get(c) ?? []), r.n]);
      if (tally.size) {
        body.push(h('section', { class: 'panel' }, h('h2', {}, 'Fix next set'),
          h('ul', { class: 'faults' }, [...tally].sort((a, b) => b[1].length - a[1].length).map(([c, reps]) => faultItem(c, `Reps ${reps.join(', ')}`)))));
      }
      body.push(h('section', { class: 'panel' }, h('h2', {}, 'Rep by rep'), h('ol', { class: 'reps' }, session.reps.map(repItem))));
    }
    this.show(
      h('header', { class: 'top' }, h('h1', {}, `${ex.name}: set summary`)),
      ...body,
      h('section', { class: 'actions' },
        h('button', { class: 'primary', onclick: () => this.exercise(ex) }, 'Another set'),
        h('button', { class: 'secondary', onclick: () => this.home() }, 'Change exercise')),
    );
  }
}

/** Says where a rule comes from: the short name of its source, or that it is a heuristic. */
function basisLabel(ex: Exercise, c: Check): string {
  const src = ex.sources.find((x) => x.id === c.source);
  return src ? `Source: ${src.citation.split('.')[0]}` : 'Coaching heuristic, no source read';
}

function faultItem(c: Check, extra?: string): HTMLElement {
  return h('li', {}, h('strong', {}, c.cue), h('span', { class: 'why' }, c.why), extra ? h('span', { class: 'muted' }, extra) : null);
}

function repItem(r: RepRecord): HTMLElement {
  const secs = (ms: number): string => (ms / 1000).toFixed(1);
  return h('li', { class: r.faults.length ? 'bad' : 'ok' },
    r.faults.length ? r.faults.map((c) => c.id).join(', ') : 'clean',
    h('span', { class: 'muted' }, ` · ${secs(r.stats.outMs)} s out, ${secs(r.stats.backMs)} s back`));
}
