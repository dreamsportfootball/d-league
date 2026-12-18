import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { sortNewsByTimeline } from '../../utils/newsTimeline.ts';

const read = (seasonId, file) =>
  JSON.parse(readFileSync(new URL(`../../data/seasons/${seasonId}/${file}.json`, import.meta.url), 'utf8'));

const seasons = ['2025-26', '2026-27'].map((seasonId) => ({
  seasonId,
  news: read(seasonId, 'news'),
  matches: read(seasonId, 'matches'),
}));

test('all rounds list single-match reports by kickoff time, regardless of publication order', () => {
  const sorted = sortNewsByTimeline(seasons);
  const current = sorted.filter((article) => /^2026-27-match-report-m2627-\d+$/.test(article.id));
  const linkedCurrent = seasons[1].matches
    .filter((match) => match.reportArticleId)
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
    .map((match) => match.reportArticleId);
  assert.deepEqual(current.map((article) => article.id), linkedCurrent);

  const historical = sorted.filter((article) =>
    article.category === 'Match Report' && article.id.startsWith('match-report-') && !article.id.includes('-summary-'),
  );
  assert.equal(historical.length, 43);
  assert.deepEqual(historical.slice(0, 5).map((article) => article.id), [
    'match-report-l1-r9-final-20260429',
    'match-report-l2-r10-tie-20260429',
    'match-report-l1-r9-chiayi-20260429',
    'match-report-l2-r10-canglong-20260428',
    'match-report-l2-r10-ppi-20260428',
  ]);
  assert.deepEqual(historical.slice(5).map((article) => article.id.match(/-(m\d+)-\d{8}$/)?.[1]),
    seasons[0].matches.filter((match) => Number(match.id.slice(1)) <= 38)
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)).map((match) => match.id));

  // The sorting operation must not change source timestamps or article content.
  assert.equal(sorted.length, seasons.reduce((sum, season) => sum + season.news.length, 0));
  for (const article of sorted) {
    const original = seasons.flatMap((season) => season.news).find((item) => item.id === article.id);
    assert.equal(article, original);
  }

  const official = sorted.filter((article) => article.category === 'Official');
  assert.deepEqual(official.map((article) => article.timestamp),
    official.map((article) => article.timestamp).sort((a, b) => Date.parse(b) - Date.parse(a)));
});

test('new linked reports sort by kickoff and unlinked summaries by publication date', () => {
  const report = (id, timestamp, category = 'Match Report') => ({ id, timestamp, category });
  const news = [
    report('early', '2027-01-20T11:00:00+08:00'),
    report('later', '2027-01-18T11:00:00+08:00'),
    report('announcement', '2027-01-19T11:00:00+08:00', 'Official'),
    report('round-summary', '2027-01-17T16:00:00+08:00'),
  ];
  const matches = [
    { id: 'early-match', reportArticleId: 'early', timestamp: '2027-01-17T09:00:00+08:00' },
    { id: 'later-match', reportArticleId: 'later', timestamp: '2027-01-17T11:00:00+08:00' },
  ];
  assert.deepEqual(
    sortNewsByTimeline([{ seasonId: '2026-27', news, matches }]).map((item) => item.id),
    ['announcement', 'round-summary', 'later', 'early'],
  );
  assert.deepEqual(news.map((item) => item.id), ['early', 'later', 'announcement', 'round-summary']);
});
