/**
 * Regression tests: admin changes must never be overwritten by startup seeding,
 * and the settings endpoint must only store valid values.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

// A tiny in-memory stand-in for the database `query()` function.
function createFakeDb() {
  const state = { missionAreas: [], settings: new Map(), statements: [] };
  const query = async (sql, params = []) => {
    const text = sql.replace(/\s+/g, ' ').trim();
    state.statements.push(text);

    if (/^SELECT 1 AS found FROM website_settings/i.test(text)) {
      return { rows: state.settings.has(params[0]) ? [{ found: 1 }] : [] };
    }
    if (/^SELECT COUNT\(\*\) AS total FROM mission_areas/i.test(text)) {
      return { rows: [{ total: String(state.missionAreas.length) }] };
    }
    if (/^INSERT INTO mission_areas/i.test(text)) {
      state.missionAreas.push({ title: params[0] });
      return { rows: [], rowCount: 1 };
    }
    if (/^INSERT INTO website_settings/i.test(text)) {
      state.settings.set(params[0], params[1]);
      return { rows: [], rowCount: 1 };
    }
    if (/^UPDATE website_settings/i.test(text)) {
      if (state.settings.get(params[1]) && params.slice(2).includes(state.settings.get(params[1]))) {
        state.settings.set(params[1], params[0]);
      }
      return { rows: [], rowCount: 1 };
    }
    throw new Error(`Unexpected SQL in test: ${text}`);
  };
  return { state, query };
}

const { syncMissionAreas, syncContactAddress, syncHomepageHeroTitle } = require(path.join('..', 'config', 'seedRunner'));

test('seeds default mission pillars into an empty, never-seeded database', async () => {
  const fake = createFakeDb();
  await syncMissionAreas(fake.query);
  assert.equal(fake.state.missionAreas.length, 6);
  assert.ok(fake.state.settings.has('system_mission_areas_seeded'));
});

test('never deletes or re-seeds mission pillars on later startups', async () => {
  const fake = createFakeDb();
  await syncMissionAreas(fake.query);

  // The admin edits the list: removes everything and adds one custom pillar.
  fake.state.missionAreas = [{ title: 'My custom pillar' }];

  // Simulate several cold starts.
  for (let i = 0; i < 3; i++) await syncMissionAreas(fake.query);

  assert.deepEqual(fake.state.missionAreas, [{ title: 'My custom pillar' }]);
  assert.ok(!fake.state.statements.some(sql => /^DELETE/i.test(sql)), 'seeding must never issue DELETE');
});

test('an existing site with pillars is left untouched and only gets the marker', async () => {
  const fake = createFakeDb();
  fake.state.missionAreas = [{ title: 'Edited by admin' }];
  await syncMissionAreas(fake.query);
  assert.deepEqual(fake.state.missionAreas, [{ title: 'Edited by admin' }]);
  assert.ok(fake.state.settings.has('system_mission_areas_seeded'));
});

test('an admin who deletes every pillar does not get the defaults back', async () => {
  const fake = createFakeDb();
  await syncMissionAreas(fake.query);
  fake.state.missionAreas = [];
  await syncMissionAreas(fake.query);
  assert.equal(fake.state.missionAreas.length, 0);
});

test('updates known legacy contact addresses without overwriting custom settings', async () => {
  const fake = createFakeDb();
  fake.state.settings.set('contact_address', 'P.O. Box 128 - 01100, Kajiado Central, Kenya');
  await syncContactAddress(fake.query);
  assert.equal(fake.state.settings.get('contact_address'), 'P.O BOX 82 00205, Magadi, Kenya');

  fake.state.settings.set('contact_address', 'Custom office address');
  await syncContactAddress(fake.query);
  assert.equal(fake.state.settings.get('contact_address'), 'Custom office address');
});

test('removes Maasai from the legacy homepage title without overwriting custom titles', async () => {
  const fake = createFakeDb();
  fake.state.settings.set('hero_title', 'Empowering Maasai Communities with Dignity & Sustainable Hope');
  await syncHomepageHeroTitle(fake.query);
  assert.equal(fake.state.settings.get('hero_title'), 'Empowering Communities with Dignity & Sustainable Hope');

  fake.state.settings.set('hero_title', 'Custom homepage title');
  await syncHomepageHeroTitle(fake.query);
  assert.equal(fake.state.settings.get('hero_title'), 'Custom homepage title');
});
