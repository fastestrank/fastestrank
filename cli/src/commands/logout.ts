import { getCredentialsPath, removeCredentials } from "../config.js";
import { jsonSuccess, type OutputFormat } from "../format.js";

export function runLogout(options: {
  format: OutputFormat;
  env?: NodeJS.ProcessEnv;
  stdout?: (line: string) => void;
}): void {
  const env = options.env ?? process.env;
  const stdout = options.stdout ?? ((line: string) => process.stdout.write(`${line}\n`));
  const credentialsPath = getCredentialsPath(env);
  const removed = removeCredentials(env);
  const envKeyPresent = Boolean(env.FASTESTRANK_API_KEY?.trim());

  const data = {
    removed,
    credentialsPath,
    envKeyPresent,
  };

  if (options.format === "json") {
    stdout(jsonSuccess("logout", data));
    return;
  }

  const lines: string[] = [];
  if (removed) {
    lines.push(`Removed stored credentials from ${credentialsPath}.`);
  } else {
    lines.push(`No stored credentials found at ${credentialsPath}.`);
  }
  if (envKeyPresent) {
    lines.push(
      "Note: FASTESTRANK_API_KEY is still set in this environment and was not modified.",
    );
  }
  stdout(lines.join("\n"));
}
