# ssl-mcp-server

MCP server that packages this repository's SSL rules, guides and element
data for MCP-compatible clients.

It serves the vendored element inventory and metadata, the rule schema, the
style rules, the EBNF grammar, the agent language reference, the refactoring
guide, and the generated machine packs. It also validates and formats SSL
through the pinned starlims-lsp binary. The data under `ssl-mcp-server/data/`
is a checked-in mirror of the canonical files in `ssl-style-guide/`,
`agent-guides/` and `rules/`.

## Quick Start

```bash
cd ssl-mcp-server
bun install
bun run fetch-lsp    # download the pinned starlims-lsp release binary
bun run check
bun run check:consistency
```

`ssl_diagnose` runs the **strict agent profile**: `--info`,
`--hungarian-types`, and `--strict`. All three are opt-in in the LSP
because they are noisy while a human is mid-edit in an editor, and all
three are what a non-interactive consumer wants from finished code.
`--strict` adds `undeclared_variable` (which catches a typo'd variable
read the default validator reports as clean), `unused_variable`, and
`invalid_sql_param`. In measurements on real SSL it adds well under one
extra finding per file among files that already validate without errors,
and none of its rules is error severity, so it never flips `valid`. The
naming-convention audit (`hungarian_notation`) is deliberately excluded.

With starlims-lsp v0.27.0, four codes can make `valid` false that did not
before: `branch_literal_target`, `non_logical_condition` and
`array_index_whole_number` are new error codes, and
`comment_text_after_terminator` is now an error. The new warning
`parenthesize_negated_comparison` is an error when the negated operand is a
string or number literal. `--info` also shows the size review triggers
`procedure_length_review` and `script_size_review`, which prompt a
responsibility check and never fail validation.

starlims-lsp v0.28.0 adds four style codes for expression shapes that
readers misread, none of them an error, so `valid` does not change.
`parenthesize_mixed_logical` is a warning on an `.AND.` group that is an
operand of `.OR.` without parentheses. `increment_as_statement` (a `++` or
`--` inside a larger expression), `one_assignment_per_statement` (an
assignment whose value a larger expression uses) and
`prefer_explicit_trim_concat` (string `-` between two known strings) are
info. `increment_as_statement` is a warning when the same statement
increments that variable again or reads it. With `--info`, the loop idioms
`:WHILE ++i <= n;` and `:WHILE (i += 1) <= n;` now draw an info finding.

Between v0.29.0 and v0.35.0, more code that does not compile makes `valid`
false. `doproc_args_not_array_literal` is a new error code:
`DoProc("Name", aArgs)`, a same-file name written as a string literal with
its arguments in a variable, stops the script from compiling.
`unexpected_token` reports junk after a block keyword (`:ENDIF 1;`),
malformed `:PROCEDURE` headers, malformed declaration lists
(`:DECLARE nA nB;`) and a missing or extra name after `:CLASS`, `:REGION`,
`:INHERIT` or `:INCLUDE`. `inherit_qualified_name` reports a quoted parent.
`iif_guard_ineffective` is a new warning on an `IIf` whose condition tests
the value its own argument reads. Some false positives are gone:
`comment_swallows_code` on lines commented out with `/*/`, `unused_variable`
on a variable read only in a code block, `nil_method_call` behind a guard in
parentheses, checks for a built-in on a method that shares its name, and
`visibility_annotation_usage` on the `/*@private;` of a raise-only helper.

With starlims-lsp v0.36.0, six new error codes can make `valid` false:
`missing_semicolon` (an unterminated final statement or SQL data-source header
statement), `datasource_repeated_parameters` (a second `:PARAMETERS` statement
in a SQL data source), `unknown_method` (`Me:Method()` calling an undeclared
method in a self-contained class with no `:INHERIT` or `:INCLUDE`),
`glued_logical_operator` (`.AND.`/`.OR.`/`.NOT.` written straight after a name
or whole number, or a dot written straight after a colon keyword),
`duplicate_procedure` (the same `:PROCEDURE` name defined twice in one file),
and `builder_directive_left_in_sql` (a malformed or conflicting duplicate SQL
data-source builder directive that stays in the SQL). `comment_runs_into_code`
is a new warning when a multi-line `/*` comment lacking `;` swallows the next
statement. `unknown_procedure` (warning, also added in v0.36.0) requires a
workspace index and runs in the editor only, not under single-file
`ssl_diagnose` / `--validate`. Existing checks also catch more invalid code at
error severity in v0.36.0: `declare_initializer` covers `:PUBLIC` inline
initializers (`:PUBLIC gCount := 1;`), `named_sql_param_unsupported` covers
`GetSSLDataset` (while exempting `?name?` inside single-quoted SQL literals),
`execfunction_missing_quotes` covers `RunDS` and `CreateUdObject`,
`nil_method_call` errors on literal `NIL:Member`, `builtin_excess_arguments`
errors on `IIf` with != 3 arguments, `invariant_date_columns_quoted` errors on
single quotes, `inline_code_naming` accepts non-empty double- or single-quoted
names while rejecting `""`, `''`, and `[...]`, and SSL data-source helper
`:PROCEDURE` blocks defined after the first `:PARAMETERS` follow plain SSL
`:DEFAULT` rules rather than inline `:=`. Other v0.36.0 validation fixes cover
UTF-8 BOMs and bare-CR line endings, `.NOT.` on signed numbers before
comparisons, non-integer/inline zero array indices, bracket-delimited
`Branch()` targets, and `:BEGININLINECODE` body isolation.

