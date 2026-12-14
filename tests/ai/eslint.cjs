module.exports = {
  root: true,
  parser: "@typescript-eslint/parser",
  parserOptions: { ecmaVersion: 2022, sourceType: "module", ecmaFeatures: { jsx: true } },
  env: { browser: true, es2022: true, jest: true },
  extends: ["eslint:recommended"],
  plugins: ["react-hooks"],
  rules: {
    "react-hooks/rules-of-hooks": "error",
    "react-hooks/exhaustive-deps": "error",
    "no-unused-vars": "off",
  },
  overrides: [{ files: ["*.cy.js"], globals: { cy: "readonly" } }, {
    files: ["*.ts", "*.tsx"],
    rules: { "no-undef": "off" },
  }],
};
