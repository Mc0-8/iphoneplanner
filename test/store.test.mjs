import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { store, saved, storage, events, fresh, addTask, planned, minutes, setNow } from './setup.mjs';
const { state } = store;

beforeEach(fresh);

const note = (fields) => ({ id: 'n1', date: '2027-01-10', text: 'Q: What?\nA: That', subjectId: null, topicName: 'Mitosis', createdAt: 1, ...fields });
const byName = (name) => state.topics.find((t) => t.name === name);

test('a dropped storage connection is reopened and the change is still saved', async () => {
  storage.failing = 1;
  const t = await addTask({ title: 'Essay' });
  assert.equal(saved.tasks.get(t.id)?.title, 'Essay');
  assert.deepEqual(events, []);
});

test('a save that keeps failing warns, and saveAll stores it afterwards', async () => {
  storage.failing = 100;
  const t = await addTask({ title: 'Essay' });
  assert.ok(events.includes('planner:unsaved'));
  assert.ok(state.tasks.includes(t), 'still on screen');
  await assert.rejects(store.saveAll());
  storage.failing = 0;
  await store.saveAll();
  assert.equal(saved.tasks.get(t.id)?.title, 'Essay');
});

test("renaming a topic's only note keeps review progress and card boxes", async () => {
  await store.saveNote(note());
  const t = state.topics[0];
  await store.rateTopic(t.id, 'easy');
  await store.rateCard(t.id, { q: 'What?', a: 'That' }, true);
  const { step, nextReview, boxes } = t;
  await store.saveNote({ ...state.notes[0], topicName: 'Mitosis 1' });
  assert.equal(state.topics.length, 1);
  assert.deepEqual([t.name, t.step, t.nextReview, t.boxes], ['Mitosis 1', step, nextReview, boxes]);
  assert.equal(saved.topics.get(t.id).name, 'Mitosis 1');
});

test('renaming a topic note by note carries progress over too', async () => {
  await store.saveNote(note());
  await store.saveNote(note({ id: 'n2', createdAt: 2 }));
  await store.rateTopic(state.topics[0].id, 'easy');
  const { step } = state.topics[0];
  await store.saveNote({ ...state.notes[0], topicName: 'Cells' });
  assert.equal(byName('Mitosis').step, step);
  assert.equal(byName('Cells').step, step);
  await store.saveNote({ ...state.notes[1], topicName: 'Cells' });
  assert.deepEqual(state.topics.map((t) => [t.name, t.step]), [['Cells', step]]);
});

test('undoing a deleted note brings back its topic with progress', async () => {
  await store.saveNote(note());
  await store.rateTopic(state.topics[0].id, 'easy');
  const before = structuredClone(state.topics);
  const removed = await store.deleteNote('n1');
  assert.equal(state.topics.length, 0);
  await store.restoreNote(removed);
  assert.deepEqual(state.topics, before);
  assert.equal(state.notes[0].topicId, before[0].id);
});

test('undoing a deleted task keeps the work already done', async () => {
  const t = await addTask({ duration: 180, deadline: '2027-01-20' });
  await store.setBlockStatus(planned()[0].id, 'done');
  const before = store.doneMinutes(t);
  await store.restoreTask(await store.deleteTask(t.id));
  assert.equal(store.doneMinutes(t), before);
  assert.equal(minutes(planned()), 180 - before);
  assert.equal(await store.deleteTask('nope'), null);
});

test('a 5-minute task is only done when its block is', async () => {
  const t = await addTask({ duration: 5, deadline: '2027-01-13' });
  const id = planned()[0].id;
  await store.checkIn({ [id]: 'missed' });
  assert.equal(t.completed, false);
  const next = planned()[0].id;
  await store.setBlockStatus(next, 'done');
  assert.equal(t.completed, true);
  await store.setBlockStatus(next, 'planned');
  assert.equal(t.completed, false);
});

test('a reopened task is planned again', async () => {
  const t = await addTask({ duration: 30, deadline: '2027-01-14' });
  await store.setBlockStatus(planned()[0].id, 'done');
  await store.setCompleted(t.id, false);
  assert.equal(minutes(planned()), 30);
});

test("a missed repeating task gets its full time next week", async () => {
  const t = await addTask({ duration: 120, deadline: '2027-01-11', dateMode: 'on', repeat: 'weekly' });
  await store.setBlockStatus(planned()[0].id, 'done');
  setNow('2027-01-12', '09:00');
  await store.commit();
  assert.equal(t.deadline, '2027-01-18');
  assert.equal(minutes(planned()), 120);
});

test('time estimates count a block timed in two goes once', async () => {
  for (const id of ['a', 'b', 'c']) for (let i = 0; i < 2; i++) await store.logTime({ id, kind: 'task', duration: 60 }, 30);
  assert.equal(store.estimateRatio(), 1);
});

test('a timer left running overnight is capped', async () => {
  await store.logTime({ id: 'a', kind: 'task', duration: 60 }, 600);
  assert.equal(state.timeLogs[0].minutes, 180);
});

test('a backup survives a round trip, and a damaged one is refused', async () => {
  const t = await addTask({ title: 'Essay', deadline: '2027-01-14' });
  const file = JSON.parse(JSON.stringify(store.exportData()));
  await store.deleteTask(t.id);
  await store.importData(file);
  assert.equal(state.tasks[0].title, 'Essay');
  await assert.rejects(store.importData({ ...file, data: { ...file.data, tasks: 'x' } }), store.BackupError);
  assert.equal(state.tasks[0].title, 'Essay');
});
