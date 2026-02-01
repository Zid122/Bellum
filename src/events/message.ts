import { Message, ChannelType } from "discord.js";

module.exports = {
    name: "messageCreate",
    execute(message: Message) {
        if (message.author.bot) return;
        if (message.channel.type !== ChannelType.GuildText) return;

    }
}