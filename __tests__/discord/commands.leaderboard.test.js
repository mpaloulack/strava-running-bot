// Focused test for the /leaderboard slash command handler.
// We mock the heavy collaborators so this stays a pure unit test.
jest.mock('../../src/utils/EmbedBuilder', () => ({
  buildMonthlyLeaderboardEmbed: jest.fn(() => ({ __mockEmbed: true })),
  buildYearlyLeaderboardEmbed: jest.fn(() => ({ __mockYearEmbed: true })),
}));

jest.mock('../../src/managers/LeaderboardManager', () => {
  const MockLeaderboardManager = jest.fn().mockImplementation(() => ({
    getMonthlyLeaderboard: jest.fn(),
  }));
  MockLeaderboardManager.getPreviousMonth = jest.fn(() => ({ year: 2026, month: 4 }));
  MockLeaderboardManager.getCurrentMonth = jest.fn(() => ({ year: 2026, month: 5 }));
  return MockLeaderboardManager;
});

jest.mock('../../src/managers/PBManager', () => jest.fn().mockImplementation(() => ({})));
jest.mock('../../src/managers/RaceManager', () => jest.fn().mockImplementation(() => ({})));

jest.mock('../../src/utils/Logger', () => ({
  discord: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

jest.mock('../../config/config', () => ({
  server: { baseUrl: 'https://test.example.com' },
}));

const DiscordCommands = require('../../src/discord/commands');
const ActivityEmbedBuilder = require('../../src/utils/EmbedBuilder');
const LeaderboardManager = require('../../src/managers/LeaderboardManager');

describe('DiscordCommands - /leaderboard', () => {
  let commands;
  let mockInteraction;
  let mockActivityProcessor;

  beforeEach(() => {
    jest.clearAllMocks();

    mockActivityProcessor = {
      memberManager: { getMemberByAthleteId: jest.fn() },
    };

    commands = new DiscordCommands(mockActivityProcessor);
    commands.leaderboardManager.getMonthlyLeaderboard = jest.fn().mockResolvedValue({
      year: 2026, month: 5, startDate: '', endDate: '',
      entries: [{ athleteId: 1, memberName: 'Alice', totalDistanceM: 50000, activityCount: 5 }],
    });

    mockInteraction = {
      commandName: 'leaderboard',
      options: {
        getString: jest.fn(),
        getInteger: jest.fn().mockReturnValue(null),
      },
      user: { tag: 'tester#0' },
      deferReply: jest.fn().mockResolvedValue(undefined),
      editReply: jest.fn().mockResolvedValue(undefined),
    };
  });

  const mockOptions = (values) =>
    mockInteraction.options.getString.mockImplementation(name => values[name] ?? null);

  test.each([
    ['getMonthlyLeaderboard', { sport: 'cycling' }, { month: 5 }],
    ['getYearlyLeaderboard', { sport: 'cycling', period: 'current_year' }, {}],
  ])('passes the chosen sport to %s', async (method, values, extra) => {
    mockOptions(values);
    commands.leaderboardManager[method] = jest.fn().mockResolvedValue({ sport: 'cycling', year: 2026, entries: [] });

    await commands.handleLeaderboardCommand(mockInteraction, mockInteraction.options);

    expect(commands.leaderboardManager[method]).toHaveBeenCalledWith({
      sport: 'cycling', year: 2026, ...extra, memberManager: mockActivityProcessor.memberManager,
    });
  });

  test('uses current month when no option is supplied', async () => {
    mockOptions({ period: null });

    await commands.handleLeaderboardCommand(mockInteraction, mockInteraction.options);

    expect(mockInteraction.deferReply).toHaveBeenCalled();
    expect(LeaderboardManager.getCurrentMonth).toHaveBeenCalled();
    expect(LeaderboardManager.getPreviousMonth).not.toHaveBeenCalled();
    expect(commands.leaderboardManager.getMonthlyLeaderboard).toHaveBeenCalledWith({
      sport: 'running', year: 2026, month: 5, memberManager: mockActivityProcessor.memberManager,
    });
    expect(ActivityEmbedBuilder.buildMonthlyLeaderboardEmbed).toHaveBeenCalled();
    expect(mockInteraction.editReply).toHaveBeenCalledWith({ embeds: [{ __mockEmbed: true }] });
  });

  test('uses previous month when option is "previous"', async () => {
    mockOptions({ period: 'previous' });

    await commands.handleLeaderboardCommand(mockInteraction, mockInteraction.options);

    expect(LeaderboardManager.getPreviousMonth).toHaveBeenCalled();
    expect(commands.leaderboardManager.getMonthlyLeaderboard).toHaveBeenCalledWith({
      sport: 'running', year: 2026, month: 4, memberManager: mockActivityProcessor.memberManager,
    });
  });

  test.each([['current_year', 2026], ['previous_year', 2025]])(
    'shows the yearly leaderboard for "%s"', async (choice, year) => {
      mockOptions({ period: choice });
      commands.leaderboardManager.getYearlyLeaderboard = jest.fn().mockResolvedValue({ year, entries: [] });

      await commands.handleLeaderboardCommand(mockInteraction, mockInteraction.options);

      expect(mockInteraction.options.getString).toHaveBeenCalledWith('period');
      expect(commands.leaderboardManager.getYearlyLeaderboard).toHaveBeenCalledWith({
        sport: 'running', year, memberManager: mockActivityProcessor.memberManager,
      });
      expect(commands.leaderboardManager.getMonthlyLeaderboard).not.toHaveBeenCalled();
      expect(mockInteraction.editReply).toHaveBeenCalledWith({ embeds: [{ __mockYearEmbed: true }] });
    }
  );

  test('shows a specific year, taking precedence over period', async () => {
    mockOptions({ period: 'previous' });
    mockInteraction.options.getInteger.mockReturnValue(2024);
    commands.leaderboardManager.getYearlyLeaderboard = jest.fn().mockResolvedValue({ year: 2024, entries: [] });

    await commands.handleLeaderboardCommand(mockInteraction, mockInteraction.options);

    expect(mockInteraction.options.getInteger).toHaveBeenCalledWith('year');
    expect(commands.leaderboardManager.getYearlyLeaderboard).toHaveBeenCalledWith({
      sport: 'running', year: 2024, memberManager: mockActivityProcessor.memberManager,
    });
    expect(commands.leaderboardManager.getMonthlyLeaderboard).not.toHaveBeenCalled();
  });

  test('accepts the current year but rejects a future one', async () => {
    commands.leaderboardManager.getYearlyLeaderboard = jest.fn().mockResolvedValue({ year: 2026, entries: [] });

    mockInteraction.options.getInteger.mockReturnValue(2026);
    await commands.handleLeaderboardCommand(mockInteraction, mockInteraction.options);
    expect(commands.leaderboardManager.getYearlyLeaderboard).toHaveBeenCalledTimes(1);

    mockInteraction.options.getInteger.mockReturnValue(2027);
    await commands.handleLeaderboardCommand(mockInteraction, mockInteraction.options);
    expect(commands.leaderboardManager.getYearlyLeaderboard).toHaveBeenCalledTimes(1);
    expect(mockInteraction.editReply).toHaveBeenLastCalledWith({
      content: expect.stringContaining('future'),
    });
  });

  test('offers month and year periods', () => {
    const json = commands.getCommands().find(c => c.name === 'leaderboard').toJSON();
    expect(json.options[0].name).toBe('period');
    expect(json.options[0].choices.map(c => c.value))
      .toEqual(['current', 'previous', 'current_year', 'previous_year']);
    expect(json.options[1]).toMatchObject({ name: 'year', required: false, min_value: 2000 });
    expect(json.options[2].choices.map(c => c.value)).toEqual(['running', 'cycling']);
  });

  test('replies with error message when the manager throws', async () => {
    mockOptions({ period: 'current' });
    commands.leaderboardManager.getMonthlyLeaderboard.mockRejectedValue(new Error('boom'));

    await commands.handleLeaderboardCommand(mockInteraction, mockInteraction.options);

    expect(mockInteraction.editReply).toHaveBeenCalledWith(
      expect.objectContaining({ content: expect.stringMatching(/failed/i) })
    );
  });

  test('dispatcher routes "leaderboard" command to the handler', async () => {
    const spy = jest.spyOn(commands, 'handleLeaderboardCommand').mockResolvedValue(undefined);
    mockInteraction.reply = jest.fn();
    await commands.handleCommand(mockInteraction);
    expect(spy).toHaveBeenCalledWith(mockInteraction, mockInteraction.options);
  });
});
