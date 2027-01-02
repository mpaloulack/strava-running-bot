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

describe('DiscordCommands - /members remind', () => {
  let commands;
  let memberManager;
  let discordBot;
  let channel;
  let interaction;

  const member = (n, state) => ({
    athleteId: n, discordUserId: `d${n}`, discordUser: { displayName: `Runner ${n}` }, state,
  });

  const run = async (members) => {
    memberManager.getAllMembers.mockResolvedValue(members);
    await commands.handleCommand(interaction);
    return interaction.editReply.mock.calls.at(-1)[0].content;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    channel = { id: 'c1', send: jest.fn().mockResolvedValue({}) };
    discordBot = { getChannel: jest.fn().mockResolvedValue(channel) };
    memberManager = {
      getAllMembers: jest.fn(),
      getConnectionState: jest.fn(async (m) => m.state),
    };
    commands = new DiscordCommands({ memberManager, discordBot });
    interaction = {
      commandName: 'members',
      options: { getSubcommand: jest.fn(() => 'remind') },
      user: { id: 'admin', tag: 'admin#0' },
      deferReply: jest.fn().mockResolvedValue(undefined),
      editReply: jest.fn().mockResolvedValue(undefined),
    };
  });

  test('pings only disconnected members, in the team channel', async () => {
    const reply = await run([member(1, 'connected'), member(2, 'disconnected'), member(3, 'disconnected')]);

    expect(channel.send).toHaveBeenCalledTimes(1);
    const message = channel.send.mock.calls[0][0];
    // Mentions inside an embed don't notify anyone, so they must be in content.
    expect(message.content).toBe('<@d2> <@d3>');
    expect(message.allowedMentions).toEqual({ users: ['d2', 'd3'] });
    expect(JSON.stringify(message.embeds[0].toJSON())).toContain('/register');
    expect(interaction.deferReply).toHaveBeenCalledWith({ ephemeral: true });
    expect(reply).toContain('Runner 2, Runner 3');
    expect(reply).toContain('<#c1>');
  });

  test('never pings a member whose connection could not be checked', async () => {
    const reply = await run([member(1, 'unknown'), member(2, 'disconnected')]);

    expect(channel.send.mock.calls[0][0].content).toBe('<@d2>');
    expect(reply).toMatch(/could not check.*Runner 1/i);
  });

  test('posts nothing when everyone is connected', async () => {
    expect(await run([member(1, 'connected')])).toMatch(/everyone is connected/i);
    expect(channel.send).not.toHaveBeenCalled();
  });

  test('does not claim everyone is connected when a check failed', async () => {
    const reply = await run([member(1, 'unknown')]);
    expect(reply).not.toMatch(/everyone/i);
    expect(reply).toContain('Runner 1');
    expect(channel.send).not.toHaveBeenCalled();
  });

  test('explains when no channel is configured', async () => {
    discordBot.getChannel.mockResolvedValue(null);
    expect(await run([member(1, 'disconnected')])).toContain('/settings channel');
  });

  test('reports a failure to post', async () => {
    channel.send.mockRejectedValue(new Error('Missing Access'));
    expect(await run([member(1, 'disconnected')])).toMatch(/failed/i);
    expect(logger.discord.error).toHaveBeenCalled();
  });
});
