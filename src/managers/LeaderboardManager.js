const databaseManager = require('../database/DatabaseManager');
const logger = require('../utils/Logger');
const { LEADERBOARD_RUN_TYPES, LEADERBOARD_RIDE_TYPES } = require('../constants');

const SPORTS = {
  running: { types: LEADERBOARD_RUN_TYPES, visibleOnly: false },
  // Many members hide their rides, so those stay out of the public totals.
  cycling: { types: LEADERBOARD_RIDE_TYPES, visibleOnly: true },
};

// Below this share of running time with heart-rate data, a monthly average says
// more about which runs had a sensor than about the month.
const MIN_HR_TIME_COVERAGE = 0.5;

const toNumberOrNull = (value) => (value === null || value === undefined ? null : Number(value));

class LeaderboardManager {
  constructor() {
    this.databaseManager = databaseManager;
  }

  // 1-12 month of the calendar month preceding `now`, with year rollover.
  // Used by the cron job — on Jan 1 we want December of the previous year.
  static getPreviousMonth(now = new Date()) {
    const m0 = now.getUTCMonth();
    const y = now.getUTCFullYear();
    if (m0 === 0) return { year: y - 1, month: 12 };
    return { year: y, month: m0 };
  }

  static getCurrentMonth(now = new Date()) {
    return { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 };
  }

  // Time-weighted average heart rate as a percentage of the member's max, or
  // null when no max is set or too little of the month has heart-rate data.
  static averageHrPercent({ hrBeatsWeighted, hrTimeS, totalMovingTimeS, maxHr }) {
    if (!maxHr || !hrTimeS || hrTimeS < totalMovingTimeS * MIN_HR_TIME_COVERAGE) return null;
    return (hrBeatsWeighted / hrTimeS / maxHr) * 100;
  }

  // Returns { sport, year, month, startDate, endDate, entries: [...] }
  // where each entry is { athleteId, totalDistanceM, activityCount,
  // totalMovingTimeS, timedDistanceM, totalElevationM, avgHrPercent, memberName }
  // (the four stats are null when unavailable),
  // sorted DESC by totalDistanceM (the DB query orders for us).
  async getMonthlyLeaderboard({ sport = 'running', year, month, memberManager }) {
    const window = await this._rankWindow({
      sport,
      label: 'monthly',
      period: { year, month },
      start: new Date(Date.UTC(year, month - 1, 1)),
      end: new Date(Date.UTC(year, month, 1)),
      memberManager,
    });
    return { year, month, ...window };
  }

  // Same shape as getMonthlyLeaderboard, without `month`.
  async getYearlyLeaderboard({ sport = 'running', year, memberManager }) {
    const window = await this._rankWindow({
      sport,
      label: 'yearly',
      period: { year },
      start: new Date(Date.UTC(year, 0, 1)),
      end: new Date(Date.UTC(year + 1, 0, 1)),
      memberManager,
    });
    return { year, ...window };
  }

  async _rankWindow({ sport, label, period, start, end, memberManager }) {
    const startDate = start.toISOString();
    const endDate = end.toISOString();

    const { types, visibleOnly } = SPORTS[sport];

    let rows;
    try {
      rows = await this.databaseManager.getDistanceTotals(startDate, endDate, types, { visibleOnly });
    } catch (error) {
      logger.database.error(`Failed to query ${label} leaderboard totals`, {
        sport, ...period, error: error.message,
      });
      throw error;
    }

    const entries = await Promise.all(rows.map(async (row) => {
      const member = await memberManager.getMemberByAthleteId(row.athleteId);
      const memberName = member?.discordUser?.displayName
        || (member?.athlete ? `${member.athlete.firstname} ${member.athlete.lastname}`.trim() : null)
        || 'Unknown';
      return {
        athleteId: row.athleteId,
        totalDistanceM: Number(row.totalDistanceM),
        activityCount: Number(row.activityCount),
        totalMovingTimeS: toNumberOrNull(row.totalMovingTimeS),
        timedDistanceM: toNumberOrNull(row.timedDistanceM),
        totalElevationM: toNumberOrNull(row.totalElevationM),
        avgHrPercent: LeaderboardManager.averageHrPercent(row),
        memberName,
      };
    }));

    return { sport, startDate, endDate, entries };
  }
}

module.exports = LeaderboardManager;
