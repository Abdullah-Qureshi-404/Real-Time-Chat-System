/** Frontend tests: React components in a simulated browser (jsdom). The API and socket are mocked. */
export default {
  testEnvironment: "jsdom",
  roots: ["<rootDir>/tests"],
  testMatch: ["**/*.test.ts?(x)"],
  setupFiles: ["<rootDir>/tests/setup/browser-setup.ts"],
  setupFilesAfterEnv: ["@testing-library/jest-dom"],
  moduleNameMapper: { "\\.css$": "<rootDir>/tests/setup/style-stub.ts" },
  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        tsconfig: { jsx: "react-jsx", module: "commonjs", esModuleInterop: true, isolatedModules: true },
        diagnostics: false,
        astTransformers: {
          before: [{ path: "ts-jest-mock-import-meta", options: { metaObjectReplacement: { env: { VITE_API_URL: "http://api.test" } } } }],
        },
      },
    ],
  },
};
