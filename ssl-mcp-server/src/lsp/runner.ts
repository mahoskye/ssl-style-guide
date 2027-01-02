/**
 * Spawns the starlims-lsp Go binary in CLI mode (--validate or --format)
 * and pipes SSL content through stdin, returning the result.
 */

import { spawn } from "child_process";
import { existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

/** Resolve the bundled LSP binary for the current platform. */
function resolveBinaryPath(): string {
  const binDir = resolve(__dirname, "..", "..", "bin", "lsp");
  const platform = process.platform; // "win32", "darwin", "linux"
  const arch = process.arch; // "x64", "arm64"

  const goArch = arch === "x64" ? "amd64" : arch;
  let name: string;

  if (platform === "win32") {
    name = `starlims-lsp-windows-${goArch}.exe`;
  } else if (platform === "darwin") {
    name = `starlims-lsp-darwin-${goArch}`;
  } else {
    name = `starlims-lsp-linux-${goArch}`;
  }

  const fullPath = resolve(binDir, name);
  if (!existsSync(fullPath)) {
    throw new Error(
      `LSP binary not found: ${fullPath}\n` +
        `Run "bun run fetch-lsp" to download it from the starlims-lsp GitHub ` +
        `release, or "bun run bundle-lsp" to build from a sibling checkout.`
    );
  }

  return fullPath;
}

let cachedBinaryPath: string | undefined;

function getBinaryPath(): string {
  if (!cachedBinaryPath) {
    cachedBinaryPath = resolveBinaryPath();
  }
  return cachedBinaryPath;
}

export interface LspRunResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

const DEFAULT_TIMEOUT_MS = 30_000;

/**
 * Exit code both CLI modes use for a call that was wrong rather than input
 * that has problems: an unknown flag, a bad flag value, or no inputs. The
 * binary writes nothing to stdout and names the reason on stderr
 * (starlims-lsp CLI contract, since v0.25.0 for --validate; --format has
 * always done this).
 */
const USAGE_ERROR_EXIT = 2;

/**
 * Run the LSP binary with the given CLI arguments, piping `input` to stdin.
 * Returns the captured stdout, stderr, and exit code.
 * Times out after 30 seconds to prevent indefinite hangs.
 *
 * Rejects on a usage error (exit 2) instead of resolving: there is no
 * result to parse, so the call failed, and stderr is the reason. An
 * unknown flag here means the bundled binary is older than the pinned
 * release, so the error says how to update it.
 */
export function runLsp(
  args: string[],
  input: string,
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<LspRunResult> {
  return new Promise((resolve, reject) => {
    const bin = getBinaryPath();
    const child = spawn(bin, args, {
      stdio: ["pipe", "pipe", "pipe"],
    });

    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, timeoutMs);

    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];

    child.stdout.on("data", (chunk: Buffer) => stdoutChunks.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => stderrChunks.push(chunk));

    child.on("error", (err) => {
      clearTimeout(timer);
      reject(new Error(`Failed to spawn LSP binary: ${err.message}`));
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      if (timedOut) {
        reject(new Error(`LSP binary timed out after ${timeoutMs}ms`));
        return;
      }
      const stdout = Buffer.concat(stdoutChunks).toString("utf-8");
      const stderr = Buffer.concat(stderrChunks).toString("utf-8");
      if (code === USAGE_ERROR_EXIT) {
        const reason =
          stderr.trim().split("\n")[0].replace(/^Error:\s*/, "") || "usage error";
        const hint = /unknown flag/i.test(reason)
          ? ` The bundled binary may predate the pinned release; run "bun run fetch-lsp" in ssl-mcp-server/ to update it.`
          : "";
        reject(new Error(`starlims-lsp rejected the call (exit 2): ${reason}.${hint}`));
        return;
      }
      resolve({ stdout, stderr, exitCode: code ?? 1 });
    });

    if (input) {
      child.stdin.write(input);
    }
    child.stdin.end();
  });
}

/** SSL input: inline code or a file path, optionally marked as a data source. */
export type SslInput = ({ code: string } | { file: string }) & {
  isDataSource?: boolean;
};

