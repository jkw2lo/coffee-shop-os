/**
 * English text built from data and translated with t(variable) where it's
 * shown, which the translation test can't find on its own.
 */
export const extraStrings: string[] = [
  // Restoring a backup: messages returned by readBackup()
  "That zip has no shop file in it. Use a backup from Data → Download backup.",
  "That backup couldn't be opened. Try downloading it again.",
  "That isn't a Shop OS backup. Use the zip from Data → Download backup.",
  // Sales importer: field help and channel names to tap
  "When it sold. A date-and-time column works too.",
  "The drink or food name, e.g. Latte.",
  "How many were sold on that row.",
  "Size, temperature or options, if the file has them.",
  "What the shop received for that row, after discounts.",
  "Meituan",
  "Eleme",
  "Douyin",
  "WeChat mini program",
  "Dianping",
  "In-store POS",
  "Square",
  "Toast",
  "Clover",
  "DoorDash",
  "Uber Eats",
  "Grubhub",
  // Sales file errors (shown through <Tr text={message.text} />)
  "That's an old Excel file (.xls). Open it and save it as .xlsx or CSV, then try again.",
  "That file couldn't be opened. Save it again as .xlsx or CSV.",
  "That file uses a compression this app can't read. Save it as CSV.",
  "That workbook has no sheets to read.",
  "That file couldn't be read. Try saving it as CSV.",
  // Section tabs that aren't built yet (Plan)
  "Forecast",
  "Schedule",
  "Marketing",
  // Data groups
  "Recipes",
  "Stock",
  "Playbook",
  "Sales",
  "Team",
  // Fallbacks shown through <Tr text={error} />
  "Something went wrong.",
  "Upload failed.",
  "Upload failed",
  "Export failed.",
  // Status words
  "draft",
  "sent",
  "received",
  "cancelled",
  "in progress",
  "done",
  // Quick picks for out-of-range readings (run view)
  "Moved items to another fridge",
  "Adjusted the thermostat",
  "Re-checked 30 minutes later",
  "Called for service",
  "Remade the sanitizer",
  // Short-line reasons when receiving an order
  "Out of stock",
  "Back-ordered",
  "Damaged",
  "Credit promised",
  // View label chosen in code (sign designs)
  "Specials board",
  // Demo mode
  "This is turned off in the demo.",
];
