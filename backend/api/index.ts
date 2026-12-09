import app from "../src/app";

export default app;

// Let Express handle body parsing; Vercel must not consume the stream first.
export const config = {
  api: {
    bodyParser: false,
  },
};
