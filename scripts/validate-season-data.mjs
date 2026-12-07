import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { CURRENT_SEASON_ID, SEASON_IDS } from '../config/siteManifest.js';

const seasons = [...SEASON_IDS];
const root = process.cwd();
const seasonsRoot = join(root, 'data', 'seasons');
const PRIVATE_PERSON_FIELDS = /^(?:birthDate|dateOfBirth|birthday|nationalId|identityNumber|idNumber|passportNumber|phone|phoneNumber|mobile|email|address|homeAddress|emergencyContact|medicalInformation|medicalHistory|insuranceNumber)$/i;
const assertPublicPersonPrivacy = (record, label) => {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return;
  const forbidden = Object.keys(record).filter((key) => PRIVATE_PERSON_FIELDS.test(key));
  if (forbidden.length > 0) fail(label + ': private personal fields must not appear in public repository or frontend: ' + forbidden.join(', '));
};
const read = (season, file) => JSON.parse(readFileSync(join(seasonsRoot, season, file), 'utf8'));
const fail = (message) => { throw new Error(message); };
const unique = (items, label) => {
  const ids = new Set();
  for (const item of items) {
    if (!item.id || ids.has(item.id)) fail(`${label}: missing or duplicate id ${item.id ?? ''}`);
    ids.add(item.id);
  }
};
const asset = (value, label) => {
  if (!value || /^https?:\/\//.test(value)) return;
  if (value.startsWith('/') || value.startsWith('d-league/')) fail(`${label}: invalid asset path ${value}`);
};
const validDate = (value) => !Number.isNaN(new Date(value).getTime());
const validExternalUrl = (value) => {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
};
const supportedSocialPlatforms = new Set(['instagram', 'facebook', 'youtube', 'website']);
const playerTeamAt = (player, timestamp) => {
  if (!player?.registrations?.length) return player?.teamId;
  const target = new Date(timestamp).getTime();
  const registration = player.registrations.find((item) => {
    const start = new Date(item.effectiveFrom).getTime();
    const end = item.effectiveTo ? new Date(item.effectiveTo).getTime() : Number.POSITIVE_INFINITY;
    return target >= start && target < end;
  });
  return registration?.teamId ?? player.teamId;
};

const seasonDirectories = readdirSync(seasonsRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
const manifestDirectories = [...seasons].sort();
if (JSON.stringify(seasonDirectories) !== JSON.stringify(manifestDirectories)) {
  fail(`Season manifest mismatch: directories=${seasonDirectories.join(',')} manifest=${manifestDirectories.join(',')}`);
}

// Imported registration packages also live in the public repository.
// Verify them before any future import can reintroduce private birth dates.
const importDirectory = join(seasonsRoot, CURRENT_SEASON_ID, 'registrationImports');
if (existsSync(importDirectory)) {
  for (const filename of readdirSync(importDirectory).filter((name) => name.endsWith('.json'))) {
    const payload = JSON.parse(readFileSync(join(importDirectory, filename), 'utf8'));
    for (const [index, player] of (payload.players ?? []).entries()) {
      assertPublicPersonPrivacy(player, filename + ' player ' + (index + 1));
    }
    for (const [index, staff] of (payload.team?.staff ?? []).entries()) {
      assertPublicPersonPrivacy(staff, filename + ' staff ' + (index + 1));
    }
  }
}

// Audit notes are tracked in a public repository. Do not publish source
// roster spreadsheets or private workspace links in diagnostic documents.
const auditDirectory = join(root, 'audit');
if (existsSync(auditDirectory)) {
  for (const filename of readdirSync(auditDirectory).filter((name) => name.endsWith('.md'))) {
    const notes = readFileSync(join(auditDirectory, filename), 'utf8');
    if (/https?:\/\/(?:docs\.google\.com\/spreadsheets\/d\/|(?:www\.)?notion\.so\/|app\.notion\.com\/)/i.test(notes)) {
      fail('public audit note leaks an internal source link: ' + filename);
    }
  }
}

for (const season of seasons) {
  const teams = read(season, 'teams.json');
  const players = read(season, 'players.json');
  const images = read(season, 'playerImages.json');
  const matches = read(season, 'matches.json');
  const events = read(season, 'matchEvents.json');
  const decisions = read(season, 'disciplineDecisions.json');
  const lineups = read(season, 'lineups.json');
  const news = read(season, 'news.json');
  const media = read(season, 'media.json');
  const albums = read(season, 'albums.json');

  unique(teams, `${season} teams`);
  unique(players, `${season} players`);
  unique(matches, `${season} matches`);
  unique(decisions, `${season} discipline decisions`);
  unique(news, `${season} news`);
  unique(media, `${season} media`);
  unique(albums, `${season} albums`);

  const teamIds = new Set(teams.map((team) => team.id));
  const playerIds = new Set(players.map((player) => player.id));
  const playerMap = Object.fromEntries(players.map((player) => [player.id, player]));
  const matchIds = new Set(matches.map((match) => match.id));
  const matchMap = Object.fromEntries(matches.map((match) => [match.id, match]));
  const albumIds = new Set(albums.map((album) => album.id));
  const newsIds = new Set(news.map((article) => article.id));

  const teamIdentityIds = new Set();
  const staffOwners = new Map();
  for (const team of teams) {
    if (team.seasonId !== season) fail(`${season} team ${team.id}: invalid seasonId`);
    if (!team.name?.trim() || !team.shortName?.trim()) fail(`${season} team ${team.id}: missing name`);
    if (!team.leagueId?.trim()) fail(`${season} team ${team.id}: missing leagueId`);
    if (!team.primaryColor?.trim()) fail(`${season} team ${team.id}: missing primaryColor`);
    if (team.identityId) {
      if (teamIdentityIds.has(team.identityId)) fail(`${season} team ${team.id}: duplicate identityId ${team.identityId}`);
      teamIdentityIds.add(team.identityId);
    }
    if (team.competitionStatus && !['ACTIVE', 'WITHDRAWN'].includes(team.competitionStatus)) {
      fail(`${season} team ${team.id}: invalid competitionStatus`);
    }
    if (team.socialLinks !== undefined) {
      if (!team.socialLinks || typeof team.socialLinks !== 'object' || Array.isArray(team.socialLinks)) {
        fail(`${season} team ${team.id}: socialLinks must be an object`);
      }
      for (const [platform, url] of Object.entries(team.socialLinks)) {
        if (!supportedSocialPlatforms.has(platform)) {
          fail(`${season} team ${team.id}: unsupported social platform ${platform}`);
        }
        if (!validExternalUrl(url)) {
          fail(`${season} team ${team.id}: invalid ${platform} URL`);
        }
      }
    }
    if (team.staff !== undefined) {
      if (!Array.isArray(team.staff)) fail(`${season} team ${team.id}: staff must be an array`);
      for (const staff of team.staff) {
        if (!staff?.role?.trim() || !staff?.name?.trim()) fail(`${season} team ${team.id}: invalid staff entry`);
        if (staff.englishName !== undefined && !staff.englishName?.trim()) fail(`${season} team ${team.id}: invalid staff englishName`);
        if (season === CURRENT_SEASON_ID && !staff.id) fail(`${season} team ${team.id}: missing staff id`);
        if (staff.id !== undefined && !/^[a-zA-Z0-9_-]+$/.test(staff.id)) fail(`${season} team ${team.id}: invalid staff id`);
        if (staff.identityId !== undefined && (!staff.identityId.trim() || staff.identityId.includes('/'))) fail(`${season} team ${team.id}: invalid staff identityId`);
        const identity = staff.identityId ?? staff.id;
        if (identity) {
          const owner = `${team.id}:${staff.name}`;
          if (staffOwners.has(identity) && staffOwners.get(identity) !== owner) fail(`${season}: duplicate staff identity ${identity}`);
          staffOwners.set(identity, owner);
        }
        if (staff.image !== undefined) {
          if (typeof staff.image !== 'string' || !staff.image.trim()) fail(`${season} team ${team.id}: empty staff image`);
          asset(staff.image, `${season} staff ${staff.name}`);
          if (!/^https?:\/\//.test(staff.image)) {
            if (!staff.image.startsWith(`assets/seasons/${season}/staff/`)) fail(`${season} staff ${staff.name}: image must be in season staff assets`);
            if (!existsSync(join(root, 'public', staff.image))) fail(`${season} staff ${staff.name}: image not found ${staff.image}`);
          }
        }
      }
    }
    if (team.pointsAdjustment !== undefined && !Number.isInteger(team.pointsAdjustment)) {
      fail(`${season} team ${team.id}: pointsAdjustment must be an integer`);
    }
    if (team.manualTiebreakOrder !== undefined && (!Number.isInteger(team.manualTiebreakOrder) || team.manualTiebreakOrder < 1)) {
      fail(`${season} team ${team.id}: manualTiebreakOrder must be a positive integer`);
    }
    asset(team.logo, `${season} team ${team.id}`);
  }

  const playerIdentityIds = new Set();
  const teamNumbers = new Set();
  for (const player of players) {
    assertPublicPersonPrivacy(player, `${season} player ${player.id}`);
    if (!teamIds.has(player.teamId)) fail(`${season} player ${player.id}: unknown team`);
    if (!player.name?.trim()) fail(`${season} player ${player.id}: missing name`);
    if (!Number.isInteger(player.number) || player.number < 0 || player.number > 99) {
      fail(`${season} player ${player.id}: invalid shirt number`);
    }
    if (typeof player.gender !== 'string' || !player.gender.trim()) fail(`${season} player ${player.id}: missing gender`);
    if (typeof player.nationality !== 'string' || !player.nationality.trim()) fail(`${season} player ${player.id}: missing nationality`);
    // Historical data may lack a verified age. Do not substitute a fake age.
    if (!(player.age === null && season !== CURRENT_SEASON_ID) &&
        (!Number.isInteger(player.age) || player.age < 0 || player.age > 100)) {
      fail(`${season} player ${player.id}: invalid age`);
    }
    if (player.rosterStatus !== undefined) {
      if (season !== CURRENT_SEASON_ID || player.rosterStatus !== 'INACTIVE_REPLACED') {
        fail(`${season} player ${player.id}: invalid rosterStatus`);
      }
    }
    if (player.hideFromTeamRoster !== undefined) {
      if (player.hideFromTeamRoster !== true || season === CURRENT_SEASON_ID) {
        fail(`${season} player ${player.id}: roster-hidden flag is only valid for confirmed legacy records`);
      }
    }
    if (player.participationPeriod !== undefined) {
      if (season === CURRENT_SEASON_ID || player.participationPeriod !== 'FIRST_HALF_ONLY') {
        fail(`${season} player ${player.id}: unsupported historical participation period`);
      }
      // The 2025/26 L2 regular season had 10 rounds (two halves of five).
      // A confirmed first-half-only player must not be assigned a later event.
      for (const [matchId, matchEventList] of Object.entries(events)) {
        const match = matches.find(item => item.id === matchId);
        if (match?.round > 5 && matchEventList.some(event =>
          event.playerId === player.id || event.subjectId === player.id ||
          event.player === player.name
        )) fail(`${season} player ${player.id}: second-half event contradicts first-half-only record`);
      }
    }
    if (player.previousTeamIds !== undefined) {
      if (!Array.isArray(player.previousTeamIds) || season === CURRENT_SEASON_ID) {
        fail(`${season} player ${player.id}: previousTeamIds is reserved for confirmed legacy transfers`);
      }
      const formerTeams = new Set();
      for (const teamId of player.previousTeamIds) {
        if (!teamIds.has(teamId) || teamId === player.teamId || formerTeams.has(teamId)) {
          fail(`${season} player ${player.id}: invalid former team ${teamId}`);
        }
        formerTeams.add(teamId);
      }
    }
    if (player.englishName !== undefined && !player.englishName?.trim()) fail(`${season} player ${player.id}: invalid englishName`);
    if (player.identityId) {
      if (playerIdentityIds.has(player.identityId)) fail(`${season} player ${player.id}: duplicate identityId ${player.identityId}`);
      playerIdentityIds.add(player.identityId);
    }
    if (player.number > 0) {
      const teamNumberKey = `${player.teamId}:${player.number}`;
      if (teamNumbers.has(teamNumberKey)) fail(`${season} player ${player.id}: duplicate shirt number ${player.number}`);
      teamNumbers.add(teamNumberKey);
    }
    if (player.registrations) {
      for (const registration of player.registrations) {
        if (!teamIds.has(registration.teamId)) fail(`${season} player ${player.id}: unknown registration team`);
        if (!validDate(registration.effectiveFrom)) fail(`${season} player ${player.id}: invalid registration start`);
        if (registration.effectiveTo && !validDate(registration.effectiveTo)) fail(`${season} player ${player.id}: invalid registration end`);
      }
    }
  }

  // Name-keyed images are unsafe when different people share the same name.
  if (season === CURRENT_SEASON_ID) {
    const nameCounts = new Map();
    for (const player of players) {
      nameCounts.set(player.name, (nameCounts.get(player.name) ?? 0) + 1);
    }
    for (const [name, count] of nameCounts) {
      if (count > 1 && Object.hasOwn(images, name)) {
        fail(season + ': ambiguous photo mapping for name "' + name + '" (' + count + ' players)');
      }
    }
  }
  const playerNames = new Set(players.map((player) => player.name));
  for (const [name, path] of Object.entries(images)) {
    asset(path, `${season} player image ${name}`);
    if (season === CURRENT_SEASON_ID && !playerNames.has(name)) fail(`${season} player image ${name}: unknown player`);
    if (season === CURRENT_SEASON_ID) {
      const expectedPrefix = `assets/seasons/${CURRENT_SEASON_ID}/players/`;
      if (!path.startsWith(expectedPrefix)) {
        fail(`${season} player image ${name}: must use a current-season asset`);
      }
      if (!existsSync(join(root, 'public', path))) {
        fail(`${season} player image ${name}: missing asset ${path}`);
      }
    }
  }

  for (const match of matches) {
    if (!teamIds.has(match.homeTeamId) || !teamIds.has(match.awayTeamId)) fail(`${season} match ${match.id}: unknown team`);
    if (match.homeTeamId === match.awayTeamId) fail(`${season} match ${match.id}: team cannot play itself`);
    if (!validDate(match.timestamp)) fail(`${season} match ${match.id}: invalid date`);
    if (!['SCHEDULED', 'FINISHED'].includes(match.status)) fail(`${season} match ${match.id}: invalid status`);
    if (match.resultType && !['PLAYED', 'FORFEIT', 'DOUBLE_FORFEIT', 'VOID'].includes(match.resultType)) {
      fail(`${season} match ${match.id}: invalid resultType`);
    }
    if (match.status === 'SCHEDULED' && (match.homeScore !== null || match.awayScore !== null)) {
      fail(`${season} match ${match.id}: scheduled match must not have a score`);
    }
    if (match.status === 'FINISHED' && match.resultType !== 'DOUBLE_FORFEIT' && match.resultType !== 'VOID') {
      if (!Number.isInteger(match.homeScore) || !Number.isInteger(match.awayScore)) {
        fail(`${season} match ${match.id}: finished match requires integer scores`);
      }
    }
    if (match.unattributedGoals !== undefined) {
      const missing = match.unattributedGoals;
      if (match.status !== 'FINISHED' || (match.resultType && match.resultType !== 'PLAYED') ||
        !missing || typeof missing !== 'object' || Array.isArray(missing) ||
        !Object.keys(missing).length || Object.keys(missing).some((key) => !['HOME', 'AWAY'].includes(key)) ||
        Object.values(missing).some((value) => !Number.isInteger(value) || value < 1) ||
        (missing.HOME ?? 0) > match.homeScore || (missing.AWAY ?? 0) > match.awayScore ||
        !match.administrativeNote?.trim()) {
        fail(`${season} match ${match.id}: invalid unattributed goals or missing public note`);
      }
    }

    if (match.resultType === 'DOUBLE_FORFEIT' && (match.homeScore !== null || match.awayScore !== null)) {
      fail(`${season} match ${match.id}: double forfeit must use null scores`);
    }
    if (match.videoSourceNote !== undefined) {
      if (typeof match.videoSourceNote !== 'string' || !match.videoSourceNote.trim()) {
        fail(`${season} match ${match.id}: videoSourceNote must be a non-empty string`);
      }
      if (!match.videoUrl && !match.videoUrls?.firstHalf && !match.videoUrls?.secondHalf) {
        fail(`${season} match ${match.id}: videoSourceNote requires a match video`);
      }
    }
    if (match.videoUrl !== undefined && !validExternalUrl(match.videoUrl)) {
      fail(`${season} match ${match.id}: invalid videoUrl`);
    }
    if (match.videoUrls !== undefined) {
      if (!match.videoUrls || typeof match.videoUrls !== 'object' || Array.isArray(match.videoUrls)) {
        fail(`${season} match ${match.id}: videoUrls must be an object`);
      }
      const supportedVideoKeys = new Set(['firstHalf', 'secondHalf']);
      for (const [key, url] of Object.entries(match.videoUrls)) {
        if (!supportedVideoKeys.has(key)) fail(`${season} match ${match.id}: unsupported videoUrls key ${key}`);
        if (!validExternalUrl(url)) fail(`${season} match ${match.id}: invalid ${key} video URL`);
      }
    }
    if (match.videoUnavailableReasons !== undefined) {
      const reasons = match.videoUnavailableReasons;
      if (!reasons || typeof reasons !== 'object' || Array.isArray(reasons)) {
        fail(`${season} match ${match.id}: videoUnavailableReasons must be an object`);
      }
      for (const [key, reason] of Object.entries(reasons)) {
        if (!['firstHalf', 'secondHalf'].includes(key) || typeof reason !== 'string' || !reason.trim()) {
          fail(`${season} match ${match.id}: invalid video unavailable reason`);
        }
        if (match.videoUrls?.[key]) fail(`${season} match ${match.id}: ${key} has both a video and an unavailable reason`);
      }
    }
    if (match.albumId !== undefined && !albumIds.has(match.albumId)) {
      fail(`${season} match ${match.id}: unknown albumId ${match.albumId}`);
    }
    if (match.reportArticleId !== undefined && !newsIds.has(match.reportArticleId)) {
      fail(`${season} match ${match.id}: unknown reportArticleId ${match.reportArticleId}`);
    }
  }

  for (const [matchId, list] of Object.entries(events)) {
    if (!matchIds.has(matchId)) fail(`${season} events: unknown match ${matchId}`);
    unique(list, `${season} ${matchId} events`);
    const match = matchMap[matchId];
    const subjectEvents = new Map();

    for (const event of list) {
      if (!Number.isFinite(event.minute) || event.minute < 0 || event.minute > 120) {
        fail(`${season} ${matchId} event ${event.id}: invalid minute`);
      }
      if (!['GOAL', 'YELLOW_CARD', 'RED_CARD', 'SECOND_YELLOW'].includes(event.type)) {
        fail(`${season} ${matchId} event ${event.id}: invalid type`);
      }
      if (!['HOME', 'AWAY'].includes(event.team)) fail(`${season} ${matchId} event ${event.id}: invalid team side`);
      if (!event.player?.trim()) fail(`${season} ${matchId} event ${event.id}: missing subject name`);

      const subjectType = event.subjectType ?? 'PLAYER';
      const subjectId = event.subjectId ?? event.playerId;
      const eventTeamId = event.team === 'HOME' ? match.homeTeamId : match.awayTeamId;
      if (season === CURRENT_SEASON_ID) {
        if (event.isOwnGoal === true) {
          const opposingSide = event.team === 'HOME' ? 'AWAY' : 'HOME';
          if (event.type !== 'GOAL' || event.scoringTeam !== opposingSide) {
            fail(`${season} ${matchId} event ${event.id}: own goal must credit the opposing team`);
          }
        } else if (event.scoringTeam !== undefined) {
          fail(`${season} ${matchId} event ${event.id}: scoringTeam is only for own goals`);
        }
      }
      if (season === CURRENT_SEASON_ID && subjectType === 'PLAYER' && !subjectId) {
        fail(`${season} ${matchId} event ${event.id}: playerId is required`);
      }
      if (subjectType === 'PLAYER' && subjectId) {
        if (!playerIds.has(subjectId)) fail(`${season} ${matchId} event ${event.id}: unknown playerId`);
        const player = playerMap[subjectId];
        if (playerTeamAt(player, match.timestamp) !== eventTeamId) {
          fail(`${season} ${matchId} event ${event.id}: player is not registered to event team`);
        }
      }

      const key = subjectId ?? `${subjectType}:${eventTeamId}:${event.player}`;
      const item = subjectEvents.get(key) ?? { yellow: 0, secondYellow: 0, directRed: 0 };
      if (event.type === 'YELLOW_CARD') item.yellow += 1;
      if (event.type === 'SECOND_YELLOW') item.secondYellow += 1;
      if (event.type === 'RED_CARD') item.directRed += 1;
      subjectEvents.set(key, item);
    }

    if (season === CURRENT_SEASON_ID) {
      for (const [subjectId, item] of subjectEvents.entries()) {
        if (item.secondYellow > 1) fail(`${season} ${matchId} ${subjectId}: multiple second-yellow events`);
        if (item.secondYellow === 1 && item.yellow < 1) {
          fail(`${season} ${matchId} ${subjectId}: second yellow requires an earlier yellow event`);
        }
        if (item.yellow > 1 && item.secondYellow === 0) {
          fail(`${season} ${matchId} ${subjectId}: multiple yellow cards require SECOND_YELLOW`);
        }
      }

      if (match.status === 'FINISHED' && (match.resultType ?? 'PLAYED') === 'PLAYED') {
        const homeGoals = list.filter((event) => event.type === 'GOAL' && (event.scoringTeam ?? event.team) === 'HOME').length;
        const awayGoals = list.filter((event) => event.type === 'GOAL' && (event.scoringTeam ?? event.team) === 'AWAY').length;
        // Unattributed goals count toward the score, but not a named player's statistics.
        const unattributedHome = match.unattributedGoals?.HOME ?? 0;
        const unattributedAway = match.unattributedGoals?.AWAY ?? 0;
        if (homeGoals + unattributedHome !== match.homeScore || awayGoals + unattributedAway !== match.awayScore) {
          fail(`${season} match ${matchId}: score does not match goal events and unattributed goals`);
        }
      }
    }
  }

  for (const [matchId, lineup] of Object.entries(lineups)) {
    if (!matchIds.has(matchId)) fail(`${season} lineups: unknown match ${matchId}`);
    const match = matchMap[matchId];
    for (const [side, ids] of [['HOME', lineup.homePlayerIds], ['AWAY', lineup.awayPlayerIds]]) {
      if (!Array.isArray(ids)) fail(`${season} lineup ${matchId}: ${side} player list is invalid`);
      if (new Set(ids).size !== ids.length) fail(`${season} lineup ${matchId}: duplicate ${side} player`);
      const teamId = side === 'HOME' ? match.homeTeamId : match.awayTeamId;
      for (const playerId of ids) {
        if (!playerIds.has(playerId)) fail(`${season} lineup ${matchId}: unknown player ${playerId}`);
        if (playerTeamAt(playerMap[playerId], match.timestamp) !== teamId) {
          fail(`${season} lineup ${matchId}: player ${playerId} is not registered to ${side} team`);
        }
      }
    }
  }

  for (const decision of decisions) {
    if (!['PLAYER', 'STAFF'].includes(decision.subjectType)) fail(`${season} decision ${decision.id}: invalid subjectType`);
    if (!teamIds.has(decision.teamId)) fail(`${season} decision ${decision.id}: unknown team`);
    if (decision.subjectType === 'PLAYER' && !playerIds.has(decision.subjectId)) {
      fail(`${season} decision ${decision.id}: unknown player`);
    }
    if (decision.sourceMatchId && !matchIds.has(decision.sourceMatchId)) {
      fail(`${season} decision ${decision.id}: unknown source match`);
    }
    if (!validDate(decision.issuedAt)) fail(`${season} decision ${decision.id}: invalid issuedAt`);
    if (!Number.isInteger(decision.additionalSuspensionMatches) || decision.additionalSuspensionMatches < 1) {
      fail(`${season} decision ${decision.id}: suspension matches must be a positive integer`);
    }
  }

  for (const article of news) {
    if (article.seasonId && article.seasonId !== season) fail(`${season} news ${article.id}: invalid seasonId`);
    asset(article.imageUrl, `${season} news ${article.id}`);
  }
  for (const item of media) asset(item.thumbnail, `${season} media ${item.id}`);
  for (const album of albums) asset(album.cover, `${season} album ${album.id}`);

  // Photographer acknowledgements belong to the season's match day rather than
  // being repeated on every game album. Reject wrong dates or unsafe IG handles.
  const photoCredits = read(season, 'photoCredits.json');
  if (!photoCredits || typeof photoCredits !== 'object' || Array.isArray(photoCredits)) {
    fail(`${season}: photoCredits.json must be an object keyed by match day`);
  }
  const albumDates = new Set(albums.map((album) => album.date));
  for (const [date, photographers] of Object.entries(photoCredits)) {
    if (!/^\d{4}\/\d{2}\/\d{2}$/.test(date) || !albumDates.has(date)) {
      fail(`${season}: photo credit date ${date} does not match a published album day`);
    }
    if (!Array.isArray(photographers) || photographers.length === 0) {
      fail(`${season} ${date}: photographers must be a non-empty array`);
    }
    const handles = new Set();
    for (const photographer of photographers) {
      if (!photographer || typeof photographer.instagram !== 'string' ||
          !/^[a-zA-Z0-9._]{1,30}$/.test(photographer.instagram)) {
        fail(`${season} ${date}: photographer has an invalid Instagram handle`);
      }
      if (photographer.name !== undefined &&
          (typeof photographer.name !== 'string' || !photographer.name.trim())) {
        fail(`${season} ${date}: photographer name must be non-empty when supplied`);
      }
      const handle = photographer.instagram.toLowerCase();
      if (handles.has(handle)) fail(`${season} ${date}: duplicate photographer @${handle}`);
      handles.add(handle);
    }
  }

  console.log(`${season}: ${teams.length} teams, ${players.length} players, ${matches.length} matches, ${news.length} news`);
}

if (read('2025-26', 'teams.json').length !== 10) fail('2025-26: expected 10 teams');
if (read('2025-26', 'players.json').length !== 193) fail('2025-26: expected 193 players');
if (read('2025-26', 'matches.json').length !== 48) fail('2025-26: expected 48 matches');
if (Object.keys(read('2025-26', 'matchEvents.json')).length !== 48) fail('2025-26: expected events for 48 matches');
if (read('2025-26', 'news.json').length !== 66) fail('2025-26: expected 66 news articles');

const currentMatches = read(CURRENT_SEASON_ID, 'matches.json');
if (currentMatches.length !== 90) fail(`${CURRENT_SEASON_ID}: expected 90 official league matches`);
for (const leagueId of ['L1', 'L2', 'L3']) {
  const leagueMatchCount = currentMatches.filter((match) => match.league === leagueId).length;
  if (leagueMatchCount !== 30) fail(`${CURRENT_SEASON_ID} ${leagueId}: expected 30 official league matches`);
}

// The active season now has confirmed results; validate official match events
// against the played fixtures rather than requiring the entire file to be empty.
const currentMatchEvents = read(CURRENT_SEASON_ID, 'matchEvents.json');
for (const match of currentMatches) {
  const events = currentMatchEvents[match.id];
  if (match.status !== 'FINISHED' && events !== undefined) {
    fail(`${CURRENT_SEASON_ID} match ${match.id}: unplayed match must not have events`);
  }
  if (match.status === 'FINISHED' && (match.resultType ?? 'PLAYED') === 'PLAYED' && !Array.isArray(events)) {
    fail(`${CURRENT_SEASON_ID} match ${match.id}: finished match requires confirmed events`);
  }
}

for (const file of [
  'disciplineDecisions.json',
  'lineups.json',
  'media.json',
]) {
  const value = read(CURRENT_SEASON_ID, file);
  const count = Array.isArray(value) ? value.length : Object.keys(value).length;
  if (count !== 0) fail(`${CURRENT_SEASON_ID} ${file}: must stay empty until official data is confirmed`);
}

// 2026/27 official matchday photo albums are now published. Do not require
// albums.json to be empty; validate their provenance and media links instead.
for (const album of read(CURRENT_SEASON_ID, 'albums.json')) {
  if (album.seasonId !== CURRENT_SEASON_ID ||
      typeof album.title !== 'string' || !album.title.trim() ||
      typeof album.date !== 'string' || !/^\d{4}\/\d{2}\/\d{2}$/.test(album.date) ||
      !validExternalUrl(album.link) ||
      (album.scope !== undefined && album.scope !== 'MATCH_DAY')) {
    fail(`${CURRENT_SEASON_ID} album ${album.id}: incomplete official album metadata`);
  }
}

// Every published current-season album must belong to exactly one match.
// This prevents same-day fixtures from silently inheriting the first match's photos.
const currentAlbumById = new Map(read(CURRENT_SEASON_ID, 'albums.json').map((album) => [album.id, album]));
const assignedAlbumIds = new Set();
for (const match of currentMatches) {
  if (!match.albumId) continue;
  const album = currentAlbumById.get(match.albumId);
  if (!album) fail(`${CURRENT_SEASON_ID} match ${match.id}: unknown album ${match.albumId}`);
  if (album.date.replaceAll('/', '-') !== match.timestamp.slice(0, 10)) {
    fail(`${CURRENT_SEASON_ID} match ${match.id}: album date mismatch ${album.id}`);
  }
  if (assignedAlbumIds.has(album.id) && album.scope !== 'MATCH_DAY') {
    fail(`${CURRENT_SEASON_ID}: album ${album.id} assigned to multiple matches`);
  }
  assignedAlbumIds.add(album.id);
}
for (const album of currentAlbumById.values()) {
  if (!assignedAlbumIds.has(album.id)) {
    fail(`${CURRENT_SEASON_ID}: published album ${album.id} has no linked match`);
  }
  if (album.scope === 'MATCH_DAY') {
    const albumDay = album.date.replaceAll('/', '-');
    const allMatchesOnDay = currentMatches.filter((match) => match.timestamp.slice(0, 10) === albumDay);
    const matchesWithAlbum = allMatchesOnDay.filter((match) => match.albumId === album.id);
    if (matchesWithAlbum.length !== allMatchesOnDay.length) {
      fail(`${CURRENT_SEASON_ID}: shared match-day album ${album.id} must be linked to all fixtures on that date`);
    }
  }
}

const currentParticipants = read(CURRENT_SEASON_ID, 'participants.json');
const currentTeams = read(CURRENT_SEASON_ID, 'teams.json');
const currentPlayers = read(CURRENT_SEASON_ID, 'players.json');
const participantLeagueByName = new Map(
  Object.entries(currentParticipants.leagues).flatMap(([leagueId, names]) =>
    names.map((name) => [name, leagueId]),
  ),
);

for (const team of currentTeams) {
  const participantLeague = participantLeagueByName.get(team.name);
  if (!participantLeague) fail(`${CURRENT_SEASON_ID} team ${team.id}: not found in confirmed participants`);
  if (team.leagueId !== participantLeague) fail(`${CURRENT_SEASON_ID} team ${team.id}: league does not match confirmed participants`);
  const roster = currentPlayers.filter((player) => player.teamId === team.id && player.rosterStatus !== 'INACTIVE_REPLACED');
  if (roster.length !== 0 && (roster.length < 12 || roster.length > 20)) {
    fail(`${CURRENT_SEASON_ID} team ${team.id}: published roster must contain 12-20 players`);
  }
}

const currentSeasonNews = read(CURRENT_SEASON_ID, 'news.json');
const requiredCurrentSeasonNewsIds = [
  `${CURRENT_SEASON_ID}-registration-open`,
  `${CURRENT_SEASON_ID}-selection-announcement`,
];
const currentSeasonNewsIds = new Set(currentSeasonNews.map((article) => article.id));
for (const articleId of requiredCurrentSeasonNewsIds) {
  if (!currentSeasonNewsIds.has(articleId)) {
    fail(`${CURRENT_SEASON_ID}: required announcement ${articleId} is missing`);
  }
}

console.log('Season data validation passed');
