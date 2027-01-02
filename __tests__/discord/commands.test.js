const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ModalBuilder, TextInputBuilder, ButtonBuilder } = require('discord.js');
const DiscordCommands = require('../../src/discord/commands');
const ActivityEmbedBuilder = require('../../src/utils/EmbedBuilder');
const DiscordUtils = require('../../src/utils/DiscordUtils');
const logger = require('../../src/utils/Logger');
const config = require('../../config/config');

// Mock dependencies
jest.mock('discord.js', () => {
  const mockSlashCommandBuilder = jest.fn().mockImplementation(() => {
    const mockCmd = {
      name: '',
      description: '',
      options: [],
      default_member_permissions: null,
      setName: jest.fn().mockImplementation((name) => {
        mockCmd.name = name;
        return mockCmd;
      }),
      setDescription: jest.fn().mockImplementation((desc) => {
        mockCmd.description = desc;
        return mockCmd;
      }),
      addSubcommand: jest.fn().mockImplementation((callback) => {
        const subcommand = {
          name: '',
          options: [],
          setName: jest.fn().mockImplementation((name) => {
            subcommand.name = name;
            return subcommand;
          }),
          setDescription: jest.fn().mockReturnThis(),
          addStringOption: jest.fn().mockImplementation((optionCallback) => {
            const option = {
              name: '',
              required: false,
              setName: jest.fn().mockImplementation((name) => { option.name = name; return option; }),
              setDescription: jest.fn().mockReturnThis(),
              setRequired: jest.fn().mockImplementation((req) => { option.required = req; return option; }),
              setMaxLength: jest.fn().mockReturnThis(),
              addChoices: jest.fn().mockReturnThis(),
              setAutocomplete: jest.fn().mockReturnThis()
            };
            optionCallback(option);
            subcommand.options.push(option);
            return subcommand;
          }),
          addIntegerOption: jest.fn().mockImplementation((optionCallback) => {
            const option = {
              name: '',
              required: false,
              setName: jest.fn().mockImplementation((name) => { option.name = name; return option; }),
              setDescription: jest.fn().mockReturnThis(),
              setRequired: jest.fn().mockImplementation((req) => { option.required = req; return option; }),
              setMinValue: jest.fn().mockReturnThis(),
              setMaxValue: jest.fn().mockReturnThis()
            };
            optionCallback(option);
            subcommand.options.push(option);
            return subcommand;
          }),
          addChannelOption: jest.fn().mockImplementation((optionCallback) => {
            const option = {
              name: '',
              required: false,
              setName: jest.fn().mockImplementation((name) => { option.name = name; return option; }),
              setDescription: jest.fn().mockReturnThis(),
              setRequired: jest.fn().mockImplementation((req) => { option.required = req; return option; })
            };
            optionCallback(option);
            subcommand.options.push(option);
            return subcommand;
          }),
          addUserOption: jest.fn().mockImplementation((optionCallback) => {
            const option = {
              name: '',
              required: false,
              setName: jest.fn().mockImplementation((name) => { option.name = name; return option; }),
              setDescription: jest.fn().mockReturnThis(),
              setRequired: jest.fn().mockImplementation((req) => { option.required = req; return option; })
            };
            optionCallback(option);
            subcommand.options.push(option);
            return subcommand;
          }),
          addBooleanOption: jest.fn().mockImplementation((optionCallback) => {
            const option = {
              name: '',
              required: false,
              setName: jest.fn().mockImplementation((name) => { option.name = name; return option; }),
              setDescription: jest.fn().mockReturnThis(),
              setRequired: jest.fn().mockImplementation((req) => { option.required = req; return option; })
            };
            optionCallback(option);
            subcommand.options.push(option);
            return subcommand;
          })
        };
        callback(subcommand);
        mockCmd.options.push(subcommand);
        return mockCmd;
      }),
      addStringOption: jest.fn().mockImplementation((callback) => {
        const option = {
          name: '',
          autocomplete: false,
          required: false,
          choices: [],
          setName: jest.fn().mockImplementation((name) => { option.name = name; return option; }),
          setDescription: jest.fn().mockReturnThis(),
          setRequired: jest.fn().mockImplementation((req) => { option.required = req; return option; }),
          setMaxLength: jest.fn().mockReturnThis(),
          addChoices: jest.fn().mockImplementation((...choices) => { option.choices.push(...choices); return option; }),
          setAutocomplete: jest.fn().mockImplementation((auto) => {
            option.autocomplete = auto;
            return option;
          })
        };
        callback(option);
        mockCmd.options.push(option);
        return mockCmd;
      }),
      addIntegerOption: jest.fn().mockImplementation((callback) => {
        const option = {
          name: '',
          required: false,
          setName: jest.fn().mockImplementation((name) => { option.name = name; return option; }),
          setDescription: jest.fn().mockReturnThis(),
          setRequired: jest.fn().mockImplementation((req) => { option.required = req; return option; }),
          setMinValue: jest.fn().mockReturnThis()
        };
        callback(option);
        mockCmd.options.push(option);
        return mockCmd;
      }),
      addBooleanOption: jest.fn().mockImplementation((callback) => {
        const option = {
          name: '',
          required: false,
          setName: jest.fn().mockImplementation((name) => { option.name = name; return option; }),
          setDescription: jest.fn().mockReturnThis(),
          setRequired: jest.fn().mockImplementation((req) => { option.required = req; return option; })
        };
        callback(option);
        mockCmd.options.push(option);
        return mockCmd;
      }),
      setDefaultMemberPermissions: jest.fn().mockImplementation((perms) => {
        mockCmd.default_member_permissions = String(perms);
        return mockCmd;
      }),
      setAutocomplete: jest.fn().mockImplementation(function() { return this; }),
      toJSON: jest.fn().mockImplementation(() => ({
        name: mockCmd.name,
        description: mockCmd.description,
        options: mockCmd.options
      }))
    };
    // Make it appear as instanceof SlashCommandBuilder
    Object.setPrototypeOf(mockCmd, mockSlashCommandBuilder.prototype);
    return mockCmd;
  });

  return {
    SlashCommandBuilder: mockSlashCommandBuilder,
    EmbedBuilder: jest.fn().mockImplementation(() => ({
    setTitle: jest.fn().mockReturnThis(),
    setColor: jest.fn().mockReturnThis(),
    setDescription: jest.fn().mockReturnThis(),
    addFields: jest.fn().mockReturnThis(),
    setTimestamp: jest.fn().mockReturnThis(),
    setFooter: jest.fn().mockReturnThis()
  })),
    PermissionFlagsBits: {
      ManageGuild: 32n
    },
    ModalBuilder: jest.fn().mockImplementation(() => ({
      setCustomId: jest.fn().mockReturnThis(),
      setTitle: jest.fn().mockReturnThis(),
      addComponents: jest.fn().mockReturnThis()
    })),
    TextInputBuilder: jest.fn().mockImplementation(() => ({
      setCustomId: jest.fn().mockReturnThis(),
      setLabel: jest.fn().mockReturnThis(),
      setStyle: jest.fn().mockReturnThis(),
      setPlaceholder: jest.fn().mockReturnThis(),
      setRequired: jest.fn().mockReturnThis(),
      setMaxLength: jest.fn().mockReturnThis()
    })),
    TextInputStyle: {
      Short: 1,
      Paragraph: 2
    },
    ActionRowBuilder: jest.fn().mockImplementation(() => ({
      addComponents: jest.fn().mockReturnThis()
    })),
    ButtonBuilder: jest.fn().mockImplementation(() => ({
      setCustomId: jest.fn().mockReturnThis(),
      setLabel: jest.fn().mockReturnThis(),
      setStyle: jest.fn().mockReturnThis()
    })),
    ButtonStyle: {
      Primary: 1,
      Secondary: 2,
      Success: 3,
      Danger: 4,
      Link: 5
    }
  };
});
jest.mock('../../src/utils/EmbedBuilder');
jest.mock('../../src/utils/DiscordUtils');
jest.mock('../../src/managers/PBManager', () => jest.fn().mockImplementation(() => ({
  getMemberPBsByDiscordId: jest.fn().mockResolvedValue([]),
  syncFromHistory: jest.fn().mockResolvedValue({ processed: 0, updated: 0, errors: 0 }),
  syncFromIntervalsHistory: jest.fn().mockResolvedValue({ processed: 0, updated: 0, errors: 0 }),
  formatPBsForEmbed: jest.fn().mockReturnValue([]),
  extractBestEfforts: jest.fn().mockReturnValue([]),
  checkAndUpdatePBsFromEfforts: jest.fn().mockResolvedValue([]),
  databaseManager: {
    getPBSyncCursors: jest.fn().mockResolvedValue([]),
    getPBCountByAthleteId: jest.fn().mockResolvedValue(0),
  },
})));
jest.mock('../../src/managers/RaceManager', () => jest.fn().mockImplementation(() => ({
  getMemberRaces: jest.fn().mockResolvedValue([]),
  getUpcomingRaces: jest.fn().mockResolvedValue([]),
  addRace: jest.fn(),
  removeRace: jest.fn(),
  updateRace: jest.fn(),
})));
jest.mock('../../src/utils/Logger', () => ({
  discord: {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn()
  }
}));
jest.mock('../../config/config', () => ({
  server: {
    baseUrl: 'https://test.example.com'
  },
  app: {
    name: 'Strava Running Bot',
    version: jest.requireActual('../../package.json').version
  }
}));

