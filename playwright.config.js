import { defineConfig } from "@playwright/test";

const port = Number(process.env.LEAFCHECK_TEST_PORT ?? 8876);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid LEAFCHECK_TEST_PORT");
const windows = process.platform === "win32";
const interpreter = process.env.LEAFCHECK_PYTHON ?? (windows ? ".venv\\Scripts\\python.exe" : ".venv/bin/python");
const quotedInterpreter = windows ? `"${interpreter}"` : `'${interpreter.replaceAll("'", "'\\''")}'`;

export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: false,
  workers: 1,
  timeout: 45000,
  use: {
    browserName: "webkit",
    baseURL: `http://127.0.0.1:${port}`,
    viewport: { width: 1440, height: 1000 },
    trace: "retain-on-failure",
  },
  webServer: {
    command: `${quotedInterpreter} -B server.py --port ${port}`,
    url: `http://127.0.0.1:${port}/api/status?brief=1`,
    reuseExistingServer: false,
    timeout: 90000,
    env: { PYTHONDONTWRITEBYTECODE: "1" },
  },
});
