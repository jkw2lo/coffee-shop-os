import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // src/core is plain logic shared with the offline edition: no database
    // connection, server, React or app code, so it can be copied as is.
    files: ["src/core/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "@/db", message: "src/core can't use the database connection. Pass data in instead." },
            { name: "drizzle-orm", message: "src/core can't run queries. @/db/schema (table shapes) is fine." },
            { name: "react", message: "src/core is plain logic, no React." },
          ],
          patterns: [
            { group: ["@/lib/*", "@/components/*", "@/app/*"], message: "src/core can only import src/core, @/db/schema and @/i18n/translate." },
            { group: ["next", "next/*", "react-dom", "react-dom/*"], message: "src/core can't depend on Next.js or React." },
            { group: ["@/i18n/server", "@/i18n/client"], message: "Use @/i18n/translate in src/core." },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".next-fresh/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
