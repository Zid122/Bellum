"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const db_1 = __importDefault(require("../../database/db"));
module.exports = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName("todo")
        .setDescription("Manages my to-do list, only my owner can really edit it though :P")
        .addSubcommand(sub => sub
        .setName("add")
        .setDescription("adds a new task to the list")
        .addStringOption(option => option
        .setName("task")
        .setDescription("the task to add")
        .setRequired(true))
        .addStringOption(o => o
        .setName("priority")
        .setDescription("the priority of the task (low, medium, high)")
        .setRequired(true))
        .addStringOption(o => o
        .setName("description")
        .setDescription("what the task is about")
        .setRequired(true)))
        .addSubcommand(sub => sub
        .setName("view")
        .setDescription("shows all tasks")
        .addStringOption(o => o
        .setName('task_name')
        .setDescription("give me the name of the task you want to see in detail")
        .setRequired(false)))
        .addSubcommand(sub => sub
        .setName("complete")
        .setDescription("completes a task")
        .addStringOption(o => o
        .setName("task")
        .setDescription("the task to complete")
        .setRequired(true)))
        .addSubcommand(sub => sub
        .setName("delete")
        .setDescription("deletes a task")
        .addStringOption(o => o
        .setName("task")
        .setDescription("the task to delete")
        .setRequired(true))),
    async execute(interaction) {
        const subcommandUsed = interaction.options.getSubcommand();
        const embed = new discord_js_1.EmbedBuilder();
        switch (subcommandUsed) {
            case "add":
                if (interaction.member?.user.id !== "400801854608637953") {
                    return interaction.reply({ content: "Only my owner can add tasks!", ephemeral: true });
                }
                const task = interaction.options.getString("task");
                const priority = interaction.options.getString("priority");
                const description = interaction.options.getString("description");
                await db_1.default.query("INSERT INTO tasks (task, priority, description) VALUES ($1, $2, $3)", [task, priority, description]);
                embed
                    .setTitle("Task Added!")
                    .setDescription(`Task: ${task}\nPriority: ${priority}`)
                    .setColor('DarkPurple');
                await interaction.reply({ embeds: [embed] });
                break;
            case "view":
                const taskName = interaction.options.getString("task_name");
                if (taskName) {
                    const result = await db_1.default.query("SELECT * FROM tasks WHERE task = $1", [taskName]);
                    if (result.rows.length === 0) {
                        return interaction.reply({ content: "Task not found!", flags: discord_js_1.MessageFlags.Ephemeral });
                    }
                    const task = result.rows[0];
                    embed
                        .setTitle(`${task.task}`)
                        .setDescription(`Task: ${task.task}\nPriority: ${task.priority}\nDescription: ${task.description}\nCompleted: ${task.completed ? '✅' : '❌'}`);
                    if (task.priority === "low") {
                        embed.setColor('Green');
                    }
                    else if (task.priority === "medium") {
                        embed.setColor('Yellow');
                    }
                    else {
                        embed.setColor('Red');
                    }
                    await interaction.reply({ embeds: [embed] });
                    break;
                }
                const allTasks = await db_1.default.query(`
                       SELECT * FROM tasks 
                        ORDER BY 
                       CASE priority
                        WHEN 'high' THEN 1
                        WHEN 'medium' THEN 2
                        WHEN 'low' THEN 3
                        END,
                        created_at DESC
                    `);
                const tasks = allTasks.rows;
                if (tasks.length === 0) {
                    return interaction.reply({ content: "No tasks found!", flags: discord_js_1.MessageFlags.Ephemeral });
                }
                const TASKS_PER_PAGE = 5;
                const totalPages = Math.ceil(tasks.length / TASKS_PER_PAGE);
                let currentPage = 0;
                const generateEmbed = (page) => {
                    const start = page * TASKS_PER_PAGE;
                    const end = start + TASKS_PER_PAGE;
                    const pageTasks = tasks.slice(start, end);
                    const pageEmbed = new discord_js_1.EmbedBuilder()
                        .setTitle("All Tasks")
                        .setDescription("Here are all tasks in my to-do list, my owner better handle them!")
                        .setColor('Blue')
                        .setFooter({ text: `Page ${page + 1} of ${totalPages} | Total tasks: ${tasks.length}` });
                    for (const task of pageTasks) {
                        let emoji = '';
                        if (task.priority === "low") {
                            emoji = '🟩';
                        }
                        else if (task.priority === "medium") {
                            emoji = '🟨';
                        }
                        else {
                            emoji = '🟥';
                        }
                        pageEmbed.addFields({
                            name: `${emoji} ${task.task} ${emoji}`,
                            value: `Priority: ${task.priority}\nCompleted: ${task.completed ? '✅' : '❌'}`
                        });
                    }
                    return pageEmbed;
                };
                const generateButtons = (page) => {
                    return new discord_js_1.ActionRowBuilder()
                        .addComponents(new discord_js_1.ButtonBuilder()
                        .setCustomId('first')
                        .setLabel('⏮️ First')
                        .setStyle(discord_js_1.ButtonStyle.Primary)
                        .setDisabled(page === 0), new discord_js_1.ButtonBuilder()
                        .setCustomId('prev')
                        .setLabel('◀️ Previous')
                        .setStyle(discord_js_1.ButtonStyle.Primary)
                        .setDisabled(page === 0), new discord_js_1.ButtonBuilder()
                        .setCustomId('next')
                        .setLabel('Next ▶️')
                        .setStyle(discord_js_1.ButtonStyle.Primary)
                        .setDisabled(page === totalPages - 1), new discord_js_1.ButtonBuilder()
                        .setCustomId('last')
                        .setLabel('Last ⏭️')
                        .setStyle(discord_js_1.ButtonStyle.Primary)
                        .setDisabled(page === totalPages - 1));
                };
                const message = await interaction.reply({
                    embeds: [generateEmbed(currentPage)],
                    components: totalPages > 1 ? [generateButtons(currentPage)] : [],
                });
                if (totalPages > 1) {
                    const collector = message.createMessageComponentCollector({
                        componentType: discord_js_1.ComponentType.Button,
                        time: 300000
                    });
                    collector.on('collect', async (i) => {
                        if (i.user.id !== interaction.user.id) {
                            return i.reply({ content: "These buttons aren't for you!", flags: discord_js_1.MessageFlags.Ephemeral });
                        }
                        switch (i.customId) {
                            case 'first':
                                currentPage = 0;
                                break;
                            case 'prev':
                                currentPage = Math.max(0, currentPage - 1);
                                break;
                            case 'next':
                                currentPage = Math.min(totalPages - 1, currentPage + 1);
                                break;
                            case 'last':
                                currentPage = totalPages - 1;
                                break;
                        }
                        await i.update({
                            embeds: [generateEmbed(currentPage)],
                            components: [generateButtons(currentPage)]
                        });
                    });
                    collector.on('end', async () => {
                        await interaction.editReply({ components: [] }).catch(() => { });
                    });
                }
                break;
            case "complete":
                const taskToComplete = interaction.options.getString("task");
                if (!taskToComplete) {
                    return interaction.reply({ content: "Please specify a task to complete!", flags: discord_js_1.MessageFlags.Ephemeral });
                }
                await db_1.default.query("UPDATE tasks SET completed_at = NOW(), completed = true WHERE task = $1", [taskToComplete]);
                await interaction.reply({ content: "Task succesfuly completed!", flags: discord_js_1.MessageFlags.Ephemeral });
                break;
        }
    }
};
