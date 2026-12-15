const test = require('node:test');
const assert = require('node:assert/strict');
require('../usdt-book.js');

const { rateForAmount, rateForSpend } = globalThis.CambixUsdt;

// 100 USDT at 76, 100 at 77, 100 at 78
const book = [{ price: 76, qty: 100 }, { price: 77, qty: 100 }, { price: 78, qty: 100 }];

test('a purchase that fits the cheapest ad pays that ad price', () => {
  const fill = rateForAmount(book, 100);
  assert.equal(fill.rate, 76);
  assert.equal(fill.filled, true);
});

test('a bigger purchase moves up to the next sellers and averages their prices', () => {
  assert.equal(rateForAmount(book, 200).rate, 76.5);
  assert.equal(rateForAmount(book, 250).rate, (100 * 76 + 100 * 77 + 50 * 78) / 250);
});

test('asking for more USDT than the ads have uses what they have and says so', () => {
  const fill = rateForAmount(book, 500);
  assert.equal(fill.filled, false);
  assert.equal(fill.usdt, 300);
  assert.equal(fill.rate, 77);
});

test('spending MZN buys from the cheapest ad first', () => {
  const small = rateForSpend(book, 3800);
  assert.equal(small.rate, 76);
  assert.equal(small.usdt, 50);

  // 7600 MZN buys the whole first ad, then 7700 MZN buys the second: 15300 MZN for 200 USDT
  const bigger = rateForSpend(book, 15300);
  assert.equal(bigger.usdt, 200);
  assert.equal(bigger.rate, 76.5);
  assert.equal(bigger.filled, true);
});

test('spending more than the ads are worth says there is not enough USDT', () => {
  const fill = rateForSpend(book, 1000000);
  assert.equal(fill.filled, false);
  assert.equal(fill.usdt, 300);
});
