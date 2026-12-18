import type { Match, NewsArticle } from '../types';
import type { SeasonId } from '../types/season';

interface NewsTimelineSeason {
  seasonId: SeasonId;
  news: readonly NewsArticle[];
  matches: readonly Match[];
}

// The 2025/26 closing-round reports predate explicit fixture links and
// do not include their match IDs in their article IDs.
const legacyClosingReportMatchIds: Readonly<Record<string, string>> = {
  'match-report-l1-r9-final-20260429': 'm48',
  'match-report-l2-r10-tie-20260429': 'm47',
  'match-report-l1-r9-chiayi-20260429': 'm46',
  'match-report-l2-r10-canglong-20260428': 'm45',
  'match-report-l2-r10-ppi-20260428': 'm44',
};

const toTime = (value: string): number => {
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : Number.NEGATIVE_INFINITY;
};

export const sortNewsByTimeline = (
  seasons: readonly NewsTimelineSeason[],
): NewsArticle[] => {
  const entries = seasons.flatMap(({ seasonId, news, matches }) => {
    const matchesById = new Map(matches.map((match) => [match.id, match]));
    const matchesByArticleId = new Map<string, Match>();
    for (const match of matches) {
      if (match.reportArticleId) matchesByArticleId.set(match.reportArticleId, match);
    }

    return news.map((article) => {
      let match: Match | undefined;
      if (article.category === 'Match Report') {
        match = matchesByArticleId.get(article.id);
        if (!match && seasonId === '2025-26') {
          // Legacy single-match reports encode m1–m38 in their IDs.
          const legacyId = legacyClosingReportMatchIds[article.id]
            ?? article.id.match(/^match-report-(?:l[12]-r\d+-)?(m\d+)-\d{8}$/)?.[1];
          if (legacyId) match = matchesById.get(legacyId);
        }
      }
      const publicationTime = toTime(article.timestamp);
      // Only single-fixture reports use kickoff time; announcements and
      // multi-match round summaries retain their actual publication dates.
      const matchTime = match ? toTime(match.timestamp) : Number.NEGATIVE_INFINITY;
      return {
        article,
        time: Number.isFinite(matchTime) ? matchTime : publicationTime,
        publicationTime,
      };
    });
  });

  return entries
    .sort((a, b) => (b.time - a.time) || (b.publicationTime - a.publicationTime))
    .map(({ article }) => article);
};
