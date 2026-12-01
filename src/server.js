import app from './app.js';
import { connectDB } from './config/db.js';
import env from './config/env.js';

async function start() {
  try {
    await connectDB();
    console.log('Connected to MongoDB');
    app.listen(env.port, () => {
      console.log(`API server running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