/**
 * Validate SSL code. Pass code as a string, or a file path to read directly.
 * Set isDataSource to classify the input as a data-source (.ds) document,
 * which exempts its SQL content from SSL checks; .ds file paths are
 * classified by extension without it.
 *
 * Always passes --info, --hungarian-types, and --strict: all three are
 * opt-in in the LSP (--info since starlims-lsp v0.18.0,
 * --hungarian-types since v0.21.0, --strict since v0.24.0) because they
 * are noisy in an editor, and all three are aimed at exactly this
 * LLM-facing surface.
 *
 * The info tier carries style observations, idiom notes, (from
 * v0.27.0) the size review triggers procedure_length_review and
 * script_size_review, and (from v0.28.0) the expression-shape checks
 * increment_as_statement, one_assignment_per_statement and
 * prefer_explicit_trim_concat. prefer_explicit_trim_concat reads
 * s-prefixed names as strings only under --hungarian-types.
 * From v0.29.0 script_size_ceiling is a warning, not an advisory: a file
 * over 50 KB (51,200 bytes, line endings included), every file type
 * measured, is past the limit the style guide sets; it reports once on
 * line 1. doproc_args_not_array_literal (v0.32.0) is an error, so it
 * flips `valid`: the script does not compile. iif_guard_ineffective
 * (v0.33.0) is a warning.
 * From v0.36.0 six additional error codes can flip `valid`:
 * missing_semicolon (unterminated final statement or SQL data-source header
 * statement), datasource_repeated_parameters (second :PARAMETERS in a SQL
 * data source), unknown_method (Me:Method() to a missing method in a
 * self-contained class), glued_logical_operator (.AND./.OR./.NOT. glued to
 * a preceding name or whole number, or a dot glued to a colon keyword),
 * duplicate_procedure (same-file duplicate :PROCEDURE name), and
 * builder_directive_left_in_sql (malformed or duplicate SQL data-source
 * builder directive). comment_runs_into_code is a new warning when a
 * multi-line comment lacking ';' swallows the next statement.
 * unknown_procedure (also v0.36.0, warning) is editor/workspace-only and
 * does not run under single-file --validate.
 * Between v0.36.0 and v0.39.0 three more error codes can flip `valid`:
 * sql_values_misplaced (v0.37.0, an array literal in an argument of a SQL
 * function that takes a string or a boolean, or as the field list LSelect
 * does not implement), bare_keyword_statement (v0.37.0, EXITFOR;,
 * EXITWHILE;, EXITCASE;, LOOP; or RETURN; without the colon) and
 * datasource_sql_colon_placeholder (v0.38.0, :name for a header parameter
 * in the body of a SQL data source). unknown_script (v0.37.0, warning) is
 * off by default and needs a workspace, so --validate does not report it.
 * From v0.40.0 datasource_sql_unclosed_comment can flip `valid` too: a
 * comment closed with ';' above the SQL of a data source with no header
 * line. From v0.40.1 the SQL below it is checked in the same pass.
 * script_size_review leaves the procedures of a <UnitName>Tests script
 * uncounted, by the file's name, so inline code still gets the count.
 * undeclared_assignment and variable_never_set (v0.40.0, warnings) are
 * settings of the language server only; no CLI flag turns them on.
 * hungarian_type_mismatch reports a name whose prefix promises one type
 * over an expression producing another. --strict adds the three checks
 * an editor withholds because a human mid-edit has names that are
 * legitimately undeclared or unused for the next few keystrokes:
 * undeclared_variable (a typo'd read the default validator cannot see),
 * unused_variable, and invalid_sql_param (a ?marker? matching no
 * variable in scope). An agent is never mid-edit — it submits finished
 * code — so all three are defects rather than transient states.
 *
 * Measured over 1,923 files, --strict costs 0.2 findings per file across
 * the 1,509 that validate without errors today, and none of its three
 * rules is error severity, so it never flips `valid`.
 *
 * Deliberately NOT --hungarian, which would add hungarian_notation. That
 * rule audits a codebase against the naming convention and reports every
 * declared name lacking a prefix, so on a codebase that does not use the
 * convention it reports most of the file — measured at 31,219 hits
 * against hungarian_type_mismatch's 477 on real SSL files, more
 * than half the output in 40% of files. Correct, but it would crowd out
 * the findings a reviewer can act on. --hungarian-types is silent on
 * unprefixed names by construction.
 */
