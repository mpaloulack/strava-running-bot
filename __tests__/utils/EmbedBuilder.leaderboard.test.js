// EmbedBuilder.js requires the config module which calls process.exit when env
// vars are missing. Mock it so the test runs cleanly in CI.
jest.mock('../../config/config', () => ({
  server: { baseUrl: 'https://test.example.com' },
}));

const ActivityEmbedBuilder = require('../../src/utils/EmbedBuilder');

describe('ActivityEmbedBuilder.buildMonthlyLeaderboardEmbed', () => {
  it('builds an embed with rows sorted as provided', () => {
    const embed = ActivityEmbedBuilder.buildMonthlyLeaderboardEmbed({
      year: 2026,
      month: 3,
      entries: [
        { athleteId: 1, memberName: 'Alice', totalDistanceM: 156320, activityCount: 12 },
        { athleteId: 2, memberName: 'Bob', totalDistanceM: 142100, activityCount: 10 },
        { athleteId: 3, memberName: 'Carol', totalDistanceM: 89450, activityCount: 8 },
      ],
    });

    const json = embed.toJSON();
    expect(json.title).toMatch(/Monthly Running Leaderboard/i);
    expect(json.description).toContain('March 2026');

    // The leaderboard rows are rendered as fields or in description — assert
    // that all three names and their kilometre totals appear somewhere.
    const all = JSON.stringify(json);
    expect(all).toContain('Alice');
    expect(all).toContain('Bob');
    expect(all).toContain('Carol');
    expect(all).toContain('156.32');
    expect(all).toContain('142.10');
    expect(all).toContain('89.45');
  });

  it('uses 🥇🥈🥉 for the top three positions', () => {
    const embed = ActivityEmbedBuilder.buildMonthlyLeaderboardEmbed({
      year: 2026,
      month: 3,
      entries: [
        { athleteId: 1, memberName: 'A', totalDistanceM: 30000, activityCount: 3 },
        { athleteId: 2, memberName: 'B', totalDistanceM: 20000, activityCount: 2 },
        { athleteId: 3, memberName: 'C', totalDistanceM: 10000, activityCount: 1 },
      ],
    });
    const all = JSON.stringify(embed.toJSON());
    expect(all).toContain('🥇');
    expect(all).toContain('🥈');
    expect(all).toContain('🥉');
  });

  it('renders an empty-state message when there are no entries', () => {
    const embed = ActivityEmbedBuilder.buildMonthlyLeaderboardEmbed({
      year: 2026,
      month: 3,
      entries: [],
    });
    const json = embed.toJSON();
    const all = JSON.stringify(json);
    expect(all).toMatch(/no .* (run|activit)/i);
  });

  it('formats the month name for December correctly', () => {
    const embed = ActivityEmbedBuilder.buildMonthlyLeaderboardEmbed({
      year: 2025,
      month: 12,
      entries: [],
    });
    expect(embed.toJSON().description).toContain('December 2025');
  });

  describe('stats line', () => {
    const entry = (over = {}) => ({
      athleteId: 1, memberName: 'Alice', totalDistanceM: 156320, activityCount: 12,
      totalMovingTimeS: 49320, timedDistanceM: 156320, totalElevationM: 1240.4, avgHrPercent: 75.6,
      ...over,
    });
    const build = (entries) =>
      ActivityEmbedBuilder.buildMonthlyLeaderboardEmbed({ year: 2026, month: 3, entries }).toJSON();

    it('shows time, pace, elevation and heart rate under the runner', () => {
      expect(build([entry()]).description).toContain('⏱️ 13h42 · ⚡ 5:16/km · ⛰️ 1,240 m · ❤️ 76%');
    });

    it('omits the metrics that are missing', () => {
      const { description } = build([entry({ avgHrPercent: null, totalElevationM: null })]);
      expect(description).toContain('⏱️ 13h42 · ⚡ 5:16/km');
      expect(description).not.toMatch(/⛰️|❤️/);
    });

    it('adds no second line when nothing is known', () => {
      const { description } = build([entry({
        totalMovingTimeS: null, timedDistanceM: null, totalElevationM: null, avgHrPercent: null,
      })]);
      expect(description.endsWith('12 runs')).toBe(true);
    });

    it('keeps a genuine zero elevation', () => {
      expect(build([entry({ totalElevationM: 0 })]).description).toContain('⛰️ 0 m');
    });

    it('bases pace on timed distance only', () => {
      const { description } = build([entry({ timedDistanceM: 10000, totalMovingTimeS: 3000 })]);
      expect(description).toContain('5:00/km');
    });

    it('sums team time and elevation in the footer', () => {
      expect(build([entry(), entry({ memberName: 'Bob' })]).footer.text)
        .toBe('2 runners · 312.64 km total · 27h24 · 2,481 m D+');
    });

    it('stays within the embed limit and says how many runners were cut', () => {
      const { description, footer } = build(
        Array.from({ length: 80 }, (_, i) => entry({ memberName: `Runner ${i} ${'x'.repeat(25)}` }))
      );
      expect(description.length).toBeLessThanOrEqual(4096);
      const shown = (description.match(/Runner \d+/g) || []).length;
      expect(shown).toBeGreaterThan(20);
      expect(description).toContain(`and ${80 - shown} more`);
      expect(footer.text).toContain('80 runners');
    });
  });
});

