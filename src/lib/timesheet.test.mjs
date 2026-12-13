import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayAmount, ledger, locked, paymentPennies, rangeFor, shift, summary, weekOf } from './timesheet.ts';

const person = { id: 'staff', legacyId: 'old', dayRate: 150, cisRate: 20 };
const day = (date, amount = 150, type = 'full', userId = 'staff') => ({ date, type, amount, userId });
const first = '2026-11-30', second = '2026-12-07';
const payment = (amount, period) => ({ amount, userId: person.id, date: '2026-12-11', period });
const pair = [day(first), day(second)];

test('Monday weeks remain stable at UK clock changes and across years', () => {
  assert.equal(weekOf('2026-03-29'), '2026-03-23');
  assert.equal(weekOf('2026-10-25'), '2026-10-19');
  assert.equal(weekOf('2027-01-01'), '2026-12-28');
  assert.equal(shift('2026-12-01', 0, 1), '2027-01-01');
  assert.equal(rangeFor('2028-02-22', 'Monthly').end, '2028-02-29');
});
test('job-only updates preserve historic rates, half days halve pay and off days pay nothing', () => {
  assert.equal(dayAmount(person, 'full', day(first, 125)), 125);
  assert.equal(dayAmount(person, 'half'), 75);
  assert.equal(dayAmount(person, 'off'), 0);
});
test('legacy entries and legacy payments follow only the linked worker and retain their ids', () => {
  const prior = day(first, 150, 'full', 'old');
  const book = ledger(person, [prior, day(first, 150, 'full', 'other')], [], [{ ...payment(100), userId: 'old' }]);
  assert.equal(summary(book).due, 2000);
  assert.equal(prior.userId, 'old');
  assert.equal(book.days.length, 1);
});
test('monthly totals include only work in the month, excluding off days from wages and time', () => {
  const book = ledger({ ...person, cisRate: 30 }, [day(first), day('2026-12-01',75,'half'), day(second,0,'off')], [], []);
  const dec = summary(book, rangeFor(second, 'Monthly'));
  assert.deepEqual([dec.gross, dec.cis, dec.net, dec.worked], [7500, 2250, 5250, 0.5]);
  assert.equal(summary(book, rangeFor(first,'Weekly')).worked, 1.5);
});
test('weekly partial payments stay on the selected week through monthly and all-time views', () => {
  const period = rangeFor(second, 'Weekly');
  const book = ledger(person, pair, [], [payment(50.99,period), payment(20,period)]);
  assert.equal(summary(book, rangeFor(first,'Weekly')).due, 12000);
  assert.equal(summary(book, period).due, 4901);
  assert.equal(summary(book, rangeFor(second,'Monthly')).paid, 7099);
  assert.equal(summary(book).due, 16901);
});
test('paid runs settle once and do not double-count an associated payment', () => {
  const run = { userId: 'staff', status: 'paid', weekStart: second, paidDate: '2026-12-11' };
  for (const payments of [[], [payment(120)], [payment(60, rangeFor(second, 'Weekly'))]]) {
    const totals = summary(ledger(person, pair, [run], payments));
    assert.equal(totals.paid, 12000);
    assert.equal(totals.due, 12000);
  }
});
test('earlier unallocated payments apply oldest first and excess is visible separately', () => {
  const book = ledger(person, pair, [], [payment(130)]);
  assert.equal(summary(book, rangeFor(first, 'Weekly')).due, 0);
  assert.equal(summary(book, rangeFor(second, 'Weekly')).due, 11000);
  assert.equal(ledger(person, pair, [], [payment(260)]).credit, 2000);
});
test('payment validation rejects excess, incomplete, negative, non-finite and sub-penny amounts', () => {
  for (const value of ['', '1.', '-5', '0', 'Infinity', '1e2', '150.01', '1.001']) assert.equal(paymentPennies(value,15000),0);
  assert.equal(paymentPennies('149.99',15000),14999);
});
test('paid weeks lock for everyone and only admins can change submitted or scheduled work', () => {
  for (const status of ['submitted','scheduled','paid']) {
    assert.ok(locked({ status }, false));
    assert.equal(locked({ status }, true), status === 'paid');
  }
  assert.ok(!locked({ status: 'due' }, false));
});
test('penny rounding reconciles over the month', () => {
  const book = ledger(person, [day('2026-12-01', 100.02),day(second, 100.02)], [], []);
  assert.equal(summary(book).cis, 4001);
});
test('monthly payments skip settled runs and respect payments pinned to overlapping weeks', () => {
  const dec = rangeFor(second, 'Monthly');
  const week = rangeFor('2026-12-14', 'Weekly');
  const days = [day(second), day(week.start), day('2026-12-21')];
  const runs = [{ userId: 'staff', status: 'paid', weekStart: second }];
  const book = ledger(person, days, runs, [payment(120, week), payment(90, dec)]);
  assert.equal(summary(book, dec).due, 3000);
  assert.equal(summary(book, week).due, 0);
  assert.equal(book.credit, 0);
});
