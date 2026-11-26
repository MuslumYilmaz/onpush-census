import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { inventory } from '../scripts/lib/inventory.mjs';
import { classifyRepo, mutationAffectsBinding } from '../scripts/lib/classify.mjs';

const root = path.resolve('test/fixtures/mini-app');

test('mini app verdicts', async () => {
  const inv = await inventory(root, { rootMajor: 22 });
  const results = await classifyRepo(root, inv);
  const by = Object.fromEntries(results.map((r) => [r.class, r]));
  assert.equal(by.OnPushComponent.verdict, 'onpush');
  assert.equal(by.ReadyComponent.verdict, 'ready', JSON.stringify(by.ReadyComponent.reasons));
  assert.equal(by.AsyncComponent.verdict, 'blocked');
  assert.equal(by.AsyncComponent.reasons[0].rule, 'R1-async-write');
  assert.match(by.AsyncComponent.reasons[0].detail, /items written in subscribe/);
  assert.equal(by.NeutralizedComponent.verdict, 'ready', JSON.stringify(by.NeutralizedComponent.reasons));
  assert.equal(by.ChildComponent.verdict, 'blocked');
  assert.equal(by.ChildComponent.reasons[0].rule, 'R2-input-mutated-by-parent');
  assert.equal(by.ParentComponent.own_verdict, 'ready');
  assert.equal(by.ParentComponent.verdict, 'blocked');
  assert.deepEqual(by.ParentComponent.child_reasons.map((r) => r.rule), ['R3-child-blocked']);
  assert.equal(by.HostComponent.verdict, 'blocked');
  assert.deepEqual(by.HostComponent.children.resolved.sort(), ['AsyncComponent', 'ReadyComponent']);
  assert.equal(by.ManualComponent.verdict, 'probable'); // detach(): the component drives its own checks; review, not blocked
  assert.equal(by.ManualComponent.reasons[0].rule, 'R6-detached-view');
  assert.equal(by.ServiceReaderComponent.verdict, 'probable');
  assert.match(by.ServiceReaderComponent.reasons[0].detail, /data\.current/);
  assert.equal(by.InheritsComponent.verdict, 'blocked', JSON.stringify(by.InheritsComponent.reasons));
  assert.equal(by.InheritsComponent.reasons[0].inherited, 'BaseList');
  assert.equal(by.TplPasserComponent.own_verdict, 'probable');
  assert.equal(by.TplPasserComponent.reasons[0].rule, 'R6-template-moved');
  assert.equal(by.TplPasserComponent.verdict, 'blocked'); // its child app-child is blocked by R2
  assert.equal(by.ReadyComponent.is_leaf, true);
  assert.equal(by.DetectComponent.verdict, 'probable');
  assert.equal(by.DetectComponent.reasons[0].rule, 'R6-detect-changes');
  assert.equal(by.AliasedComponent.verdict, 'blocked', JSON.stringify(by.AliasedComponent.reasons));
  assert.deepEqual(by.AliasedComponent.bases, ['BaseList']);
});

test('a parent mutation reaches the child only inside the bound value', () => {
  const w = (path, op) => ({ path, op, access: 'mutate' });
  assert.equal(mutationAffectsBinding(['user'], w('user.name', '=')), true);
  assert.equal(mutationAffectsBinding(['user', 'id'], w('user.name', '=')), false);
  assert.equal(mutationAffectsBinding(['user', 'name'], w('user.name', '=')), false);
  assert.equal(mutationAffectsBinding(['list'], w('list', '.push()')), true);
  assert.equal(mutationAffectsBinding(['list'], w('list.[]', '=')), true);
  assert.equal(mutationAffectsBinding(['rows', '[]'], w('rows.[].flag', '=')), true);
  assert.equal(mutationAffectsBinding(['user', 'account'], w('user', '.set()')), false);
  assert.equal(mutationAffectsBinding(['form', 'disabled'], w('form.[]', '=')), false);
  assert.equal(mutationAffectsBinding(['themes', '[]'], w('themes.().[].name', '=')), true);
});

test('classifyOnPush judges OnPush components like the others (natural experiments)', async () => {
  const proot = path.resolve('test/fixtures/patterns');
  const inv = await inventory(proot, { rootMajor: 22 });
  const results = await classifyRepo(proot, inv, { classifyOnPush: true });
  const by = Object.fromEntries(results.map((r) => [r.class, r]));
  assert.equal(by.OnPushAlreadyComponent.verdict, 'ready');
  assert.equal(by.OnPushWithSubscribeComponent.verdict, 'blocked');
  assert.equal(by.OnPushWithSubscribeComponent.reasons[0].rule, 'R1-async-write');
});
