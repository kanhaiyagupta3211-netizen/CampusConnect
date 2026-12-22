import app from './app.js';
import config from './config/env.js';
import connectDB from './config/db.js';

const startServer = async () => {
  const dbConnected = await connectDB();

  const server = app.listen(config.port, () => {
    console.log(
      `[Server] CampusConnect API running in ${config.nodeEnv} mode on http://localhost:${config.port}`
    );
    console.log(`[Server] Health check: http://localhost:${config.port}/api/health`);
    if (!dbConnected) {
      console.warn(
        '[Server] Running WITHOUT MongoDB connection. Auth & database APIs will return HTTP 503 until server/.env is configured.'
      );
    }
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(
        `[Server] Port ${config.port} is already in use. Close the existing server or change PORT in server/.env.`
      );
    } else {
      console.error(`[Server] Failed to start server: ${error.message}`);
    }
    process.exit(1);
  });
};

startServer();
