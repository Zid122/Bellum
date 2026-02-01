import { Client, ActivityType, REST, Routes} from 'discord.js';
import fs from 'fs';
import path from 'path';

module.exports = {
    name: "clientReady",
    once: true,
    async execute(client: Client) {
        console.log(`${client.user?.username} has logged in!`);

        const commands = [];
        const commandsPath = path.join(__dirname, '../commands');
        const commandFiles: string[] = [];
        const foldersToProcess: string[] = [commandsPath];

        while (foldersToProcess.length > 0) {
            const currentFolder = foldersToProcess.shift()!;
            const items = fs.readdirSync(currentFolder, { withFileTypes: true });

            for (const item of items) {
                const fullPath = path.join(currentFolder, item.name);
                if (item.isDirectory()) {
                    foldersToProcess.push(fullPath);
                } else if (item.isFile() && item.name.endsWith('.js')) {
                    commandFiles.push(fullPath);
                }
            }
        }

        for (const filePath of commandFiles) {
            try {
                const command = require(filePath);
                if ('data' in command && 'execute' in command) {
                    commands.push(command.data.toJSON());
                } else {
                    console.log(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
                }
            } catch (error) {
                console.error(`[ERROR] Failed to load command at ${filePath}:`, error);
            }
        }

        const rest = new REST({ version: '10' }).setToken(process.env.TOKEN!);

        try {
            console.log('Started refreshing application (/) commands.');

            await rest.put(
                Routes.applicationGuildCommands(`${process.env.CLIENT_ID}`, process.env.GUILD_ID!),
                { body: commands },
            );

            console.log('Successfully reloaded application (/) commands.');
        } catch (error) {
            console.error(error);
        }

        const activityPath = path.join(__dirname, "../readyActivities.json");
        const activities = JSON.parse(await fs.promises.readFile(activityPath, "utf8"));
        
        setInterval(() => {
            const randomIndex: number = Math.floor(Math.random() * activities.length )
            const randomActivity = activities[randomIndex];        
            client.user?.setActivity(`${randomActivity.name}`, {type: mapActivityTypes(randomActivity.type)});
        }, 10000);
    }
};



function mapActivityTypes(type: string): ActivityType {
    switch (type) {
        case "PLAYING":
            return ActivityType.Playing;
        case "STREAMING":
            return ActivityType.Streaming;
        case "LISTENING":
            return ActivityType.Listening;
        case "WATCHING":
            return ActivityType.Watching;
        default:
            return ActivityType.Playing;
    }
}