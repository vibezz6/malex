import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextVitals,
  ...nextTs,
  {
    // Next.js 16 bundles eslint-plugin-react-hooks v7 React Compiler rules.
    // Keep classic rules-of-hooks and exhaustive-deps strict while disabling
    // React Compiler-specific checks until reactCompiler is enabled.
    rules: {
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/preserve-manual-memoization": "off",
      "react-hooks/purity": "off",
      "react-hooks/refs": "off",
      "react-hooks/immutability": "off",
      "react-hooks/error-boundaries": "off",
    },
  },
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      ".next-look/**",
      "test-results/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      "src/features/stem/catalog.generated.ts",
    ],
  },
];

export default eslintConfig;