Between v0.36.0 and v0.39.0, three new error codes can make `valid` false.
`sql_values_misplaced` reports an array literal in an argument of a SQL
function that takes a string or a boolean, or as the field list `LSelect` does
not implement: `RunSQL(sSQL, {sId})` passes the values as the connection name,
and the message gives the form that works, `RunSQL(sSQL,, {...})`. An array held
in a variable is not reported. `bare_keyword_statement` reports `EXITFOR;`,
`EXITWHILE;`, `EXITCASE;`, `LOOP;` or `RETURN;` without the colon, in a
`:BEGININLINECODE` body too; `undeclared_variable` no longer reports the same
word. `datasource_sql_colon_placeholder` reports `:name` in the body of a SQL
data source whose header has a parameter of that name, also glued to a keyword
(`LIKE:sName`); the form is `@name`. Two existing codes have better messages:
`bare_logical_operator` gives one finding for `:AND.` and `:OR.`, and
`comment_text_after_terminator` says to remove the `*/` of `/* text; */`, not
the `;`. `unknown_script` is a new warning that needs a workspace and is off by
default, so `ssl_diagnose` does not report it.

From v0.40.0, one more error code can make `valid` false.
`datasource_sql_unclosed_comment` reports a comment closed with `;`, as in SSL,
above the SQL of a data source that has no builder directive and no
`:PARAMETERS`: the comment never ends, so the database reads the SQL as part of
it. Close it with `*/`. Such a file was checked as SSL before, so most were
invalid already, with errors that did not name the cause. From v0.40.1 the SQL
below the comment is checked in the same pass, so a `;` after it is reported
too (`datasource_sql_semicolon`). `script_size_review` no longer counts the
procedures of a script of unit tests (`<UnitName>Tests`). It knows one by the
file's name, so pass `file`: text passed as `code` still gets the count. Two new
warnings, `undeclared_assignment` and `variable_never_set`, are language server settings
that are off by default, so `ssl_diagnose` does not report them.

`ssl_format` formats whole files. On legacy SSL that is not a small
change — in measurements on real files, most changed under the formatter
and most had more than half their lines rewritten — so agents are told to
format files they create and to leave an existing file's layout alone
unless reformatting is the task. The tool also re-formats its own output
to check the formatter settled. It is expected to — idempotence is a
formatter contract, and held on every set of files measured against
v0.24.0 — so an input that comes back flagged as unstable indicates a
formatter bug, and the note tells the caller to report it rather than
loop chasing a fixed point.

From v0.35.0 the formatter's SQL layout keeps the closing quote of a string
continued with `+` on the last line of its text, so a name built as
`"... FROM log_" + sYear` is no longer split, and it keeps the author's
casing for a name after a `.` or `AS`. It also refuses input that is not
UTF-8, with exit code 1: `ssl_format` returns that error and no text. Earlier
versions replaced each such byte and reported success. Convert the file to
UTF-8 first.

From v0.36.0, embedded SQL detection outside SQL function calls
(`ssl.format.sql.detectSQLStrings`) is off by default so prose messages are not
rewritten as SQL: `ssl_format` lays out SQL strings passed directly to SQL
functions and SQL strings held in a single-use local variable passed only to a
SQL function, leaving other string literals as written (the CLI adds
`--detect-sql-strings` to opt in). Under `identifierCase: preserve`,
unqualified column, table, and alias names spelled like SQL function names (not
followed by `(`) or eighteen everyday SQL keywords (`Count`, `Year`, `Level`,
`Key`, `Date`, `First`, ...) now keep their author's casing. `:BEGININLINECODE`
bodies (and `:ENDREGION` / `:ENDINLINECODE` indentation), `:LABEL` spacing,
numeric exponents, and glued logical operators are preserved as written;
multi-line comment line breaks normalize to LF; and UTF-8 BOMs and bare-CR line
endings are handled cleanly. CLI `--indent-size` (1–8) and `--max-line-length`
(0–200) exit 2 outside their documented ranges.

