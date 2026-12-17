import test from 'node:test';
import assert from 'node:assert/strict';
import { GROUP_QUESTS } from '../data/groupQuests.ts';
import type { GroupPoll } from '../types/offscreen.ts';
import {
  computePollTallies,
  filterGroupQuests,
  mapHubEnergyToVibe,
  mapHubSettingToWhere,
  normalizeGroupIdea,
  normalizeGroupPoll,
  pickRandomGroupQuest,
  resolveWinnerOption,
} from './hubLogic.ts';

test('GROUP_QUESTS covers all settings, group sizes, time buckets, and energies cleanly', () => {
  assert.ok(GROUP_QUESTS.length >= 40, 'Should have rich group quest library');
  for (const size of ['2', '3-5', '6+'] as const) {
    assert.ok(
      filterGroupQuests(GROUP_QUESTS, {
        groupSize: size,
        setting: 'Anywhere',
        timeBucket: 'all',
        energy: 'all',
      }).length > 0,
      `Expected quests for group size ${size}`,
    );
  }
  for (const setting of ['Indoors', 'Backyard / Park', 'Walk / Bike'] as const) {
    assert.ok(
      filterGroupQuests(GROUP_QUESTS, {
        groupSize: 'all',
        setting,
        timeBucket: 'all',
        energy: 'all',
      }).length > 0,
      `Expected quests for setting ${setting}`,
    );
  }
  for (const energy of ['Chill', 'Creative', 'Competitive', 'Active'] as const) {
    assert.ok(
      filterGroupQuests(GROUP_QUESTS, {
        groupSize: 'all',
        setting: 'Anywhere',
        timeBucket: 'all',
        energy,
      }).length > 0,
      `Expected quests for energy ${energy}`,
    );
  }
});

test('pickRandomGroupQuest respects filters and avoids repeating active quest', () => {
  const filters = {
    groupSize: '3-5' as const,
    setting: 'Indoors' as const,
    timeBucket: 'all' as const,
    energy: 'all' as const,
  };
  const matches = filterGroupQuests(GROUP_QUESTS, filters);
  assert.ok(matches.length >= 2);

  const first = matches[0];
  const picked = pickRandomGroupQuest(GROUP_QUESTS, filters, first.id, () => 0);
  assert.ok(picked);
  assert.notEqual(picked.id, first.id);
});

test('computePollTallies and resolveWinnerOption calculate percentages and winners accurately', () => {
  const poll: GroupPoll = {
    id: 'poll-1',
    question: 'Tonight?',
    creatorUid: 'u1',
    creatorName: 'Maya',
    participantUids: ['u1', 'u2', 'u3'],
    options: [
      { id: 'o1', title: 'Picnic', setting: 'Backyard / Park', energy: 'Chill', durationMinutes: 60 },
      { id: 'o2', title: 'Spoons', setting: 'Indoors', energy: 'Competitive', durationMinutes: 30 },
      { id: 'o3', title: 'Walk', setting: 'Walk / Bike', energy: 'Active', durationMinutes: 30 },
    ],
    votesByUid: { u1: 'o2', u2: 'o2', u3: 'o1' },
    status: 'open',
    winnerOptionId: null,
    createdAt: '2026-12-17T12:00:00Z',
  };

  const tallies = computePollTallies(poll);
  assert.equal(tallies.totalVotes, 3);
  assert.equal(tallies.leadingOption?.id, 'o2');
  assert.equal(tallies.optionTallies[1].votes, 2);
  assert.equal(tallies.optionTallies[1].percentage, 67);
  assert.equal(tallies.optionTallies[1].isLeading, true);
  assert.equal(tallies.optionTallies[0].percentage, 33);
  assert.equal(resolveWinnerOption(poll)?.id, 'o2');
});

test('normalizeGroupPoll, normalizeGroupIdea, and quest launch mappers work reliably', () => {
  const poll = normalizeGroupPoll('p1', {
    creatorUid: 'u1',
    creatorName: 'Sam',
    options: [
      { id: 'a', title: 'Sketch', setting: 'Indoors', energy: 'Creative', durationMinutes: 25 },
      { id: 'b', title: 'Bocce', setting: 'Backyard / Park', energy: 'Competitive', durationMinutes: 35 },
      { id: 'c', title: 'Bike Loop', setting: 'Walk / Bike', energy: 'Active', durationMinutes: 45 },
    ],
    votesByUid: { u1: 'b', u2: 'invalid-opt' },
  });
  assert.ok(poll);
  assert.deepEqual(poll.votesByUid, { u1: 'b' });

  const idea = normalizeGroupIdea('i1', {
    title: 'Sunset lantern walk',
    setting: 'Walk / Bike',
    authorUid: 'u1',
    authorName: 'Sam',
    likedByUids: ['u1', 'u1', 'u2'],
  });
  assert.ok(idea);
  assert.deepEqual(idea.likedByUids, ['u1', 'u2']);

  assert.equal(mapHubSettingToWhere('Walk / Bike'), 'Outside');
  assert.equal(mapHubSettingToWhere('Indoors'), 'At Home');
  assert.equal(mapHubEnergyToVibe('Competitive'), 'Active');
});