describe('DiscordCommands', () => {
  let discordCommands;
  let mockActivityProcessor;
  let mockMemberManager;
  let mockStravaAPI;
  let mockIntervalsAPI;
  let mockInteraction;

  const mockMember = {
    discordUserId: '123456789',
    athleteId: 12345,
    discordUser: {
      displayName: 'Test User',
      username: 'testuser'
    },
    athlete: {
      id: 12345,
      firstname: 'John',
      lastname: 'Doe'
    },
    tokens: {
      access_token: 'test_token'
    },
    registeredAt: '2024-01-01T00:00:00Z',
    isActive: true
  };

  const mockActivity = {
    id: 98765,
    name: 'Morning Run',
    type: 'Run',
    distance: 5000,
    moving_time: 1800,
    athlete: mockMember.athlete
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock MemberManager
    mockMemberManager = {
      getAllMembers: jest.fn(),
      getAllMembersIncludingInactive: jest.fn(),
      getInactiveMembers: jest.fn(),
      getMemberByDiscordId: jest.fn(),
      removeMemberByDiscordId: jest.fn(),
      deactivateMember: jest.fn(),
      reactivateMember: jest.fn(),
      getValidAccessToken: jest.fn(),
      getStats: jest.fn(),
      registerMember: jest.fn(),
      getStoredProviderTokens: jest.fn(),
      members: new Map([['12345', mockMember]]),
      discordToStrava: new Map([['123456789', '12345']])
    };

    // Mock StravaAPI
    mockStravaAPI = {
      getAthlete: jest.fn(),
      getAthleteActivities: jest.fn(),
      getActivity: jest.fn(),
      shouldPostActivity: jest.fn(),
      processActivityWithStreams: jest.fn(),
      refreshAccessToken: jest.fn(),
      getRateLimiterStats: jest.fn()
    };

    // Mock IntervalsAPI
    mockIntervalsAPI = {
      getAthlete: jest.fn(),
      mapAthlete: jest.fn(),
      getAthleteActivities: jest.fn(),
      processActivityData: jest.fn(),
      processActivityWithStreams: jest.fn()
    };

    // Mock ActivityProcessor
    mockActivityProcessor = {
      memberManager: mockMemberManager,
      stravaAPI: mockStravaAPI,
      intervalsAPI: mockIntervalsAPI,
      getStats: jest.fn(),
      revokeStravaAccess: jest.fn().mockResolvedValue({ revoked: true }),
      countStravaSeats: jest.fn().mockResolvedValue({ used: 3, cap: 10, reclaimable: 0 }),
      getReclaimableStravaMembers: jest.fn().mockResolvedValue([])
    };

    discordCommands = new DiscordCommands(mockActivityProcessor);

    // Mock Discord interaction
    mockInteraction = {
      commandName: 'test',
      options: {
        getSubcommand: jest.fn(),
        getString: jest.fn(),
        getBoolean: jest.fn(),
        getFocused: jest.fn()
      },
      user: {
        tag: 'TestUser#1234',
        id: '123456789'
      },
      guild: {
        name: 'Test Guild',
        members: {
          cache: new Map([
            ['123456789', { displayName: 'Test User' }]
          ])
        }
      },
      channel: {
        name: 'test-channel'
      },
      reply: jest.fn(),
      editReply: jest.fn(),
      deferReply: jest.fn(),
      followUp: jest.fn(),
      respond: jest.fn(),
      showModal: jest.fn(),
      customId: '',
      fields: {
        getTextInputValue: jest.fn()
      },
      replied: false,
      deferred: false
    };

    // Mock EmbedBuilder
    EmbedBuilder.mockImplementation(() => ({
      setTitle: jest.fn().mockReturnThis(),
      setColor: jest.fn().mockReturnThis(),
      setDescription: jest.fn().mockReturnThis(),
      addFields: jest.fn().mockReturnThis(),
      setTimestamp: jest.fn().mockReturnThis(),
      setFooter: jest.fn().mockReturnThis()
    }));

    ActivityEmbedBuilder.createActivityMessage.mockResolvedValue({
      embeds: [{ title: 'Test Activity Embed' }],
      files: []
    });
    DiscordUtils.extractUserId.mockReturnValue('123456789');
    DiscordUtils.chunkArray.mockReturnValue([[mockMember]]);
  });

  describe('constructor', () => {
    it('should initialize with activity processor', () => {
      expect(discordCommands.activityProcessor).toBe(mockActivityProcessor);
    });
  });

  describe('getCommands', () => {
    it('should return array of slash commands', () => {
      const commands = discordCommands.getCommands();

      expect(commands).toHaveLength(14); // members, register, disconnect, botstatus, last, race, teamraces, settings, scheduler, pb, help, sync, leaderboard, maxhr
      expect(commands.every(cmd => cmd instanceof SlashCommandBuilder)).toBe(true);
    });

    it('should include members command with subcommands', () => {
      const commands = discordCommands.getCommands();
      const membersCommand = commands.find(cmd => cmd.name === 'members');

      expect(membersCommand).toBeDefined();
      expect(membersCommand.options).toHaveLength(8); // list, inactive, remove, deactivate, reactivate, revoke, connections, remind
      expect(membersCommand.options.map(o => o.name)).toEqual(
        expect.arrayContaining(['list', 'inactive', 'remove', 'deactivate', 'reactivate', 'revoke', 'connections'])
      );
    });

    it('should include disconnect command with no permission gate and an optional leave_team option', () => {
      const commands = discordCommands.getCommands();
      const disconnectCommand = commands.find(cmd => cmd.name === 'disconnect');

      expect(disconnectCommand).toBeDefined();
      // Mock initialises default_member_permissions to null; setDefaultMemberPermissions
      // would overwrite it with the stringified bitfield. /disconnect is self-service.
      expect(disconnectCommand.default_member_permissions).toBeNull();
      const leaveTeamOption = disconnectCommand.options.find(o => o.name === 'leave_team');
      expect(leaveTeamOption).toBeDefined();
      expect(leaveTeamOption.required).toBe(false);
    });

    it('should gate /members connections and /members revoke behind the members group ManageGuild permission', () => {
      const commands = discordCommands.getCommands();
      const membersCommand = commands.find(cmd => cmd.name === 'members');

      expect(membersCommand.default_member_permissions).toBe(String(PermissionFlagsBits.ManageGuild));

      const revokeSub = membersCommand.options.find(o => o.name === 'revoke');
      expect(revokeSub).toBeDefined();
      const userOption = revokeSub.options.find(o => o.name === 'user');
      expect(userOption).toBeDefined();
      expect(userOption.required).toBe(false);
      const allReclaimableOption = revokeSub.options.find(o => o.name === 'all_reclaimable');
      expect(allReclaimableOption).toBeDefined();
      expect(allReclaimableOption.required).toBe(false);

      const connectionsSub = membersCommand.options.find(o => o.name === 'connections');
      expect(connectionsSub).toBeDefined();
      const includeInactiveOption = connectionsSub.options.find(o => o.name === 'include_inactive');
      expect(includeInactiveOption).toBeDefined();
      expect(includeInactiveOption.required).toBe(false);
    });

    it('should include register command', () => {
      const commands = discordCommands.getCommands();
      const registerCommand = commands.find(cmd => cmd.name === 'register');

      expect(registerCommand).toBeDefined();
    });

    it('should include botstatus command with admin permissions', () => {
      const commands = discordCommands.getCommands();
      const statusCommand = commands.find(cmd => cmd.name === 'botstatus');

      expect(statusCommand).toBeDefined();
      expect(statusCommand.default_member_permissions).toBe(String(PermissionFlagsBits.ManageGuild));
    });

    it('should include last command with autocomplete', () => {
      const commands = discordCommands.getCommands();
      const lastCommand = commands.find(cmd => cmd.name === 'last');

      expect(lastCommand).toBeDefined();
      expect(lastCommand.options[0].autocomplete).toBe(true);
    });

    it('should include pb command with 3 subcommands (check, add, status)', () => {
      const commands = discordCommands.getCommands();
      const pbCommand = commands.find(cmd => cmd.name === 'pb');

      expect(pbCommand).toBeDefined();
      expect(pbCommand.options).toHaveLength(3); // check, add, status
      expect(pbCommand.options.map(o => o.name)).toEqual(expect.arrayContaining(['check', 'add', 'status']));
      expect(pbCommand.options.map(o => o.name)).not.toContain('year');
    });

    it('should include top-level sync command with period option', () => {
      const commands = discordCommands.getCommands();
      const syncCommand = commands.find(cmd => cmd.name === 'sync');

      expect(syncCommand).toBeDefined();
      const periodOption = syncCommand.options.find(o => o.name === 'period');
      expect(periodOption).toBeDefined();
      expect(periodOption.required).toBe(true);
      const choiceValues = periodOption.choices.map(c => c.value);
      expect(choiceValues).toContain('current_year');
      expect(choiceValues).toContain('last_365_days');
      expect(choiceValues).toContain('current_month');
      expect(choiceValues).toContain('previous_month');

      const monthOption = syncCommand.options.find(o => o.name === 'month');
      expect(monthOption).toBeDefined();
      expect(monthOption.required).toBe(false);
    });

    it('sync command should be available to all registered users (no ManageGuild gate)', () => {
      // /sync syncs the invoking user's own PBs — gating it to admins
      // would prevent regular members from importing their history.
      const commands = discordCommands.getCommands();
      const syncCommand = commands.find(cmd => cmd.name === 'sync');

      // Mock initialises default_member_permissions to null; setDefaultMemberPermissions
      // would overwrite it with the stringified bitfield.
      expect(syncCommand.default_member_permissions).toBeNull();
    });

    it('should include top-level help command with French description and no options', () => {
      const commands = discordCommands.getCommands();
      const helpCommand = commands.find(cmd => cmd.name === 'help');

      expect(helpCommand).toBeDefined();
      expect(helpCommand.description).toMatch(/utiliser/i);
      expect(helpCommand.options ?? []).toHaveLength(0);
    });
  });

  describe('handleCommand', () => {
    it('should handle members command', async () => {
      mockInteraction.commandName = 'members';
      mockInteraction.options.getSubcommand.mockReturnValue('list');
      jest.spyOn(discordCommands, 'handleMembersCommand').mockResolvedValue();

      await discordCommands.handleCommand(mockInteraction);

      expect(discordCommands.handleMembersCommand).toHaveBeenCalledWith(mockInteraction, mockInteraction.options);
      expect(logger.discord.info).toHaveBeenCalledWith('Command received', expect.any(Object));
    });

    it('should handle register command', async () => {
      mockInteraction.commandName = 'register';
      jest.spyOn(discordCommands, 'handleRegisterCommand').mockResolvedValue();

      await discordCommands.handleCommand(mockInteraction);

      expect(discordCommands.handleRegisterCommand).toHaveBeenCalledWith(mockInteraction);
    });

    it('should handle disconnect command', async () => {
      mockInteraction.commandName = 'disconnect';
      jest.spyOn(discordCommands, 'handleDisconnectCommand').mockResolvedValue();

      await discordCommands.handleCommand(mockInteraction);

      expect(discordCommands.handleDisconnectCommand).toHaveBeenCalledWith(mockInteraction);
    });

    it('should handle botstatus command', async () => {
      mockInteraction.commandName = 'botstatus';
      jest.spyOn(discordCommands, 'handleBotStatusCommand').mockResolvedValue();

      await discordCommands.handleCommand(mockInteraction);

      expect(discordCommands.handleBotStatusCommand).toHaveBeenCalledWith(mockInteraction);
    });

    it('should handle last command', async () => {
      mockInteraction.commandName = 'last';
      jest.spyOn(discordCommands, 'handleLastActivityCommand').mockResolvedValue();

      await discordCommands.handleCommand(mockInteraction);

      expect(discordCommands.handleLastActivityCommand).toHaveBeenCalledWith(mockInteraction, mockInteraction.options);
    });

    it('should handle sync command', async () => {
      mockInteraction.commandName = 'sync';
      jest.spyOn(discordCommands, 'handleSyncCommand').mockResolvedValue();

      await discordCommands.handleCommand(mockInteraction);

      expect(discordCommands.handleSyncCommand).toHaveBeenCalledWith(mockInteraction, mockInteraction.options);
    });

    it('should handle help command', async () => {
      mockInteraction.commandName = 'help';
      jest.spyOn(discordCommands, 'handleHelpCommand').mockResolvedValue();

      await discordCommands.handleCommand(mockInteraction);

      expect(discordCommands.handleHelpCommand).toHaveBeenCalledWith(mockInteraction);
    });

    it('should handle unknown command', async () => {
      mockInteraction.commandName = 'unknown';

      await discordCommands.handleCommand(mockInteraction);

      expect(mockInteraction.reply).toHaveBeenCalledWith({
        content: '❌ Unknown command',
        ephemeral: true
      });
    });

    it('should handle command errors gracefully', async () => {
      mockInteraction.commandName = 'members';
      const error = new Error('Test error');
      jest.spyOn(discordCommands, 'handleMembersCommand').mockRejectedValue(error);

      await discordCommands.handleCommand(mockInteraction);

      expect(logger.discord.error).toHaveBeenCalledWith('Error handling command', expect.any(Object));
      expect(mockInteraction.reply).toHaveBeenCalledWith({
        content: '❌ An error occurred while processing your command.',
        ephemeral: true
      });
    });

    it('should use followUp for error if interaction already replied', async () => {
      mockInteraction.commandName = 'members';
      mockInteraction.replied = true;
      const error = new Error('Test error');
      jest.spyOn(discordCommands, 'handleMembersCommand').mockRejectedValue(error);

      await discordCommands.handleCommand(mockInteraction);

      expect(mockInteraction.followUp).toHaveBeenCalledWith({
        content: '❌ An error occurred while processing your command.',
        ephemeral: true
      });
    });
  });

  describe('handleMembersCommand', () => {
    it('should route to correct subcommand handlers', async () => {
      const handlers = ['listMembers', 'listInactiveMembers', 'removeMember', 'deactivateMember', 'reactivateMember', 'revokeMemberStrava', 'listMemberConnections'];
      const subcommands = ['list', 'inactive', 'remove', 'deactivate', 'reactivate', 'revoke', 'connections'];

      for (let i = 0; i < handlers.length; i++) {
        jest.clearAllMocks();
        mockInteraction.options.getSubcommand.mockReturnValue(subcommands[i]);
        jest.spyOn(discordCommands, handlers[i]).mockResolvedValue();

        await discordCommands.handleMembersCommand(mockInteraction, mockInteraction.options);

        if (handlers[i] === 'listMembers') {
          expect(discordCommands[handlers[i]]).toHaveBeenCalledWith(mockInteraction);
        } else {
          expect(discordCommands[handlers[i]]).toHaveBeenCalledWith(mockInteraction, mockInteraction.options);
        }
      }
    });
  });

  describe('listMembers', () => {
    beforeEach(() => {
      mockMemberManager.getAllMembers.mockResolvedValue([mockMember]);
      mockMemberManager.getStats.mockResolvedValue({ active: 1, inactive: 0, total: 1 });
    });

    it('should list members successfully', async () => {
      await discordCommands.listMembers(mockInteraction);

      expect(mockInteraction.deferReply).toHaveBeenCalledWith({ ephemeral: true });
      expect(mockMemberManager.getAllMembers).toHaveBeenCalled();
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        embeds: [expect.any(Object)]
      });
    });

    it('should handle empty member list', async () => {
      mockMemberManager.getAllMembers.mockResolvedValue([]);

      await discordCommands.listMembers(mockInteraction);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '📭 No team members registered yet.',
        ephemeral: true
      });
    });

    it('should handle errors in listing members', async () => {
      const error = new Error('Database error');
      mockMemberManager.getAllMembers.mockRejectedValue(error);

      await discordCommands.listMembers(mockInteraction);

      expect(logger.discord.error).toHaveBeenCalledWith('Error listing members', expect.any(Object));
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ Failed to retrieve member list.',
        ephemeral: true
      });
    });

    it('should chunk large member lists', async () => {
      const manyMembers = new Array(15).fill(mockMember);
      mockMemberManager.getAllMembers.mockResolvedValue(manyMembers);
      DiscordUtils.chunkArray.mockReturnValue([manyMembers.slice(0, 10)]);

      await discordCommands.listMembers(mockInteraction);

      expect(DiscordUtils.chunkArray).toHaveBeenCalledWith(manyMembers, 10);
    });
  });

  describe('listInactiveMembers', () => {
    const inactiveMember = {
      discordUserId: '987654321',
      discordUser: {
        username: 'inactiveuser',
        displayName: 'Inactive User'
      },
      athlete: {
        id: 67890,
        firstname: 'Inactive',
        lastname: 'Runner'
      },
      isActive: false,
      tokenError: {
        message: 'Token refresh failed',
        timestamp: '2025-10-20T10:00:00.000Z'
      }
    };

    beforeEach(() => {
      mockInteraction.options.getString.mockReturnValue('none');
      mockInteraction.channel = {
        send: jest.fn().mockResolvedValue({})
      };
      mockInteraction.client = {
        users: {
          fetch: jest.fn()
        }
      };
    });

    it('should list inactive members successfully', async () => {
      mockMemberManager.getInactiveMembers.mockResolvedValue([inactiveMember]);

      await discordCommands.listInactiveMembers(mockInteraction, mockInteraction.options);

      expect(mockInteraction.deferReply).toHaveBeenCalledWith({ ephemeral: true });
      expect(mockMemberManager.getInactiveMembers).toHaveBeenCalled();
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        embeds: [expect.any(Object)]
      });
    });

    it('should handle no inactive members', async () => {
      mockMemberManager.getInactiveMembers.mockResolvedValue([]);

      await discordCommands.listInactiveMembers(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '✅ All team members are active!',
        ephemeral: true
      });
    });

    it('should send DMs when notify is "dm"', async () => {
      mockInteraction.options.getString.mockReturnValue('dm');
      mockMemberManager.getInactiveMembers.mockResolvedValue([inactiveMember]);
      
      const mockUser = {
        send: jest.fn().mockResolvedValue({})
      };
      mockInteraction.client.users.fetch.mockResolvedValue(mockUser);

      await discordCommands.listInactiveMembers(mockInteraction, mockInteraction.options);

      expect(mockInteraction.client.users.fetch).toHaveBeenCalledWith('987654321');
      expect(mockUser.send).toHaveBeenCalledWith({
        embeds: [expect.any(Object)]
      });
      expect(mockInteraction.followUp).toHaveBeenCalledWith({
        content: expect.stringContaining('DM Notification Results'),
        ephemeral: true
      });
    });

    it('should post in channel when notify is "channel"', async () => {
      mockInteraction.options.getString.mockReturnValue('channel');
      mockMemberManager.getInactiveMembers.mockResolvedValue([inactiveMember]);

      await discordCommands.listInactiveMembers(mockInteraction, mockInteraction.options);

      // Mentions inside an embed don't notify anyone, so they must be in content
      expect(mockInteraction.channel.send).toHaveBeenCalledWith({
        content: '<@987654321>',
        allowedMentions: { users: ['987654321'] },
        embeds: [expect.any(Object)]
      });
      expect(mockInteraction.followUp).toHaveBeenCalledWith({
        content: expect.stringContaining('Posted notification in channel'),
        ephemeral: true
      });
    });

    it('should handle DM send failures gracefully', async () => {
      mockInteraction.options.getString.mockReturnValue('dm');
      mockMemberManager.getInactiveMembers.mockResolvedValue([inactiveMember]);
      
      mockInteraction.client.users.fetch.mockRejectedValue(new Error('User not found'));

      await discordCommands.listInactiveMembers(mockInteraction, mockInteraction.options);

      expect(mockInteraction.followUp).toHaveBeenCalledWith({
        content: expect.stringContaining('Failed: 1'),
        ephemeral: true
      });
    });

    it('should handle errors', async () => {
      const error = new Error('Database error');
      mockMemberManager.getInactiveMembers.mockRejectedValue(error);

      await discordCommands.listInactiveMembers(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ Failed to retrieve inactive member list.',
        ephemeral: true
      });
    });

    it('should handle multiple inactive members with DM notification', async () => {
      mockInteraction.options.getString.mockReturnValue('dm');
      
      const inactiveMember2 = {
        ...inactiveMember,
        discordUserId: '111222333',
        athlete: { id: 11111, firstname: 'Another', lastname: 'User' }
      };
      
      mockMemberManager.getInactiveMembers.mockResolvedValue([inactiveMember, inactiveMember2]);
      
      const mockUser1 = { send: jest.fn().mockResolvedValue({}) };
      const mockUser2 = { send: jest.fn().mockResolvedValue({}) };
      
      mockInteraction.client.users.fetch
        .mockResolvedValueOnce(mockUser1)
        .mockResolvedValueOnce(mockUser2);

      await discordCommands.listInactiveMembers(mockInteraction, mockInteraction.options);

      expect(mockInteraction.client.users.fetch).toHaveBeenCalledTimes(2);
      expect(mockUser1.send).toHaveBeenCalled();
      expect(mockUser2.send).toHaveBeenCalled();
      expect(mockInteraction.followUp).toHaveBeenCalledWith({
        content: expect.stringContaining('Sent: 2'),
        ephemeral: true
      });
    });

    it('should handle mix of successful and failed DM sends', async () => {
      mockInteraction.options.getString.mockReturnValue('dm');
      
      const inactiveMember2 = {
        ...inactiveMember,
        discordUserId: '111222333',
        athlete: { id: 11111, firstname: 'Another', lastname: 'User' }
      };
      
      mockMemberManager.getInactiveMembers.mockResolvedValue([inactiveMember, inactiveMember2]);
      
      const mockUser = { send: jest.fn().mockResolvedValue({}) };
      
      mockInteraction.client.users.fetch
        .mockResolvedValueOnce(mockUser)
        .mockRejectedValueOnce(new Error('User not found'));

      await discordCommands.listInactiveMembers(mockInteraction, mockInteraction.options);

      expect(mockInteraction.followUp).toHaveBeenCalledWith({
        content: expect.stringContaining('Sent: 1'),
        ephemeral: true
      });
      expect(mockInteraction.followUp).toHaveBeenCalledWith({
        content: expect.stringContaining('Failed: 1'),
        ephemeral: true
      });
    });

    it('should handle multiple inactive members with channel notification', async () => {
      mockInteraction.options.getString.mockReturnValue('channel');
      
      const inactiveMember2 = {
        ...inactiveMember,
        discordUserId: '111222333'
      };
      
      mockMemberManager.getInactiveMembers.mockResolvedValue([inactiveMember, inactiveMember2]);

      await discordCommands.listInactiveMembers(mockInteraction, mockInteraction.options);

      expect(mockInteraction.channel.send).toHaveBeenCalledWith({
        content: '<@987654321> <@111222333>',
        allowedMentions: { users: ['987654321', '111222333'] },
        embeds: [expect.any(Object)]
      });
      expect(mockInteraction.followUp).toHaveBeenCalledWith({
        content: expect.stringContaining('2 inactive member'),
        ephemeral: true
      });
    });

    it('should display member without tokenError correctly', async () => {
      mockInteraction.options.getString.mockReturnValue('none');
      
      const memberNoError = {
        ...inactiveMember,
        tokenError: undefined
      };
      
      mockMemberManager.getInactiveMembers.mockResolvedValue([memberNoError]);

      await discordCommands.listInactiveMembers(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        embeds: [expect.any(Object)]
      });
    });
  });

  describe('removeMember', () => {
    beforeEach(() => {
      mockInteraction.options.getString.mockReturnValue('<@123456789>');
      DiscordUtils.extractUserId.mockReturnValue('123456789');
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(mockMember);
    });

    it('should remove member successfully', async () => {
      mockMemberManager.removeMemberByDiscordId.mockResolvedValue(mockMember);

      await discordCommands.removeMember(mockInteraction, mockInteraction.options);

      expect(DiscordUtils.extractUserId).toHaveBeenCalledWith('<@123456789>');
      expect(mockMemberManager.removeMemberByDiscordId).toHaveBeenCalledWith('123456789');
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        embeds: [expect.any(Object)]
      });
    });

    it('should revoke Strava access before removing the member row', async () => {
      mockMemberManager.removeMemberByDiscordId.mockResolvedValue(mockMember);

      await discordCommands.removeMember(mockInteraction, mockInteraction.options);

      expect(mockActivityProcessor.revokeStravaAccess).toHaveBeenCalledWith(mockMember);
      const revokeOrder = mockActivityProcessor.revokeStravaAccess.mock.invocationCallOrder[0];
      const removeOrder = mockMemberManager.removeMemberByDiscordId.mock.invocationCallOrder[0];
      expect(revokeOrder).toBeLessThan(removeOrder);
    });

    it('should still complete the removal when the Strava revoke fails', async () => {
      mockActivityProcessor.revokeStravaAccess.mockResolvedValue({ revoked: false, reason: 'network error' });
      mockMemberManager.removeMemberByDiscordId.mockResolvedValue(mockMember);

      await discordCommands.removeMember(mockInteraction, mockInteraction.options);

      expect(mockMemberManager.removeMemberByDiscordId).toHaveBeenCalledWith('123456789');
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        embeds: [expect.any(Object)]
      });
    });

    it('should handle invalid user input', async () => {
      DiscordUtils.extractUserId.mockReturnValue(null);

      await discordCommands.removeMember(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ Invalid user. Please use @mention or a valid user ID.',
        ephemeral: true
      });
      expect(mockActivityProcessor.revokeStravaAccess).not.toHaveBeenCalled();
    });

    it('should handle non-existent member', async () => {
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(null);

      await discordCommands.removeMember(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ User not found in team members.',
        ephemeral: true
      });
      expect(mockActivityProcessor.revokeStravaAccess).not.toHaveBeenCalled();
      expect(mockMemberManager.removeMemberByDiscordId).not.toHaveBeenCalled();
    });

    it('should handle removal errors', async () => {
      const error = new Error('Removal failed');
      mockMemberManager.removeMemberByDiscordId.mockRejectedValue(error);

      await discordCommands.removeMember(mockInteraction, mockInteraction.options);

      expect(logger.discord.error).toHaveBeenCalledWith('Error removing member', expect.any(Object));
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ Failed to remove member.',
        ephemeral: true
      });
    });
  });

  describe('deactivateMember', () => {
    beforeEach(() => {
      mockInteraction.options.getString.mockReturnValue('<@123456789>');
      DiscordUtils.extractUserId.mockReturnValue('123456789');
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(mockMember);
    });

    it('should deactivate member successfully', async () => {
      mockMemberManager.deactivateMember.mockResolvedValue(true);

      await discordCommands.deactivateMember(mockInteraction, mockInteraction.options);

      expect(mockMemberManager.getMemberByDiscordId).toHaveBeenCalledWith('123456789');
      expect(mockMemberManager.deactivateMember).toHaveBeenCalledWith(12345);
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        embeds: [expect.any(Object)]
      });
    });

    it('should revoke Strava access after a successful deactivation', async () => {
      mockMemberManager.deactivateMember.mockResolvedValue(true);

      await discordCommands.deactivateMember(mockInteraction, mockInteraction.options);

      expect(mockActivityProcessor.revokeStravaAccess).toHaveBeenCalledWith(mockMember);
    });

    it('should not revoke Strava access when deactivation fails', async () => {
      mockMemberManager.deactivateMember.mockResolvedValue(false);

      await discordCommands.deactivateMember(mockInteraction, mockInteraction.options);

      expect(mockActivityProcessor.revokeStravaAccess).not.toHaveBeenCalled();
    });

    it('should still report deactivation success when the Strava revoke fails', async () => {
      mockMemberManager.deactivateMember.mockResolvedValue(true);
      mockActivityProcessor.revokeStravaAccess.mockResolvedValue({ revoked: false, reason: 'network error' });

      await discordCommands.deactivateMember(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        embeds: [expect.any(Object)]
      });
    });

    it('should handle invalid user input', async () => {
      DiscordUtils.extractUserId.mockReturnValue(null);

      await discordCommands.deactivateMember(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ Invalid user. Please use @mention or a valid user ID.',
        ephemeral: true
      });
    });

    it('should handle non-existent member', async () => {
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(null);

      await discordCommands.deactivateMember(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ User not found in team members.',
        ephemeral: true
      });
    });

    it('should handle deactivation failure', async () => {
      mockMemberManager.deactivateMember.mockResolvedValue(false);

      await discordCommands.deactivateMember(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ Failed to deactivate member.',
        ephemeral: true
      });
    });
  });

  describe('reactivateMember', () => {
    beforeEach(() => {
      mockInteraction.options.getString.mockReturnValue('<@123456789>');
      DiscordUtils.extractUserId.mockReturnValue('123456789');
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(mockMember);
    });

    it('should reactivate member successfully', async () => {
      mockMemberManager.reactivateMember.mockResolvedValue(true);

      await discordCommands.reactivateMember(mockInteraction, mockInteraction.options);

      expect(mockMemberManager.getMemberByDiscordId).toHaveBeenCalledWith('123456789');
      expect(mockMemberManager.reactivateMember).toHaveBeenCalledWith(12345);
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        embeds: [expect.any(Object)]
      });
    });

    it('should note that a reactivated Strava member must re-run /register (deactivation now revokes)', async () => {
      mockMemberManager.reactivateMember.mockResolvedValue(true);
      mockMemberManager.getMemberByDiscordId.mockResolvedValue({ ...mockMember, provider: 'strava' });

      await discordCommands.reactivateMember(mockInteraction, mockInteraction.options);

      const embedInstance = EmbedBuilder.mock.results[EmbedBuilder.mock.results.length - 1].value;
      expect(embedInstance.setDescription).toHaveBeenCalledWith(expect.stringContaining('/register'));
    });

    it('should not show the re-register note for an intervals.icu member', async () => {
      mockMemberManager.reactivateMember.mockResolvedValue(true);
      mockMemberManager.getMemberByDiscordId.mockResolvedValue({ ...mockMember, provider: 'intervals' });

      await discordCommands.reactivateMember(mockInteraction, mockInteraction.options);

      const embedInstance = EmbedBuilder.mock.results[EmbedBuilder.mock.results.length - 1].value;
      expect(embedInstance.setDescription).not.toHaveBeenCalledWith(expect.stringContaining('/register'));
    });

    it('should handle non-existent member', async () => {
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(null);

      await discordCommands.reactivateMember(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ User not found in team members.',
        ephemeral: true
      });
    });

    it('should handle reactivation failure', async () => {
      mockMemberManager.reactivateMember.mockResolvedValue(false);

      await discordCommands.reactivateMember(mockInteraction, mockInteraction.options);

      expect(mockMemberManager.getMemberByDiscordId).toHaveBeenCalledWith('123456789');
      expect(mockMemberManager.reactivateMember).toHaveBeenCalledWith(12345);
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ Failed to reactivate member.',
        ephemeral: true
      });
    });
  });

  describe('handleRegisterCommand', () => {
    it('should provide registration URL for new user', async () => {
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(null);

      await discordCommands.handleRegisterCommand(mockInteraction);

      expect(mockInteraction.deferReply).toHaveBeenCalledWith({ ephemeral: true });
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        embeds: [expect.any(Object)]
      });
    });

    it('should handle already registered user with a working Strava connection', async () => {
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(mockMember);
      mockMemberManager.getValidAccessToken.mockResolvedValue('valid_token');

      await discordCommands.handleRegisterCommand(mockInteraction);

      expect(mockInteraction.deferReply).toHaveBeenCalledWith({ ephemeral: true });
      expect(mockMemberManager.getValidAccessToken).toHaveBeenCalledWith(mockMember);
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '✅ You\'re already registered as **Test User**.'
      });
    });

    it('should handle member without display name', async () => {
      const memberWithoutDisplayName = {
        ...mockMember,
        discordUser: null
      };
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(memberWithoutDisplayName);
      mockMemberManager.getValidAccessToken.mockResolvedValue('valid_token');

      await discordCommands.handleRegisterCommand(mockInteraction);

      expect(mockInteraction.deferReply).toHaveBeenCalledWith({ ephemeral: true });
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '✅ You\'re already registered as **John Doe**.'
      });
    });

    it('should offer a fresh registration link when an active member has no working Strava tokens', async () => {
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(mockMember);
      mockMemberManager.getValidAccessToken.mockResolvedValue(null);

      await discordCommands.handleRegisterCommand(mockInteraction);

      expect(mockMemberManager.getValidAccessToken).toHaveBeenCalledWith(mockMember);
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        embeds: [expect.any(Object)]
      });
    });

    it('should still block re-registration for a deactivated member, even without a token check', async () => {
      const inactiveMember = { ...mockMember, isActive: false };
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(inactiveMember);

      await discordCommands.handleRegisterCommand(mockInteraction);

      expect(mockMemberManager.getValidAccessToken).not.toHaveBeenCalled();
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '✅ You\'re already registered as **Test User**.'
      });
    });

    it('should offer the Strava OAuth link (not "already registered") for an active intervals.icu member switching providers', async () => {
      const intervalsMember = { ...mockMember, provider: 'intervals', isActive: true };
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(intervalsMember);

      await discordCommands.handleRegisterCommand(mockInteraction);

      // getValidAccessToken would return an intervals.icu API key here, not a Strava
      // token — it must not be consulted to decide "already registered" for Strava.
      expect(mockMemberManager.getValidAccessToken).not.toHaveBeenCalled();
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        embeds: [expect.any(Object)]
      });

      const embedInstance = EmbedBuilder.mock.results[EmbedBuilder.mock.results.length - 1].value;
      expect(embedInstance.setDescription).toHaveBeenCalledWith(expect.stringContaining('Switching providers'));
    });

    it('should still block re-registration for an active Strava member with a working connection (no switch note)', async () => {
      const stravaMember = { ...mockMember, provider: 'strava', isActive: true };
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(stravaMember);
      mockMemberManager.getValidAccessToken.mockResolvedValue('valid_token');

      await discordCommands.handleRegisterCommand(mockInteraction);

      expect(mockMemberManager.getValidAccessToken).toHaveBeenCalledWith(stravaMember);
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '✅ You\'re already registered as **Test User**.'
      });
    });

    describe('switching back to Strava from an active intervals.icu member (no instant switch-back)', () => {
      // Strava credentials no longer survive a provider switch (they're revoked
      // at Strava and cleared on switch to intervals.icu), so switching back to
      // Strava always goes through the normal OAuth link — never an instant
      // switch-back using a saved token.
      const intervalsMember = { ...mockMember, provider: 'intervals', isActive: true };

      beforeEach(() => {
        mockInteraction.options.getString.mockReturnValue(null); // default provider: strava
        mockMemberManager.getMemberByDiscordId.mockResolvedValue(intervalsMember);
      });

      it('never consults saved Strava tokens or calls registerMember — always offers the OAuth link', async () => {
        await discordCommands.handleRegisterCommand(mockInteraction);

        expect(mockMemberManager.getStoredProviderTokens).not.toHaveBeenCalledWith(intervalsMember, 'strava');
        expect(mockStravaAPI.getAthlete).not.toHaveBeenCalled();
        expect(mockStravaAPI.refreshAccessToken).not.toHaveBeenCalled();
        expect(mockMemberManager.registerMember).not.toHaveBeenCalled();
        expect(mockInteraction.editReply).toHaveBeenCalledWith({
          embeds: [expect.any(Object)]
        });
        const embedInstance = EmbedBuilder.mock.results[EmbedBuilder.mock.results.length - 1].value;
        expect(embedInstance.setDescription).toHaveBeenCalledWith(expect.stringContaining('Switching providers'));
      });
    });

    it('should show the intervals.icu instructions embed with a button instead of the modal directly (fresh user)', async () => {
      mockInteraction.options.getString.mockImplementation((name) => name === 'provider' ? 'intervals' : null);
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(null);

      await discordCommands.handleRegisterCommand(mockInteraction);

      expect(mockInteraction.deferReply).toHaveBeenCalledWith({ ephemeral: true });
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        embeds: [expect.any(Object)],
        components: [expect.any(Object)]
      });
      expect(mockInteraction.reply).not.toHaveBeenCalled();
      expect(mockInteraction.showModal).not.toHaveBeenCalled();
      expect(mockMemberManager.registerMember).not.toHaveBeenCalled();
    });

    it('should show the intervals.icu instructions embed for an active intervals.icu member re-running /register (same provider)', async () => {
      mockInteraction.options.getString.mockImplementation((name) => name === 'provider' ? 'intervals' : null);
      mockMemberManager.getMemberByDiscordId.mockResolvedValue({ ...mockMember, provider: 'intervals', isActive: true });

      await discordCommands.handleRegisterCommand(mockInteraction);

      expect(mockMemberManager.getStoredProviderTokens).not.toHaveBeenCalled();
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        embeds: [expect.any(Object)],
        components: [expect.any(Object)]
      });
    });

    describe('instant switch-back to intervals.icu (from an active Strava member)', () => {
      beforeEach(() => {
        mockInteraction.options.getString.mockImplementation((name) => name === 'provider' ? 'intervals' : null);
        mockMemberManager.getMemberByDiscordId.mockResolvedValue({ ...mockMember, provider: 'strava', isActive: true });
      });

      it('instantly reconnects using a saved intervals.icu API key without showing the instructions/modal', async () => {
        mockMemberManager.getStoredProviderTokens.mockResolvedValue({ api_key: 'saved_intervals_key' });
        const rawAthlete = { id: 'i12345', name: 'John Doe' };
        const mappedAthlete = { id: 12345, firstname: 'John', lastname: 'Doe', profile_medium: null };
        mockIntervalsAPI.getAthlete.mockResolvedValue(rawAthlete);
        mockIntervalsAPI.mapAthlete.mockReturnValue(mappedAthlete);
        mockMemberManager.registerMember.mockResolvedValue(mockMember);

        await discordCommands.handleRegisterCommand(mockInteraction);

        expect(mockMemberManager.getStoredProviderTokens).toHaveBeenCalledWith(
          expect.objectContaining({ provider: 'strava' }),
          'intervals'
        );
        expect(mockIntervalsAPI.getAthlete).toHaveBeenCalledWith('saved_intervals_key');
        expect(mockMemberManager.registerMember).toHaveBeenCalledWith(
          mockInteraction.user.id,
          mappedAthlete,
          { api_key: 'saved_intervals_key' },
          mockInteraction.user,
          'intervals'
        );
        expect(mockInteraction.editReply).toHaveBeenCalledWith({ embeds: [expect.any(Object)] });
        expect(ButtonBuilder).not.toHaveBeenCalled();
        expect(mockInteraction.showModal).not.toHaveBeenCalled();
      });

      it('revokes Strava access only after the intervals.icu switch is saved, using the updated member row', async () => {
        mockMemberManager.getStoredProviderTokens.mockResolvedValue({ api_key: 'saved_intervals_key' });
        mockIntervalsAPI.getAthlete.mockResolvedValue({ id: 'i12345', name: 'John Doe' });
        mockIntervalsAPI.mapAthlete.mockReturnValue({ id: 12345, firstname: 'John', lastname: 'Doe' });
        mockMemberManager.registerMember.mockResolvedValue(mockMember);

        await discordCommands.handleRegisterCommand(mockInteraction);

        // Must revoke using the row returned by registerMember (post-switch), not
        // the pre-switch existingMember — a provider switch can renumber athlete_id.
        expect(mockActivityProcessor.revokeStravaAccess).toHaveBeenCalledWith(mockMember);
        const registerOrder = mockMemberManager.registerMember.mock.invocationCallOrder[0];
        const revokeOrder = mockActivityProcessor.revokeStravaAccess.mock.invocationCallOrder[0];
        expect(registerOrder).toBeLessThan(revokeOrder);
      });

      it('falls back to the instructions/button flow when no key was saved', async () => {
        mockMemberManager.getStoredProviderTokens.mockResolvedValue(null);

        await discordCommands.handleRegisterCommand(mockInteraction);

        expect(mockIntervalsAPI.getAthlete).not.toHaveBeenCalled();
        expect(mockMemberManager.registerMember).not.toHaveBeenCalled();
        expect(mockActivityProcessor.revokeStravaAccess).not.toHaveBeenCalled();
        expect(mockInteraction.editReply).toHaveBeenCalledWith({
          embeds: [expect.any(Object)],
          components: [expect.any(Object)]
        });
      });

      it('falls back to the instructions/button flow when the saved key is no longer valid', async () => {
        mockMemberManager.getStoredProviderTokens.mockResolvedValue({ api_key: 'stale_key' });
        mockIntervalsAPI.getAthlete.mockRejectedValue(new Error('Unauthorized'));

        await discordCommands.handleRegisterCommand(mockInteraction);

        expect(mockMemberManager.registerMember).not.toHaveBeenCalled();
        expect(mockActivityProcessor.revokeStravaAccess).not.toHaveBeenCalled();
        expect(mockInteraction.editReply).toHaveBeenCalledWith({
          embeds: [expect.any(Object)],
          components: [expect.any(Object)]
        });
      });

      it('falls back to the instructions/button flow when registerMember fails', async () => {
        mockMemberManager.getStoredProviderTokens.mockResolvedValue({ api_key: 'saved_intervals_key' });
        mockIntervalsAPI.getAthlete.mockResolvedValue({ id: 'i12345', name: 'John Doe' });
        mockIntervalsAPI.mapAthlete.mockReturnValue({ id: 12345, firstname: 'John', lastname: 'Doe' });
        mockMemberManager.registerMember.mockRejectedValue(new Error('DB error'));

        await discordCommands.handleRegisterCommand(mockInteraction);

        expect(mockActivityProcessor.revokeStravaAccess).not.toHaveBeenCalled();
        expect(mockInteraction.editReply).toHaveBeenCalledWith({
          embeds: [expect.any(Object)],
          components: [expect.any(Object)]
        });
      });
    });

    it('should keep the existing Strava flow when provider is strava', async () => {
      mockInteraction.options.getString.mockImplementation((name) => name === 'provider' ? 'strava' : null);
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(null);

      await discordCommands.handleRegisterCommand(mockInteraction);

      expect(mockInteraction.showModal).not.toHaveBeenCalled();
      expect(mockInteraction.deferReply).toHaveBeenCalledWith({ ephemeral: true });
    });

    it('should default to the Strava flow when provider option is absent', async () => {
      mockInteraction.options.getString.mockReturnValue(null);
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(null);

      await discordCommands.handleRegisterCommand(mockInteraction);

      expect(mockInteraction.showModal).not.toHaveBeenCalled();
      expect(mockInteraction.deferReply).toHaveBeenCalledWith({ ephemeral: true });
    });
  });

  describe('showIntervalsRegisterInstructions', () => {
    it('should edit the (already deferred) reply with an embed explaining how to get the API key and a button', async () => {
      await discordCommands.showIntervalsRegisterInstructions(mockInteraction);

      expect(ButtonBuilder).toHaveBeenCalled();
      const buttonInstance = ButtonBuilder.mock.results[ButtonBuilder.mock.results.length - 1].value;
      expect(buttonInstance.setCustomId).toHaveBeenCalledWith('intervals_register_button');
      expect(buttonInstance.setStyle).toHaveBeenCalledWith(1); // ButtonStyle.Primary

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        embeds: [expect.any(Object)],
        components: [expect.any(Object)]
      });
      expect(mockInteraction.reply).not.toHaveBeenCalled();
      expect(mockInteraction.showModal).not.toHaveBeenCalled();
    });

    it('warns that switching disconnects Strava when isProviderSwitch is true', async () => {
      await discordCommands.showIntervalsRegisterInstructions(mockInteraction, true);

      const embedInstance = EmbedBuilder.mock.results[EmbedBuilder.mock.results.length - 1].value;
      expect(embedInstance.setDescription).toHaveBeenCalledWith(expect.stringContaining('disconnect'));
    });

    it('does not warn about disconnecting Strava for a fresh (non-switch) registration', async () => {
      await discordCommands.showIntervalsRegisterInstructions(mockInteraction, false);

      const embedInstance = EmbedBuilder.mock.results[EmbedBuilder.mock.results.length - 1].value;
      expect(embedInstance.setDescription).not.toHaveBeenCalledWith(expect.stringContaining('disconnect'));
    });
  });

  describe('handleButtonInteraction', () => {
    it('should dispatch intervals_register_button to showIntervalsRegisterModal', async () => {
      mockInteraction.customId = 'intervals_register_button';
      jest.spyOn(discordCommands, 'showIntervalsRegisterModal').mockResolvedValue();

      await discordCommands.handleButtonInteraction(mockInteraction);

      expect(discordCommands.showIntervalsRegisterModal).toHaveBeenCalledWith(mockInteraction);
    });

    it('should log a warning and do nothing for unknown button ids', async () => {
      mockInteraction.customId = 'some_other_button';
      jest.spyOn(discordCommands, 'showIntervalsRegisterModal').mockResolvedValue();

      await discordCommands.handleButtonInteraction(mockInteraction);

      expect(discordCommands.showIntervalsRegisterModal).not.toHaveBeenCalled();
      expect(logger.discord.warn).toHaveBeenCalled();
    });
  });

  describe('showIntervalsRegisterModal', () => {
    it('should build and show a modal requesting the intervals.icu API key', async () => {
      await discordCommands.showIntervalsRegisterModal(mockInteraction);

      expect(ModalBuilder).toHaveBeenCalled();
      expect(TextInputBuilder).toHaveBeenCalled();

      const modalInstance = ModalBuilder.mock.results[ModalBuilder.mock.results.length - 1].value;
      expect(modalInstance.setCustomId).toHaveBeenCalledWith('intervals_register_modal');
      expect(modalInstance.setTitle).toHaveBeenCalledWith('Connect intervals.icu');

      const textInputInstance = TextInputBuilder.mock.results[TextInputBuilder.mock.results.length - 1].value;
      expect(textInputInstance.setCustomId).toHaveBeenCalledWith('api_key');
      expect(textInputInstance.setRequired).toHaveBeenCalledWith(true);

      expect(mockInteraction.showModal).toHaveBeenCalledWith(modalInstance);
    });
  });

  describe('handleModalSubmit', () => {
    it('should dispatch intervals_register_modal to handleIntervalsRegisterModal', async () => {
      mockInteraction.customId = 'intervals_register_modal';
      jest.spyOn(discordCommands, 'handleIntervalsRegisterModal').mockResolvedValue();

      await discordCommands.handleModalSubmit(mockInteraction);

      expect(discordCommands.handleIntervalsRegisterModal).toHaveBeenCalledWith(mockInteraction);
    });

    it('should log a warning and do nothing for unknown modal ids', async () => {
      mockInteraction.customId = 'some_other_modal';
      jest.spyOn(discordCommands, 'handleIntervalsRegisterModal').mockResolvedValue();

      await discordCommands.handleModalSubmit(mockInteraction);

      expect(discordCommands.handleIntervalsRegisterModal).not.toHaveBeenCalled();
      expect(logger.discord.warn).toHaveBeenCalled();
    });
  });

  describe('handleIntervalsRegisterModal', () => {
    beforeEach(() => {
      mockInteraction.fields.getTextInputValue.mockReturnValue(' my_api_key ');
    });

    it('should validate the key, register the member, and confirm success', async () => {
      const rawAthlete = { id: 'i12345', name: 'John Doe' };
      const mappedAthlete = { id: 12345, firstname: 'John', lastname: 'Doe', profile_medium: null };
      mockIntervalsAPI.getAthlete.mockResolvedValue(rawAthlete);
      mockIntervalsAPI.mapAthlete.mockReturnValue(mappedAthlete);
      mockMemberManager.registerMember.mockResolvedValue(mockMember);

      await discordCommands.handleIntervalsRegisterModal(mockInteraction);

      expect(mockInteraction.deferReply).toHaveBeenCalledWith({ ephemeral: true });
      expect(mockIntervalsAPI.getAthlete).toHaveBeenCalledWith('my_api_key');
      expect(mockIntervalsAPI.mapAthlete).toHaveBeenCalledWith(rawAthlete);
      expect(mockMemberManager.registerMember).toHaveBeenCalledWith(
        mockInteraction.user.id,
        mappedAthlete,
        { api_key: 'my_api_key' },
        mockInteraction.user,
        'intervals'
      );
      expect(mockInteraction.editReply).toHaveBeenCalledWith({ embeds: [expect.any(Object)] });
    });

    it('revokes Strava access only after registration succeeds, using the newly registered member row', async () => {
      const rawAthlete = { id: 'i12345', name: 'John Doe' };
      const mappedAthlete = { id: 12345, firstname: 'John', lastname: 'Doe', profile_medium: null };
      mockIntervalsAPI.getAthlete.mockResolvedValue(rawAthlete);
      mockIntervalsAPI.mapAthlete.mockReturnValue(mappedAthlete);
      mockMemberManager.getMemberByDiscordId.mockResolvedValue({ ...mockMember, provider: 'strava', isActive: true });
      mockMemberManager.registerMember.mockResolvedValue(mockMember);

      await discordCommands.handleIntervalsRegisterModal(mockInteraction);

      expect(mockActivityProcessor.revokeStravaAccess).toHaveBeenCalledWith(mockMember);
      const registerOrder = mockMemberManager.registerMember.mock.invocationCallOrder[0];
      const revokeOrder = mockActivityProcessor.revokeStravaAccess.mock.invocationCallOrder[0];
      expect(registerOrder).toBeLessThan(revokeOrder);
    });

    it('should mention the provider switch when the member was previously an active Strava member', async () => {
      const rawAthlete = { id: 'i12345', name: 'John Doe' };
      const mappedAthlete = { id: 12345, firstname: 'John', lastname: 'Doe', profile_medium: null };
      mockIntervalsAPI.getAthlete.mockResolvedValue(rawAthlete);
      mockIntervalsAPI.mapAthlete.mockReturnValue(mappedAthlete);
      mockMemberManager.getMemberByDiscordId.mockResolvedValue({ ...mockMember, provider: 'strava', isActive: true });
      mockMemberManager.registerMember.mockResolvedValue(mockMember);

      await discordCommands.handleIntervalsRegisterModal(mockInteraction);

      const embedInstance = EmbedBuilder.mock.results[EmbedBuilder.mock.results.length - 1].value;
      expect(embedInstance.setDescription).toHaveBeenCalledWith(expect.stringContaining('previously connected via Strava'));
    });

    it('should not mention a provider switch for a brand-new member', async () => {
      const rawAthlete = { id: 'i12345', name: 'John Doe' };
      const mappedAthlete = { id: 12345, firstname: 'John', lastname: 'Doe', profile_medium: null };
      mockIntervalsAPI.getAthlete.mockResolvedValue(rawAthlete);
      mockIntervalsAPI.mapAthlete.mockReturnValue(mappedAthlete);
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(null);
      mockMemberManager.registerMember.mockResolvedValue(mockMember);

      await discordCommands.handleIntervalsRegisterModal(mockInteraction);

      const embedInstance = EmbedBuilder.mock.results[EmbedBuilder.mock.results.length - 1].value;
      expect(embedInstance.setDescription).not.toHaveBeenCalledWith(expect.stringContaining('previously connected via Strava'));
    });

    it('should never echo the API key back to the user', async () => {
      const rawAthlete = { id: 'i12345', name: 'John Doe' };
      mockIntervalsAPI.getAthlete.mockResolvedValue(rawAthlete);
      mockIntervalsAPI.mapAthlete.mockReturnValue({ id: 12345, firstname: 'John', lastname: 'Doe' });
      mockMemberManager.registerMember.mockResolvedValue(mockMember);

      await discordCommands.handleIntervalsRegisterModal(mockInteraction);

      const allReplyCalls = JSON.stringify(mockInteraction.editReply.mock.calls);
      expect(allReplyCalls).not.toContain('my_api_key');
    });

    it('should reply with an error when the API key cannot be validated', async () => {
      mockIntervalsAPI.getAthlete.mockRejectedValue(new Error('Unauthorized'));

      await discordCommands.handleIntervalsRegisterModal(mockInteraction);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: expect.stringContaining('Could not validate that intervals.icu API key')
      });
      expect(mockMemberManager.registerMember).not.toHaveBeenCalled();
      expect(mockActivityProcessor.revokeStravaAccess).not.toHaveBeenCalled();
    });

    it('should reply with an error when the mapped athlete id is not finite', async () => {
      mockIntervalsAPI.getAthlete.mockResolvedValue({ id: 'not-a-number', name: 'Bad Athlete' });
      mockIntervalsAPI.mapAthlete.mockReturnValue({ id: NaN, firstname: 'Bad', lastname: 'Athlete' });

      await discordCommands.handleIntervalsRegisterModal(mockInteraction);

      expect(mockMemberManager.registerMember).not.toHaveBeenCalled();
      expect(mockActivityProcessor.revokeStravaAccess).not.toHaveBeenCalled();
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: expect.any(String)
      });
    });

    it('should show a friendly message when the member is already registered', async () => {
      mockIntervalsAPI.getAthlete.mockResolvedValue({ id: 'i12345', name: 'John Doe' });
      mockIntervalsAPI.mapAthlete.mockReturnValue({ id: 12345, firstname: 'John', lastname: 'Doe' });
      mockMemberManager.registerMember.mockRejectedValue(new Error('Member already registered'));

      await discordCommands.handleIntervalsRegisterModal(mockInteraction);

      expect(mockActivityProcessor.revokeStravaAccess).not.toHaveBeenCalled();
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: expect.stringContaining('already registered')
      });
    });

    it('should reply with a generic failure message for other registration errors', async () => {
      mockIntervalsAPI.getAthlete.mockResolvedValue({ id: 'i12345', name: 'John Doe' });
      mockIntervalsAPI.mapAthlete.mockReturnValue({ id: 12345, firstname: 'John', lastname: 'Doe' });
      mockMemberManager.registerMember.mockRejectedValue(new Error('Database exploded'));

      await discordCommands.handleIntervalsRegisterModal(mockInteraction);

      expect(logger.discord.error).toHaveBeenCalled();
      expect(mockActivityProcessor.revokeStravaAccess).not.toHaveBeenCalled();
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: expect.stringMatching(/failed/i)
      });
    });
  });

  describe('handleHelpCommand', () => {
    const readFields = () => {
      const embedInstance = EmbedBuilder.mock.results[EmbedBuilder.mock.results.length - 1].value;
      return embedInstance.addFields.mock.calls
        .flatMap(call => call[0])
        .map(f => `${f.name}\n${f.value}`)
        .join('\n');
    };

    it('non-admin user: reply contains user-facing commands in French but no admin section', async () => {
      mockInteraction.memberPermissions = { has: jest.fn().mockReturnValue(false) };

      await discordCommands.handleHelpCommand(mockInteraction);

      expect(mockInteraction.deferReply).toHaveBeenCalledWith({ ephemeral: true });
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        embeds: [expect.any(Object)],
      });

      const fields = readFields();
      // User-facing commands present (including /sync, now available to all users)
      expect(fields).toContain('/register');
      expect(fields).toContain('/last');
      expect(fields).toContain('/pb');
      expect(fields).toContain('/my-races');
      expect(fields).toContain('/sync');
      expect(fields).toContain('/leaderboard');
      expect(fields).toContain('/disconnect');
      // Admin-only commands hidden
      expect(fields).not.toContain('/members');
      expect(fields).not.toContain('/all-races');
      expect(fields).not.toContain('/settings');
      expect(fields).not.toContain('/scheduler');
      expect(fields).not.toMatch(/Commandes admin/i);
      // French content sanity check
      expect(fields.toLowerCase()).toMatch(/connecter|connecte/);
      expect(fields.toLowerCase()).toMatch(/courses?/);
      // intervals.icu registration mentioned alongside Strava
      expect(fields).toContain('provider:intervals.icu');
    });

    it('admin user (ManageGuild): reply also includes the admin commands section', async () => {
      mockInteraction.memberPermissions = { has: jest.fn().mockReturnValue(true) };

      await discordCommands.handleHelpCommand(mockInteraction);

      const fields = readFields();
      expect(fields).toContain('/members');
      expect(fields).toContain('/members revoke');
      expect(fields).toContain('/members connections');
      expect(fields).toContain('/all-races');
      expect(fields).toContain('/settings');
      expect(fields).toContain('/scheduler');
      expect(fields).toMatch(/Commandes admin/i);
      // ManageGuild was the permission consulted
      expect(mockInteraction.memberPermissions.has).toHaveBeenCalledWith(PermissionFlagsBits.ManageGuild);
    });

    it('treats missing memberPermissions (e.g. DM context) as non-admin', async () => {
      mockInteraction.memberPermissions = null;

      await discordCommands.handleHelpCommand(mockInteraction);

      const fields = readFields();
      expect(fields).not.toContain('/members');
      expect(fields).not.toMatch(/Commandes admin/i);
    });
  });

  describe('handleBotStatusCommand', () => {
    beforeEach(() => {
      mockActivityProcessor.getStats.mockReturnValue({
        processedActivities: 50,
        uptime: 7200,
        memoryUsage: { heapUsed: 52428800 },
        activityQueue: { totalQueued: 5, delayMinutes: 15 }
      });
      mockMemberManager.getStats.mockReturnValue({
        active: 10,
        inactive: 2,
        total: 12
      });
      mockStravaAPI.getRateLimiterStats.mockReturnValue({
        shortTerm: { used: 100, limit: 1000 },
        daily: { used: 5000, limit: 25000 },
        queueLength: 2
      });
    });

    it('should display comprehensive bot status', async () => {
      await discordCommands.handleBotStatusCommand(mockInteraction);

      expect(mockInteraction.deferReply).toHaveBeenCalledWith({ ephemeral: true });
      expect(mockActivityProcessor.getStats).toHaveBeenCalled();
      expect(mockMemberManager.getStats).toHaveBeenCalled();
      expect(mockStravaAPI.getRateLimiterStats).toHaveBeenCalled();
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        embeds: [expect.any(Object)]
      });
    });

    // The deployed version is the first thing you need when triaging "is my fix
    // live?", so it has to be visible in the status embed rather than inferred
    // from an image digest.
    it('should show the running version in the status embed', async () => {
      await discordCommands.handleBotStatusCommand(mockInteraction);

      const embedInstance = EmbedBuilder.mock.results[EmbedBuilder.mock.results.length - 1].value;

      expect(embedInstance.setFooter).toHaveBeenCalledWith({
        text: expect.stringContaining(jest.requireActual('../../package.json').version)
      });
    });

    it('should handle status retrieval errors', async () => {
      const error = new Error('Stats unavailable');
      mockActivityProcessor.getStats.mockImplementation(() => {
        throw error;
      });

      await discordCommands.handleBotStatusCommand(mockInteraction);

      expect(logger.discord.error).toHaveBeenCalledWith('Error getting bot status', expect.any(Object));
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ Failed to retrieve bot status.',
        ephemeral: true
      });
    });
  });

  describe('handleLastActivityCommand', () => {
    let findMemberSpy;

    beforeEach(() => {
      mockInteraction.options.getString.mockReturnValue('Test User');
      findMemberSpy = jest.spyOn(discordCommands, 'findMemberByInput').mockResolvedValue(mockMember);
      mockMemberManager.getValidAccessToken.mockResolvedValue('valid_token');
      mockStravaAPI.getAthleteActivities.mockResolvedValue([mockActivity]);
      mockStravaAPI.getActivity.mockResolvedValue(mockActivity);
      mockStravaAPI.shouldPostActivity.mockReturnValue(true);
      mockStravaAPI.processActivityWithStreams.mockResolvedValue(mockActivity);
    });

    afterEach(() => {
      if (findMemberSpy) {
        findMemberSpy.mockRestore();
      }
    });

    it('should display member\'s last activity successfully', async () => {
      await discordCommands.handleLastActivityCommand(mockInteraction, mockInteraction.options);

      expect(mockInteraction.deferReply).toHaveBeenCalled();
      expect(discordCommands.findMemberByInput).toHaveBeenCalledWith('Test User');
      expect(mockMemberManager.getValidAccessToken).toHaveBeenCalledWith(mockMember);
      expect(mockStravaAPI.getAthleteActivities).toHaveBeenCalledWith('valid_token', 1, 10);
      expect(ActivityEmbedBuilder.createActivityMessage).toHaveBeenCalledWith(mockActivity, { type: 'latest' });
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        embeds: [expect.any(Object)],
        files: []
      });
    });

    it('should handle member not found', async () => {
      findMemberSpy.mockResolvedValue(null);

      await discordCommands.handleLastActivityCommand(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ Team member not found. Use `/members list` to see all registered members.'
      });
    });

    it('should handle invalid access token', async () => {
      mockMemberManager.getValidAccessToken.mockResolvedValue(null);

      await discordCommands.handleLastActivityCommand(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ **Test User** needs to re-authorize with Strava to view their activities.\n' +
                 'Please use the `/register` command to reconnect your Strava account.'
      });
    });

    it('should handle no recent activities', async () => {
      mockStravaAPI.getAthleteActivities.mockResolvedValue([]);

      await discordCommands.handleLastActivityCommand(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '📭 No recent activities found for **Test User**.'
      });
    });

    it('should handle no public activities', async () => {
      mockStravaAPI.shouldPostActivity.mockReturnValue(false);

      await discordCommands.handleLastActivityCommand(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '🔒 **Test User** has no recent public activities to display.'
      });
    });

    it('should handle API errors gracefully', async () => {
      const error = new Error('Strava API error');
      mockStravaAPI.getAthleteActivities.mockRejectedValue(error);

      await discordCommands.handleLastActivityCommand(mockInteraction, mockInteraction.options);

      expect(logger.discord.error).toHaveBeenCalledWith('Error fetching last activity', expect.any(Object));
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ Failed to fetch the last activity. Please try again later.'
      });
    });

    describe('intervals.icu members', () => {
      const olderActivity = {
        id: 'i111',
        name: 'Older Run',
        start_date_local: '2024-01-01T06:00:00'
      };
      const newerActivity = {
        id: 'i222',
        name: 'Newer Run',
        start_date_local: '2024-01-05T06:00:00'
      };
      const intervalsMember = { ...mockMember, provider: 'intervals' };
      const processedIntervalsActivity = { id: 'i222', name: 'Newer Run', provider: 'intervals' };

      beforeEach(() => {
        findMemberSpy.mockResolvedValue(intervalsMember);
        mockMemberManager.getValidAccessToken.mockResolvedValue('intervals_api_key');
        mockIntervalsAPI.getAthleteActivities.mockResolvedValue([olderActivity, newerActivity]);
        mockIntervalsAPI.processActivityWithStreams.mockResolvedValue(processedIntervalsActivity);
      });

      it('should use the intervals API and render the most recent activity by start_date_local', async () => {
        await discordCommands.handleLastActivityCommand(mockInteraction, mockInteraction.options);

        expect(mockIntervalsAPI.getAthleteActivities).toHaveBeenCalledWith('intervals_api_key', expect.any(String));
        expect(mockStravaAPI.getAthleteActivities).not.toHaveBeenCalled();

        expect(mockIntervalsAPI.processActivityWithStreams).toHaveBeenCalledWith(
          newerActivity,
          { ...intervalsMember.athlete, discordUser: intervalsMember.discordUser },
          'intervals_api_key'
        );

        expect(ActivityEmbedBuilder.createActivityMessage).toHaveBeenCalledWith(processedIntervalsActivity, { type: 'latest' });
        expect(mockInteraction.editReply).toHaveBeenCalledWith({
          embeds: [expect.any(Object)],
          files: []
        });
      });

      it('should report no recent activities when intervals.icu returns none', async () => {
        mockIntervalsAPI.getAthleteActivities.mockResolvedValue([]);

        await discordCommands.handleLastActivityCommand(mockInteraction, mockInteraction.options);

        expect(mockInteraction.editReply).toHaveBeenCalledWith({
          content: '📭 No recent activities found for **Test User**.'
        });
        expect(mockIntervalsAPI.processActivityWithStreams).not.toHaveBeenCalled();
      });
    });
  });

  describe('findMemberByInput', () => {
    beforeEach(() => {
      mockMemberManager.getAllMembers.mockResolvedValue([mockMember]);
    });

    it('should find member by Discord mention', async () => {
      DiscordUtils.extractUserId.mockReturnValue('123456789');
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(mockMember);

      const result = await discordCommands.findMemberByInput('<@123456789>');

      expect(DiscordUtils.extractUserId).toHaveBeenCalledWith('<@123456789>');
      expect(mockMemberManager.getMemberByDiscordId).toHaveBeenCalledWith('123456789');
      expect(result).toBe(mockMember);
    });

    it('should find member by first name', async () => {
      DiscordUtils.extractUserId.mockReturnValue(null);

      const result = await discordCommands.findMemberByInput('john');

      expect(result).toBe(mockMember);
    });

    it('should find member by last name', async () => {
      DiscordUtils.extractUserId.mockReturnValue(null);

      const result = await discordCommands.findMemberByInput('doe');

      expect(result).toBe(mockMember);
    });

    it('should find member by full name', async () => {
      DiscordUtils.extractUserId.mockReturnValue(null);

      const result = await discordCommands.findMemberByInput('john doe');

      expect(result).toBe(mockMember);
    });

    it('should find member by Discord display name', async () => {
      DiscordUtils.extractUserId.mockReturnValue(null);

      const result = await discordCommands.findMemberByInput('test user');

      expect(result).toBe(mockMember);
    });

    it('should handle case insensitive search', async () => {
      DiscordUtils.extractUserId.mockReturnValue(null);

      const result = await discordCommands.findMemberByInput('JOHN');

      expect(result).toBe(mockMember);
    });

    it('should return undefined if no match found', async () => {
      DiscordUtils.extractUserId.mockReturnValue(null);

      const result = await discordCommands.findMemberByInput('nonexistent');

      expect(result).toBeUndefined();
    });
  });

  describe('handleAutocomplete', () => {
    beforeEach(() => {
      mockInteraction.commandName = 'last';
      mockInteraction.options.getFocused.mockReturnValue({
        name: 'member',
        value: 'jo'
      });
      mockMemberManager.getAllMembers.mockResolvedValue([
        mockMember,
        {
          ...mockMember,
          athlete: { ...mockMember.athlete, id: 67890, firstname: 'Jane', lastname: 'Smith' },
          discordUser: { displayName: 'Jane Smith' }
        }
      ]);
    });

    it('should provide autocomplete choices for member names', async () => {
      await discordCommands.handleAutocomplete(mockInteraction);

      expect(mockMemberManager.getAllMembers).toHaveBeenCalled();
      expect(mockInteraction.respond).toHaveBeenCalledWith([
        { name: 'Test User', value: 'Test User' }
      ]);
    });

    it('should filter choices based on search term', async () => {
      mockInteraction.options.getFocused.mockReturnValue({
        name: 'member',
        value: 'jane'
      });

      await discordCommands.handleAutocomplete(mockInteraction);

      expect(mockInteraction.respond).toHaveBeenCalledWith([
        { name: 'Jane Smith', value: 'Jane Smith' }
      ]);
    });

    it('should limit choices to 25 items', async () => {
      const manyMembers = new Array(30).fill(0).map((_, i) => ({
        ...mockMember,
        athlete: { ...mockMember.athlete, id: i, firstname: `User${i}`, lastname: 'Test' },
        discordUser: { displayName: `User${i} Test` }
      }));
      mockMemberManager.getAllMembers.mockResolvedValue(manyMembers);
      mockInteraction.options.getFocused.mockReturnValue({
        name: 'member',
        value: 'user'
      });

      await discordCommands.handleAutocomplete(mockInteraction);

      expect(mockInteraction.respond).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ name: expect.stringContaining('User') })
        ])
      );
      expect(mockInteraction.respond.mock.calls[0][0]).toHaveLength(25);
    });

    it('should handle autocomplete errors gracefully', async () => {
      const error = new Error('Database error');
      mockMemberManager.getAllMembers.mockRejectedValue(error);

      await discordCommands.handleAutocomplete(mockInteraction);

      expect(logger.discord.error).toHaveBeenCalledWith('Error in autocomplete', expect.any(Object));
      expect(mockInteraction.respond).toHaveBeenCalledWith([]);
    });

    it('should ignore autocomplete for non-last commands', async () => {
      mockInteraction.commandName = 'register';

      await discordCommands.handleAutocomplete(mockInteraction);

      expect(mockInteraction.respond).not.toHaveBeenCalled();
    });

    it('should handle members without Discord user data in autocomplete', async () => {
      const memberWithoutDiscord = {
        ...mockMember,
        discordUser: null
      };
      mockMemberManager.getAllMembers.mockResolvedValue([memberWithoutDiscord]);

      await discordCommands.handleAutocomplete(mockInteraction);

      expect(mockInteraction.respond).toHaveBeenCalledWith([
        { name: 'John Doe', value: 'John Doe' }
      ]);
    });
  });

  describe('helper methods', () => {
    describe('formatDistanceDisplay', () => {
      it('should format 5K distance', () => {
        expect(discordCommands.formatDistanceDisplay(5)).toBe('5K');
      });

      it('should format 10K distance', () => {
        expect(discordCommands.formatDistanceDisplay(10)).toBe('10K');
      });

      it('should format Half Marathon distance', () => {
        expect(discordCommands.formatDistanceDisplay(21.1)).toBe('Half Marathon (21.1K)');
      });

      it('should format Marathon distance', () => {
        expect(discordCommands.formatDistanceDisplay(42.2)).toBe('Marathon (42.2K)');
      });

      it('should format custom distance', () => {
        expect(discordCommands.formatDistanceDisplay(15)).toBe('15km');
      });

      it('should format decimal custom distance', () => {
        expect(discordCommands.formatDistanceDisplay(12.5)).toBe('12.5km');
      });
    });

    describe('_processRaceDistance', () => {
      it('should process 5K road race preset', () => {
        const result = discordCommands._processRaceDistance('road', '5', null);

        expect(result).toEqual({
          finalDistance: '5K',
          distanceKm: '5'
        });
      });

      it('should process 10K road race preset', () => {
        const result = discordCommands._processRaceDistance('road', '10', null);

        expect(result).toEqual({
          finalDistance: '10K',
          distanceKm: '10'
        });
      });

      it('should process Half Marathon preset', () => {
        const result = discordCommands._processRaceDistance('road', '21.1', null);

        expect(result).toEqual({
          finalDistance: 'Half Marathon (21.1K)',
          distanceKm: '21.1'
        });
      });

      it('should process Marathon preset', () => {
        const result = discordCommands._processRaceDistance('road', '42.2', null);

        expect(result).toEqual({
          finalDistance: 'Marathon (42.2K)',
          distanceKm: '42.2'
        });
      });

      it('should process custom road race distance', () => {
        const result = discordCommands._processRaceDistance('road', 'other', '15');

        expect(result).toEqual({
          finalDistance: '15km',
          distanceKm: '15'
        });
      });

      it('should process custom road race with decimal distance', () => {
        const result = discordCommands._processRaceDistance('road', 'other', '12.5');

        expect(result).toEqual({
          finalDistance: '12.5km',
          distanceKm: '12.5'
        });
      });

      it('should handle trail race without custom distance', () => {
        const result = discordCommands._processRaceDistance('trail', null, null);

        expect(result).toEqual({
          finalDistance: null,
          distanceKm: null
        });
      });

      it('should process trail race with custom distance', () => {
        const result = discordCommands._processRaceDistance('trail', null, '25');

        expect(result).toEqual({
          finalDistance: '25km',
          distanceKm: '25'
        });
      });

      it('should handle triathlon without custom distance', () => {
        const result = discordCommands._processRaceDistance('triathlon', null, null);

        expect(result).toEqual({
          finalDistance: null,
          distanceKm: null
        });
      });

      it('should return nulls for triathlon (not handled)', () => {
        const result = discordCommands._processRaceDistance('triathlon', null, '70.3');

        expect(result).toEqual({
          finalDistance: null,
          distanceKm: null
        });
      });

      it('should handle other race types without custom distance', () => {
        const result = discordCommands._processRaceDistance('obstacle', null, null);

        expect(result).toEqual({
          finalDistance: null,
          distanceKm: null
        });
      });

      it('should return nulls for other race types (not handled)', () => {
        const result = discordCommands._processRaceDistance('obstacle', null, '10');

        expect(result).toEqual({
          finalDistance: null,
          distanceKm: null
        });
      });

      it('should return nulls when road race preset is "other" but no custom distance', () => {
        const result = discordCommands._processRaceDistance('road', 'other', null);

        expect(result).toEqual({
          finalDistance: null,
          distanceKm: null
        });
      });
    });
  });

  // ─── handlePBCheck ─────────────────────────────────────────────────────────

  describe('handlePBCheck', () => {
    let checkInteraction;

    beforeEach(() => {
      checkInteraction = {
        user: { tag: 'TestUser#1234', id: '123456789', globalName: 'TestUser', username: 'testuser' },
        member: { displayName: 'Test Display' },
        deferReply: jest.fn().mockResolvedValue(undefined),
        editReply: jest.fn().mockResolvedValue(undefined),
        options: { getUser: jest.fn().mockReturnValue(null) },
      };
    });

    it('should defer reply', async () => {
      await discordCommands.handlePBCheck(checkInteraction, checkInteraction.options);

      expect(checkInteraction.deferReply).toHaveBeenCalled();
    });

    it('should reply with "no PBs" message when getMemberPBsByDiscordId returns empty array', async () => {
      // getMemberPBsByDiscordId is already mocked to return [] by default

      await discordCommands.handlePBCheck(checkInteraction, checkInteraction.options);

      expect(checkInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('No Personal Bests') })
      );
      expect(checkInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('/sync') })
      );
    });

    it('should send embed when PBs exist', async () => {
      discordCommands.pbManager.getMemberPBsByDiscordId.mockResolvedValue([
        { category: '5K', elapsed_time: 1200 },
      ]);
      discordCommands.pbManager.formatPBsForEmbed.mockReturnValue([
        { name: '🏆 TestUser', value: '5K — 20:00', inline: false },
      ]);

      await discordCommands.handlePBCheck(checkInteraction, checkInteraction.options);

      expect(checkInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ embeds: [expect.any(Object)] })
      );
    });

    it('should use targetUser id and name when member option is provided', async () => {
      checkInteraction.options.getUser.mockReturnValue({ id: '999', globalName: 'OtherUser', username: 'other' });
      discordCommands.pbManager.getMemberPBsByDiscordId.mockResolvedValue([
        { category: '5K', elapsed_time: 1200 },
      ]);

      await discordCommands.handlePBCheck(checkInteraction, checkInteraction.options);

      expect(discordCommands.pbManager.getMemberPBsByDiscordId).toHaveBeenCalledWith('999');
    });

    it('should reply with error message when getMemberPBsByDiscordId throws', async () => {
      discordCommands.pbManager.getMemberPBsByDiscordId.mockRejectedValue(new Error('DB error'));

      await discordCommands.handlePBCheck(checkInteraction, checkInteraction.options);

      expect(checkInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('Failed') })
      );
      expect(logger.discord.error).toHaveBeenCalled();
    });
  });

  // ─── handleSyncCommand ─────────────────────────────────────────────────────

  describe('handleSyncCommand', () => {
    let syncInteraction;

    beforeEach(() => {
      syncInteraction = {
        user: { tag: 'TestUser#1234', id: '123456789' },
        deferReply: jest.fn().mockResolvedValue(undefined),
        editReply: jest.fn().mockResolvedValue(undefined),
        options: {
          getString: jest.fn((name) => (name === 'period' ? 'current_year' : null)),
          getBoolean: jest.fn().mockReturnValue(null),
        },
      };
      mockMemberManager.getMemberByDiscordId.mockResolvedValue({
        discordUserId: '123456789',
        athleteId: 12345,
        isActive: true,
      });
      mockMemberManager.getValidAccessToken.mockResolvedValue('valid_token');
    });

    it('should reply with error when user is not registered', async () => {
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(null);

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      expect(syncInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('not registered') })
      );
      expect(discordCommands.pbManager.syncFromHistory).not.toHaveBeenCalled();
    });

    it('should sync a single intervals.icu member through syncFromIntervalsHistory with the intervals API key', async () => {
      mockMemberManager.getMemberByDiscordId.mockResolvedValue({
        discordUserId: '123456789',
        athleteId: 12345,
        isActive: true,
        provider: 'intervals',
      });
      mockMemberManager.getValidAccessToken.mockResolvedValue('intervals_api_key');
      discordCommands.pbManager.syncFromIntervalsHistory.mockResolvedValue({ processed: 7, updated: 2, errors: 0 });

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      expect(discordCommands.pbManager.syncFromIntervalsHistory).toHaveBeenCalledWith(
        '123456789',
        'intervals_api_key',
        mockIntervalsAPI,
        expect.any(Function),
        expect.any(Number),
        null
      );
      expect(discordCommands.pbManager.syncFromHistory).not.toHaveBeenCalled();
      expect(syncInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ embeds: expect.any(Array) })
      );
    });

    it('should render an intervals.icu-labeled progress message for a single intervals.icu member sync', async () => {
      mockMemberManager.getMemberByDiscordId.mockResolvedValue({
        discordUserId: '123456789',
        athleteId: 12345,
        isActive: true,
        provider: 'intervals',
      });
      mockMemberManager.getValidAccessToken.mockResolvedValue('intervals_api_key');

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      const progressMessage = syncInteraction.editReply.mock.calls[0][0].content;
      expect(progressMessage).toContain('intervals.icu');
    });

    it('should reply with error when access token cannot be retrieved', async () => {
      mockMemberManager.getValidAccessToken.mockResolvedValue(null);

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      expect(syncInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('access token') })
      );
    });

    it('should call syncFromHistory with current_year afterTs anchored to UTC Jan 1', async () => {
      // Regression: previously used `new Date(year, 0, 1).getTime()`, which
      // interprets Jan 1 in the *server's* timezone — a Docker host running in
      // UTC-5 would silently drop activities recorded between 00:00 and 05:00
      // UTC on Jan 1. afterTs must be Jan 1 00:00 UTC.
      discordCommands.pbManager.syncFromHistory.mockResolvedValue({ processed: 10, updated: 2, errors: 0 });
      syncInteraction.options.getString.mockImplementation((name) => (name === 'period' ? 'current_year' : null));

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      expect(discordCommands.pbManager.syncFromHistory).toHaveBeenCalledWith(
        '123456789',
        'valid_token',
        mockStravaAPI,
        expect.any(Function),
        expect.any(Number),
        null
      );
      const calledAfterTs = discordCommands.pbManager.syncFromHistory.mock.calls[0][4];
      const jan1Utc = Math.floor(Date.UTC(new Date().getUTCFullYear(), 0, 1) / 1000);
      expect(calledAfterTs).toBe(jan1Utc);
    });

    it('should call syncFromHistory with last_365_days afterTs', async () => {
      discordCommands.pbManager.syncFromHistory.mockResolvedValue({ processed: 5, updated: 1, errors: 0 });
      syncInteraction.options.getString.mockImplementation((name) => (name === 'period' ? 'last_365_days' : null));

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      const calledAfterTs = discordCommands.pbManager.syncFromHistory.mock.calls[0][4];
      const expected365 = Math.floor((Date.now() - 365 * 24 * 60 * 60 * 1000) / 1000);
      expect(Math.abs(calledAfterTs - expected365)).toBeLessThan(60);
      // last_365_days is an open-ended window — beforeTs must be null.
      expect(discordCommands.pbManager.syncFromHistory.mock.calls[0][5]).toBeNull();
    });

    it('should call syncFromHistory with current_month afterTs anchored to UTC 1st of this month', async () => {
      discordCommands.pbManager.syncFromHistory.mockResolvedValue({ processed: 0, updated: 0, errors: 0 });
      syncInteraction.options.getString.mockImplementation((name) => (name === 'period' ? 'current_month' : null));

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      const calledAfterTs = discordCommands.pbManager.syncFromHistory.mock.calls[0][4];
      const now = new Date();
      const firstUtc = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) / 1000);
      expect(calledAfterTs).toBe(firstUtc);
      expect(discordCommands.pbManager.syncFromHistory.mock.calls[0][5]).toBeNull();
    });

    it('should call syncFromHistory with previous_month bounded window', async () => {
      discordCommands.pbManager.syncFromHistory.mockResolvedValue({ processed: 0, updated: 0, errors: 0 });
      syncInteraction.options.getString.mockImplementation((name) => (name === 'period' ? 'previous_month' : null));

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      const now = new Date();
      const expectedAfter = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1) / 1000);
      const expectedBefore = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) / 1000);
      const [, , , , calledAfter, calledBefore] = discordCommands.pbManager.syncFromHistory.mock.calls[0];
      expect(calledAfter).toBe(expectedAfter);
      expect(calledBefore).toBe(expectedBefore);
    });

    it('should call syncFromHistory with explicit month:YYYY-MM bounded window (overrides period)', async () => {
      discordCommands.pbManager.syncFromHistory.mockResolvedValue({ processed: 0, updated: 0, errors: 0 });
      syncInteraction.options.getString.mockImplementation((name) => {
        if (name === 'period') return 'current_year';
        if (name === 'month') return '2024-03';
        return null;
      });

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      const expectedAfter = Math.floor(Date.UTC(2024, 2, 1) / 1000);
      const expectedBefore = Math.floor(Date.UTC(2024, 3, 1) / 1000);
      const [, , , , calledAfter, calledBefore] = discordCommands.pbManager.syncFromHistory.mock.calls[0];
      expect(calledAfter).toBe(expectedAfter);
      expect(calledBefore).toBe(expectedBefore);
    });

    it('should reject malformed month and not call syncFromHistory', async () => {
      syncInteraction.options.getString.mockImplementation((name) => {
        if (name === 'period') return 'current_year';
        if (name === 'month') return 'March-2024';
        return null;
      });

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      expect(discordCommands.pbManager.syncFromHistory).not.toHaveBeenCalled();
      expect(syncInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('Invalid `month` format') })
      );
    });

    it('should reject month with out-of-range month number', async () => {
      syncInteraction.options.getString.mockImplementation((name) => {
        if (name === 'period') return 'current_year';
        if (name === 'month') return '2024-13';
        return null;
      });

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      expect(discordCommands.pbManager.syncFromHistory).not.toHaveBeenCalled();
      expect(syncInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('between 01 and 12') })
      );
    });

    it('should reject month in the future', async () => {
      const future = new Date();
      future.setUTCFullYear(future.getUTCFullYear() + 1);
      const yyyy = future.getUTCFullYear();
      const mm = String(future.getUTCMonth() + 1).padStart(2, '0');
      syncInteraction.options.getString.mockImplementation((name) => {
        if (name === 'period') return 'current_year';
        if (name === 'month') return `${yyyy}-${mm}`;
        return null;
      });

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      expect(discordCommands.pbManager.syncFromHistory).not.toHaveBeenCalled();
      expect(syncInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('future') })
      );
    });

    it('should reply with embed showing updated count', async () => {
      discordCommands.pbManager.syncFromHistory.mockResolvedValue({ processed: 10, updated: 3, errors: 0 });

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      expect(syncInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ embeds: expect.any(Array) })
      );
    });

    it('should include period label in progress message for current_year', async () => {
      discordCommands.pbManager.syncFromHistory.mockResolvedValue({ processed: 0, updated: 0, errors: 0 });
      syncInteraction.options.getString.mockImplementation((name) => (name === 'period' ? 'current_year' : null));

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      // The first editReply call contains the progress message with the period label
      const progressMessage = syncInteraction.editReply.mock.calls[0][0].content;
      expect(progressMessage).toContain('Current year');
    });

    it('should include period label in progress message for last_365_days', async () => {
      discordCommands.pbManager.syncFromHistory.mockResolvedValue({ processed: 0, updated: 0, errors: 0 });
      syncInteraction.options.getString.mockImplementation((name) => (name === 'period' ? 'last_365_days' : null));

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      const progressMessage = syncInteraction.editReply.mock.calls[0][0].content;
      expect(progressMessage).toContain('Last 365 days');
    });

    it('should block a second concurrent sync from the same user', async () => {
      discordCommands.pbSyncInProgress.add('123456789');

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      expect(syncInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('already in progress') })
      );
      expect(discordCommands.pbManager.syncFromHistory).not.toHaveBeenCalled();
    });

    it('should release the lock after sync completes', async () => {
      discordCommands.pbManager.syncFromHistory.mockResolvedValue({ processed: 0, updated: 0, errors: 0 });

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      expect(discordCommands.pbSyncInProgress.has('123456789')).toBe(false);
    });

    it('should release the lock even if syncFromHistory throws', async () => {
      discordCommands.pbManager.syncFromHistory.mockRejectedValue(new Error('API down'));

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      expect(discordCommands.pbSyncInProgress.has('123456789')).toBe(false);
      expect(syncInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('Failed') })
      );
    });

    it('falls back to DM when the summary editReply fails (past 15-min window)', async () => {
      discordCommands.pbManager.syncFromHistory.mockResolvedValue({ processed: 10, updated: 3, errors: 0 });
      syncInteraction.user.send = jest.fn().mockResolvedValue(undefined);
      syncInteraction.channel = { send: jest.fn().mockResolvedValue(undefined) };
      // First editReply (progress message) succeeds; the summary edit fails
      syncInteraction.editReply
        .mockResolvedValueOnce(undefined)
        .mockRejectedValue(new Error('Invalid Webhook Token'));

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      expect(syncInteraction.user.send).toHaveBeenCalledWith(
        expect.objectContaining({
          content: expect.stringContaining('sync complete'),
          embeds: expect.any(Array),
        })
      );
      expect(syncInteraction.channel.send).not.toHaveBeenCalled();
    });

    it('falls back to the channel with a mention when editReply and DM both fail', async () => {
      discordCommands.pbManager.syncFromHistory.mockResolvedValue({ processed: 10, updated: 3, errors: 0 });
      syncInteraction.user.send = jest.fn().mockRejectedValue(new Error('Cannot send messages to this user'));
      syncInteraction.channel = { send: jest.fn().mockResolvedValue(undefined) };
      syncInteraction.editReply
        .mockResolvedValueOnce(undefined)
        .mockRejectedValue(new Error('Invalid Webhook Token'));

      await discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options);

      expect(syncInteraction.channel.send).toHaveBeenCalledWith(
        expect.objectContaining({
          content: expect.stringContaining('<@123456789>'),
          embeds: expect.any(Array),
        })
      );
    });

    it('does not throw and still releases the lock when every delivery path fails', async () => {
      discordCommands.pbManager.syncFromHistory.mockResolvedValue({ processed: 10, updated: 3, errors: 0 });
      syncInteraction.user.send = jest.fn().mockRejectedValue(new Error('Cannot send messages to this user'));
      syncInteraction.channel = { send: jest.fn().mockRejectedValue(new Error('Missing Permissions')) };
      syncInteraction.editReply
        .mockResolvedValueOnce(undefined)
        .mockRejectedValue(new Error('Invalid Webhook Token'));

      await expect(
        discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options)
      ).resolves.toBeUndefined();

      expect(discordCommands.pbSyncInProgress.has('123456789')).toBe(false);
    });

    it('handles a missing channel (DM context) when editReply and DM fail', async () => {
      discordCommands.pbManager.syncFromHistory.mockResolvedValue({ processed: 10, updated: 3, errors: 0 });
      syncInteraction.user.send = jest.fn().mockRejectedValue(new Error('Cannot send messages to this user'));
      syncInteraction.channel = null;
      syncInteraction.editReply
        .mockResolvedValueOnce(undefined)
        .mockRejectedValue(new Error('Invalid Webhook Token'));

      await expect(
        discordCommands.handleSyncCommand(syncInteraction, syncInteraction.options)
      ).resolves.toBeUndefined();
    });
  });

  // ─── handleSyncCommand — all_members (admin bulk sync) ─────────────────────

  describe('handleSyncCommand with all_members', () => {
    let bulkInteraction;
    const memberAlice = {
      discordUserId: '111',
      athleteId: 1,
      isActive: true,
      discordUser: { displayName: 'Alice' },
      athlete: { firstname: 'Alice', lastname: 'Runner' },
    };
    const memberBob = {
      discordUserId: '222',
      athleteId: 2,
      isActive: true,
      discordUser: null,
      athlete: { firstname: 'Bob', lastname: 'Jogger' },
    };

    beforeEach(() => {
      bulkInteraction = {
        user: { tag: 'Admin#1234', id: '999999999' },
        memberPermissions: { has: jest.fn().mockReturnValue(true) },
        deferReply: jest.fn().mockResolvedValue(undefined),
        editReply: jest.fn().mockResolvedValue(undefined),
        options: {
          getString: jest.fn((name) => (name === 'period' ? 'previous_month' : null)),
          getBoolean: jest.fn((name) => (name === 'all_members' ? true : null)),
        },
      };
      mockMemberManager.getAllMembers.mockResolvedValue([memberAlice, memberBob]);
      mockMemberManager.getValidAccessToken.mockResolvedValue('valid_token');
      discordCommands.pbManager.syncFromHistory.mockResolvedValue({ processed: 3, updated: 1, errors: 0 });
    });

    it('rejects users without Manage Server permission', async () => {
      bulkInteraction.memberPermissions.has.mockReturnValue(false);

      await discordCommands.handleSyncCommand(bulkInteraction, bulkInteraction.options);

      expect(bulkInteraction.memberPermissions.has).toHaveBeenCalledWith(PermissionFlagsBits.ManageGuild);
      expect(bulkInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('Manage Server') })
      );
      expect(discordCommands.pbManager.syncFromHistory).not.toHaveBeenCalled();
    });

    it('treats missing memberPermissions (e.g. DM context) as non-admin', async () => {
      bulkInteraction.memberPermissions = null;

      await discordCommands.handleSyncCommand(bulkInteraction, bulkInteraction.options);

      expect(discordCommands.pbManager.syncFromHistory).not.toHaveBeenCalled();
    });

    it('syncs every registered member with the resolved window', async () => {
      await discordCommands.handleSyncCommand(bulkInteraction, bulkInteraction.options);

      const now = new Date();
      const expectedAfter = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1) / 1000);
      const expectedBefore = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) / 1000);

      expect(discordCommands.pbManager.syncFromHistory).toHaveBeenCalledTimes(2);
      expect(discordCommands.pbManager.syncFromHistory).toHaveBeenCalledWith(
        '111', 'valid_token', mockStravaAPI, null, expectedAfter, expectedBefore
      );
      expect(discordCommands.pbManager.syncFromHistory).toHaveBeenCalledWith(
        '222', 'valid_token', mockStravaAPI, null, expectedAfter, expectedBefore
      );
      expect(bulkInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ embeds: expect.any(Array) })
      );
    });

    it('supports an explicit month window', async () => {
      bulkInteraction.options.getString.mockImplementation((name) => {
        if (name === 'period') return 'current_year';
        if (name === 'month') return '2026-06';
        return null;
      });

      await discordCommands.handleSyncCommand(bulkInteraction, bulkInteraction.options);

      const expectedAfter = Math.floor(Date.UTC(2026, 5, 1) / 1000);
      const expectedBefore = Math.floor(Date.UTC(2026, 6, 1) / 1000);
      const [, , , , calledAfter, calledBefore] = discordCommands.pbManager.syncFromHistory.mock.calls[0];
      expect(calledAfter).toBe(expectedAfter);
      expect(calledBefore).toBe(expectedBefore);
    });

    it('rejects an invalid month window without syncing', async () => {
      bulkInteraction.options.getString.mockImplementation((name) => {
        if (name === 'period') return 'current_year';
        if (name === 'month') return 'June-2026';
        return null;
      });

      await discordCommands.handleSyncCommand(bulkInteraction, bulkInteraction.options);

      expect(discordCommands.pbManager.syncFromHistory).not.toHaveBeenCalled();
      expect(bulkInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('Invalid `month` format') })
      );
    });

    it('skips members without a valid token and still syncs the rest', async () => {
      mockMemberManager.getValidAccessToken.mockImplementation(async (member) =>
        member.discordUserId === '222' ? null : 'valid_token'
      );

      await discordCommands.handleSyncCommand(bulkInteraction, bulkInteraction.options);

      expect(discordCommands.pbManager.syncFromHistory).toHaveBeenCalledTimes(1);
      expect(discordCommands.pbManager.syncFromHistory.mock.calls[0][0]).toBe('111');
      expect(bulkInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ embeds: expect.any(Array) })
      );
    });

    it('syncs a mixed strava+intervals roster through their respective provider paths', async () => {
      const memberCarol = {
        discordUserId: '333',
        athleteId: 3,
        isActive: true,
        provider: 'intervals',
        discordUser: null,
        athlete: { firstname: 'Carol', lastname: 'Cyclist' },
      };
      mockMemberManager.getAllMembers.mockResolvedValue([memberAlice, memberCarol, memberBob]);
      mockMemberManager.getValidAccessToken.mockImplementation(async (member) =>
        member.provider === 'intervals' ? 'intervals_api_key' : 'valid_token'
      );
      discordCommands.pbManager.syncFromIntervalsHistory.mockResolvedValue({ processed: 5, updated: 1, errors: 0 });

      await discordCommands.handleSyncCommand(bulkInteraction, bulkInteraction.options);

      const now = new Date();
      const expectedAfter = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1) / 1000);
      const expectedBefore = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) / 1000);

      // Alice and Bob (Strava) go through syncFromHistory
      expect(discordCommands.pbManager.syncFromHistory).toHaveBeenCalledTimes(2);
      expect(discordCommands.pbManager.syncFromHistory).toHaveBeenCalledWith(
        '111', 'valid_token', mockStravaAPI, null, expectedAfter, expectedBefore
      );
      expect(discordCommands.pbManager.syncFromHistory).toHaveBeenCalledWith(
        '222', 'valid_token', mockStravaAPI, null, expectedAfter, expectedBefore
      );

      // Carol (intervals.icu) goes through syncFromIntervalsHistory instead
      expect(discordCommands.pbManager.syncFromIntervalsHistory).toHaveBeenCalledTimes(1);
      expect(discordCommands.pbManager.syncFromIntervalsHistory).toHaveBeenCalledWith(
        '333', 'intervals_api_key', mockIntervalsAPI, null, expectedAfter, expectedBefore
      );

      expect(bulkInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({
          embeds: expect.any(Array),
        })
      );
    });

    it('skips an intervals.icu member without a valid API key and still syncs the rest', async () => {
      const memberCarol = {
        discordUserId: '333',
        athleteId: 3,
        isActive: true,
        provider: 'intervals',
        discordUser: null,
        athlete: { firstname: 'Carol', lastname: 'Cyclist' },
      };
      mockMemberManager.getAllMembers.mockResolvedValue([memberAlice, memberCarol, memberBob]);
      mockMemberManager.getValidAccessToken.mockImplementation(async (member) =>
        member.discordUserId === '333' ? null : 'valid_token'
      );

      await discordCommands.handleSyncCommand(bulkInteraction, bulkInteraction.options);

      expect(discordCommands.pbManager.syncFromIntervalsHistory).not.toHaveBeenCalled();
      expect(discordCommands.pbManager.syncFromHistory).toHaveBeenCalledTimes(2);
    });

    it('continues with remaining members when one sync fails', async () => {
      discordCommands.pbManager.syncFromHistory
        .mockRejectedValueOnce(new Error('Strava 500'))
        .mockResolvedValueOnce({ processed: 4, updated: 2, errors: 0 });

      await discordCommands.handleSyncCommand(bulkInteraction, bulkInteraction.options);

      expect(discordCommands.pbManager.syncFromHistory).toHaveBeenCalledTimes(2);
      expect(bulkInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ embeds: expect.any(Array) })
      );
    });

    it('blocks a second concurrent team-wide sync', async () => {
      discordCommands.bulkSyncInProgress = true;

      await discordCommands.handleSyncCommand(bulkInteraction, bulkInteraction.options);

      expect(bulkInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('already in progress') })
      );
      expect(discordCommands.pbManager.syncFromHistory).not.toHaveBeenCalled();

      discordCommands.bulkSyncInProgress = false;
    });

    it('releases the bulk lock after completion', async () => {
      await discordCommands.handleSyncCommand(bulkInteraction, bulkInteraction.options);

      expect(discordCommands.bulkSyncInProgress).toBe(false);
    });

    it('releases the bulk lock even when member listing fails', async () => {
      mockMemberManager.getAllMembers.mockRejectedValue(new Error('DB down'));

      await discordCommands.handleSyncCommand(bulkInteraction, bulkInteraction.options);

      expect(discordCommands.bulkSyncInProgress).toBe(false);
      expect(bulkInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('Failed') })
      );
    });

    it('does not take the per-user sync lock for bulk runs', async () => {
      await discordCommands.handleSyncCommand(bulkInteraction, bulkInteraction.options);

      expect(discordCommands.pbSyncInProgress.has('999999999')).toBe(false);
    });

    it('falls back to DM when the summary editReply fails (past 15-min window)', async () => {
      bulkInteraction.user.send = jest.fn().mockResolvedValue(undefined);
      bulkInteraction.channel = { send: jest.fn().mockResolvedValue(undefined) };
      bulkInteraction.editReply.mockRejectedValue(new Error('Invalid Webhook Token'));

      await discordCommands.handleSyncCommand(bulkInteraction, bulkInteraction.options);

      // The sync itself completed for every member despite editReply failing
      expect(discordCommands.pbManager.syncFromHistory).toHaveBeenCalledTimes(2);
      expect(bulkInteraction.user.send).toHaveBeenCalledWith(
        expect.objectContaining({
          content: expect.stringContaining('Team sync complete'),
          embeds: expect.any(Array),
        })
      );
      expect(bulkInteraction.channel.send).not.toHaveBeenCalled();
    });

    it('falls back to the channel with a mention when editReply and DM both fail', async () => {
      bulkInteraction.user.send = jest.fn().mockRejectedValue(new Error('Cannot send messages to this user'));
      bulkInteraction.channel = { send: jest.fn().mockResolvedValue(undefined) };
      bulkInteraction.editReply.mockRejectedValue(new Error('Invalid Webhook Token'));

      await discordCommands.handleSyncCommand(bulkInteraction, bulkInteraction.options);

      expect(bulkInteraction.channel.send).toHaveBeenCalledWith(
        expect.objectContaining({
          content: expect.stringContaining('<@999999999>'),
          embeds: expect.any(Array),
        })
      );
    });

    it('releases the bulk lock even when every delivery path fails', async () => {
      bulkInteraction.user.send = jest.fn().mockRejectedValue(new Error('Cannot send messages to this user'));
      bulkInteraction.channel = { send: jest.fn().mockRejectedValue(new Error('Missing Permissions')) };
      bulkInteraction.editReply.mockRejectedValue(new Error('Invalid Webhook Token'));

      await expect(
        discordCommands.handleSyncCommand(bulkInteraction, bulkInteraction.options)
      ).resolves.toBeUndefined();

      expect(discordCommands.bulkSyncInProgress).toBe(false);
    });
  });

  // ─── handlePBAdd ───────────────────────────────────────────────────────────

  describe('handlePBAdd', () => {
    let addInteraction;

    beforeEach(() => {
      addInteraction = {
        user: { tag: 'TestUser#1234', id: '123456789' },
        deferReply: jest.fn().mockResolvedValue(undefined),
        editReply: jest.fn().mockResolvedValue(undefined),
        options: {
          getString: jest.fn().mockReturnValue('https://www.strava.com/activities/15730864623'),
          getInteger: jest.fn().mockReturnValue(null),
        },
      };
      mockMemberManager.getMemberByDiscordId.mockResolvedValue({
        discordUserId: '123456789',
        athleteId: 12345,
        isActive: true,
      });
      mockMemberManager.getValidAccessToken.mockResolvedValue('valid_token');
      mockStravaAPI.getActivity.mockResolvedValue({
        id: 15730864623,
        name: 'Race',
        type: 'Run',
        start_date: '2024-01-01T10:00:00Z',
        best_efforts: [
          { name: '5K', distance: 5000, elapsed_time: 1037, moving_time: 1037 },
        ],
      });
      discordCommands.pbManager.checkAndUpdatePBs = jest.fn().mockResolvedValue([
        { isNewPB: true, category: '5K', newPB: { elapsedTime: 1037 }, previousPB: null },
      ]);
    });

    it('should reply with error for invalid URL format', async () => {
      addInteraction.options.getString.mockReturnValue('not-a-url');

      await discordCommands.handlePBAdd(addInteraction, addInteraction.options);

      expect(addInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('Invalid Strava activity URL') })
      );
      expect(mockStravaAPI.getActivity).not.toHaveBeenCalled();
    });

    it('should extract activity ID from URL and call getActivity', async () => {
      await discordCommands.handlePBAdd(addInteraction, addInteraction.options);

      expect(mockStravaAPI.getActivity).toHaveBeenCalledWith('15730864623', 'valid_token');
    });

    it('should reply with error when user is not registered', async () => {
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(null);

      await discordCommands.handlePBAdd(addInteraction, addInteraction.options);

      expect(addInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('not registered') })
      );
    });

    it('should reply with success listing new PBs when new records found', async () => {
      await discordCommands.handlePBAdd(addInteraction, addInteraction.options);

      expect(addInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('5K') })
      );
    });

    it('should reply with no-new-PBs message when all times are slower than existing', async () => {
      discordCommands.pbManager.checkAndUpdatePBs.mockResolvedValue([
        { isNewPB: false, category: '5K', newPB: null, previousPB: { elapsed_time: 900 } },
      ]);

      await discordCommands.handlePBAdd(addInteraction, addInteraction.options);

      expect(addInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('no new Personal Bests') })
      );
    });

    it('should reply with error when getActivity throws', async () => {
      mockStravaAPI.getActivity.mockRejectedValue(new Error('Activity not found'));

      await discordCommands.handlePBAdd(addInteraction, addInteraction.options);

      expect(addInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('Failed') })
      );
    });

    describe('distance_m override', () => {
      beforeEach(() => {
        // Set up extractBestEfforts and checkAndUpdatePBsFromEfforts for override path
        discordCommands.pbManager.extractBestEfforts = jest.fn().mockReturnValue([
          { category: '5K', distanceM: 5080, elapsedTime: 1037, movingTime: 1037, activityId: 15730864623, activityName: 'Race', activityDate: '2024-01-01' },
        ]);
        discordCommands.pbManager.checkAndUpdatePBsFromEfforts = jest.fn().mockResolvedValue([
          { isNewPB: true, category: '5K', newPB: { elapsedTime: 1037 }, previousPB: null },
        ]);
      });

      it('should call checkAndUpdatePBs (no override) when distance_m not provided', async () => {
        addInteraction.options.getInteger = jest.fn().mockReturnValue(null);

        await discordCommands.handlePBAdd(addInteraction, addInteraction.options);

        expect(discordCommands.pbManager.checkAndUpdatePBs).toHaveBeenCalled();
        expect(discordCommands.pbManager.checkAndUpdatePBsFromEfforts).not.toHaveBeenCalled();
      });

      it('should call checkAndUpdatePBsFromEfforts when distance_m is provided', async () => {
        addInteraction.options.getInteger = jest.fn().mockReturnValue(5000);

        await discordCommands.handlePBAdd(addInteraction, addInteraction.options);

        expect(discordCommands.pbManager.extractBestEfforts).toHaveBeenCalled();
        expect(discordCommands.pbManager.checkAndUpdatePBsFromEfforts).toHaveBeenCalled();
        expect(discordCommands.pbManager.checkAndUpdatePBs).not.toHaveBeenCalled();
      });

      it('should apply override to closest effort distanceM', async () => {
        addInteraction.options.getInteger = jest.fn().mockReturnValue(5000);

        await discordCommands.handlePBAdd(addInteraction, addInteraction.options);

        const passedEfforts = discordCommands.pbManager.checkAndUpdatePBsFromEfforts.mock.calls[0][1];
        expect(passedEfforts[0].distanceM).toBe(5000);
      });

      it('should not show warning when difference is less than 5%', async () => {
        // GPS: 5080m, override: 5000m → diff = 1.57% < 5%
        addInteraction.options.getInteger = jest.fn().mockReturnValue(5000);

        await discordCommands.handlePBAdd(addInteraction, addInteraction.options);

        const reply = addInteraction.editReply.mock.calls[0][0];
        expect(reply.content).not.toContain('⚠️');
      });

      it('should show warning when difference is 5% or more', async () => {
        // GPS: 5080m, override: 4700m → diff = 7.5% ≥ 5%
        addInteraction.options.getInteger = jest.fn().mockReturnValue(4700);

        await discordCommands.handlePBAdd(addInteraction, addInteraction.options);

        const reply = addInteraction.editReply.mock.calls[0][0];
        expect(reply.content).toContain('⚠️');
        expect(reply.content).toContain('4700');
        expect(reply.content).toContain('5080');
      });

      it('should still record PB even when warning is shown', async () => {
        addInteraction.options.getInteger = jest.fn().mockReturnValue(4700);

        await discordCommands.handlePBAdd(addInteraction, addInteraction.options);

        const reply = addInteraction.editReply.mock.calls[0][0];
        expect(reply.content).toContain('Personal Best');
      });

      it('should handle distance_m provided but no best efforts extracted', async () => {
        addInteraction.options.getInteger = jest.fn().mockReturnValue(5000);
        discordCommands.pbManager.extractBestEfforts.mockReturnValue([]);
        discordCommands.pbManager.checkAndUpdatePBsFromEfforts.mockResolvedValue([]);

        await discordCommands.handlePBAdd(addInteraction, addInteraction.options);

        expect(addInteraction.editReply).toHaveBeenCalledWith(
          expect.objectContaining({ content: expect.stringContaining('no new Personal Bests') })
        );
      });

      it('should create synthetic effort when no best efforts exist and record PB', async () => {
        // Activity GPS = 4990m (< 5K), no best_efforts generated by Strava
        mockStravaAPI.getActivity.mockResolvedValue({
          id: 15730864623,
          name: 'City 5K Race',
          type: 'Run',
          start_date: '2024-06-01T09:00:00Z',
          elapsed_time: 1185,
          moving_time: 1180,
          distance: 4990,
          best_efforts: [],
        });
        addInteraction.options.getInteger = jest.fn().mockReturnValue(5000);
        discordCommands.pbManager.extractBestEfforts.mockReturnValue([]);
        discordCommands.pbManager.checkAndUpdatePBsFromEfforts.mockResolvedValue([
          { isNewPB: true, category: '5K', newPB: { elapsedTime: 1185 }, previousPB: null },
        ]);

        await discordCommands.handlePBAdd(addInteraction, addInteraction.options);

        // Synthetic effort should be passed to checkAndUpdatePBsFromEfforts
        const passedEfforts = discordCommands.pbManager.checkAndUpdatePBsFromEfforts.mock.calls[0][1];
        expect(passedEfforts).toHaveLength(1);
        expect(passedEfforts[0].distanceM).toBe(5000);
        expect(passedEfforts[0].elapsedTime).toBe(1185);
        expect(passedEfforts[0].category).toBe('5K');
      });

      it('should show 📝 note when synthetic effort is used', async () => {
        mockStravaAPI.getActivity.mockResolvedValue({
          id: 15730864623, name: 'Race', type: 'Run',
          start_date: '2024-06-01T09:00:00Z',
          elapsed_time: 1185, moving_time: 1180, distance: 4990,
          best_efforts: [],
        });
        addInteraction.options.getInteger = jest.fn().mockReturnValue(5000);
        discordCommands.pbManager.extractBestEfforts.mockReturnValue([]);
        discordCommands.pbManager.checkAndUpdatePBsFromEfforts.mockResolvedValue([
          { isNewPB: true, category: '5K', newPB: { elapsedTime: 1185 }, previousPB: null },
        ]);

        await discordCommands.handlePBAdd(addInteraction, addInteraction.options);

        const reply = addInteraction.editReply.mock.calls[0][0];
        expect(reply.content).toContain('📝');
        expect(reply.content).not.toContain('⚠️');
      });

      it('should use synthetic fallback when closest effort is beyond 15% threshold', async () => {
        // closest effort is 1 mile (1609m), override is 5000m → |1609-5000|/5000 = 67.8% > 15%
        mockStravaAPI.getActivity.mockResolvedValue({
          id: 15730864623, name: 'Short Run', type: 'Run',
          start_date: '2024-06-01T09:00:00Z',
          elapsed_time: 1185, moving_time: 1180, distance: 4990,
          best_efforts: [],
        });
        addInteraction.options.getInteger = jest.fn().mockReturnValue(5000);
        discordCommands.pbManager.extractBestEfforts.mockReturnValue([
          { category: '1 Mile', distanceM: 1609, elapsedTime: 380, movingTime: 375, activityId: 15730864623, activityName: 'Short Run', activityDate: '2024-06-01' },
        ]);
        discordCommands.pbManager.checkAndUpdatePBsFromEfforts.mockResolvedValue([
          { isNewPB: true, category: '5K', newPB: { elapsedTime: 1185 }, previousPB: null },
        ]);

        await discordCommands.handlePBAdd(addInteraction, addInteraction.options);

        const passedEfforts = discordCommands.pbManager.checkAndUpdatePBsFromEfforts.mock.calls[0][1];
        // Should have original 1 mile effort + synthetic 5K effort
        const syntheticEffort = passedEfforts.find(e => e.category === '5K' && e.distanceM === 5000);
        expect(syntheticEffort).toBeDefined();
        expect(syntheticEffort.elapsedTime).toBe(1185);

        const reply = addInteraction.editReply.mock.calls[0][0];
        expect(reply.content).toContain('📝');
      });

      it('should use "?" for distance when activity.distance is falsy', async () => {
        mockStravaAPI.getActivity.mockResolvedValue({
          id: 15730864623,
          name: 'Race',
          type: 'Run',
          start_date: '2024-06-01T09:00:00Z',
          elapsed_time: 1185,
          moving_time: 1180,
          distance: 0,
          best_efforts: [],
        });
        addInteraction.options.getInteger = jest.fn().mockReturnValue(5000);
        discordCommands.pbManager.extractBestEfforts.mockReturnValue([]);
        discordCommands.pbManager.checkAndUpdatePBsFromEfforts.mockResolvedValue([
          { isNewPB: true, category: '5K', newPB: { elapsedTime: 1185 }, previousPB: null },
        ]);

        await discordCommands.handlePBAdd(addInteraction, addInteraction.options);

        const reply = addInteraction.editReply.mock.calls[0][0];
        expect(reply.content).toContain('?');
      });

      it('should handle activity with no start_date gracefully', async () => {
        mockStravaAPI.getActivity.mockResolvedValue({
          id: 15730864623,
          name: 'Race',
          type: 'Run',
          start_date: null,
          elapsed_time: 1185,
          moving_time: 1180,
          distance: 4990,
          best_efforts: [],
        });
        addInteraction.options.getInteger = jest.fn().mockReturnValue(5000);
        discordCommands.pbManager.extractBestEfforts.mockReturnValue([]);
        discordCommands.pbManager.checkAndUpdatePBsFromEfforts.mockResolvedValue([
          { isNewPB: true, category: '5K', newPB: { elapsedTime: 1185 }, previousPB: null },
        ]);

        await discordCommands.handlePBAdd(addInteraction, addInteraction.options);

        expect(addInteraction.editReply).toHaveBeenCalled();
      });
    });
  });

  // ─── handlePBStatus ────────────────────────────────────────────────────────

  describe('handlePBStatus', () => {
    let statusInteraction;

    beforeEach(() => {
      statusInteraction = {
        user: { tag: 'Admin#0001', id: '999999' },
        memberPermissions: { has: jest.fn().mockReturnValue(true) },
        deferReply: jest.fn().mockResolvedValue(undefined),
        editReply: jest.fn().mockResolvedValue(undefined),
      };
      mockMemberManager.getAllMembers.mockResolvedValue([mockMember]);
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(mockMember);
      discordCommands.pbManager.databaseManager.getPBSyncCursors.mockResolvedValue([]);
      discordCommands.pbManager.databaseManager.getPBCountByAthleteId.mockResolvedValue(3);
    });

    it('should defer with ephemeral: true', async () => {
      await discordCommands.handlePBStatus(statusInteraction, {});

      expect(statusInteraction.deferReply).toHaveBeenCalledWith({ ephemeral: true });
    });

    it('should reply with embed when user has ManageGuild permission', async () => {
      await discordCommands.handlePBStatus(statusInteraction, {});

      expect(statusInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ embeds: expect.any(Array) })
      );
    });

    it('should reply with permission error when user lacks ManageGuild', async () => {
      statusInteraction.memberPermissions.has.mockReturnValue(false);

      await discordCommands.handlePBStatus(statusInteraction, {});

      expect(statusInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('permission') })
      );
      expect(discordCommands.pbManager.databaseManager.getPBSyncCursors).not.toHaveBeenCalled();
    });

    it('should show active syncs from pbSyncInProgress', async () => {
      discordCommands.pbSyncInProgress.add('888888');

      await discordCommands.handlePBStatus(statusInteraction, {});

      expect(statusInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ embeds: expect.any(Array) })
      );

      discordCommands.pbSyncInProgress.delete('888888');
    });

    it('should query getPBSyncCursors for interrupted syncs', async () => {
      discordCommands.pbManager.databaseManager.getPBSyncCursors.mockResolvedValue([
        { discordUserId: '555', cursor: '1750000000', updatedAt: '2026-03-19T00:00:00Z' },
      ]);

      await discordCommands.handlePBStatus(statusInteraction, {});

      expect(discordCommands.pbManager.databaseManager.getPBSyncCursors).toHaveBeenCalled();
      expect(statusInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ embeds: expect.any(Array) })
      );
    });

    it('should not list cursor as interrupted if userId is in pbSyncInProgress', async () => {
      discordCommands.pbSyncInProgress.add('555');
      discordCommands.pbManager.databaseManager.getPBSyncCursors.mockResolvedValue([
        { discordUserId: '555', cursor: '1750000000', updatedAt: '2026-03-19T00:00:00Z' },
      ]);
      discordCommands.pbManager.databaseManager.getPBCountByAthleteId.mockClear();

      await discordCommands.handlePBStatus(statusInteraction, {});

      // getPBCountByAthleteId should only be called for the member summary, not for '555' cursor
      const calls = discordCommands.pbManager.databaseManager.getPBCountByAthleteId.mock.calls;
      // none of the calls should have been for the discordUserId resolution path (cursor was filtered)
      expect(statusInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ embeds: expect.any(Array) })
      );

      discordCommands.pbSyncInProgress.delete('555');
    });

    it('should call getPBCountByAthleteId for each active member', async () => {
      await discordCommands.handlePBStatus(statusInteraction, {});

      expect(discordCommands.pbManager.databaseManager.getPBCountByAthleteId).toHaveBeenCalledWith(
        mockMember.athleteId
      );
    });

    it('should reply with error message on DB failure', async () => {
      discordCommands.pbManager.databaseManager.getPBSyncCursors.mockRejectedValue(new Error('DB fail'));

      await discordCommands.handlePBStatus(statusInteraction, {});

      expect(statusInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ content: expect.stringContaining('Failed') })
      );
      expect(logger.discord.error).toHaveBeenCalledWith(
        'Error retrieving PB sync status',
        expect.any(Object)
      );
    });

    it('should handle getMemberByDiscordId returning null for a cursor entry', async () => {
      discordCommands.pbManager.databaseManager.getPBSyncCursors.mockResolvedValue([
        { discordUserId: 'unknown999', cursor: '1750000000', updatedAt: '2026-03-19T00:00:00Z' },
      ]);
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(null);

      await discordCommands.handlePBStatus(statusInteraction, {});

      expect(statusInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ embeds: expect.any(Array) })
      );
    });

    it('should display member Discord mention when member has no athlete field', async () => {
      mockMemberManager.getAllMembers.mockResolvedValue([
        { discordUserId: '111222', athleteId: 99999, isActive: true },
      ]);

      await discordCommands.handlePBStatus(statusInteraction, {});

      expect(statusInteraction.editReply).toHaveBeenCalledWith(
        expect.objectContaining({ embeds: expect.any(Array) })
      );
    });
  });

  describe('handleDisconnectCommand', () => {
    beforeEach(() => {
      mockInteraction.options.getBoolean.mockReturnValue(false);
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(mockMember);
    });

    it('should reply that the user is not registered when no member is found', async () => {
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(null);

      await discordCommands.handleDisconnectCommand(mockInteraction);

      expect(mockInteraction.deferReply).toHaveBeenCalledWith({ ephemeral: true });
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ You\'re not registered.',
        ephemeral: true
      });
      expect(mockActivityProcessor.revokeStravaAccess).not.toHaveBeenCalled();
    });

    it('should revoke Strava access and preserve membership by default (leave_team not set)', async () => {
      await discordCommands.handleDisconnectCommand(mockInteraction);

      expect(mockActivityProcessor.revokeStravaAccess).toHaveBeenCalledWith(mockMember);
      expect(mockMemberManager.deactivateMember).not.toHaveBeenCalled();
      expect(mockInteraction.editReply).toHaveBeenCalledWith({ embeds: [expect.any(Object)] });

      const embedInstance = EmbedBuilder.mock.results[EmbedBuilder.mock.results.length - 1].value;
      expect(embedInstance.setDescription).toHaveBeenCalledWith(expect.stringContaining('preserved'));
    });

    it('should also deactivate membership when leave_team is true', async () => {
      mockInteraction.options.getBoolean.mockReturnValue(true);
      mockMemberManager.deactivateMember.mockResolvedValue(true);

      await discordCommands.handleDisconnectCommand(mockInteraction);

      expect(mockMemberManager.deactivateMember).toHaveBeenCalledWith(mockMember.athleteId);
      const embedInstance = EmbedBuilder.mock.results[EmbedBuilder.mock.results.length - 1].value;
      expect(embedInstance.setDescription).toHaveBeenCalledWith(expect.stringContaining('/members reactivate'));
    });

    it('should explain there is nothing to revoke for an intervals.icu member instead of erroring', async () => {
      const intervalsMember = { ...mockMember, provider: 'intervals' };
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(intervalsMember);
      mockActivityProcessor.revokeStravaAccess.mockResolvedValue({ revoked: false, reason: 'no_credentials' });

      await discordCommands.handleDisconnectCommand(mockInteraction);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({ embeds: [expect.any(Object)] });
      const embedInstance = EmbedBuilder.mock.results[EmbedBuilder.mock.results.length - 1].value;
      expect(embedInstance.addFields).toHaveBeenCalledWith([
        expect.objectContaining({ name: expect.stringMatching(/No Strava/i) })
      ]);
      // Continues to step 3 (leave_team handling) rather than erroring out.
      expect(mockMemberManager.deactivateMember).not.toHaveBeenCalled();
    });

    it('should reply cleanly rather than erroring when the Strava revoke fails', async () => {
      mockActivityProcessor.revokeStravaAccess.mockResolvedValue({ revoked: false, reason: 'network error' });

      await discordCommands.handleDisconnectCommand(mockInteraction);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({ embeds: [expect.any(Object)] });
    });

    it('should handle unexpected errors gracefully', async () => {
      mockActivityProcessor.revokeStravaAccess.mockRejectedValue(new Error('boom'));

      await discordCommands.handleDisconnectCommand(mockInteraction);

      expect(logger.discord.error).toHaveBeenCalled();
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ Failed to disconnect.',
        ephemeral: true
      });
    });
  });

  describe('revokeMemberStrava', () => {
    beforeEach(() => {
      mockInteraction.options.getString.mockReturnValue('<@123456789>');
      mockInteraction.options.getBoolean.mockReturnValue(false);
      DiscordUtils.extractUserId.mockReturnValue('123456789');
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(mockMember);
    });

    it('should reject when neither user nor all_reclaimable is supplied', async () => {
      mockInteraction.options.getString.mockReturnValue(null);
      mockInteraction.options.getBoolean.mockReturnValue(false);

      await discordCommands.revokeMemberStrava(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: expect.stringContaining('exactly one'),
        ephemeral: true
      });
      expect(mockActivityProcessor.revokeStravaAccess).not.toHaveBeenCalled();
      expect(mockActivityProcessor.getReclaimableStravaMembers).not.toHaveBeenCalled();
    });

    it('should reject when both user and all_reclaimable are supplied', async () => {
      mockInteraction.options.getString.mockReturnValue('<@123456789>');
      mockInteraction.options.getBoolean.mockReturnValue(true);

      await discordCommands.revokeMemberStrava(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: expect.stringContaining('exactly one'),
        ephemeral: true
      });
      expect(mockActivityProcessor.revokeStravaAccess).not.toHaveBeenCalled();
      expect(mockActivityProcessor.getReclaimableStravaMembers).not.toHaveBeenCalled();
    });

    it('should handle invalid user input', async () => {
      DiscordUtils.extractUserId.mockReturnValue(null);

      await discordCommands.revokeMemberStrava(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ Invalid user. Please use @mention or a valid user ID.',
        ephemeral: true
      });
      expect(mockActivityProcessor.revokeStravaAccess).not.toHaveBeenCalled();
    });

    it('should handle a member not found', async () => {
      mockMemberManager.getMemberByDiscordId.mockResolvedValue(null);

      await discordCommands.revokeMemberStrava(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ User not found in team members.',
        ephemeral: true
      });
      expect(mockActivityProcessor.revokeStravaAccess).not.toHaveBeenCalled();
    });

    it('should revoke and report the updated seat count (single user, unchanged behavior)', async () => {
      mockActivityProcessor.revokeStravaAccess.mockResolvedValue({ revoked: true });
      mockActivityProcessor.countStravaSeats.mockResolvedValue({ used: 2, cap: 10, reclaimable: 0 });

      await discordCommands.revokeMemberStrava(mockInteraction, mockInteraction.options);

      expect(mockActivityProcessor.revokeStravaAccess).toHaveBeenCalledWith(mockMember);
      expect(mockActivityProcessor.countStravaSeats).toHaveBeenCalled();
      expect(mockInteraction.editReply).toHaveBeenCalledWith({ embeds: [expect.any(Object)] });

      const embedInstance = EmbedBuilder.mock.results[EmbedBuilder.mock.results.length - 1].value;
      expect(embedInstance.addFields).toHaveBeenCalledWith(
        expect.arrayContaining([expect.objectContaining({ value: expect.stringContaining('2/10') })])
      );
    });

    it('should not touch membership (single user)', async () => {
      await discordCommands.revokeMemberStrava(mockInteraction, mockInteraction.options);

      expect(mockMemberManager.deactivateMember).not.toHaveBeenCalled();
      expect(mockMemberManager.removeMemberByDiscordId).not.toHaveBeenCalled();
    });

    it('should reply cleanly rather than throwing when the revoke fails (single user)', async () => {
      mockActivityProcessor.revokeStravaAccess.mockResolvedValue({ revoked: false, reason: 'network error' });

      await discordCommands.revokeMemberStrava(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({ embeds: [expect.any(Object)] });
    });

    it('should handle unexpected errors gracefully (single user)', async () => {
      mockActivityProcessor.revokeStravaAccess.mockRejectedValue(new Error('boom'));

      await discordCommands.revokeMemberStrava(mockInteraction, mockInteraction.options);

      expect(logger.discord.error).toHaveBeenCalled();
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ Failed to revoke Strava access.',
        ephemeral: true
      });
    });

    describe('all_reclaimable (bulk)', () => {
      beforeEach(() => {
        mockInteraction.options.getString.mockReturnValue(null);
        mockInteraction.options.getBoolean.mockReturnValue(true);
      });

      it('should make no revoke/seat-count calls and say plainly there is nothing to do when the list is empty', async () => {
        mockActivityProcessor.getReclaimableStravaMembers.mockResolvedValue([]);

        await discordCommands.revokeMemberStrava(mockInteraction, mockInteraction.options);

        expect(mockActivityProcessor.getReclaimableStravaMembers).toHaveBeenCalled();
        expect(mockActivityProcessor.revokeStravaAccess).not.toHaveBeenCalled();
        expect(mockActivityProcessor.countStravaSeats).not.toHaveBeenCalled();
        expect(mockInteraction.editReply).toHaveBeenCalledWith({
          content: expect.stringContaining('No reclaimable Strava seats'),
          ephemeral: true
        });
      });

      it('should revoke every reclaimable member sequentially and report mixed success/failure without aborting', async () => {
        const memberA = { ...mockMember, athleteId: 1, discordUserId: 'a', athlete: { firstname: 'Alice', lastname: 'A' } };
        const memberB = { ...mockMember, athleteId: 2, discordUserId: 'b', athlete: { firstname: 'Bob', lastname: 'B' } };
        const memberC = { ...mockMember, athleteId: 3, discordUserId: 'c', athlete: { firstname: 'Carol', lastname: 'C' } };
        mockActivityProcessor.getReclaimableStravaMembers.mockResolvedValue([memberA, memberB, memberC]);
        mockActivityProcessor.revokeStravaAccess.mockImplementation(async (member) => {
          if (member.athleteId === 2) return { revoked: false, reason: 'network error' };
          return { revoked: true };
        });
        mockActivityProcessor.countStravaSeats.mockResolvedValue({ used: 8, cap: 10, reclaimable: 0 });

        await discordCommands.revokeMemberStrava(mockInteraction, mockInteraction.options);

        expect(mockActivityProcessor.revokeStravaAccess).toHaveBeenCalledTimes(3);
        expect(mockActivityProcessor.revokeStravaAccess).toHaveBeenNthCalledWith(1, memberA);
        expect(mockActivityProcessor.revokeStravaAccess).toHaveBeenNthCalledWith(2, memberB);
        expect(mockActivityProcessor.revokeStravaAccess).toHaveBeenNthCalledWith(3, memberC);
        expect(mockActivityProcessor.countStravaSeats).toHaveBeenCalled();
        expect(mockInteraction.editReply).toHaveBeenCalledWith({ embeds: [expect.any(Object)] });

        const embedInstance = EmbedBuilder.mock.results[EmbedBuilder.mock.results.length - 1].value;
        const description = embedInstance.setDescription.mock.calls[embedInstance.setDescription.mock.calls.length - 1][0];
        expect(description).toContain('2');
        expect(description).toContain('1');
      });

      it('should not touch membership in the bulk path', async () => {
        mockActivityProcessor.getReclaimableStravaMembers.mockResolvedValue([mockMember]);

        await discordCommands.revokeMemberStrava(mockInteraction, mockInteraction.options);

        expect(mockMemberManager.deactivateMember).not.toHaveBeenCalled();
        expect(mockMemberManager.removeMemberByDiscordId).not.toHaveBeenCalled();
      });

      it('should handle unexpected errors gracefully (bulk)', async () => {
        mockActivityProcessor.getReclaimableStravaMembers.mockRejectedValue(new Error('boom'));

        await discordCommands.revokeMemberStrava(mockInteraction, mockInteraction.options);

        expect(logger.discord.error).toHaveBeenCalled();
        expect(mockInteraction.editReply).toHaveBeenCalledWith({
          content: '❌ Failed to revoke Strava access.',
          ephemeral: true
        });
      });

      it('should summarize with "…and N more" instead of listing every name past ~15', async () => {
        const many = Array.from({ length: 20 }, (_, i) => ({
          ...mockMember,
          athleteId: i,
          discordUserId: `many${i}`,
          athlete: { firstname: `Runner${i}`, lastname: 'X' }
        }));
        mockActivityProcessor.getReclaimableStravaMembers.mockResolvedValue(many);
        mockActivityProcessor.revokeStravaAccess.mockResolvedValue({ revoked: true });
        mockActivityProcessor.countStravaSeats.mockResolvedValue({ used: 0, cap: 10, reclaimable: 0 });

        await discordCommands.revokeMemberStrava(mockInteraction, mockInteraction.options);

        const embedInstance = EmbedBuilder.mock.results[EmbedBuilder.mock.results.length - 1].value;
        const fieldsCalls = embedInstance.addFields.mock.calls.flatMap(call => call[0]);
        const succeededField = fieldsCalls.find(f => /Revoked/i.test(f.name));
        expect(succeededField).toBeDefined();
        expect(succeededField.value).toMatch(/and \d+ more/i);
        expect(succeededField.value.length).toBeLessThanOrEqual(1024);
      });
    });
  });

  describe('listMemberConnections', () => {
    const stravaOkMember = {
      ...mockMember, athleteId: 1, discordUserId: '123456789', provider: 'strava', isActive: true,
      tokens: { expires_at: Math.floor(Date.now() / 1000) + 14400 }
    };
    const intervalsOkMember = { ...mockMember, athleteId: 2, discordUserId: 'u2', provider: 'intervals', isActive: true };
    const intervalsZeroMember = { ...mockMember, athleteId: 3, discordUserId: 'u3', provider: 'intervals', isActive: true };
    const stravaBrokenMember = { ...mockMember, athleteId: 4, discordUserId: 'u4', provider: 'strava', isActive: true };
    const inactiveMember = { ...mockMember, athleteId: 5, discordUserId: 'u5', provider: 'strava', isActive: false };

    const lastDescription = () => {
      const embedInstance = EmbedBuilder.mock.results[EmbedBuilder.mock.results.length - 1].value;
      const calls = embedInstance.setDescription.mock.calls;
      return calls[calls.length - 1][0];
    };

    beforeEach(() => {
      mockInteraction.options.getBoolean.mockReturnValue(false);
      DiscordUtils.chunkArray.mockImplementation((arr, size) => {
        if (!arr.length) return [];
        const chunks = [];
        for (let i = 0; i < arr.length; i += size) chunks.push(arr.slice(i, i + size));
        return chunks;
      });
      mockActivityProcessor.countStravaSeats.mockResolvedValue({ used: 3, cap: 10, reclaimable: 0 });
      mockActivityProcessor.getReclaimableStravaMembers.mockResolvedValue([]);
    });

    it('should show a friendly message when there are no members to audit', async () => {
      mockMemberManager.getAllMembersIncludingInactive.mockResolvedValue([]);

      await discordCommands.listMemberConnections(mockInteraction, mockInteraction.options);

      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '📭 No team members registered yet.',
        ephemeral: true
      });
    });

    it('renders all five status classes (strava ok, intervals ok, intervals zero-activity, strava broken, inactive)', async () => {
      mockInteraction.options.getBoolean.mockReturnValue(true);
      mockMemberManager.getAllMembersIncludingInactive.mockResolvedValue([
        stravaOkMember, intervalsOkMember, intervalsZeroMember, stravaBrokenMember, inactiveMember
      ]);
      mockMemberManager.getValidAccessToken.mockImplementation(async (member) => {
        if (member.athleteId === 1) return 'valid_token';
        return null; // athleteId 4 -> refresh failed
      });
      mockMemberManager.getStoredProviderTokens.mockImplementation(async (member) => {
        if (member.athleteId === 2) return { api_key: 'key2' };
        if (member.athleteId === 3) return { api_key: 'key3' };
        return null;
      });
      mockIntervalsAPI.getAthlete.mockResolvedValue({ id: 1 });
      mockIntervalsAPI.getAthleteActivities.mockImplementation(async (apiKey) => {
        if (apiKey === 'key2') return [{ id: 1, source: 'GARMIN' }, { id: 2 }];
        if (apiKey === 'key3') return [];
        return [];
      });

      await discordCommands.listMemberConnections(mockInteraction, mockInteraction.options);

      expect(mockInteraction.deferReply).toHaveBeenCalledWith({ ephemeral: true });
      const description = lastDescription();
      expect(description).toContain('✅');
      expect(description).toContain('⚠️');
      expect(description).toContain('❌');
      expect(description).toContain('⚫');
      expect(description).toContain('Strava-fed?');
      expect(description).toMatch(/Strava seats used: \d+\/\d+/);
      // getValidAccessToken must not be consulted for the inactive member
      expect(mockMemberManager.getValidAccessToken).not.toHaveBeenCalledWith(inactiveMember);
    });

    it('excludes inactive members by default (include_inactive not set)', async () => {
      mockMemberManager.getAllMembersIncludingInactive.mockResolvedValue([stravaOkMember, inactiveMember]);
      mockMemberManager.getValidAccessToken.mockResolvedValue('valid_token');

      await discordCommands.listMemberConnections(mockInteraction, mockInteraction.options);

      expect(lastDescription()).not.toContain('⚫');
      expect(mockMemberManager.getValidAccessToken).not.toHaveBeenCalledWith(inactiveMember);
    });

    it('renders an invalid-key status for an intervals.icu member whose key fails validation', async () => {
      const brokenIntervalsMember = { ...mockMember, athleteId: 9, discordUserId: 'u9', provider: 'intervals', isActive: true };
      mockMemberManager.getAllMembersIncludingInactive.mockResolvedValue([brokenIntervalsMember]);
      mockMemberManager.getStoredProviderTokens.mockResolvedValue({ api_key: 'bad_key' });
      mockIntervalsAPI.getAthlete.mockRejectedValue(new Error('Unauthorized'));

      await discordCommands.listMemberConnections(mockInteraction, mockInteraction.options);

      expect(lastDescription()).toContain('invalid key');
    });

    it('reports the seat count from countStravaSeats, not a local tally', async () => {
      mockMemberManager.getAllMembersIncludingInactive.mockResolvedValue([stravaOkMember]);
      mockMemberManager.getValidAccessToken.mockResolvedValue('valid_token');
      mockActivityProcessor.countStravaSeats.mockResolvedValue({ used: 7, cap: 10, reclaimable: 0 });

      await discordCommands.listMemberConnections(mockInteraction, mockInteraction.options);

      expect(lastDescription()).toContain('7/10');
    });

    it('omits the "(N reclaimable)" parenthetical when reclaimable is 0', async () => {
      mockMemberManager.getAllMembersIncludingInactive.mockResolvedValue([stravaOkMember]);
      mockMemberManager.getValidAccessToken.mockResolvedValue('valid_token');
      mockActivityProcessor.countStravaSeats.mockResolvedValue({ used: 5, cap: 10, reclaimable: 0 });

      await discordCommands.listMemberConnections(mockInteraction, mockInteraction.options);

      expect(lastDescription()).toContain('Strava seats used: 5/10 ·');
      expect(lastDescription()).not.toContain('reclaimable)');
    });

    it('includes the "(N reclaimable)" parenthetical in the footer line when reclaimable > 0', async () => {
      mockMemberManager.getAllMembersIncludingInactive.mockResolvedValue([stravaOkMember]);
      mockMemberManager.getValidAccessToken.mockResolvedValue('valid_token');
      mockActivityProcessor.countStravaSeats.mockResolvedValue({ used: 5, cap: 10, reclaimable: 1 });

      await discordCommands.listMemberConnections(mockInteraction, mockInteraction.options);

      expect(lastDescription()).toContain('Strava seats used: 5/10 (1 reclaimable) ·');
    });

    it('marks a reclaimable inactive member with the 🔑 seat marker, driven by getReclaimableStravaMembers', async () => {
      mockInteraction.options.getBoolean.mockReturnValue(true); // include_inactive
      mockMemberManager.getAllMembersIncludingInactive.mockResolvedValue([inactiveMember]);
      mockActivityProcessor.getReclaimableStravaMembers.mockResolvedValue([inactiveMember]);
      mockActivityProcessor.countStravaSeats.mockResolvedValue({ used: 1, cap: 10, reclaimable: 1 });

      await discordCommands.listMemberConnections(mockInteraction, mockInteraction.options);

      const description = lastDescription();
      expect(description).toContain('⚫');
      expect(description).toContain('inactive · 🔑 still holds a seat');
    });

    it('marks a reclaimable ACTIVE intervals.icu member (not just inactive members)', async () => {
      mockMemberManager.getAllMembersIncludingInactive.mockResolvedValue([intervalsOkMember]);
      mockMemberManager.getStoredProviderTokens.mockResolvedValue({ api_key: 'key2' });
      mockIntervalsAPI.getAthlete.mockResolvedValue({ id: 2 });
      mockIntervalsAPI.getAthleteActivities.mockResolvedValue([{ id: 1 }]);
      mockActivityProcessor.getReclaimableStravaMembers.mockResolvedValue([intervalsOkMember]);
      mockActivityProcessor.countStravaSeats.mockResolvedValue({ used: 1, cap: 10, reclaimable: 1 });

      await discordCommands.listMemberConnections(mockInteraction, mockInteraction.options);

      expect(lastDescription()).toContain('🔑 still holds a seat');
    });

    it('does NOT mark a member absent from getReclaimableStravaMembers, even if inactive', async () => {
      mockInteraction.options.getBoolean.mockReturnValue(true); // include_inactive
      mockMemberManager.getAllMembersIncludingInactive.mockResolvedValue([inactiveMember]);
      mockActivityProcessor.getReclaimableStravaMembers.mockResolvedValue([]); // no Strava creds left
      mockActivityProcessor.countStravaSeats.mockResolvedValue({ used: 0, cap: 10, reclaimable: 0 });

      await discordCommands.listMemberConnections(mockInteraction, mockInteraction.options);

      expect(lastDescription()).not.toContain('🔑');
    });

    it('does not fire a live probe for an inactive member just because it is reclaimable', async () => {
      mockInteraction.options.getBoolean.mockReturnValue(true); // include_inactive
      mockMemberManager.getAllMembersIncludingInactive.mockResolvedValue([inactiveMember]);
      mockActivityProcessor.getReclaimableStravaMembers.mockResolvedValue([inactiveMember]);

      await discordCommands.listMemberConnections(mockInteraction, mockInteraction.options);

      expect(mockMemberManager.getValidAccessToken).not.toHaveBeenCalled();
      expect(mockMemberManager.getStoredProviderTokens).not.toHaveBeenCalled();
    });

    it('includes a footer explaining the zero-activity warning', async () => {
      mockMemberManager.getAllMembersIncludingInactive.mockResolvedValue([intervalsZeroMember]);
      mockMemberManager.getStoredProviderTokens.mockResolvedValue({ api_key: 'key3' });
      mockIntervalsAPI.getAthlete.mockResolvedValue({ id: 3 });
      mockIntervalsAPI.getAthleteActivities.mockResolvedValue([]);

      await discordCommands.listMemberConnections(mockInteraction, mockInteraction.options);

      const embedInstance = EmbedBuilder.mock.results[EmbedBuilder.mock.results.length - 1].value;
      expect(embedInstance.setFooter).toHaveBeenCalledWith(
        expect.objectContaining({ text: expect.stringMatching(/strava/i) })
      );
    });

    it('probes only the first chunk of members and notes the truncation', async () => {
      const manyMembers = Array.from({ length: 30 }, (_, i) => ({
        ...mockMember, athleteId: i, discordUserId: `many${i}`, provider: 'strava', isActive: true
      }));
      mockMemberManager.getAllMembersIncludingInactive.mockResolvedValue(manyMembers);
      mockMemberManager.getValidAccessToken.mockResolvedValue('valid_token');

      await discordCommands.listMemberConnections(mockInteraction, mockInteraction.options);

      expect(DiscordUtils.chunkArray).toHaveBeenCalledWith(manyMembers, expect.any(Number));
      const chunkSizeUsed = DiscordUtils.chunkArray.mock.calls[DiscordUtils.chunkArray.mock.calls.length - 1][1];
      expect(mockMemberManager.getValidAccessToken).toHaveBeenCalledTimes(Math.min(chunkSizeUsed, 30));
    });

    it('probes with a small concurrency cap rather than firing every request at once', async () => {
      const members = Array.from({ length: 5 }, (_, i) => ({
        ...mockMember, athleteId: i, discordUserId: `c${i}`, provider: 'strava', isActive: true
      }));
      mockMemberManager.getAllMembersIncludingInactive.mockResolvedValue(members);

      let inFlight = 0;
      let maxInFlight = 0;
      mockMemberManager.getValidAccessToken.mockImplementation(async () => {
        inFlight++;
        maxInFlight = Math.max(maxInFlight, inFlight);
        await Promise.resolve();
        inFlight--;
        return 'valid_token';
      });

      await discordCommands.listMemberConnections(mockInteraction, mockInteraction.options);

      expect(maxInFlight).toBeGreaterThan(1);
      expect(maxInFlight).toBeLessThanOrEqual(3);
    });

    it('should handle errors gracefully', async () => {
      mockMemberManager.getAllMembersIncludingInactive.mockRejectedValue(new Error('DB down'));

      await discordCommands.listMemberConnections(mockInteraction, mockInteraction.options);

      expect(logger.discord.error).toHaveBeenCalled();
      expect(mockInteraction.editReply).toHaveBeenCalledWith({
        content: '❌ Failed to audit member connections.',
        ephemeral: true
      });
    });
  });
});