export async function validateSsl(
  input: SslInput
): Promise<LspRunResult> {
  const dsFlag = input.isDataSource ? ["--ds"] : [];
  const profile = ["--info", "--hungarian-types", "--strict"];
  if ("file" in input) {
    // `--` ends flag parsing, so a path that starts with a dash is still
    // read as a path rather than rejected as an unknown flag.
    return runLsp(["--validate", ...profile, ...dsFlag, "--", input.file], "");
  }
  return runLsp(["--validate", ...profile, "--stdin", ...dsFlag], input.code);
}

/** True for a path the LSP classifies as a data source by extension. */
function isDataSourcePath(file: string): boolean {
  const lower = file.toLowerCase();
  return lower.endsWith(".ds") || lower.endsWith(".ds.txt");
}

/**
 * Format SSL code. Pass code as a string, or a file path to read directly.
 *
 * A data source whose body is SQL passes through the formatter unchanged,
 * but only when the input is classified as a data source: a .ds/.ds.txt
 * path, or --ds (since starlims-lsp v0.25.0, content alone no longer
 * decides it). Inline code has no extension, so isDataSource sets --ds.
 *
 * Resolves with exit code 1 and the reason on stderr when the input could
 * not be read or, since v0.35.0, is not UTF-8 text (an invalid byte
 * sequence or a NUL byte); older binaries replaced such bytes and exited
 * 0. stdout is then empty, or cut short if writing it failed, so callers
 * must not use it.
 *
 * Since v0.36.0, embedded SQL detection outside SQL function calls
 * (`detectSQLStrings`) is off by default: only SQL strings passed directly
 * to SQL functions or held in a single-use local variable passed solely to
 * a SQL function are laid out as SQL (leaving prose messages and other
 * strings untouched). `:BEGININLINECODE` bodies are preserved byte-for-byte
 * like `:REGION` bodies, and UTF-8 BOMs and bare-CR line endings are handled
 * without corrupting layout.
 *
 * Since v0.38.0 the closer of a `/* text; *\/` comment stays where it is
 * written; it was split into `* /` on a line of its own.
 */
export async function formatSsl(input: SslInput): Promise<LspRunResult> {
  const dsFlag = input.isDataSource ? ["--ds"] : [];
  if ("file" in input) {
    return runLsp(["--format", ...dsFlag, "--", input.file], "");
  }
  return runLsp(["--format", "--stdin", ...dsFlag], input.code);
}

export interface FormatCheckResult extends LspRunResult {
  /** True when formatting the formatter's own output changes it again. */
  unstable: boolean;
}

/**
 * Format, then format the result again to check the formatter reached a
 * fixed point.
 *
 * Idempotence is a formatter contract (starlims-lsp
 * feature.formatting A6) and currently holds: 0 unstable files across a
 * 300-file SSL sample and 1,610 data sources as of v0.24.0. It did not
 * always — two defects broke it, one of which grew a file by a line on
 * every pass — and agents are told formatting is mandatory, so an agent
 * that formats, sees a diff, and formats again would burn a session on
 * a file that never settles.
 *
 * So this check stays as a safety net rather than a known-limitation
 * workaround. A hit now means a formatter regression worth reporting,
 * not a file the caller should work around.
 */
export async function formatSslChecked(
  input: SslInput
): Promise<FormatCheckResult> {
  const first = await formatSsl(input);
  if (first.exitCode !== 0 || !first.stdout) {
    return { ...first, unstable: false };
  }
  // The second pass reads stdin, which has no extension, so carry a .ds
  // path's classification over as --ds. Without it a SQL-mode data source
  // would pass through on the first pass and be formatted as SSL on the
  // second, and every such file would report as unstable.
  const isDataSource =
    !!input.isDataSource || ("file" in input && isDataSourcePath(input.file));
  const second = await formatSsl({ code: first.stdout, isDataSource });
  const unstable =
    second.exitCode === 0 && !!second.stdout && second.stdout !== first.stdout;
  return { ...first, unstable };
}
