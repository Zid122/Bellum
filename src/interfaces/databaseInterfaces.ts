export interface TaskInterface {
    id: number;
    task: string;
    priority: string;
    description: string;
    completed: boolean;
    current: boolean;
    createdAt: Date;
};

export interface GuildsInterface {
    guild_id: string;
    log_channel_id: string;
    welcome_channel_id: string;
    warn_system_enabled: boolean;
    log_channel_enabled: boolean;
    welcome_channel_enabled: boolean;
    welcome_message: string;
    warn_timeout_threshold: number;
    warn_ban_threshold: number;
}