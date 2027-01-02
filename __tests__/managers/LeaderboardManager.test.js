const LeaderboardManager = require('../../src/managers/LeaderboardManager');

jest.mock('../../src/database/DatabaseManager', () => ({
  getDistanceTotals: jest.fn(),
}));

jest.mock('../../src/utils/Logger', () => ({
  database: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
  scheduler: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const databaseManager = require('../../src/database/DatabaseManager');

describe('LeaderboardManager', () => {
  let manager;
  let memberManager;

  beforeEach(() => {
    jest.clearAllMocks();
    manager = new LeaderboardManager();
    memberManager = {
      getMemberByAthleteId: jest.fn(),
    };
  });

  describe('getPreviousMonth', () => {
    it('returns the previous month in 1-12 form within the same year', () => {
      // now = March 15, 2026 (UTC month index 2)
      const now = new Date(Date.UTC(2026, 2, 15));
      expect(LeaderboardManager.getPreviousMonth(now)).toEqual({ year: 2026, month: 2 });
    });

    it('rolls back to December of the previous year when now is January', () => {
      const now = new Date(Date.UTC(2026, 0, 5));
      expect(LeaderboardManager.getPreviousMonth(now)).toEqual({ year: 2025, month: 12 });
    });

    it('handles December correctly (returns November of same year)', () => {
      const now = new Date(Date.UTC(2026, 11, 31));
      expect(LeaderboardManager.getPreviousMonth(now)).toEqual({ year: 2026, month: 11 });
    });

    it('defaults to the current process time when no argument is given', () => {
      const result = LeaderboardManager.getPreviousMonth();
      expect(typeof result.year).toBe('number');
      expect(result.month).toBeGreaterThanOrEqual(1);
      expect(result.month).toBeLessThanOrEqual(12);
    });
  });

  describe('getCurrentMonth', () => {
    it('returns current month in 1-12 form', () => {
      const now = new Date(Date.UTC(2026, 4, 18));
      expect(LeaderboardManager.getCurrentMonth(now)).toEqual({ year: 2026, month: 5 });
    });

    it('defaults to the current process time when no argument is given', () => {
      const result = LeaderboardManager.getCurrentMonth();
      expect(typeof result.year).toBe('number');
      expect(result.month).toBeGreaterThanOrEqual(1);
      expect(result.month).toBeLessThanOrEqual(12);
    });
  });

  describe('sport', () => {
    beforeEach(() => databaseManager.getDistanceTotals.mockResolvedValue([]));
    const lastQuery = () => databaseManager.getDistanceTotals.mock.calls.at(-1).slice(2);

    it('counts every run by default', async () => {
      const result = await manager.getMonthlyLeaderboard({ year: 2026, month: 3, memberManager });
      expect(result.sport).toBe('running');
      expect(lastQuery()).toEqual([['Run', 'TrailRun', 'VirtualRun'], { visibleOnly: false }]);
    });

    it.each(['getMonthlyLeaderboard', 'getYearlyLeaderboard'])(
      'counts only visible rides, without e-bikes, for cycling (%s)', async (method) => {
        const result = await manager[method]({ sport: 'cycling', year: 2026, month: 3, memberManager });
        expect(result.sport).toBe('cycling');
        const [types, options] = lastQuery();
        expect(types).toEqual(expect.arrayContaining(['Ride', 'VirtualRide']));
        expect(types).not.toContain('EBikeRide');
        expect(options).toEqual({ visibleOnly: true });
      }
    );
  });

  describe('getYearlyLeaderboard', () => {
    it('queries the whole calendar year and returns no month', async () => {
      databaseManager.getDistanceTotals.mockResolvedValue([
        { athleteId: 111, totalDistanceM: 1500000, activityCount: 150 },
      ]);
      memberManager.getMemberByAthleteId.mockResolvedValueOnce({ discordUser: { displayName: 'Alice' } });

      const result = await manager.getYearlyLeaderboard({ year: 2026, memberManager });

      const [startDate, endDate] = databaseManager.getDistanceTotals.mock.calls.at(-1);
      expect(startDate).toBe('2026-01-01T00:00:00.000Z');
      expect(endDate).toBe('2027-01-01T00:00:00.000Z');
      expect(result).toMatchObject({ year: 2026, startDate, endDate });
      expect(result).not.toHaveProperty('month');
      expect(result.entries[0]).toMatchObject({ memberName: 'Alice', totalDistanceM: 1500000 });
    });

    it('logs and rethrows when the database query fails', async () => {
      databaseManager.getDistanceTotals.mockRejectedValueOnce(new Error('connection lost'));
      const logger = require('../../src/utils/Logger');

      await expect(manager.getYearlyLeaderboard({ year: 2026, memberManager })).rejects.toThrow('connection lost');
      expect(logger.database.error).toHaveBeenCalledWith(
        'Failed to query yearly leaderboard totals',
        expect.objectContaining({ year: 2026, error: 'connection lost' })
      );
    });
  });

  describe('getMonthlyLeaderboard', () => {
    it('queries the right date window (UTC month boundaries) and run types', async () => {
      databaseManager.getDistanceTotals.mockResolvedValue([]);

      await manager.getMonthlyLeaderboard({ year: 2026, month: 3, memberManager });

      expect(databaseManager.getDistanceTotals).toHaveBeenCalledTimes(1);
      const [startDate, endDate, runTypes] = databaseManager.getDistanceTotals.mock.calls[0];
      expect(startDate).toBe('2026-03-01T00:00:00.000Z');
      expect(endDate).toBe('2026-04-01T00:00:00.000Z');
      expect(runTypes).toEqual(expect.arrayContaining(['Run', 'TrailRun', 'VirtualRun']));
    });

    it('rolls year boundary into next-January end date when month is December', async () => {
      databaseManager.getDistanceTotals.mockResolvedValue([]);

      await manager.getMonthlyLeaderboard({ year: 2026, month: 12, memberManager });

      const [startDate, endDate] = databaseManager.getDistanceTotals.mock.calls[0];
      expect(startDate).toBe('2026-12-01T00:00:00.000Z');
      expect(endDate).toBe('2027-01-01T00:00:00.000Z');
    });

    it('attaches member display names to each entry', async () => {
      databaseManager.getDistanceTotals.mockResolvedValue([
        { athleteId: 111, totalDistanceM: 50000, activityCount: 5 },
        { athleteId: 222, totalDistanceM: 30000, activityCount: 3 },
      ]);
      memberManager.getMemberByAthleteId
        .mockResolvedValueOnce({ discordUser: { displayName: 'Alice' }, athlete: { firstname: 'A', lastname: 'X' } })
        .mockResolvedValueOnce({ athlete: { firstname: 'Bob', lastname: 'Y' } });

      const result = await manager.getMonthlyLeaderboard({ year: 2026, month: 3, memberManager });

      const noStats = {
        totalMovingTimeS: null, timedDistanceM: null, totalElevationM: null, avgHrPercent: null,
      };
      expect(result.entries).toEqual([
        { athleteId: 111, totalDistanceM: 50000, activityCount: 5, memberName: 'Alice', ...noStats },
        { athleteId: 222, totalDistanceM: 30000, activityCount: 3, memberName: 'Bob Y', ...noStats },
      ]);
      expect(result.year).toBe(2026);
      expect(result.month).toBe(3);
    });

    it('falls back to "Unknown" when member lookup returns null', async () => {
      databaseManager.getDistanceTotals.mockResolvedValue([
        { athleteId: 999, totalDistanceM: 12000, activityCount: 1 },
      ]);
      memberManager.getMemberByAthleteId.mockResolvedValueOnce(null);

      const result = await manager.getMonthlyLeaderboard({ year: 2026, month: 3, memberManager });

      expect(result.entries[0].memberName).toBe('Unknown');
    });

    it('logs and rethrows when the database query fails', async () => {
      const dbError = new Error('connection lost');
      databaseManager.getDistanceTotals.mockRejectedValue(dbError);
      const logger = require('../../src/utils/Logger');

      await expect(
        manager.getMonthlyLeaderboard({ year: 2026, month: 3, memberManager })
      ).rejects.toThrow('connection lost');

      expect(logger.database.error).toHaveBeenCalledWith(
        'Failed to query monthly leaderboard totals',
        expect.objectContaining({ year: 2026, month: 3, error: 'connection lost' })
      );
    });

    it('returns empty entries array when no rows match', async () => {
      databaseManager.getDistanceTotals.mockResolvedValue([]);

      const result = await manager.getMonthlyLeaderboard({ year: 2026, month: 3, memberManager });

      expect(result.entries).toEqual([]);
    });

    it('coerces numeric strings from SQLite SUM/COUNT to numbers', async () => {
      databaseManager.getDistanceTotals.mockResolvedValue([
        { athleteId: 111, totalDistanceM: '50000.5', activityCount: '5' },
      ]);
      memberManager.getMemberByAthleteId.mockResolvedValueOnce({
        discordUser: { displayName: 'Alice' },
      });

      const result = await manager.getMonthlyLeaderboard({ year: 2026, month: 3, memberManager });

      expect(typeof result.entries[0].totalDistanceM).toBe('number');
      expect(result.entries[0].totalDistanceM).toBe(50000.5);
      expect(typeof result.entries[0].activityCount).toBe('number');
      expect(result.entries[0].activityCount).toBe(5);
    });

    describe('run stats', () => {
      const entryFor = async (row) => {
        databaseManager.getDistanceTotals.mockResolvedValue([
          { athleteId: 1, totalDistanceM: 30000, activityCount: 3, ...row },
        ]);
        memberManager.getMemberByAthleteId.mockResolvedValueOnce(null);
        const result = await manager.getMonthlyLeaderboard({ year: 2026, month: 3, memberManager });
        return result.entries[0];
      };

      it('passes time and elevation through as numbers', async () => {
        expect(await entryFor({
          totalMovingTimeS: '9000', timedDistanceM: '30000', totalElevationM: '412.5',
        })).toMatchObject({ totalMovingTimeS: 9000, timedDistanceM: 30000, totalElevationM: 412.5 });
      });

      it('keeps missing metrics null instead of coercing them to 0', async () => {
        expect(await entryFor({
          totalMovingTimeS: null, timedDistanceM: null, totalElevationM: null,
        })).toMatchObject({
          totalMovingTimeS: null, timedDistanceM: null, totalElevationM: null, avgHrPercent: null,
        });
      });

      it('computes average heart rate as a percentage of max', async () => {
        const entry = await entryFor({
          totalMovingTimeS: 1000, hrTimeS: 1000, hrBeatsWeighted: 147000, maxHr: 196,
        });
        expect(entry.avgHrPercent).toBe(75);
      });

      it('hides heart rate when the member has not set a max', async () => {
        const entry = await entryFor({
          totalMovingTimeS: 1000, hrTimeS: 1000, hrBeatsWeighted: 147000, maxHr: null,
        });
        expect(entry.avgHrPercent).toBeNull();
      });

      it.each([[500, 75], [499, null]])(
        'needs heart rate on at least half the running time (%i of 1000 s)',
        async (hrTimeS, expected) => {
          const entry = await entryFor({
            totalMovingTimeS: 1000, hrTimeS, hrBeatsWeighted: hrTimeS * 147, maxHr: 196,
          });
          expect(entry.avgHrPercent).toBe(expected);
        }
      );
    });
  });
});
