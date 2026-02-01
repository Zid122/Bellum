"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const db_1 = __importDefault(require("../../database/db"));
module.exports = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('logs')
        .setDescription('Handle all the logs related commands, such as adding, removing or showing a users previous actions.')
        .addSubcommand(sub => sub
        .setName('setchannel')
        .setDescription('Sets the channel where logs will be sent.')
        .addChannelOption(option => option
        .setName('channel')
        .setDescription('The channel where logs will be sent.')
        .setRequired(true)))
        .addSubcommand(sub => sub
        .setName('status')
        .setDescription('Toggles the status of logging.')
        .addBooleanOption(option => option
        .setName('enabled')
        .setDescription('Whether to enable or disable logging.')
        .setRequired(true)))
        .addSubcommand(sub => sub
        .setName('remove')
        .setDescription('Removes the log channel.')),
    async execute(interaction) {
        const subcommandUsed = interaction.options.getSubcommand();
        switch (subcommandUsed) {
            case 'setchannel':
                const channel = interaction.options.getChannel('channel');
                const guildId = interaction.guild?.id;
                if (!channel || channel.type !== discord_js_1.ChannelType.GuildText) {
                    return interaction.reply({ content: 'Invalid channel provided.', flags: discord_js_1.MessageFlags.Ephemeral });
                }
                ;
                await db_1.default.query('INSERT INTO guilds (guild_id, log_channel_id, log_channel_enabled) VALUES ($1, $2, $3) ON CONFLICT (guild_id) DO UPDATE SET log_channel_id = $2, log_channel_enabled = $3', [guildId, channel.id, true]);
                const webhook = channel.fetchWebhooks();
                const LogsWebhook = (await webhook).filter(webhook => webhook.name === "Bellum Logs").first();
                const embed = new discord_js_1.EmbedBuilder()
                    .setTitle('The log channel has been set, or updated to ' + channel.toString() + '!')
                    .setDescription('I will now send all the events happening in this guild to this channel. \nIf you want to disable logs, use the `logs status` command. \nIf you want to change the channel, use the `logs setchannel` command.')
                    .setColor('DarkPurple')
                    .setFooter({ text: `Requested by ${interaction.user.tag} (${interaction.user.id})`, iconURL: `${interaction.user.avatarURL()}` })
                    .setTimestamp();
                await LogsWebhook?.send({ embeds: [embed] });
                if (!LogsWebhook) {
                    const newWebhook = await channel.createWebhook({
                        name: "Bellum Logs",
                        avatar: "../src/util/images/logs.jpg",
                    });
                    await newWebhook.send({ embeds: [embed] });
                }
                ;
                await interaction.reply({ content: `Channel set to ${channel.name}.`, flags: discord_js_1.MessageFlags.Ephemeral });
                break;
            case 'status':
                const enabled = interaction.options.getBoolean('enabled');
                const result = await db_1.default.query('SELECT * FROM guilds WHERE guild_id = $1', [interaction.guild?.id]);
                const allRecords = result.rows;
                if (allRecords.length === 0) {
                    return interaction.reply({ content: 'No logs setup for this guild.', flags: discord_js_1.MessageFlags.Ephemeral });
                }
                await db_1.default.query('UPDATE guilds SET log_channel_enabled = $1 WHERE guild_id = $2', [enabled, interaction.guild?.id]);
                break;
            case 'remove':
                const queryChannelId = await db_1.default.query(`SELECT * FROM guilds WHERE guild_id = $1`, [interaction.guild?.id]);
                const channelId = queryChannelId.rows[0]?.log_channel_id;
                if (!channelId) {
                    return interaction.reply({ content: 'No logs channel set for this guild.', flags: discord_js_1.MessageFlags.Ephemeral });
                    break;
                }
                const logChannel = interaction.guild?.channels.cache.get(channelId);
                if (queryChannelId.rowCount === 0) {
                    return interaction.reply({ content: 'No logs channel set for this guild.', flags: discord_js_1.MessageFlags.Ephemeral });
                    break;
                }
                const logWebhook = await logChannel.fetchWebhooks().then(webhook => webhook.filter(webhook => webhook.name === "Bellum Logs").first());
                if (logWebhook) {
                    await logWebhook.delete();
                    await db_1.default.query('UPDATE guilds SET log_channel_id = NULL, log_channel_enabled = $2 WHERE guild_id = $1', [interaction.guild?.id, false]);
                    await interaction.reply({ content: 'Log channel removed.', flags: discord_js_1.MessageFlags.Ephemeral });
                    break;
                }
                else {
                    await db_1.default.query('UPDATE guilds SET log_channel_id = NULL, log_channel_enabled = $2 WHERE guild_id = $1', [interaction.guild?.id, false]);
                    await interaction.reply({ content: 'Log channel removed.', flags: discord_js_1.MessageFlags.Ephemeral });
                    break;
                }
        }
    }
};
