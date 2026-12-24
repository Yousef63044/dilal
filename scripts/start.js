/** Cross-platform production start: sets NODE_ENV then boots the server. */
process.env.NODE_ENV = process.env.NODE_ENV || 'production';
await import('../server/index.js');
