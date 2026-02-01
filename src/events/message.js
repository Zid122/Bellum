"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
module.exports = {
    name: "messageCreate",
    execute(message) {
        if (message.author.bot)
            return;
        if (message.channel.type !== discord_js_1.ChannelType.GuildText)
            return;
    }
};
