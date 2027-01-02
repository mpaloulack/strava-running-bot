const path = require('path');
const fs = require('fs').promises;
const os = require('os');

jest.mock('../../src/utils/Logger', () => ({
  database: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
  memberAction: jest.fn()
}));

jest.mock('../../config/config', () => ({
  database: { path: '' },
  security: { encryptionKey: 'a'.repeat(64) }
}));

const config = require('../../config/config');
const dbConnection = require('../../src/database/connection');
const databaseManager = require('../../src/database/DatabaseManager');

// The aggregation is pure SQL (NULL handling, weighted sums), so a mocked db
// would prove nothing. Runs against a real migrated SQLite file.
describe('DatabaseManager monthly leaderboard (real SQLite)', () => {
  let testDataDir;
  let raw;
  let nextId;

  const addMember = (id, isActive = 1) => raw.prepare(`
    INSERT INTO members (athlete_id, discord_id, discord_user_id, is_active, athlete, provider)
    VALUES (?, ?, ?, ?, '{}', 'strava')
  `).run(id, `d${id}`, `d${id}`, isActive);

  const addRun = (run = {}) => {
    const r = {
      athlete: 1, type: 'Run', distance: 10000, time: 3000, elevation: 100, hr: 150,
      date: '2026-03-10T08:00:00Z', ...run
    };
    raw.prepare(`
      INSERT INTO activities (strava_activity_id, member_athlete_id, type, distance, moving_time, total_elevation_gain, average_heartrate, start_date_local)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(String(nextId++), r.athlete, r.type, r.distance, r.time, r.elevation, r.hr, r.date);
  };

  const totals = () => databaseManager.getDistanceTotals(
    '2026-03-01T00:00:00.000Z', '2026-04-01T00:00:00.000Z', ['Run', 'TrailRun', 'VirtualRun']
  );

  beforeEach(async () => {
    testDataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'db_leaderboard_test_'));
    config.database.path = path.join(testDataDir, 'test.db');
    databaseManager.isInitialized = false;
    await databaseManager.initialize();
    raw = dbConnection.getRawDb();
    nextId = 1;
    addMember(1);
  });

  afterEach(async () => {
    await dbConnection.close();
    databaseManager.isInitialized = false;
    await fs.rm(testDataDir, { recursive: true, force: true });
  });

  it('sums distance, time and elevation over running activities of the month', async () => {
    addRun();
    addRun({ type: 'TrailRun', distance: 20000, time: 9000, elevation: 800 });
    addRun({ type: 'Ride', distance: 50000 });
    addRun({ date: '2026-04-01T08:00:00Z' });

    expect(await totals()).toEqual([expect.objectContaining({
      athleteId: 1, totalDistanceM: 30000, activityCount: 2,
      totalMovingTimeS: 12000, timedDistanceM: 30000, totalElevationM: 900,
    })]);
  });

  it('weights heart rate by moving time and ignores runs without it', async () => {
    addRun({ time: 1000, hr: 180 });
    addRun({ time: 3000, hr: 140 });
    addRun({ time: 500, hr: null });
    addRun({ time: 500, hr: 0 });

    const [row] = await totals();
    expect(row.hrTimeS).toBe(4000);
    expect(row.hrBeatsWeighted / row.hrTimeS).toBe(150);
    expect(row.totalMovingTimeS).toBe(5000);
  });

  it('keeps distance of untimed runs out of the pace distance', async () => {
    addRun();
    addRun({ distance: 5000, time: null });
    addRun({ distance: 5000, time: 0 });

    const [row] = await totals();
    expect(row.totalDistanceM).toBe(20000);
    expect(row.timedDistanceM).toBe(10000);
    expect(row.totalMovingTimeS).toBe(3000);
  });

  it('returns null, not zero, when a metric was never recorded', async () => {
    addRun({ time: null, elevation: null, hr: null });

    const [row] = await totals();
    expect(row).toMatchObject({
      totalMovingTimeS: null, timedDistanceM: null, totalElevationM: null,
      hrTimeS: null, hrBeatsWeighted: null, maxHr: null,
    });
  });

  it('ranks by distance and excludes inactive members', async () => {
    addMember(2);
    addMember(3, 0);
    addRun();
    addRun({ athlete: 2, distance: 15000 });
    addRun({ athlete: 3, distance: 99000 });

    expect((await totals()).map(r => r.athleteId)).toEqual([2, 1]);
  });

  it('stores, exposes and clears a member max heart rate', async () => {
    addRun();
    expect((await databaseManager.getMemberByAthleteId(1)).maxHr).toBeNull();

    expect(await databaseManager.setMemberMaxHr(1, 196)).toBe(true);
    expect((await databaseManager.getMemberByAthleteId(1)).maxHr).toBe(196);
    expect((await totals())[0].maxHr).toBe(196);

    expect(await databaseManager.setMemberMaxHr(1, null)).toBe(true);
    expect((await databaseManager.getMemberByAthleteId(1)).maxHr).toBeNull();
  });

  it('reports false when setting max heart rate for an unknown member', async () => {
    expect(await databaseManager.setMemberMaxHr(424242, 190)).toBe(false);
  });

  describe('visibleOnly', () => {
    const rides = () => databaseManager.getDistanceTotals(
      '2026-03-01T00:00:00.000Z', '2026-04-01T00:00:00.000Z', ['Ride'], { visibleOnly: true }
    );
    const ride = (id, over = {}) => ({
      id, type: 'Ride', distance: 30000, moving_time: 3600, start_date_local: '2026-03-10T08:00:00Z', ...over
    });

    it('counts only rides known to be visible', async () => {
      await databaseManager.upsertActivity(1, ride('r1'));
      await databaseManager.upsertActivity(1, ride('r2', { private: true }));
      await databaseManager.upsertActivity(1, ride('r3', { hide_from_home: true }));
      addRun({ type: 'Ride' }); // stored before visibility was recorded

      expect(await rides()).toEqual([expect.objectContaining({ totalDistanceM: 30000, activityCount: 1 })]);
    });

    it('still counts a visible ride that was not posted', async () => {
      await databaseManager.upsertActivity(1, ride('r1'), 'strava', { posted: false });
      expect(await rides()).toHaveLength(1);
    });

    it('follows a ride whose visibility changes on a later sync', async () => {
      await databaseManager.upsertActivity(1, ride('r1'));
      await databaseManager.upsertActivity(1, ride('r1', { hide_from_home: true }));
      expect(await rides()).toEqual([]);
    });

    it('does not filter runs by default', async () => {
      await databaseManager.upsertActivity(1, ride('r1', { type: 'Run', private: true }));
      expect(await totals()).toHaveLength(1);
    });
  });
});
