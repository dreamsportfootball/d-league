import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { SEASON_IDS } from '../config/siteManifest.js';

const root = process.cwd();
const colorPattern = /^#[0-9a-f]{6}$/i;
const kitPatterns = new Set(['solid', 'half-and-half', 'vertical-stripes', 'vertical-pinstripes', 'contrast-sleeves']);
const fail = (message) => {
  throw new Error(`Team kit validation: ${message}`);
};

for (const seasonId of SEASON_IDS) {
  const teamsPath = join(root, 'data', 'seasons', seasonId, 'teams.json');
  const teams = JSON.parse(readFileSync(teamsPath, 'utf8'));

  for (const team of teams) {
    if (team.kits === undefined) continue;
    if (!team.kits || typeof team.kits !== 'object' || Array.isArray(team.kits)) {
      fail(`${seasonId} ${team.id}: kits must be an object`);
    }

    for (const field of ['home', 'away']) {
      const value = team.kits[field];
      if (typeof value !== 'string' || !colorPattern.test(value)) {
        fail(`${seasonId} ${team.id}: kits.${field} must be a six-digit hex color`);
      }
    }

    for (const field of ['homeSecondary', 'awaySecondary']) {
      const value = team.kits[field];
      if (value !== undefined && (typeof value !== 'string' || !colorPattern.test(value))) {
        fail(`${seasonId} ${team.id}: kits.${field} must be a six-digit hex color when provided`);
      }
    }

    for (const side of ['home', 'away']) {
      const patternField = `${side}Pattern`;
      const secondaryField = `${side}Secondary`;
      const pattern = team.kits[patternField];
      if (pattern !== undefined && !kitPatterns.has(pattern)) {
        fail(`${seasonId} ${team.id}: kits.${patternField} must be one of ${[...kitPatterns].join(', ')}`);
      }
      if (pattern !== undefined && pattern !== 'solid' && team.kits[secondaryField] === undefined) {
        fail(`${seasonId} ${team.id}: kits.${secondaryField} is required for ${pattern}`);
      }
    }
  }
}

console.log('Team kit colour validation passed');

// Exercise the actual shared TypeScript resolver, with type-only imports erased.
const source = readFileSync(join(root, 'config', 'teamKitAssets.ts'), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { getMatchTeamKitPresentation, getKitSwatchStyle } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputText).toString('base64')
);
const currentTeams = JSON.parse(readFileSync(join(root, 'data', 'seasons', '2026-27', 'teams.json'), 'utf8'));
const currentMatches = JSON.parse(readFileSync(join(root, 'data', 'seasons', '2026-27', 'matches.json'), 'utf8'));
const findTeam = (id) => currentTeams.find((team) => team.id === id);
const findMatch = (id) => currentMatches.find((match) => match.id === id);
const verifySelection = (matchId, side, expectedTeamId, expectedVariant, expectedColor, expectedSecondary) => {
  const match = findMatch(matchId);
  const team = findTeam(match?.[side + 'TeamId']);
  if (!team || team.id !== expectedTeamId) fail(matchId + ': unexpected fixture team');
  const presentation = getMatchTeamKitPresentation(team, matchId, side);
  if (presentation.variant !== expectedVariant ||
      presentation.swatchStyle.backgroundColor !== expectedColor ||
      !presentation.asset?.endsWith('-' + expectedVariant + '.png')) {
    fail(matchId + ': kit image and selected colour are out of sync');
  }
  if (expectedSecondary && !presentation.swatchStyle.backgroundImage?.includes(expectedSecondary)) {
    fail(matchId + ': registered secondary colour is missing from the match strip');
  }
  if (!expectedSecondary && presentation.swatchStyle.backgroundImage) {
    fail(matchId + ': solid kit unexpectedly uses a patterned strip');
  }
};
verifySelection('m2627-019', 'home', 't_kuromi_2026', 'away', '#ffffff');
verifySelection('m2627-019', 'away', 't_chiayi_235_2026', 'away', '#2b1a76');
verifySelection('m2627-024', 'home', 't_southboys_2026', 'home', '#026531');
verifySelection('m2627-024', 'away', 't_kaohsiung_hk_2026', 'home', '#111111', '#f2d600');
verifySelection('m2627-006', 'home', 't_southboys_2026', 'away', '#ffffff');
verifySelection('m2627-006', 'away', 't_pingtung_wild_ape_2026', 'home', '#563e92');
const fallback = getMatchTeamKitPresentation({
  id: 'legacy-kit-test', seasonId: '2025-26', primaryColor: '#123456',
}, 'legacy-match', 'away');
if (fallback.swatchStyle.backgroundColor !== '#123456' || fallback.swatchStyle.backgroundImage) {
  fail('legacy fallback colour changed');
}
for (const pattern of ['half-and-half', 'vertical-stripes', 'vertical-pinstripes', 'contrast-sleeves']) {
  const style = getKitSwatchStyle('#111111', '#f2d600', pattern);
  if (!style.backgroundImage?.includes('#111111') || !style.backgroundImage.includes('#f2d600')) {
    fail(pattern + ': swatch must include both registered colours');
  }
}
console.log('Match kit image and colour strip synchronization passed');
