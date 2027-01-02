const config = require('../../config/config');
const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const ActivityFormatter = require('./ActivityFormatter');
const MapRenderer = require('../maps/MapRenderer');
const { INDOOR_SESSION_TYPES } = require('../constants');

// Discord caps descriptions at 4096 characters; keep room for "…and N more".
const LEADERBOARD_ROWS_BUDGET = 4050;

// Gym and racket sessions: distance and pace would only read "0.00 km" and "-".
const isSessionWithoutDistance = (activity) =>
  INDOOR_SESSION_TYPES.includes(activity.type) && !activity.distance;

const formatMetres = (metres) => `${Math.round(metres).toLocaleString('en-US')} m`;

const LEADERBOARD_LABELS = {
  running: {
    title: 'Running', verb: 'run', activity: 'run', person: 'runner',
    formatRate: (metres, seconds) => ActivityFormatter.formatPace(metres, seconds),
  },
  cycling: {
    title: 'Cycling', verb: 'ridden', activity: 'ride', person: 'rider',
    formatRate: (metres, seconds) => ActivityFormatter.formatSpeed(metres, seconds),
  },
};

/**
 * Shared utility for creating Discord embeds for activities
 */
class ActivityEmbedBuilder {
  
  /**
   * Create a Discord embed for an activity
   * @param {Object} activity - Processed activity data
   * @param {Object} options - Embed options
   * @param {string} options.type - 'posted' or 'latest'
   * @returns {EmbedBuilder} Discord embed
   */
  static createActivityEmbed(activity, options = {}) {
    const { type = 'posted' } = options;

    // Determine activity type for display (VirtualRide if it's a virtual ride)
    const displayType = ActivityFormatter.isVirtualRide(activity) ? 'VirtualRide' : activity.type;
    const activityIcon = ActivityFormatter.getActivityTypeIcon(displayType);

    // Add [Virtual] prefix for virtual rides
    const virtualPrefix = ActivityFormatter.isVirtualRide(activity) ? '[Virtual] ' : '';
    const activityTitle = `${activityIcon} ${virtualPrefix}${ActivityFormatter.escapeDiscordMarkdown(activity.name)}`;

    const embed = new EmbedBuilder()
      .setTitle(activityTitle)
      .setTimestamp(new Date(activity.start_date))
      .setURL(activity.url || `https://www.strava.com/activities/${activity.id}`);
    this._setEmbedColor(embed, activity, displayType);
    this._setEmbedThumbnail(embed, activity);
    this._setEmbedAuthorAndFooter(embed, activity, type);
    this._addActivityDescription(embed, activity);
    this._addCoreActivityFields(embed, activity, displayType);
    this._addOptionalActivityFields(embed, activity);
    this._addPBField(embed, activity);

    return embed;
  }

  /**
   * Build a ready-to-send Discord message payload for an activity: the embed
   * plus (when a route polyline is available) a locally-rendered map image
   * attached and wired up via `attachment://route.png`.
   *
   * Never throws on map rendering failure — `MapRenderer.renderRoute`
   * already swallows its own errors and returns `null`, and this method
   * guards defensively anyway so a map bug can never break message delivery.
   *
   * @param {Object} activity - Processed activity data
   * @param {Object} options - Embed options (see {@link createActivityEmbed})
   * @returns {Promise<{embeds: EmbedBuilder[], files: AttachmentBuilder[]}>} Discord.js message payload
   */
  static async createActivityMessage(activity, options = {}) {
    const embed = ActivityEmbedBuilder.createActivityEmbed(activity, options);
    const files = [];

    if (activity.map?.summary_polyline) {
      let mapBuffer;
      try {
        mapBuffer = await MapRenderer.instance.renderRoute(activity.map.summary_polyline, {
          // Attribution follows the data source: only Strava-sourced
          // activities carry the "Powered by Strava" logo.
          poweredByStrava: activity.provider !== 'intervals',
        });
      } catch (_error) {
        // MapRenderer never throws by contract, but don't let a route image
        // ever take down activity delivery.
        mapBuffer = null;
      }

      if (mapBuffer) {
        const attachment = new AttachmentBuilder(mapBuffer, { name: 'route.png' });
        embed.setImage('attachment://route.png');
        files.push(attachment);
      }
    }

    return { embeds: [embed], files };
  }

  /**
   * Set embed color based on activity type, PB status, or race flag
   * @param {EmbedBuilder} embed - Discord embed builder
   * @param {Object} activity - Activity data
   * @param {string} displayType - Display type (may be VirtualRide instead of Ride)
   */
  static _setEmbedColor(embed, activity, displayType) {
    const goldColor = '#D4AF37'; // Gold — used for races and new PBs
    const hasPB = activity.pbResults?.some(r => r.isNewPB);
    const color = (activity.isRace || hasPB) ? goldColor : ActivityFormatter.getActivityTypeColor(displayType);
    embed.setColor(color);
  }

