import { tapAction } from '../../src/lesson/tunerTap';

test('mic listening: pause it for the tone, then listen again', () => {
  expect(tapAction({ micBusy: true, canListen: true })).toEqual({ pauseMic: true, resumeMic: true });
});
test('mic idle but allowed (e.g. after all strings were done): play, then start listening', () => {
  expect(tapAction({ micBusy: false, canListen: true })).toEqual({ pauseMic: false, resumeMic: true });
});
test('mic denied or unavailable: just play the tone', () => {
  expect(tapAction({ micBusy: false, canListen: false })).toEqual({ pauseMic: false, resumeMic: false });
});
