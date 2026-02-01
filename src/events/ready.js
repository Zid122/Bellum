"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
module.exports = {
    name: "clientReady",
    once: true,
    async execute(client) {
        console.log(`${client.user?.username} has logged in!`);
        const commands = [];
        const commandsPath = path_1.default.join(__dirname, '../commands');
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
            try {
                const command = require(filePath);
                if ('data' in command && 'execute' in command) {
                    commands.push(command.data.toJSON());
                }
                else {
                    console.log(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
                }
            }
            catch (error) {
                console.error(`[ERROR] Failed to load command at ${filePath}:`, error);
            }
        }
        const rest = new discord_js_1.REST({ version: '10' }).setToken(process.env.TOKEN);
        try {
            console.log('Started refreshing application (/) commands.');
            await rest.put(discord_js_1.Routes.applicationGuildCommands(`${process.env.CLIENT_ID}`, process.env.GUILD_ID), { body: commands });
            console.log('Successfully reloaded application (/) commands.');
        }
        catch (error) {
            console.error(error);
        }
        const activityPath = path_1.default.join(__dirname, "../readyActivities.json");
        const activities = JSON.parse(await fs_1.default.promises.readFile(activityPath, "utf8"));
        setInterval(() => {
            const randomIndex = Math.floor(Math.random() * activities.length);
            const randomActivity = activities[randomIndex];
            client.user?.setActivity(`${randomActivity.name}`, { type: mapActivityTypes(randomActivity.type) });
        }, 10000);
    }
};
function mapActivityTypes(type) {
    switch (type) {
        case "PLAYING":
            return discord_js_1.ActivityType.Playing;
        case "STREAMING":
            return discord_js_1.ActivityType.Streaming;
        case "LISTENING":
            return discord_js_1.ActivityType.Listening;
        case "WATCHING":
            return discord_js_1.ActivityType.Watching;
        default:
            return discord_js_1.ActivityType.Playing;
    }
}