  /**
   * Add Personal Best field when at least one new PB is detected
   * @param {EmbedBuilder} embed - Discord embed builder
   * @param {Object} activity - Activity data
   */
  static _addPBField(embed, activity) {
    const newPBs = activity.pbResults?.filter(r => r.isNewPB) ?? [];
    if (newPBs.length === 0) return;

    const PBManager = require('../managers/PBManager');
    const pbManager = new PBManager();

    const lines = newPBs.map(r => {
      const time = ActivityFormatter.formatTime(r.newPB.elapsedTime);
      const improvement = r.previousPB
        ? ` (${pbManager.formatTimeImprovement(r.previousPB.elapsed_time, r.newPB.elapsedTime)})`
        : ' (first)';
      return `**${r.category}** — ${time}${improvement}`;
    });

    embed.addFields([{
      name: '🏆 Personal Best',
      value: lines.join('\n'),
      inline: false,
    }]);
  }

  /**
   * Set embed thumbnail if activity is a race
   * @param {EmbedBuilder} embed - Discord embed builder
   * @param {Object} activity - Activity data
   */
  static _setEmbedThumbnail(embed, activity) {
    if (activity.isRace) {
      embed.setThumbnail(`${config.server.baseUrl}/static/checked-flag.png`); // Finish Race Icon
    }
  }

  /**
   * Set embed author and footer based on type
   * @param {EmbedBuilder} embed - Discord embed builder
   * @param {Object} activity - Activity data
   * @param {string} type - Embed type
   */
  static _setEmbedAuthorAndFooter(embed, activity, type) {
    let authorName = 'Unknown Athlete';
    let iconURL;

    if (activity.athlete) {
      if (activity.athlete.discordUser?.displayName) {
        authorName = activity.athlete.discordUser.displayName;
      } else if (activity.athlete.firstname && activity.athlete.lastname) {
        authorName = `${activity.athlete.firstname} ${activity.athlete.lastname}`;
      }
      iconURL = activity.athlete.discordUser?.avatarURL ?? activity.athlete.profile_medium;
    }

    const isIntervals = activity.provider === 'intervals';

    if (type === 'latest') {
      embed.setAuthor({
        name: `${authorName} - Last Activity`,
        iconURL: iconURL,
      });
      embed.setFooter({
        text: isIntervals ? 'Latest Activity • Powered by intervals.icu' : 'Latest Activity • Powered by Strava',
      });
    } else {
      embed.setAuthor({
        name: authorName,
        iconURL: iconURL,
      });
      embed.setFooter({
        text: isIntervals ? 'Powered by intervals.icu' : 'Powered by Strava',
      });
    }
  }

  /**
   * Add activity description if available
   * @param {EmbedBuilder} embed - Discord embed builder
   * @param {Object} activity - Activity data
   */
  static _addActivityDescription(embed, activity) {
    if (activity.description) {
      embed.setDescription(ActivityFormatter.escapeDiscordMarkdown(activity.description));
    }
  }

  /**
   * Add core activity fields (distance, time, pace)
   * @param {EmbedBuilder} embed - Discord embed builder
   * @param {Object} activity - Activity data
   * @param {string} displayType - Display type (may be VirtualRide instead of Ride)
   */
  static _addCoreActivityFields(embed, activity, displayType) {
    const activity_time = activity.isRace ? activity.elapsed_time : activity.moving_time;
    const time = {
      name: '⏱️ Time',
      value: ActivityFormatter.formatTime(activity_time),
      inline: true,
    };
    if (isSessionWithoutDistance(activity)) {
      embed.addFields([time]);
      return;
    }

    embed.addFields([
      {
        name: '📏 Distance',
        value: ActivityFormatter.formatDistance(activity.distance),
        inline: true,
      },
      time
    ]);
    // Strava's legacy `type` reports trail runs as plain 'Run', but
    // intervals.icu sends 'TrailRun'/'VirtualRun' literally — all run-like
    // types get a pace field.
    if (['Run', 'TrailRun', 'VirtualRun', 'Walk'].includes(activity.type)) {
      embed.addFields([
        {
          name: '🏃 Pace',
          value: ActivityFormatter.formatPace(activity.distance, activity_time),
          inline: true,
        },
      ]);
    } else if (activity.type === 'Ride' || displayType === 'VirtualRide') {
      embed.addFields([
        {
          name: '🚴 Speed',
          value: ActivityFormatter.formatSpeed(activity.distance, activity_time),
          inline: true,
        },
      ]);
    }
  }

  /**
   * Add optional activity fields (GAP, heart rate, elevation)
   * @param {EmbedBuilder} embed - Discord embed builder
   * @param {Object} activity - Activity data
   */
  static _addOptionalActivityFields(embed, activity) {
    if (activity.gap_pace && !isSessionWithoutDistance(activity)) {
      embed.addFields([{
        name: '📈 Grade Adjusted Pace',
        value: activity.gap_pace,
        inline: true,
      }]);
    }

    if (activity.average_heartrate) {
      embed.addFields([{
        name: '❤️ Avg Heart Rate',
        value: `${Math.round(activity.average_heartrate)} bpm`,
        inline: true,
      }]);
    }

    if (activity.total_elevation_gain > 10) {
      embed.addFields([{
        name: '⛰️ Elevation Gain',
        value: `${Math.round(activity.total_elevation_gain)}m`,
        inline: true,
      }]);
    }
  }

