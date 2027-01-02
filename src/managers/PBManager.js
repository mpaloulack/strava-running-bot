const databaseManager = require('../database/DatabaseManager');
const logger = require('../utils/Logger');
const ActivityFormatter = require('../utils/ActivityFormatter');
const BestEffortCalculator = require('../utils/BestEffortCalculator');
const { PB_EFFORT_LABELS, SUPPORTED_PB_TYPES, SYNCED_TYPES, CATEGORY_DISTANCES, PB_DISTANCE_TOLERANCE_PERCENT } = require('../constants');

class PBManager {
  constructor() {
    this.databaseManager = databaseManager;
  }

  async initialize() {
    // Database manager is initialized by the main application
  }

  /**
   * Extract and normalize best_efforts from a Strava activity detail response.
   * Only processes Run activities. Returns [] for all other types or missing data.
   * @param {Object} activity - Full Strava activity object
   * @returns {Array} Normalized effort objects
   */
  extractBestEfforts(activity) {
    if (!activity) return [];
    if (!SUPPORTED_PB_TYPES.includes(activity.type)) return [];

    const activityDate = activity.start_date
      ? activity.start_date.substring(0, 10)
      : new Date().toISOString().substring(0, 10);

    // Phase 1: real Strava best_efforts
    const foundCategories = new Set();
    const results = [];

    for (const effort of (activity.best_efforts ?? [])) {
      const category = PB_EFFORT_LABELS[effort.name];
      if (!category) continue;
      foundCategories.add(category);
      results.push({
        category,
        distanceM: effort.distance,
        elapsedTime: effort.elapsed_time,
        movingTime: effort.moving_time,
        activityId: activity.id,
        activityName: activity.name || null,
        activityDate,
      });
    }

    // Phase 2: near-miss synthesis — synthesize a PB category entry when
    // the activity total distance is within tolerance of a standard distance
    // that Strava did not report (e.g. 4.99km run → synthesize "5K" entry)
    if (activity.distance > 0) {
      for (const [category, canonicalMeters] of Object.entries(CATEGORY_DISTANCES)) {
        if (foundCategories.has(category)) continue;
        const diff = Math.abs(activity.distance - canonicalMeters) / canonicalMeters;
        if (diff <= PB_DISTANCE_TOLERANCE_PERCENT) {
          results.push({
            category,
            distanceM: activity.distance,
            elapsedTime: activity.elapsed_time,
            movingTime: activity.moving_time,
            activityId: activity.id,
            activityName: activity.name || null,
            activityDate,
            isSynthetic: true,
          });
        }
      }
    }

    return results;
  }

  /**
   * Check each best_effort in the activity and update DB if it's a new PB.
   * @param {number} athleteId - Strava athlete ID
   * @param {Object} activity - Full Strava activity object
   * @returns {Array} Results array: [{isNewPB, category, previousPB, newPB}]
   */
  async checkAndUpdatePBs(athleteId, activity) {
    const efforts = this.extractBestEfforts(activity);
    if (efforts.length === 0) return [];
    return this.checkAndUpdatePBsFromEfforts(athleteId, efforts);
  }

  async checkAndUpdatePBsFromEfforts(athleteId, efforts) {
    if (efforts.length === 0) return [];

    const results = [];

    for (const effort of efforts) {
      try {
        const existing = await this.databaseManager.getPersonalBest(athleteId, effort.category);

        // Fast-path: if we already have a PB at least as fast, this effort
        // can't beat it. Safe under concurrency — a concurrent writer can only
        // improve the PB further, which doesn't suddenly make a slower effort
        // become a PB.
        if (existing && effort.elapsedTime >= existing.elapsed_time) {
          results.push({ isNewPB: false, category: effort.category, previousPB: existing, newPB: null });
          continue;
        }

        // upsertPersonalBest is now atomic — the conditional `setWhere`
        // inside SQLite serialises concurrent writes. So even if two callers
        // both pass the fast-path above, only one will actually overwrite the
        // row, and the DB ends up in a consistent "fastest wins" state.
        await this.databaseManager.upsertPersonalBest(athleteId, effort);

        results.push({
          isNewPB: true,
          category: effort.category,
          previousPB: existing || null,
          newPB: effort,
        });

        logger.database.info('New personal best recorded', {
          athleteId,
          category: effort.category,
          elapsedTime: effort.elapsedTime,
          improvement: existing ? this.formatTimeImprovement(existing.elapsed_time, effort.elapsedTime) : 'first',
        });
      } catch (error) {
        logger.database.error('Failed to process PB for effort', {
          athleteId,
          category: effort.category,
          error: error.message,
        });
      }
    }

    return results;
  }

