import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { validateSsl } from "../lsp/runner.js";

const DiagnoseSchema = z.object({
  code: z.string().optional().describe("SSL source code to validate (provide this or file, not both)"),
  file: z.string().optional().describe("Absolute path to an SSL file to validate (avoids piping large files through stdin)"),
  isDataSource: z
    .boolean()
    .optional()
    .describe(
      "Set true when validating data-source (.ds) content passed via code — data-source SQL is exempt from SSL checks, and stdin has no file extension to detect. Files with a .ds extension are classified automatically."
    ),
});

export function registerDiagnose(server: McpServer): void {
  server.tool(
    "ssl_diagnose",
    "Validate SSL code for syntax errors, style violations, and common mistakes. Returns structured diagnostics with line/column, severity, message, and a stable rule code for programmatic filtering. Runs the strict agent profile, which adds three checks an editor withholds because a human mid-edit has names that are legitimately undeclared or unused: undeclared_variable (catches a typo'd variable read that the default validator reports as clean), unused_variable, and invalid_sql_param (a ?marker? matching no variable in scope). Also includes info-severity advisories (style observations, idiom notes, the size review triggers procedure_length_review and script_size_review, which prompt a responsibility check rather than set a limit (script_size_review leaves the procedures of a <UnitName>Tests script uncounted only when it is passed as file), and the expression-shape checks increment_as_statement, one_assignment_per_statement and prefer_explicit_trim_concat) and hungarian_type_mismatch, which reports a variable whose Hungarian prefix promises one type while its expression produces another. script_size_ceiling is a warning, not a review trigger: a file over 50 KB (51,200 bytes, line endings included; server scripts, classes and data sources alike) is past the limit the style guide sets, reported once on line 1. Key compile/syntax errors include doproc_args_not_array_literal (DoProc(\"Name\", aArgs) with arguments not written as an array literal), missing_semicolon (unterminated final statement or SQL data-source header statement), glued_logical_operator (.AND./.OR./.NOT. glued to a preceding name or whole number, or a dot glued to a colon keyword), duplicate_procedure (duplicate :PROCEDURE name in one file), unknown_method (Me:Method() to an undeclared method in a self-contained class), datasource_repeated_parameters (second :PARAMETERS in a SQL data source), builder_directive_left_in_sql (malformed or conflicting duplicate SQL data-source builder directive), sql_values_misplaced (an array literal in an argument of a SQL function that takes something else, such as RunSQL(sSQL, {sId}) for RunSQL(sSQL,, {sId})), bare_keyword_statement (EXITFOR;, EXITWHILE;, EXITCASE;, LOOP; or RETURN; without the colon), datasource_sql_colon_placeholder (:name for a parameter in a SQL data source body, where the form is @name), and datasource_sql_unclosed_comment (a comment closed with ';' instead of */ above the SQL of a data source with no header line). Key warnings include iif_guard_ineffective (IIf condition attempting to guard a read in its eagerly evaluated arguments), comment_runs_into_code (a multi-line /* comment lacking ';' that swallows the next statement), parenthesize_mixed_logical (unparenthesized .AND. under .OR.), and increment_as_statement when the same statement increments or reads the variable again. Workspace-only checks (such as unknown_procedure, unknown_script and :INCLUDE resolution) do not run in single-file validation. Treat errors and warnings as actionable and must-fix; hint and info rows are context to report, not churn on. The naming-convention audit (hungarian_notation) is deliberately not included. Pass code directly or a file path for large files. For data-source (.ds) content passed via code, set isDataSource so SQL bodies are not flagged with SSL checks.",
    DiagnoseSchema.shape,
    async ({ code, file, isDataSource }) => {
      if (code === undefined && !file) {
        return {
          content: [{ type: "text" as const, text: "Provide either 'code' or 'file' parameter" }],
          isError: true,
        };
      }

      let result;
      try {
        result = await validateSsl(file ? { file, isDataSource } : { code: code!, isDataSource });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        return {
          content: [{ type: "text" as const, text: `LSP binary error: ${msg}` }],
          isError: true,
        };
      }

      // --validate writes a JSON array to stdout and exits 0 (all valid)
      // or 1 (an input has errors); a usage error (exit 2) was already
      // rejected by runLsp.
      const output = result.stdout.trim();
      if (!output) {
        return {
          content: [
            {
              type: "text" as const,
              text: result.stderr
                ? `Validation failed: ${result.stderr}`
                : "No output from validator",
            },
          ],
          isError: true,
        };
      }

      // Parse and re-serialize for consistent formatting
      try {
        const parsed = JSON.parse(output);
        const entries: Array<{ file?: string }> = Array.isArray(parsed) ? parsed : [parsed];
        // Since starlims-lsp v0.25.0 an unknown flag exits 2 with nothing
        // on stdout, which runLsp turns into an error before we get here.
        // A binary older than v0.25.0 instead reads a flag it doesn't know
        // (including the `--` separator) as a file path, emitting a
        // phantom failed-read entry alongside (or instead of) the real
        // one. Keep this guard for those binaries: fail loudly rather
        // than return the wrong entry. Matched on the `--` prefix rather
        // than a list of flag names, so any flag is covered.
        const unsupported = entries.find((e) => e?.file?.startsWith("--"));
        if (unsupported) {
          return {
            content: [
              {
                type: "text" as const,
                text:
                  `The bundled starlims-lsp binary predates the pinned release and does not ` +
                  `support ${unsupported.file}. Run "bun run fetch-lsp" in ssl-mcp-server/ to update it.`,
              },
            ],
            isError: true,
          };
        }
        // The validator returns an array; for single input there's exactly one entry
        const entry = entries[0];
        return {
          content: [
            { type: "text" as const, text: JSON.stringify(entry, null, 2) },
          ],
        };
      } catch {
        // If JSON parsing fails, return raw output
        return {
          content: [{ type: "text" as const, text: output }],
        };
      }
    }
  );
}