From v0.38.0 the formatter leaves the `*/` of `/* text; */` where it is.
Earlier versions split it into `* /` on a line of its own and indented the next
statement. The `*/` still has to go: `ssl_diagnose` reports it.

Both tools follow the starlims-lsp CLI contract that v0.25.0 wrote down.
A file argument is passed after `--`, so a path that starts with a dash is
still read as a path. Exit 2 means the call itself was wrong (an unknown
flag, no input): the binary writes nothing to stdout, and the tools return
its stderr message as the error instead of parsing empty output. A binary
older than v0.25.0 reads a flag it does not know as a file path instead;
`ssl_diagnose` detects the resulting phantom entry and fails with an
explicit message rather than returning wrong results. Either way, the fix
is `bun run fetch-lsp`.

From v0.25.0 the formatter passes a SQL-mode data source through unchanged
only when the input is classified as a data source, by a `.ds`/`.ds.txt`
path or `--ds`, so `ssl_format` takes `isDataSource` for data-source content
passed as `code`, as `ssl_diagnose` does.

The `ssl_diagnose` and `ssl_format` tools require the `starlims-lsp` binary
in `bin/lsp/` (gitignored — binaries are not tracked in this repository).
`bun run fetch-lsp` downloads the release pinned in `lsp-version.json` for
the current platform; add `--all` for every platform, or pass a tag
(`bun run fetch-lsp v0.40.1`) to fetch that version and move the pin.
Maintainers with a sibling `starlims-lsp` checkout can build instead with
`bun run bundle-lsp` (requires Go), or `bun run bundle-lsp --copy` to copy
already-built binaries.

