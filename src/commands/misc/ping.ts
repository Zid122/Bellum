import { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";
import ms from 'ms';

module.exports = {
    data: new SlashCommandBuilder()
       .setName("ping")
       .setDescription("Replies with the bot's latency and uptime."),
    async execute(interaction: ChatInputCommandInteraction) {
        const sent = await interaction.reply({ content: "Pinging...", withResponse: true });
        
        const apiLatency: number = Math.round(interaction.client.ws.ping);
        const botLatency: number = sent.interaction.createdTimestamp - interaction.createdTimestamp;
        const uptime: string = ms(interaction.client.uptime, { long: true });

        await interaction.editReply(
            `Pong! 🏓\n` +
            `> **API Latency:** ${apiLatency}ms\n` +
            `> **Bot Latency:** ${botLatency}ms\n` +
            `> **Uptime:** ${uptime}`
        );
    },
};