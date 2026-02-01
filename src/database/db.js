"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initDatabase = void 0;
const pg_1 = require("pg");
const pool = new pg_1.Pool({
    host: 'localhost',
    database: `Bellum`,
    user: 'postgres',
    password: `Astrid`,
    port: 5432,
});
async function initDatabase() {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS tasks (
                id SERIAL PRIMARY KEY,
                task TEXT NOT NULL,
                priority TEXT NOT NULL,
                description TEXT NOT NULL,
                completed BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                completed_at TIMESTAMP
            )
        `);
        await pool.query(`
            CREATE TABLE IF NOT EXISTS guilds (
            guild_id TEXT PRIMARY KEY,
            log_channel_id TEXT,
            welcome_channel_id TEXT,
            warn_system_enabled BOOLEAN DEFAULT FALSE,
            log_channel_enabled BOOLEAN DEFAULT FALSE,
            welcome_channel_enabled BOOLEAN DEFAULT FALSE,
            welcome_message TEXT DEFAULT 'Welcome to our server, {user}! Please read the rules and enjoy our community!',
            warn_timeout_threshold INTEGER DEFAULT 3,
            warn_ban_threshold INTEGER DEFAULT 5
            )
        `);
        const result = await pool.query(`
            DELETE FROM tasks 
            WHERE completed = TRUE 
            AND completed_at IS NOT NULL 
            AND completed_at < NOW() - INTERVAL '30 days'
        `);
        console.log('✅ Database initialized successfully');
        if (result.rowCount && result.rowCount > 0) {
            console.log(`🗑️ Cleaned up ${result.rowCount} old completed task(s)`);
        }
    }
    catch (error) {
        console.error('❌ Database initialization failed:', error);
    }
}
exports.initDatabase = initDatabase;
exports.default = pool;
