"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const dotenv_1 = __importDefault(require("dotenv"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const db_1 = require("./database/db");
dotenv_1.default.config();
class discordClient extends discord_js_1.Client {
}
const client = new discord_js_1.Client({
    intents: [discord_js_1.GatewayIntentBits.GuildMessages, discord_js_1.GatewayIntentBits.Guilds, discord_js_1.GatewayIntentBits.GuildMembers, discord_js_1.GatewayIntentBits.MessageContent],
});
(0, db_1.initDatabase)();
client.commands = new discord_js_1.Collection();
const commandsPath = path_1.default.join(__dirname, 'commands');
const commandFiles = [];
const foldersToProcess = [commandsPath];
while (foldersToProcess.length > 0) {
    const currentFolder = foldersToProcess.shift();
    const items = fs_1.default.readdirSync(currentFolder, { withFileTypes: true });
    for (const item of items) {
        const fullPath = path_1.default.join(currentFolder, item.name);
        if (item.isDirectory()) {
            foldersToProcess.push(fullPath);
        }
        else if (item.isFile() && item.name.endsWith('.js')) {
            commandFiles.push(fullPath);
        }
    }
}
for (const filePath of commandFiles) {
    const command = require(filePath);
    if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
    }
    else {
        console.log(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
    }
}
const eventsPath = path_1.default.join(__dirname, 'events');
const eventFiles = fs_1.default.readdirSync(eventsPath).filter(file => file.endsWith('.js'));
for (const file of eventFiles) {
    const filePath = path_1.default.join(eventsPath, file);
    const event = require(filePath);
    if (event.once) {
        client.once(event.name, (...args) => event.execute(...args));
    }
    else {
        client.on(event.name, (...args) => event.execute(...args));
    }
}
client.login(process.env.TOKEN);
