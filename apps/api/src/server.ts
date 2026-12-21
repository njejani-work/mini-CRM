import { app } from './app.js';
import { config } from './config.js';
import { prisma } from './db.js';

const server = app.listen(config.PORT, () => {
  console.log(`API listening on http://localhost:${config.PORT}/api/health`);
});

// Keep idle connections open longer than a load balancer does (often 60 s),
// otherwise Node closes them mid-use and users see 502 errors
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;

// On deploy the host sends SIGTERM: finish open requests, then close the database pool
function shutdown(signal: string) {
  console.log(`${signal} received, shutting down`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref(); // don't hang forever
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
