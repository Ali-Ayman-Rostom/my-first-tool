const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateGPA } = require('./gpa');

test('calculates weighted GPA correctly', () => {
  const result = calculateGPA(['A:3', 'B+:4', 'C:2']);
  assert.equal(result.totalCredits, 9);
  assert.equal(result.gpa, 3.24);
});

test('handles lowercase grades case-insensitively', () => {
  const result = calculateGPA(['a:3', 'b:3']);
  assert.equal(result.totalCredits, 6);
  assert.equal(result.gpa, 3.5);
});

test('throws on empty input', () => {
  assert.throws(() => calculateGPA([]), /Provide at least one course/);
});

test('throws on invalid grade letter', () => {
  assert.throws(() => calculateGPA(['Z:3']), /Invalid grade/);
});

test('throws on non-positive credits', () => {
  assert.throws(() => calculateGPA(['A:0']), /Invalid credits/);
  assert.throws(() => calculateGPA(['A:-2']), /Invalid credits/);
});
