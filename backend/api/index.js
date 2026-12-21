import app from '../src/app.js';

// Vercel Serverless Function entrypoint for the Express REST API.
// Local & Docker environments continue to use `src/server.js` (`app.listen`).
export default app;
