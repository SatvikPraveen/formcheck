import { describe, expect, it } from 'vitest';
import { staysOnOrigin } from '../../src/network-guard';

const page = 'https://satvikpraveen.github.io/formcheck/';

describe('network guard', () => {
  it('allows the app\'s own files and local data', () => {
    expect(staysOnOrigin('models/pose_landmarker_full.task', page)).toBe(true);
    expect(staysOnOrigin('/formcheck/mediapipe/wasm/vision_wasm_internal.wasm', page)).toBe(true);
    expect(staysOnOrigin('https://satvikpraveen.github.io/formcheck/assets/index.js', page)).toBe(true);
    expect(staysOnOrigin('blob:https://satvikpraveen.github.io/1b2c', page)).toBe(true);
    expect(staysOnOrigin('data:text/plain,hello', page)).toBe(true);
  });
  it('refuses the pose runtime\'s usage logger and its default download host', () => {
    expect(staysOnOrigin('https://odml.pa.googleapis.com/v1/log', page)).toBe(false);
    expect(staysOnOrigin('https://www.gstatic.com/mediapipe/tasks-vision/1.5.0/vision_wasm_internal.js', page)).toBe(false);
  });
  it('refuses other origins however they are written', () => {
    expect(staysOnOrigin('//example.com/x', page)).toBe(false);
    expect(staysOnOrigin('http://satvikpraveen.github.io/formcheck/', page)).toBe(false); // same host, not the same origin
    expect(staysOnOrigin('https://satvikpraveen.github.io.evil.example/x', page)).toBe(false);
    expect(staysOnOrigin('https://user@evil.example/x', page)).toBe(false);
    expect(staysOnOrigin('http://[bad', page)).toBe(false);
  });
});