The binaries come from
[starlims-lsp](https://github.com/mahoskye/starlims-lsp), distributed under
the MIT license; third-party license texts for its statically linked Go
modules are attached to each release as `THIRD-PARTY-NOTICES.md`.

Run the server through the Bun CLI entrypoint:

```bash
bun bin/ssl-mcp-server.ts
```

Build `dist/` only if you need emitted output:

```bash
bun run build
```

## MCP Client Setup

Configure your MCP client to launch the server with Bun:

```json
{
  "mcpServers": {
    "ssl-reference": {
      "command": "bun",
      "args": ["ssl-mcp-server/bin/ssl-mcp-server.ts"],
      "cwd": "/absolute/path/to/ssl-style-guide"
    }
  }
}
```

Notes:

- `command` is `bun`, so the target machine needs Bun installed and on `PATH`.
- `args` points to the Bun CLI wrapper, so normal MCP use does not require a
  prebuilt `dist/`.
- `cwd` must be the local absolute path to this repository on that machine.
- The launch path is shell-independent because the MCP client executes `bun`
  directly.

Windows example:

```json
{
  "mcpServers": {
    "ssl-reference": {
      "command": "bun",
      "args": ["ssl-mcp-server/bin/ssl-mcp-server.ts"],
      "cwd": "C:/dev/ssl-style-guide"
    }
  }
}
```

## Source Data

Bundled runtime files:

- `data/ssl-element-reference.json` — full element inventory (460 elements:
  keywords, operators, literals, types, classes, special forms, functions,
  return objects) with signatures, parameters, methods, and related metadata
- `data/ssl-element-meta.json` — per-element exceptions, caveats, best
  practices, categories, and aliases overlaid onto the inventory at startup
- `data/ssl-style-guide.schema.yaml`
- `data/ssl_agent_instructions.md`
- `data/ssl_refactoring_guide.md`
- `data/ssl-ebnf-grammar.md`
- `data/machine/` — compact foundation and searchable category packs for agent
  context retrieval
- `data/rules.json` — every style rule record (id, level, severity, rule text,
  rationale, exceptions, good and bad examples, enforcement, categories),
  generated from `rules/` by `tools/generate-rules.mjs`

`ssl_server_script_style.md` and `sql-canonical-compact-reference.md` are not
bundled; agents read them from the repository.

The element inventory and metadata are vendored from the published
[starlims-ssl-reference](https://github.com/mahoskye/starlims-ssl-reference)
repo: `ssl-element-reference.json` is generated by
`tools/generate_element_reference.py` from a sibling checkout (`../ssl-docs`).
See *Re-vendoring reference data* in `CONTRIBUTING.md` for the full order. The
MCP server flattens the per-category buckets into a single name-keyed index at
startup.

Refresh the bundled data after any canonical file changes:

```bash
# from repo root
bun tools/generate-rules.mjs
bun tools/generate-machine-docs.mjs

# from ssl-mcp-server/
bun run bundle-data
bun run check:consistency
```

## Tools

| Tool | Description |
|------|-------------|
| `ssl_lookup` | Look up an SSL element by exact name or symbol |
| `ssl_search` | Search by partial name or keyword, with optional type filter |
| `ssl_signature` | Return documented syntax and related details for functions and classes |
| `ssl_validate_naming` | Check Hungarian notation compliance for a variable name |
| `ssl_style_rule` | Return one style rule by `id` (full record), or the style guide sections for a `topic` |
| `ssl_rules` | Search and list style rules by domain, category, applies_to, level, severity, enforcement or text |
| `ssl_category` | List functions by category, or list all categories |
| `ssl_context_pack` | Retrieve compact machine documentation by category, alias, task, or element name |
| `ssl_diagnose` | Validate SSL code for syntax errors, style violations, and common mistakes (strict agent profile) |
| `ssl_format` | Format SSL code using canonical style-guide rules |

## Resources

| URI | Content |
|-----|---------|
| `ssl://elements/{name}` | Full element record as JSON |
| `ssl://classes/{name}/members` | Class methods and properties |
| `ssl://categories` | All category names |
| `ssl://categories/{name}` | Functions in a category |
| `ssl://keywords` | All keyword elements |
| `ssl://operators` | All operator elements |
| `ssl://style-guide` | Full style guide YAML |
| `ssl://style-guide/{section}` | Specific style guide section |
| `ssl://grammar` | EBNF grammar markdown |
| `ssl://language-reference` | Agent instructions |
| `ssl://refactoring-guide` | Refactoring guide markdown |
| `ssl://machine/foundation` | Compact baseline SSL rules for agents |
| `ssl://machine/categories` | Searchable machine-doc category index |
| `ssl://machine/categories/{category}` | Compact category pack |
| `ssl://rules` | Index of style rules (summaries) |
| `ssl://rules/{id}` | One style rule record as JSON |

### Style rules

Each rule in `rules/` has a stable snake_case id. `ssl_style_rule` with `id`
returns the whole record:

```json
{ "id": "equals_vs_strict_equals" }
```

The lookup also accepts the other names a rule goes by, and says which one
matched (`matched_by`):

| Input | Example | `matched_by` |
|-------|---------|--------------|
| Rule id (case and `-`/`_` insensitive) | `prefer_exitcase` | `id` |
| Earlier id in the record's `aliases` | | `alias` |
| Schema lint slug | `loop_in_finally` | `schema_slug` |
| Schema path | `lints.compile_errors.rules.loop_in_finally.message` | `schema_path` |
| starlims-lsp diagnostic or formatter code | `lsp:diag.nested_iif`, `nested_iif`, `fmt.keyword_case` | `lsp_diagnostic` / `lsp_formatter` |

When several rules share a name (one LSP diagnostic can enforce more than one
rule), the response lists their summaries; call again with one id. The
`topic` form (`{ "topic": "naming" }`) is unchanged.

`ssl_rules` filters the same records and returns summaries:

```json
{ "domain": "server-scripts", "category": "error-handling", "severity": "error" }
{ "applies_to": "sql_data_source" }
{ "enforced_by": "reviewer", "query": "transaction" }
```

With no arguments it returns rule counts per domain, category, applies_to and
level.

## Prompts

| Prompt | Description |
|--------|-------------|
| `ssl_code_review` | Structured review prompt with relevant style rules |
| `ssl_refactoring` | Refactoring prompt with the guide and style rules |

## Data Coverage

Current bundled coverage (sourced from `data/ssl-element-reference.json`):

- 460 developer-facing elements
- 330 functions
- 29 classes
- 38 keywords
- 32 operators
- 3 literals
- 8 types
- 8 special forms
- 12 return objects
- 37 function categories
- 8 Hungarian notation prefixes
- 22 machine-doc categories
- 306 style rules in 6 domains

## Testing

```bash
bun run check
bun run check:consistency
bunx @modelcontextprotocol/inspector bun bin/ssl-mcp-server.ts
```