describe('ActivityEmbedBuilder.buildYearlyLeaderboardEmbed', () => {
  it('labels the embed with the year and renders the same rows', () => {
    const json = ActivityEmbedBuilder.buildYearlyLeaderboardEmbed({
      year: 2026,
      entries: [{
        memberName: 'Alice', totalDistanceM: 1856320, activityCount: 212,
        totalMovingTimeS: 590400, timedDistanceM: 1856320, totalElevationM: 15240, avgHrPercent: 75,
      }],
    }).toJSON();

    expect(json.title).toBe('🏆 Yearly Running Leaderboard');
    expect(json.description).toContain('run in **2026**');
    expect(json.description).toContain('**1856.32 km** · 212 runs');
    expect(json.description).toContain('⏱️ 164h00 · ⚡ 5:18/km · ⛰️ 15,240 m · ❤️ 75%');
  });

  it('renders the empty state for a year without runs', () => {
    const json = ActivityEmbedBuilder.buildYearlyLeaderboardEmbed({ year: 2027, entries: [] }).toJSON();
    expect(json.description).toMatch(/2027[\s\S]*No running activities/);
  });
});

describe('cycling leaderboard embeds', () => {
  const entry = {
    memberName: 'Alice', totalDistanceM: 412300, activityCount: 12,
    totalMovingTimeS: 52200, timedDistanceM: 412300, totalElevationM: 3120, avgHrPercent: 68,
  };

  it('uses cycling wording and speed instead of pace', () => {
    const json = ActivityEmbedBuilder.buildMonthlyLeaderboardEmbed({
      sport: 'cycling', year: 2026, month: 12, entries: [entry],
    }).toJSON();

    expect(json.title).toBe('🏆 Monthly Cycling Leaderboard');
    expect(json.description).toContain('ridden in **December 2026**');
    expect(json.description).toContain('**412.30 km** · 12 rides');
    expect(json.description).toContain('⏱️ 14h30 · ⚡ 28.4 km/h · ⛰️ 3,120 m · ❤️ 68%');
    expect(json.footer.text).toMatch(/^1 rider ·/);
  });

  it('has its own empty state', () => {
    const json = ActivityEmbedBuilder.buildYearlyLeaderboardEmbed({ sport: 'cycling', year: 2026, entries: [] }).toJSON();
    expect(json.title).toBe('🏆 Yearly Cycling Leaderboard');
    expect(json.description).toContain('No cycling activities');
  });
});
