import { ChatInputCommandInteraction, SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, MessageFlags } from "discord.js"
import pool from '../../database/db';
import { TaskInterface } from "../../interfaces/databaseInterfaces";

module.exports = {
    data: new SlashCommandBuilder()
    .setName("todo")
    .setDescription("Manages my to-do list, only my owner can really edit it though :P")
    .addSubcommand(sub => sub
        .setName("add")
        .setDescription("adds a new task to the list")
        .addStringOption(option => option
            .setName("task")
            .setDescription("the task to add")
            .setRequired(true)
        )
        .addStringOption(o => o
            .setName("priority")
            .setDescription("the priority of the task (low, medium, high)")
            .setRequired(true)
        )
        .addStringOption(o => o
            .setName("description")
            .setDescription("what the task is about")
            .setRequired(true)
        )
        )
    .addSubcommand(sub => sub
        .setName("view")
        .setDescription("shows all tasks")
        .addStringOption(o => o
            .setName('task_name')
            .setDescription("give me the name of the task you want to see in detail")
            .setRequired(false)
        )
    )
    .addSubcommand(sub => sub
        .setName("complete")
        .setDescription("completes a task")
        .addStringOption(o => o
            .setName("task")
            .setDescription("the task to complete")
            .setRequired(true)
        )
    )
    .addSubcommand(sub => sub
        .setName("delete")
        .setDescription("deletes a task")
        .addStringOption(o => o
            .setName("task")
            .setDescription("the task to delete")
            .setRequired(true)
        )
    ),   
        async execute(interaction: ChatInputCommandInteraction){
            const subcommandUsed = interaction.options.getSubcommand();
            const embed = new EmbedBuilder()
        
            switch (subcommandUsed) {
                case "add":
                    if(interaction.member?.user.id !== "400801854608637953"){
                        return interaction.reply({ content: "Only my owner can add tasks!", ephemeral: true });
                    }
                    const task: string | null = interaction.options.getString("task");
                    const priority: string | null = interaction.options.getString("priority");
                    const description: string | null = interaction.options.getString("description");
        
                    await pool.query("INSERT INTO tasks (task, priority, description) VALUES ($1, $2, $3)", [task, priority, description]);
        
                    embed
                    .setTitle("Task Added!")
                    .setDescription(`Task: ${task}\nPriority: ${priority}`)
                    .setColor('DarkPurple')
        
                    await interaction.reply({ embeds: [embed] });
                    break;
                    
                case "view":
                    const taskName: string | null = interaction.options.getString("task_name");
        
                    if(taskName){
                        const result = await pool.query("SELECT * FROM tasks WHERE task = $1", [taskName]);
                        if(result.rows.length === 0){
                            return interaction.reply({ content: "Task not found!", flags: MessageFlags.Ephemeral });
                        }
                        const task: TaskInterface = result.rows[0];
        
                        embed
                        .setTitle(`${task.task}`)
                        .setDescription(`Task: ${task.task}\nPriority: ${task.priority}\nDescription: ${task.description}\nCompleted: ${task.completed ? '✅' : '❌'}`)
                        if(task.priority === "low"){
                            embed.setColor('Green')
                        } else if(task.priority === "medium"){
                            embed.setColor('Yellow')
                        } else {
                            embed.setColor('Red')
                        }
                        await interaction.reply({ embeds: [embed] });
                        break;
                    }
        
                    const allTasks = await pool.query(`
                       SELECT * FROM tasks 
                        ORDER BY 
                       CASE priority
                        WHEN 'high' THEN 1
                        WHEN 'medium' THEN 2
                        WHEN 'low' THEN 3
                        END,
                        created_at DESC
                    `);
                    const tasks: TaskInterface[] = allTasks.rows;
        
                    if(tasks.length === 0){
                        return interaction.reply({ content: "No tasks found!", flags: MessageFlags.Ephemeral });
                    }
        
                    const TASKS_PER_PAGE = 5;
                    const totalPages = Math.ceil(tasks.length / TASKS_PER_PAGE);
                    let currentPage = 0;
        
                    const generateEmbed = (page: number) => {
                        const start = page * TASKS_PER_PAGE;
                        const end = start + TASKS_PER_PAGE;
                        const pageTasks = tasks.slice(start, end);
        
                        const pageEmbed = new EmbedBuilder()
                            .setTitle("All Tasks")
                            .setDescription("Here are all tasks in my to-do list, my owner better handle them!")
                            .setColor('Blue')
                            .setFooter({ text: `Page ${page + 1} of ${totalPages} | Total tasks: ${tasks.length}` });
        
                        for (const task of pageTasks) {
                            let emoji = '';
                            if(task.priority === "low"){
                                emoji = '🟩';
                            } else if(task.priority === "medium"){
                                emoji = '🟨';
                            } else {
                                emoji = '🟥';
                            }
                            
                            pageEmbed.addFields({ 
                                name: `${emoji} ${task.task} ${emoji}`, 
                                value: `Priority: ${task.priority}\nCompleted: ${task.completed ? '✅' : '❌'}` 
                            });
                        }
        
                        return pageEmbed;
                    };
        
                    const generateButtons = (page: number) => {
                        return new ActionRowBuilder<ButtonBuilder>()
                            .addComponents(
                                new ButtonBuilder()
                                    .setCustomId('first')
                                    .setLabel('⏮️ First')
                                    .setStyle(ButtonStyle.Primary)
                                    .setDisabled(page === 0),
                                new ButtonBuilder()
                                    .setCustomId('prev')
                                    .setLabel('◀️ Previous')
                                    .setStyle(ButtonStyle.Primary)
                                    .setDisabled(page === 0),
                                new ButtonBuilder()
                                    .setCustomId('next')
                                    .setLabel('Next ▶️')
                                    .setStyle(ButtonStyle.Primary)
                                    .setDisabled(page === totalPages - 1),
                                new ButtonBuilder()
                                    .setCustomId('last')
                                    .setLabel('Last ⏭️')
                                    .setStyle(ButtonStyle.Primary)
                                    .setDisabled(page === totalPages - 1)
                            );
                    };
        
                    const message = await interaction.reply({ 
                        embeds: [generateEmbed(currentPage)], 
                        components: totalPages > 1 ? [generateButtons(currentPage)] : [],
                    });
        
                    if(totalPages > 1){
                        const collector = message.createMessageComponentCollector({ 
                            componentType: ComponentType.Button, 
                            time: 300000 
                        });
        
                        collector.on('collect', async (i: any) => {
                            if(i.user.id !== interaction.user.id){
                                return i.reply({ content: "These buttons aren't for you!", flags: MessageFlags.Ephemeral});
                            }
        
                            switch(i.customId){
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
                            await interaction.editReply({ components: [] }).catch(() => {});
                        });
                    }
                    break;

                    case "complete":
                        const taskToComplete: string | null = interaction.options.getString("task");
                        if(!taskToComplete){
                            return interaction.reply({ content: "Please specify a task to complete!", flags: MessageFlags.Ephemeral });
                        }

                        await pool.query("UPDATE tasks SET completed_at = NOW(), completed = true WHERE task = $1", [taskToComplete]);

                        await interaction.reply({ content: "Task succesfuly completed!", flags: MessageFlags.Ephemeral});
                        break;
            }
        }
}