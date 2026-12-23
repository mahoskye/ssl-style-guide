import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Indices } from "../data/indices.js";
import { stringify as yamlStringify } from "yaml";

const VALID_FOCUS = ["naming", "formatting", "error_handling", "sql", "security", "lints", "all"] as const;

const CodeReviewSchema = z.object({
  code: z.string().describe("SSL code to review"),
  focus: z
    .enum(VALID_FOCUS)
    .optional()
    .default("all")
    .describe("Review focus area: naming, formatting, error_handling, sql, security, lints, all"),
});

export function registerCodeReviewPrompt(server: McpServer, indices: Indices): void {
  server.prompt(
    "ssl_code_review",
    "Generate a structured SSL code review prompt with relevant style rules.",
    CodeReviewSchema.shape,
    async ({ code, focus }) => {
      const guide = (indices.styleGuide as Record<string, unknown>)["ssl_style_guide"] as
        | Record<string, unknown>
        | undefined;

      const focusKeys: Record<string, string[]> = {
        naming: ["naming"],
        formatting: ["formatting", "files"],
        error_handling: ["error_handling"],
        sql: ["sql"],
        security: ["security_best_practices"],
        lints: ["lints"],
        all: ["naming", "formatting", "error_handling", "sql", "security_best_practices", "lints", "classes"],
      };

      const keys = focusKeys[focus ?? "all"] ?? focusKeys["all"];
      const relevantRules: Record<string, unknown> = {};
      if (guide) {
        for (const k of keys) {
          if (guide[k] !== undefined) relevantRules[k] = guide[k];
        }
      }

      const rulesText = yamlStringify(relevantRules);

      const reviewInstructions = `Review the SSL code below for the following issues:
- Naming: Hungarian notation compliance (prefixes: ${Array.from(indices.hungarianPrefixes.entries()).map(([p, t]) => `${p}=${t}`).join(", ")})
- Semicolons: Each statement ends with ; (including the last statement of the file and SQL data-source header statements) — never put a semicolon inside comment text (it terminates the comment early), and always end comments with ; so they do not swallow the next statement
- Keyword casing: All block keywords must be colon-prefixed UPPERCASE (:IF, :WHILE, :FOR, etc.); do not glue a dot to a keyword (:IF.NOT.b) or glue .AND./.OR./.NOT. directly to a preceding name or whole number (nA.AND.nB, 0.AND.b)
- String equality: Use == for exact string equality; = is prefix-match for strings
- :EXITCASE: Every :CASE and :OTHERWISE block should end with :EXITCASE to prevent fallthrough, unless multi-match behavior is intentional
- :BEGINCASE: Must contain at least one :CASE block
- :TRY: Requires at least one of :CATCH or :FINALLY; bare :TRY...:ENDTRY is a compile error
- Declaration placement: :PARAMETERS must come immediately after :PROCEDURE; :DEFAULT immediately after :PARAMETERS; :DECLARE before use
- Indentation: Prefer tabs; preserve 4-space indentation in files that already use spaces
- One statement per line
- SQL injection: Parameterized queries preferred; no string concatenation in SQL
- SQL casing: Inside SQL strings, SQL keywords/functions should be UPPERCASE; preserve the author's identifier casing (force-folding is dialect-conditional — do not flag identifier case)
- Legacy patterns: Flag :ERROR/:RESUME usage (prefer :TRY/:CATCH)
- Variable declarations: Variables must be declared before use; local declarations are preferred over caller-scope lookup
- Procedure calls: Flag bare custom procedure calls; same-file procedures must use DoProc (with an array literal for arguments when the name is a literal) and external entry points must use ExecFunction; a DoProc call with a bare procedure name is a compile-time error inside class methods (fully qualified Category.Script.Procedure targets work); procedure names must be unique within a file (case-insensitive) and Me:Method() calls must target declared or built-in object methods
- Security: Flag hardcoded credentials, unvalidated user input in SQL or system calls
- Data source files: If the code uses :PARAMETERS with inline := defaults (e.g., :PARAMETERS p1 := val;), it is a data source file — do not flag this as incorrect syntax, do not expect separate :DEFAULT statements, and do not flag valid builder directives (:DSN, :TABLENAME, :NULLASBLANK, :INVARIANTDATECOLUMNS). In SQL data sources, declare all parameters in a single :PARAMETERS statement and give :DSN/:TABLENAME/:NULLASBLANK single-word values (e.g. true/false, not .T./.F.) with no conflicting duplicates
- Focus: ${focus}`;

      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `${reviewInstructions}\n\n## Relevant Style Rules\n\n\`\`\`yaml\n${rulesText}\`\`\`\n\n## Code to Review\n\n\`\`\`ssl\n${code}\n\`\`\`\n\nProvide a structured code review identifying specific violations with line references where possible.`,
            },
          },
        ],
      };
    }
  );
}
