import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { store, fresh, addTask, planned, minutes } from './setup.mjs';
import { plan, weekTarget } from '../js/scheduler.js';
const { state } = store;

beforeEach(fresh);
const training = (start, end) => store.saveCommitment({ id: 'c', name: 'Training', weekdays: [0, 1, 2, 3, 4, 5, 6], date: null, start, end });

test('a task longer than every gap is split instead of reported as not fitting', async () => {
  await training('17:00', '19:30');
  await addTask({ duration: 90, deadline: '2027-01-14' });
  assert.equal(minutes(planned()), 90);
  assert.deepEqual(state.plan.atRisk, []);
  const spots = () => planned().map((b) => `${b.id} ${b.date} ${b.start}`).sort();
  const before = spots();
  await store.commit();
  assert.deepEqual(spots(), before, 'the parts stay put when nothing changed');
});

test('a task that fits stays whole', async () => {
  await addTask({ duration: 90, deadline: '2027-01-14' });
  assert.deepEqual(planned().map((b) => b.duration), [90]);
});

test('a task with no room at all is still reported, with its full time', async () => {
  await training('16:00', '20:55');
  const t = await addTask({ duration: 90, deadline: '2027-01-14' });
  assert.equal(store.shortfall(t.id).minutes, 90);
});

test('blocks keep a break, the free hours and the daily limit', async () => {
  for (let i = 0; i < 12; i++) await addTask({ duration: 60, deadline: '2027-01-15' });
  const days = Map.groupBy(planned(), (b) => b.date);
  for (const blocks of days.values()) {
    assert.ok(minutes(blocks) <= state.settings.dailyCap);
    blocks.sort((a, b) => a.start - b.start).forEach((b, i) => {
      assert.ok(b.start >= 960 && b.start + b.duration <= 1260);
      if (i) assert.ok(b.start >= blocks[i - 1].start + blocks[i - 1].duration + 10);
    });
  }
});

test('the plan follows the date it is given', () => {
  assert.equal(plan(state, new Date(2028, 0, 3, 12)).weeks[0].monday, '2028-01-03');
});

test('study time goes up 50% in the 2 weeks before an exam', () => {
  const tasks = [{ type: 'exam', subjectId: 's', deadline: '2027-02-01' }];
  const s = { id: 's', hoursPerWeek: 2 };
  assert.deepEqual(weekTarget(tasks, s, '2027-01-04'), { minutes: 120, boosted: false });
  assert.deepEqual(weekTarget(tasks, s, '2027-01-18'), { minutes: 180, boosted: true });
});
