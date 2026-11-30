import { tapAction } from '../../src/lesson/tunerTap';

test('idle: select and play once', () => {
  expect(tapAction({ finished: false, earOn: false, micBusy: false })).toEqual({ select: true, play: true, micNote: false });
});
test('mic listening or opening: select only, silent, explain why', () => {
  expect(tapAction({ finished: false, earOn: false, micBusy: true })).toEqual({ select: true, play: false, micNote: true });
});
test('ear tone on: select only (the repeating tone already plays the new string)', () => {
  expect(tapAction({ finished: false, earOn: true, micBusy: false })).toEqual({ select: true, play: false, micNote: false });
});
test('all strings done: still plays the tapped string, target no longer moves', () => {
  expect(tapAction({ finished: true, earOn: false, micBusy: false })).toEqual({ select: false, play: true, micNote: false });
});
