/**
 * Demo mode, for showing the app with sample data (the Codespaces setup turns
 * it on with DEMO_MODE=1). Visitors sign in by tapping a person, and anything
 * that could lock others out, publish uploads or use an API key is turned off.
 */
export const DEMO = process.env.DEMO_MODE === "1";

export const DEMO_OFF = "This is turned off in the demo.";
