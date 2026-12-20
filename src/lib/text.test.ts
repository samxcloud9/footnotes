import test from 'node:test';
import assert from 'node:assert/strict';
import { chunkParagraph, cleanExcerpt, isShort, paragraphs, splitLead } from './text.ts';

test('short copy keeps display type; long copy gets a short lead and body', () => {
  assert.deepEqual(splitLead('Pressure helped you ship.'), { lead: 'Pressure helped you ship.', rest: '' });
  const long = 'Pressure helped you ship. ' + 'You worked late most weeks in March and April, and the entries show you slept less and skipped the gym while the launch was close. '.repeat(2);
  const r = splitLead(long);
  assert.equal(r.lead, 'Pressure helped you ship.');
  assert.ok(r.rest.startsWith('You worked late'));
  const noLead = 'Across the whole year your entries describe a pattern of saying yes to every investor meeting and hiring loop while product work slid to weekends and nights repeatedly.';
  assert.equal(splitLead(noLead).lead, null);
  assert.equal(isShort('one two three'), true);
});

test('excerpts lose markdown and the duplicated date', () => {
  assert.equal(cleanExcerpt('## 2026-07-01\nShipped it.', '2026-07-01'), 'Shipped it.');
  assert.equal(cleanExcerpt('- item one\n* item two', undefined), 'item one item two');
});

test('paragraphs and chunking break dense answers', () => {
  assert.deepEqual(paragraphs('a\nb\n\nc'), ['a b', 'c']);
  const dense = Array.from({ length: 12 }, (_, i) => `Sentence number ${i} has a handful of words in it.`).join(' ');
  assert.ok(chunkParagraph(dense).length > 1);
});
