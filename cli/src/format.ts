export type OutputFormat = "table" | "json" | "md";

export interface TableColumn<T> {
  header: string;
  value: (row: T) => string | number | boolean | null | undefined;
}

function cellText(val: string | number | boolean | null | undefined): string {
  if (val === null || val === undefined || val === "") return "-";
  return String(val).replace(/\r?\n/g, " ");
}

export function formatTable<T>(
  rows: T[],
  columns: TableColumn<T>[],
): string {
  if (rows.length === 0) return "No rows.";
  const widths = columns.map((col) => col.header.length);
  const matrix = rows.map((row) =>
    columns.map((col, idx) => {
      const text = cellText(col.value(row));
      if (text.length > widths[idx]) widths[idx] = text.length;
      return text;
    }),
  );
  const header = columns
    .map((col, idx) => col.header.padEnd(widths[idx]))
    .join("  ");
  const separator = widths.map((w) => "-".repeat(w)).join("  ");
  const body = matrix.map((cells) =>
    cells.map((cell, idx) => cell.padEnd(widths[idx])).join("  "),
  );
  return [header, separator, ...body].join("\n");
}

function escapeMdCell(text: string): string {
  return text.replace(/\|/g, "\\|");
}

export function formatMarkdownTable<T>(
  rows: T[],
  columns: TableColumn<T>[],
): string {
  if (rows.length === 0) return "_No rows._";
  const header = `| ${columns.map((c) => escapeMdCell(c.header)).join(" | ")} |`;
  const sep = `| ${columns.map(() => "---").join(" | ")} |`;
  const body = rows.map(
    (row) =>
      `| ${columns.map((c) => escapeMdCell(cellText(c.value(row)))).join(" | ")} |`,
  );
  return [header, sep, ...body].join("\n");
}

export function formatKeyValueTable(
  pairs: Array<[string, string | number | boolean | null | undefined]>,
): string {
  const keyWidth = Math.max(...pairs.map(([k]) => k.length), 0);
  return pairs
    .map(([k, v]) => `${k.padEnd(keyWidth)}  ${cellText(v)}`)
    .join("\n");
}

export function formatKeyValueMarkdown(
  pairs: Array<[string, string | number | boolean | null | undefined]>,
): string {
  const rows = pairs.map(([field, value]) => ({ field, value }));
  return formatMarkdownTable(rows, [
    { header: "Field", value: (r) => r.field },
    { header: "Value", value: (r) => r.value },
  ]);
}

export function jsonSuccess(command: string, data: unknown): string {
  return JSON.stringify({ ok: true, command, data }, null, 2);
}

export function jsonFailure(options: {
  exitCode: number;
  code: string;
  message: string;
  upgradeUrl?: string;
  retryAfterSeconds?: number;
}): string {
  return JSON.stringify(
    {
      ok: false,
      exitCode: options.exitCode,
      code: options.code,
      message: options.message,
      ...(options.upgradeUrl ? { upgradeUrl: options.upgradeUrl } : {}),
      ...(options.retryAfterSeconds
        ? { retryAfterSeconds: options.retryAfterSeconds }
        : {}),
    },
    null,
    2,
  );
}

export function supportsColor(
  env: NodeJS.ProcessEnv = process.env,
  isTTY = Boolean(process.stdout.isTTY),
): boolean {
  if (env.NO_COLOR !== undefined && env.NO_COLOR !== "") return false;
  if (!isTTY) return false;
  return true;
}
