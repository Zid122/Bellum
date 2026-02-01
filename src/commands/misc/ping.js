"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const ms_1 = __importDefault(require("ms"));
module.exports = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName("ping")
        .setDescription("Replies with the bot's latency and uptime."),
    async execute(interaction) {
        const sent = await interaction.reply({ content: "Pinging...", withResponse: true });
        const apiLatency = Math.round(interaction.client.ws.ping);
        const botLatency = sent.interaction.createdTimestamp - interaction.createdTimestamp;
        const uptime = (0, ms_1.default)(interaction.client.uptime, { long: true });
        await interaction.editReply(`Pong! 🏓\n` +
            `> **API Latency:** ${apiLatency}ms\n` +
            `> **Bot Latency:** ${botLatency}ms\n` +
            `> **Uptime:** ${uptime}`);
    },
};
