jest.mock('../../src/managers/PBManager', () => jest.fn().mockImplementation(() => ({})));
jest.mock('../../src/managers/RaceManager', () => jest.fn().mockImplementation(() => ({})));
jest.mock('../../src/managers/LeaderboardManager', () => jest.fn().mockImplementation(() => ({})));
jest.mock('../../src/utils/Logger', () => ({
  discord: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));
jest.mock('../../config/config', () => ({
  server: { baseUrl: 'https://test.example.com' },
}));

const DiscordCommands = require('../../src/discord/commands');
const logger = require('../../src/utils/Logger');

describe('DiscordCommands - /maxhr', () => {
  let commands;
  let memberManager;
  let interaction;

  const run = async (subcommand, bpm = null) => {
    interaction.options.getSubcommand.mockReturnValue(subcommand);
    interaction.options.getInteger.mockReturnValue(bpm);
    await commands.handleCommand(interaction);
    return interaction.editReply.mock.calls[0][0].content;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    memberManager = {
      getMemberByDiscordId: jest.fn().mockResolvedValue({ athleteId: 1, maxHr: 196 }),
      setMaxHr: jest.fn().mockResolvedValue(true),
    };
    commands = new DiscordCommands({ memberManager });
    interaction = {
      commandName: 'maxhr',
      options: { getSubcommand: jest.fn(), getInteger: jest.fn() },
      user: { id: 'd1', tag: 'tester#0' },
      deferReply: jest.fn().mockResolvedValue(undefined),
      editReply: jest.fn().mockResolvedValue(undefined),
    };
  });

  test('declares set/view/clear with a bounded bpm and no permission gate', () => {
    const json = commands.getCommands().find(c => c.name === 'maxhr').toJSON();

    expect(json.options.map(o => o.name)).toEqual(['set', 'view', 'clear']);
    expect(json.options[0].options[0]).toMatchObject({
      name: 'bpm', required: true, min_value: 120, max_value: 230,
    });
    expect(json.default_member_permissions).toBeUndefined();
  });

  test('set stores the value for the caller and replies privately', async () => {
    expect(await run('set', 190)).toContain('190 bpm');
    expect(interaction.deferReply).toHaveBeenCalledWith({ ephemeral: true });
    expect(memberManager.getMemberByDiscordId).toHaveBeenCalledWith('d1');
    expect(memberManager.setMaxHr).toHaveBeenCalledWith(1, 190);
  });

  test('view shows the stored value', async () => {
    expect(await run('view')).toContain('196 bpm');
    expect(memberManager.setMaxHr).not.toHaveBeenCalled();
  });

  test('view points to set when nothing is stored', async () => {
    memberManager.getMemberByDiscordId.mockResolvedValue({ athleteId: 1, maxHr: null });
    expect(await run('view')).toContain('/maxhr set');
  });

  test('clear removes the value', async () => {
    expect(await run('clear')).toMatch(/removed/i);
    expect(memberManager.setMaxHr).toHaveBeenCalledWith(1, null);
  });

  test('tells unregistered users to register', async () => {
    memberManager.getMemberByDiscordId.mockResolvedValue(null);
    expect(await run('set', 190)).toContain('/register');
    expect(memberManager.setMaxHr).not.toHaveBeenCalled();
  });

  test.each([
    ['throws', () => memberManager.setMaxHr.mockRejectedValue(new Error('boom'))],
    ['updates no row', () => memberManager.setMaxHr.mockResolvedValue(false)],
  ])('reports a failure when the database %s', async (_label, arrange) => {
    arrange();
    expect(await run('set', 190)).toMatch(/failed/i);
    expect(logger.discord.error).toHaveBeenCalled();
  });
});
