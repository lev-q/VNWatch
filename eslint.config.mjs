import tseslint from "typescript-eslint";
export default [
  { ignores: ["**/dist/**", "**/node_modules/**", "**/storage/**"] },
  ...tseslint.configs.recommended,
];
