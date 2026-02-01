import {Client, Collection, GatewayIntentBits} from 'discord.js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { initDatabase } from './database/db';
dotenv.config();


declare module 'discord.js' {
    interface Client {
        commands: Collection<string, any>;
    }
}

class discordClient extends Client {

}

const client: Client = new Client({
    intents: [GatewayIntentBits.GuildMessages, GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.MessageContent],
});

initDatabase();


client.commands = new Collection();

const commandsPath = path.join(__dirname, 'commands');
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
    const command = require(filePath);
    if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
    } else {
        console.log(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
    }
}


const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));

for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);
    const event = require(filePath);
    if (event.once) {
        client.once(event.name, (...args) => event.execute(...args));
    } else {
        client.on(event.name, (...args) => event.execute(...args));
    }
}




client.login(process.env.TOKEN);

