import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = defineConfig([
  ...nextVitals,
  // Images must go through the AppImage wrapper (no Vercel optimizer, see
  // next.config.mjs). The wrapper itself is the one place allowed to import it.
  {
    files: ["**/*.{js,jsx,mjs}"],
    ignores: ["components/ui/AppImage.jsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "next/image",
              message: 'Use `import Image from "@/components/ui/AppImage"` instead.',
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
