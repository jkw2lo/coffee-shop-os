/**
 * Ready-made procedures for the starter checklists. Adding a starter
 * checklist links its items to these, so staff can tap How to or Step through.
 */

export type StarterStep = { text: string; note?: string; timerSeconds?: number };

export type StarterProcedure = {
  key: string;
  title: string;
  category: string;
  summary: string;
  steps: StarterStep[];
};

export const STARTER_PROCEDURES: StarterProcedure[] = [
  {
    key: "startup",
    title: "Starting up the espresso machine",
    category: "Opening",
    summary: "First thing in the morning, so it's hot and stable before the first shot.",
    steps: [
      { text: "Turn on the espresso machine and the grinders." },
      { text: "Let the machine heat for 20 minutes.", note: "Pulling shots before it's fully hot gives sour, thin espresso.", timerSeconds: 1200 },
      { text: "Flush each group head for a few seconds." },
      { text: "Check the pressure gauge reads about 1 to 1.5 bar on the steam boiler." },
      { text: "Purge both steam wands into a cloth." },
    ],
  },
  {
    key: "dial-in",
    title: "Dialing in espresso",
    category: "Opening",
    summary: "Set the grind each morning so every shot tastes the same.",
    steps: [
      { text: "Dose 18 g of coffee into the basket, level it and tamp evenly." },
      { text: "Pull a shot and weigh it: aim for 36 g out in 27 to 30 seconds.", timerSeconds: 30 },
      { text: "Too fast or sour: grind finer. Too slow or bitter: grind coarser." },
      { text: "Pull two shots after each change to flush the old grind." },
      { text: "Taste it. Note the setting on the grinder for the next shift.", note: "Re-check after lunch; humidity changes the grind." },
    ],
  },
  {
    key: "sanitizer",
    title: "Making a sanitizer bucket",
    category: "Food safety",
    summary: "Mix it right so it kills germs without being too strong.",
    steps: [
      { text: "Fill a clean bucket with lukewarm water to the line." },
      { text: "Add sanitizer as the label says for the bucket size.", note: "Never mix sanitizer with soap or other chemicals." },
      { text: "Dip a test strip for 10 seconds, then compare the colour.", timerSeconds: 10 },
      { text: "It should read 200 to 400 ppm. Add water or sanitizer and test again if not." },
      { text: "Label the bucket with the time. Make a fresh one every 4 hours or when it's dirty." },
    ],
  },
  {
    key: "fridge",
    title: "Checking fridge temperatures",
    category: "Food safety",
    summary: "Make sure milk and food stay cold enough to be safe.",
    steps: [
      { text: "Use the probe thermometer in the glass of water kept in the fridge." },
      { text: "Leave it in for a minute, then read it.", timerSeconds: 60 },
      { text: "It should be 33 to 41°F. Write the reading in the checklist." },
      { text: "If it's warm: move milk and food to another fridge, check the door seal and the dial.", note: "Food above 41°F for more than 4 hours must be thrown away." },
      { text: "Check again in 30 minutes. Still warm? Tell a manager and call for service.", timerSeconds: 1800 },
    ],
  },
  {
    key: "backflush",
    title: "Backflushing the espresso machine",
    category: "Cleaning",
    summary: "Nightly with detergent; removes coffee oils from the group heads.",
    steps: [
      { text: "Put the blind basket in a portafilter with half a scoop of espresso machine cleaner." },
      { text: "Lock it in and run the group for 10 seconds, then stop. Repeat 5 times.", timerSeconds: 10 },
      { text: "Remove the portafilter and rinse the blind basket." },
      { text: "Lock it back in and run water only for 10 seconds, 5 times, to rinse.", timerSeconds: 10 },
      { text: "Soak portafilters and baskets in cleaner for 15 minutes, then rinse well.", timerSeconds: 900 },
    ],
  },
  {
    key: "steam-wand",
    title: "Steam wand deep clean",
    category: "Cleaning",
    summary: "At close. Prevents milk buildup and blocked tips.",
    steps: [
      { text: "Purge the wand for 2 seconds." },
      { text: "Wrap a damp cloth around the tip and purge again." },
      { text: "Soak the tip in a pitcher of hot water with milk-system cleaner for 10 minutes.", note: "Keep the knob closed while soaking so the solution doesn't get pulled into the boiler.", timerSeconds: 600 },
      { text: "Wipe down, purge, and check the holes are clear with the tip tool." },
    ],
  },
  {
    key: "labels",
    title: "Labeling and dating food",
    category: "Food safety",
    summary: "So everyone knows what's in the fridge and when it must go.",
    steps: [
      { text: "Label anything you open or make: what it is, today's date and the use-by date." },
      { text: "Open milk: use within 7 days, or sooner if the carton says so." },
      { text: "Put newer items behind older ones, so the oldest gets used first." },
      { text: "Throw away anything past its use-by date or without a label.", note: "Log thrown-away items in Waste so costs stay accurate." },
    ],
  },
  {
    key: "till",
    title: "Counting the till",
    category: "Closing",
    summary: "Count the drawer the same way every night so it balances.",
    steps: [
      { text: "Print the end-of-day sales report from the POS." },
      { text: "Count the cash in the drawer, notes then coins." },
      { text: "Take out the float and put it back in the drawer for tomorrow." },
      { text: "Compare the rest with the cash sales on the report and write down any difference." },
      { text: "Put the cash and report in the deposit bag and lock it in the safe.", note: "Two people count if it's more than a few dollars off." },
    ],
  },
  {
    key: "ice-machine",
    title: "Sanitizing the ice machine",
    category: "Cleaning",
    summary: "Weekly, so the ice stays safe to put in drinks.",
    steps: [
      { text: "Turn the ice machine off and empty all the ice." },
      { text: "Wash the bin and scoop with ice-machine cleaner, then rinse." },
      { text: "Wipe every surface with sanitizer and let it sit for 1 minute.", timerSeconds: 60 },
      { text: "Let it air dry, then turn the machine back on.", note: "Throw away the first batch of ice after cleaning." },
    ],
  },
];

/** The starter procedure for a starter checklist item, by the item's label. */
export const STARTER_ITEM_PROCEDURE: Record<string, string> = {
  "Espresso machine and grinders on": "startup",
  "Dial in espresso: shot time": "dial-in",
  "Milk fridge temperature": "fridge",
  "Walk-in or main fridge temperature": "fridge",
  "Sanitizer bucket strength": "sanitizer",
  "Fresh sanitizer bucket": "sanitizer",
  "Backflush espresso machine": "backflush",
  "Steam wands soaked and cleaned": "steam-wand",
  "Open milk labeled and dated": "labels",
  "Till counted": "till",
  "Till counted and deposit prepared": "till",
  "Ice machine bin sanitized": "ice-machine",
};