  /**
   * Second line of a leaderboard row. Metrics we don't have are left out.
   * @param {Object} entry - Leaderboard entry
   * @param {Function} formatRate - Formats (metres, seconds) as a pace or speed
   * @returns {string} Stats joined by separators, empty when none is available
   */
  static _leaderboardStats({ totalMovingTimeS, timedDistanceM, totalElevationM, avgHrPercent }, formatRate) {
    const stats = [];
    if (totalMovingTimeS && timedDistanceM) {
      stats.push(
        `⏱️ ${ActivityFormatter.formatDuration(totalMovingTimeS)}`,
        `⚡ ${formatRate(timedDistanceM, totalMovingTimeS)}`
      );
    }
    if (Number.isFinite(totalElevationM)) stats.push(`⛰️ ${formatMetres(totalElevationM)}`);
    if (Number.isFinite(avgHrPercent)) stats.push(`❤️ ${Math.round(avgHrPercent)}%`);
    return stats.join(' · ');
  }

  /**
   * Build the leaderboard embed for a month.
   * @param {{sport: string, year: number, month: number, entries: Array<Object>}} data - Result of LeaderboardManager.getMonthlyLeaderboard
   * @returns {EmbedBuilder}
   */
  static buildMonthlyLeaderboardEmbed({ sport, year, month, entries }) {
    const periodLabel = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-US', {
      month: 'long', year: 'numeric', timeZone: 'UTC',
    });
    return ActivityEmbedBuilder._buildLeaderboardEmbed('Monthly', periodLabel, entries, sport);
  }

  /**
   * Build the leaderboard embed for a calendar year.
   * @param {{sport: string, year: number, entries: Array<Object>}} data - Result of LeaderboardManager.getYearlyLeaderboard
   * @returns {EmbedBuilder}
   */
  static buildYearlyLeaderboardEmbed({ sport, year, entries }) {
    return ActivityEmbedBuilder._buildLeaderboardEmbed('Yearly', String(year), entries, sport);
  }

  /**
   * Build an embed listing members ranked by total distance.
   * Rows go into the description (4096-char budget) rather than a single field
   * (1024-char limit) so the embed scales to a few dozen runners; rows past
   * the budget are replaced by an "and N more" line.
   * @param {string} frequency - 'Monthly' or 'Yearly'
   * @param {string} periodLabel - Human-readable period, e.g. "March 2026"
   * @param {Array<Object>} entries - Leaderboard entries, already ranked
   * @param {string} [sport] - 'running' or 'cycling'
   * @returns {EmbedBuilder}
   */
  static _buildLeaderboardEmbed(frequency, periodLabel, entries, sport = 'running') {
    const labels = LEADERBOARD_LABELS[sport];
    const plural = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`;
    const heading = `Total kilometres ${labels.verb} in **${periodLabel}**\n`;
    const embed = new EmbedBuilder()
      .setTitle(`🏆 ${frequency} ${labels.title} Leaderboard`)
      .setColor('#D4AF37')
      .setTimestamp();

    if (!entries || entries.length === 0) {
      embed.setDescription(`${heading}\n📭 No ${sport} activities recorded for any team member.`);
      return embed;
    }

    const medal = (i) => (i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `**${i + 1}.**`);
    const lines = entries.map((entry, i) => {
      const km = (entry.totalDistanceM / 1000).toFixed(2);
      const count = plural(entry.activityCount, labels.activity);
      const stats = ActivityEmbedBuilder._leaderboardStats(entry, labels.formatRate);
      // Discord trims ordinary leading spaces, hence the em spaces.
      return `${medal(i)} ${entry.memberName} — **${km} km** · ${count}${stats ? `\n\u2003\u2003${stats}` : ''}`;
    });

    let description = heading;
    let shown = 0;
    for (const line of lines) {
      if (description.length + line.length + 1 > LEADERBOARD_ROWS_BUDGET) break;
      description += `\n${line}`;
      shown++;
    }
    if (shown < lines.length) description += `\n…and ${lines.length - shown} more`;
    embed.setDescription(description);

    const sum = (key) => entries.reduce((total, e) => total + (e[key] || 0), 0);
    const footer = [
      plural(entries.length, labels.person),
      `${(sum('totalDistanceM') / 1000).toFixed(2)} km total`,
    ];
    if (sum('totalMovingTimeS') > 0) footer.push(ActivityFormatter.formatDuration(sum('totalMovingTimeS')));
    if (sum('totalElevationM') > 0) footer.push(`${formatMetres(sum('totalElevationM'))} D+`);
    embed.setFooter({ text: footer.join(' · ') });

    return embed;
  }
}

module.exports = ActivityEmbedBuilder;