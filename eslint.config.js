// 코드 검사: 고칠 때 깨지기 쉬운 것만 오류로 (정의 안 된 이름 · 중복 키 · 상수 다시 넣기 …)
// 실행: npx eslint src   (tools/guard/guard.mjs가 오류 수를 기준과 비교한다)
import globals from "globals";

export default [
  { ignores: ["dist/**", "node_modules/**", "shots/**", "x/**", "W08/**", "public/**"] },
  {
    files: ["src/**/*.js", "tools/**/*.mjs", "*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.browser, ...globals.worker, ...globals.node },
    },
    linterOptions: { reportUnusedDisableDirectives: "off" },
    rules: {
      "no-undef": "error",
      "no-dupe-keys": "error",
      "no-dupe-class-members": "error",
      "no-dupe-args": "error",
      "no-const-assign": "error",
      "no-import-assign": "error",
      "no-redeclare": "error",
      "no-self-assign": "error",
      "no-unused-vars": ["warn", { vars: "all", args: "none", caughtErrors: "none", ignoreRestSiblings: true }],
    },
  },
];
