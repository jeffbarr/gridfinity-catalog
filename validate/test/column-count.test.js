import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSections } from '../parser.js';
import { columnCountConsistency } from '../rules/global.js';

const header = '| Description | Sizes | Variants | Format | Date Added |\n| :--- | ---: | ---: | ---: | :--- |\n';

function check(rows) {
  const sections = parseSections(`# Baseplates\n\n${header}${rows}\n`);
  return columnCountConsistency.check(sections[0]);
}

test('row with an extra column is reported', () => {
  const issues = check(
    '| [A](https://example.com/a) | 1x1 | 1 | STL | 2025-01-01 |\n' +
    '| [B](https://example.com/b) | 1x1 | 1 | STL | 2025-01-02 | extra |\n' +
    '| [C](https://example.com/c) | 1x1 | 1 | STL | 2025-01-03 |\n'
  );
  assert.equal(issues.length, 1);
  assert.match(issues[0].message, /6 columns but header has 5/);
  // header is on line 3, separator on 4, so the second data row is line 6
  assert.equal(issues[0].line, 6);
});

test('well-formed rows, with or without trailing pipe, are not reported', () => {
  const issues = check(
    '| [A](https://example.com/a) | 1x1 | 1 | STL | 2025-01-01 |\n' +
    '| [B](https://example.com/b) | 1x1 | 1 | STL | 2025-01-02\n' +
    '| [C](https://example.com/c) | 1x1 | 1 | STL | 2025-01-03 | \n'
  );
  assert.deepEqual(issues, []);
});

test('escaped pipes stay in the description and do not shift dates', () => {
  const row = '| [A \\| B](https://example.com/a) | 1x1 | 1 | STL | 2025-01-01 |';
  assert.deepEqual(check(row), []);
  const [section] = parseSections('# Baseplates\n\n' + header + row);
  assert.equal(section.tables[0].rows[0].cells['Date Added'], '2025-01-01');
});

test('two backslashes before a delimiter still end the cell', () => {
  assert.deepEqual(check('| A \\\\| 1x1 | 1 | STL | 2025-01-01 |'), []);
  assert.equal(check('| A \\\\| 1x1 | 1 | STL | 2025-01-01 | extra |').length, 1);
});