  /**
   * Get all PBs for a member by athlete ID, ordered by distance ascending.
   * @param {number} athleteId
   * @returns {Array}
   */
  async getMemberPBs(athleteId) {
    return await this.databaseManager.getPersonalBestsByAthleteId(athleteId);
  }

  /**
   * Get all PBs for a member by Discord user ID.
   * @param {string} discordUserId
   * @returns {Array}
   */
  async getMemberPBsByDiscordId(discordUserId) {
    const member = await this.databaseManager.getMemberByDiscordId(discordUserId);
    if (!member?.isActive) return [];
    return this.getMemberPBs(member.athleteId);
  }

  /**
   * Sync PBs from a window of Strava history for a member.
   *
   * Strava's /athlete/activities endpoint always returns results in descending
   * chronological order (most recent first). We walk backwards through time by
   * setting `before` to the start_date of the oldest activity on each page, until
   * either no more activities are returned or we cross the `after` lower bound.
   *
   * The `before` cursor is persisted in the settings table so the sync can resume
   * after an interruption (bot restart, rate-limit pause, transient error).
   *
   * @param {string} discordUserId
   * @param {string} accessToken
   * @param {Object} stravaAPI - StravaAPI instance with getAthleteActivities / getActivity
   * @param {Function} [progressCb] - Called with page number every 5 pages
   * @param {number} [afterTs] - Unix epoch lower bound (default: Jan 1 of current year)
   * @param {number} [beforeTs] - Unix epoch upper bound (default: now). Used to bound a closed
   *   window such as a specific past calendar month.
   * @returns {{ processed: number, updated: number, errors: number }}
   */
  async syncFromHistory(discordUserId, accessToken, stravaAPI, progressCb, afterTs = null, beforeTs = null) {
    const member = await this.databaseManager.getMemberByDiscordId(discordUserId);
    if (!member?.isActive) {
      return { processed: 0, updated: 0, errors: 0 };
    }

    // Default lower bound: Jan 1 of the current year in UTC. Local-timezone
    // anchoring silently drops the first N hours of Jan 1 in UTC depending on
    // the server's TZ offset.
    const after = afterTs ?? Math.floor(Date.UTC(new Date().getUTCFullYear(), 0, 1) / 1000);
    const initialBefore = beforeTs ?? Math.floor(Date.now() / 1000);
    // Cursor key must be stable across invocations for resume to work — derive
    // it from the floor of `after` rounded to the day so that two invocations
    // a few seconds apart resolve to the same key. Mix in the upper bound when
    // an explicit one was supplied so a chosen-month sync doesn't collide with
    // an open-ended sync sharing the same `after`.
    const afterDayKey = Math.floor(after / 86400);
    const cursorKey = beforeTs !== null && beforeTs !== undefined
      ? `pb_sync_cursor_${discordUserId}_${afterDayKey}_${Math.floor(beforeTs / 86400)}`
      : `pb_sync_cursor_${discordUserId}_${afterDayKey}`;

    // Read checkpoint: this is the `before` upper bound at which we stopped.
    // On first run we anchor at "now" — Strava's /athlete/activities returns
    // ASC when only `after` is set and DESC when both `before` and `after` are
    // set. We rely on DESC for the backward-walk cursor, so `before` must
    // always be provided.
    let savedCursor = null;
    try {
      savedCursor = await this.databaseManager.settingsManager.getSetting(cursorKey, null);
    } catch (cursorReadErr) {
      logger.database.warn('Failed to read PB sync cursor, starting from beginning', { discordUserId, error: cursorReadErr.message });
    }
    let beforeCursor = savedCursor ? parseInt(savedCursor, 10) : initialBefore;

    const startTime = Date.now();
    let page = 1;
    let processed = 0;
    let updated = 0;
    let errors = 0;

    logger.database.info('PB sync started', {
      discordUserId,
      athleteId: member.athleteId,
      after: new Date(after * 1000).toISOString(),
      resumingFromCursor: savedCursor ? new Date(beforeCursor * 1000).toISOString() : null,
    });

    while (true) {
      const activities = await stravaAPI.getAthleteActivities(accessToken, 1, 100, beforeCursor, after);
      if (!activities?.length) break;

      const runCount = activities.filter(a => SUPPORTED_PB_TYPES.includes(a.type)).length;
      logger.database.info('PB sync page fetched', { discordUserId, page, total: activities.length, runs: runCount });

      for (const summary of activities) {
        if (!SYNCED_TYPES.includes(summary.type)) continue;

        logger.database.info('PB sync processing activity', {
          discordUserId,
          activityId: summary.id,
          name: summary.name,
          date: summary.start_date,
        });

        try {
          const detail = await stravaAPI.getActivity(summary.id, accessToken);
          const results = await this.checkAndUpdatePBs(member.athleteId, detail);
          if (results.length === 0) {
            logger.database.info('PB sync activity has no best efforts', { discordUserId, activityId: summary.id });
          }

          // Collect PR categories from best_efforts where pr_rank === 1
          const prCategories = (detail.best_efforts || [])
            .filter(e => e.pr_rank === 1 && PB_EFFORT_LABELS[e.name])
            .map(e => PB_EFFORT_LABELS[e.name]);
          const detailWithPR = {
            ...detail,
            pr_categories: prCategories.length > 0 ? JSON.stringify(prCategories) : null,
          };

          try {
            // The same outing may already be stored under its intervals.icu
            // id, if the member used that provider at the time.
            const duplicate = await this.databaseManager.findDuplicateActivity(
              member.athleteId, detail.start_date_local, summary.id, 'strava'
            );
            if (!duplicate) {
              await this.databaseManager.upsertActivity(member.athleteId, detailWithPR);
            }
          } catch (saveError) {
            logger.database.error('Failed to save activity to DB', {
              activityId: summary.id,
              error: saveError.message,
            });
          }
          processed++;
          updated += results.filter(r => r.isNewPB).length;
        } catch (error) {
          errors++;
          logger.database.error('Error syncing activity PBs', {
            activityId: summary.id,
            error: error.message,
          });
        }

        // Small delay between requests to respect rate limits
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      // Advance the cursor backwards. Strava's documented order is DESC, but
      // empirically it has returned ASC when `before` was omitted, and we'd
      // rather not depend on positional assumptions. Compute the minimum
      // start_date across the page and step strictly past it.
      const timestamps = activities
        .map(a => (a.start_date ? new Date(a.start_date).getTime() : null))
        .filter(t => Number.isFinite(t));
      if (timestamps.length > 0) {
        const oldestTs = Math.floor(Math.min(...timestamps) / 1000);
        beforeCursor = oldestTs - 1;
        try {
          await this.databaseManager.settingsManager.setSetting(
            cursorKey,
            String(beforeCursor),
            'PB sync resume checkpoint (before-cursor unix seconds)'
          );
        } catch (cursorWriteErr) {
          logger.database.warn('Failed to save PB sync checkpoint', { discordUserId, error: cursorWriteErr.message });
        }
        logger.database.info('PB sync checkpoint saved', {
          discordUserId,
          page,
          checkpoint: new Date(beforeCursor * 1000).toISOString(),
        });
      } else {
        // No usable start_date on the page — can't safely advance. Stop to avoid loop.
        break;
      }

      if (page % 5 === 0 && typeof progressCb === 'function') {
        progressCb(page);
      }

      page++;
    }

    // Clear checkpoint on successful completion
    try {
      await this.databaseManager.settingsManager.deleteSetting(cursorKey);
    } catch (cursorDeleteErr) {
      logger.database.warn('Failed to clear PB sync cursor', { discordUserId, error: cursorDeleteErr.message });
    }

    logger.database.info('PB sync complete', {
      discordUserId,
      athleteId: member.athleteId,
      pages: page - 1,
      processed,
      updated,
      errors,
      durationMs: Date.now() - startTime,
    });

    return { processed, updated, errors };
  }

  /**
   * Sync PBs from a window of intervals.icu history for a member.
   *
   * Unlike Strava's paged /athlete/activities, intervals.icu's
   * /athlete/0/activities endpoint returns the ENTIRE oldest..newest window in
   * a single call — there's no page-by-page cursor state to persist, so this
   * method intentionally does not touch the pb_sync_cursor_* settings that
   * syncFromHistory uses to resume an interrupted Strava backward-walk.
   *
   * intervals.icu doesn't expose Strava-style `best_efforts` on activities, so
   * PBs are derived by fetching minimal time/distance streams per Run activity
   * and synthesizing efforts via BestEffortCalculator — the same technique the
   * live intervals.icu poll path (ActivityProcessor) uses.
   *
   * @param {string} discordUserId
   * @param {string} apiKey - intervals.icu personal API key
   * @param {Object} intervalsAPI - IntervalsAPI instance with getAthleteActivities / getActivityStreams
   * @param {Function} [progressCb] - Called with the count of Run activities processed so far, every 5
   * @param {number} [afterTs] - Unix epoch lower bound (default: Jan 1 of current year)
   * @param {number} [beforeTs] - Unix epoch upper bound (default: open-ended / now)
   * @returns {{ processed: number, updated: number, errors: number }}
   */
  async syncFromIntervalsHistory(discordUserId, apiKey, intervalsAPI, progressCb, afterTs = null, beforeTs = null) {
    const member = await this.databaseManager.getMemberByDiscordId(discordUserId);
    if (!member?.isActive) {
      return { processed: 0, updated: 0, errors: 0 };
    }

    // Same default lower bound as the Strava path: Jan 1 of the current year, UTC.
    const after = afterTs ?? Math.floor(Date.UTC(new Date().getUTCFullYear(), 0, 1) / 1000);
    const oldest = new Date(after * 1000).toISOString();
    // No upper bound means "up to now" — leave `newest` undefined so the
    // intervals.icu client omits the param rather than guessing a "now" ISO string.
    const newest = beforeTs ? new Date(beforeTs * 1000).toISOString() : undefined;

    const startTime = Date.now();
    let processed = 0;
    let updated = 0;
    let errors = 0;

    logger.database.info('Intervals PB sync started', {
      discordUserId,
      athleteId: member.athleteId,
      oldest,
      newest: newest ?? null,
    });

    const activities = await intervalsAPI.getAthleteActivities(apiKey, oldest, newest);

    if (activities?.length) {
      const runCount = activities.filter(a => SUPPORTED_PB_TYPES.includes(a.type)).length;
      logger.database.info('Intervals PB sync activities fetched', {
        discordUserId,
        total: activities.length,
        runs: runCount,
      });

      let runIndex = 0;
      for (const activity of activities) {
        if (!SUPPORTED_PB_TYPES.includes(activity.type)) continue;
        runIndex++;

        logger.database.info('Intervals PB sync processing activity', {
          discordUserId,
          activityId: activity.id,
          name: activity.name,
          date: activity.start_date_local,
        });

        try {
          // Streams are best-effort — a single activity's streams failing to
          // fetch (e.g. a manual entry with no streams) must not abort the sync.
          let streams = null;
          try {
            streams = await intervalsAPI.getActivityStreams(activity.id, apiKey, ['time', 'distance']);
          } catch (streamsError) {
            logger.database.warn('Intervals PB sync failed to fetch streams for activity', {
              discordUserId,
              activityId: activity.id,
              error: streamsError.message,
            });
          }

          const efforts = streams ? BestEffortCalculator.synthesizeBestEfforts(streams) : [];
          if (efforts.length > 0) {
            const results = await this.checkAndUpdatePBs(member.athleteId, { ...activity, best_efforts: efforts });
            updated += results.filter(r => r.isNewPB).length;
          } else {
            logger.database.info('Intervals PB sync activity has no synthesized best efforts', {
              discordUserId,
              activityId: activity.id,
            });
          }

          // Cross-provider dedup: skip the upsert if this same physical run
          // already exists under a Strava id (e.g. the member switched
          // providers) — but PB-checking above still ran unconditionally.
          try {
            const duplicate = await this.databaseManager.findDuplicateActivity(
              member.athleteId, activity.start_date_local, activity.id, 'intervals'
            );
            if (!duplicate) {
              await this.databaseManager.upsertActivity(member.athleteId, activity, 'intervals');
            }
          } catch (saveError) {
            logger.database.error('Failed to save intervals activity to DB', {
              activityId: activity.id,
              error: saveError.message,
            });
          }

          processed++;
        } catch (error) {
          errors++;
          logger.database.error('Error syncing intervals activity PBs', {
            activityId: activity.id,
            error: error.message,
          });
        }

        // Small delay between requests to be polite — the rate limiter also protects us.
        await new Promise(resolve => setTimeout(resolve, 150));

        if (runIndex % 5 === 0 && typeof progressCb === 'function') {
          progressCb(runIndex);
        }
      }
    }

    logger.database.info('Intervals PB sync complete', {
      discordUserId,
      athleteId: member.athleteId,
      processed,
      updated,
      errors,
      durationMs: Date.now() - startTime,
    });

    return { processed, updated, errors };
  }

  /**
   * Format PBs into Discord embed fields.
   * @param {Array} pbs - PB rows from DB
   * @param {string} athleteName
   * @returns {Array} Discord embed field objects
   */
  formatPBsForEmbed(pbs, athleteName) {
    if (!pbs?.length) return [];

    const MAX_FIELD_VALUE = 1024;

    const lines = pbs.map(pb => {
      const time = ActivityFormatter.formatTime(pb.elapsed_time);
      const pace = pb.distance_m > 0
        ? ActivityFormatter.formatPace(pb.distance_m, pb.elapsed_time)
        : null;
      const base = pace
        ? `**${pb.category}** — ${time} (${pace})`
        : `**${pb.category}** — ${time}`;
      const validId = pb.strava_activity_id && pb.strava_activity_id !== 'undefined';
      if (validId) {
        return `${base} · [↗](https://www.strava.com/activities/${pb.strava_activity_id})`;
      }
      return base;
    });

    // Split into multiple fields if the combined value would exceed Discord's limit
    const fields = [];
    let chunk = [];
    let chunkLength = 0;

    for (const line of lines) {
      const added = (chunk.length > 0 ? 1 : 0) + line.length;
      if (chunkLength + added > MAX_FIELD_VALUE && chunk.length > 0) {
        fields.push({
          name: fields.length === 0 ? `🏆 Personal Bests — ${athleteName}` : '\u200b',
          value: chunk.join('\n'),
          inline: false,
        });
        chunk = [];
        chunkLength = 0;
      }
      chunk.push(line);
      chunkLength += added;
    }

    if (chunk.length > 0) {
      fields.push({
        name: fields.length === 0 ? `🏆 Personal Bests — ${athleteName}` : '\u200b',
        value: chunk.join('\n'),
        inline: false,
      });
    }

    return fields;
  }

  /**
   * Format the time improvement between two elapsed times.
   * @param {number} prevTime - Previous elapsed time in seconds
   * @param {number} newTime - New elapsed time in seconds
   * @returns {string} e.g. "-1:23"
   */
  formatTimeImprovement(prevTime, newTime) {
    const diff = prevTime - newTime;
    const sign = diff >= 0 ? '-' : '+';
    const absDiff = Math.abs(diff);
    const minutes = Math.floor(absDiff / 60);
    const seconds = absDiff % 60;
    return `${sign}${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
}

module.exports = PBManager;
