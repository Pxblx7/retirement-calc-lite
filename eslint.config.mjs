import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    rules: {
      // The blog texts use plain quotes, and React shows them correctly.
      "react/no-unescaped-entities": "off",
      // Used to read saved data and the theme after the first render.
      "react-hooks/set-state-in-effect": "warn",
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
  {
    ignores: [
      ".next/**",
      "next-env.d.ts",
      "antigravity-skills/**",
      "local_tests/**",
      "playwright-report/**",
      "test-results/**",
      // Copied from shadcn/ui
      "components/ui/**",
    ],
  },
];

export default eslintConfig;
