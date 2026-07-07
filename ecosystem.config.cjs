module.exports = {
  apps: [
    {
      name: 'ticketbot',
      script: 'src/index.js',
      interpreter: 'node',
      autorestart: true,
      max_restarts: 5,
      min_uptime: 30000,
      restart_delay: 10000,
      exp_backoff_restart_delay: 60000,
    },
  ],
};
