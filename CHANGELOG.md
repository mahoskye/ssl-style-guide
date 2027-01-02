# Changelog

This repository releases two versioned artifacts together:

- the **schema** (`metadata.version` in `ssl-style-guide/ssl-style-guide.schema.yaml`);
- the **MCP server** (`ssl-mcp-server/package.json`, mirrored in `src/constants.ts`).

Agent definitions carry their own integer `version` in their frontmatter.
Releases from 2026-10 onward are tagged `schema-vX.Y.Z` and `mcp-vX.Y.Z`. The
release process is described in [CONTRIBUTING.md](CONTRIBUTING.md#releases).
Entries before this file existed are reconstructed from the release commits.

## [Unreleased]

### Changed
- `script_size_review` no longer counts the procedures of a script of unit
  tests (`<UnitName>Tests`), which has one for each case. The 400-line target
  and the 50 KB ceiling still apply to it. The schema names the exemption in
  `lints.style_rules.script_size_review.procedure_count_exempt`. The pinned
  starlims-lsp applies it by the file's name, so `ssl_diagnose` needs `file`:
  text passed as `code` still gets the procedure count.
- The MCP server pins starlims-lsp v0.40.1.
  - `ssl_diagnose` makes `valid` false for four new error codes:
    `sql_values_misplaced` (an array literal in an argument of a SQL function
    that takes a string or a boolean, or as the field list `LSelect` does not
    implement), `bare_keyword_statement` (`EXITFOR;`, `EXITWHILE;`,
    `EXITCASE;`, `LOOP;` or `RETURN;` without the colon, in
    `:BEGININLINECODE` bodies too), `datasource_sql_colon_placeholder`
    (`:name` for a header parameter in the body of a SQL data source, also
    glued to a keyword as in `LIKE:sName`) and
    `datasource_sql_unclosed_comment` (a comment closed with `;` above the SQL
    of a data source with no header line). The SQL below such a comment is
    checked in the same pass.
  - `bare_logical_operator` gives one finding for `:AND.` and `:OR.`, and
    `comment_text_after_terminator` says to remove the `*/` of
    `/* text; */`, not the `;`. Errors that only the `*/` caused are gone.
  - `ssl_format` leaves that `*/` where it is. It was split into `* /` on a
    line of its own.
- `sqlexecute_no_values_array` and `sql_positional_placeholders` are now also
  enforced by `lsp:diag.sql_values_misplaced`. Review still covers an array
  held in a variable, which the LSP does not report.
- `datasource_sql_at_name_placeholders` is now also enforced by
  `lsp:diag.datasource_sql_colon_placeholder`, and its text and examples name
  `:name` as a wrong form beside `?name?`. The schema comment on
  `body_parameters.syntax`, the agent guide and the `ssl-new-datasource` skill
  say the same.
- `datasource_sql_comment_syntax` is now also enforced by
  `lsp:diag.datasource_sql_unclosed_comment`. Review still covers the SSL
  comment form under a header and inside the SQL, which the LSP does not report.
- `declare_before_use` mentions `undeclared_assignment`, the opt-in LSP
  warning for a name that is assigned and declared nowhere.
- `keywords_colon_prefixed` now also names `EXITFOR`, `EXITWHILE`, `EXITCASE`,
  `LOOP` and `RETURN` without the colon, enforced by
  `lsp:diag.bare_keyword_statement`. The machine foundation's "SSL Does Not
  Have" list follows. Review still covers the block keywords.
- `unknown_procedure` mentions `unknown_script`, the opt-in editor warning for
  a target whose category or script is not in the workspace.

## Schema 1.12.0, MCP 1.19.0 — 2026-12-22

### Added
- Seven rule records for the new diagnostics introduced in starlims-lsp
  v0.36.0:
  - `glued_logical_operator` (error, also in `lints.compile_errors`): put a
    space before `.AND.`, `.OR.` and `.NOT.` after an identifier or whole
    number, and after a colon keyword before a dot (`nA.AND.nB`,
    `nA>0.AND.nB>0`, `:IF.NOT.b`, `:RETURN.T.`).
  - `comment_runs_into_code` (warning): end every `/*` comment with its own
    `;` so it does not run into and silently swallow the next statement.
  - `duplicate_procedure` (error, also in `lints.compile_errors`): do not
    define two `:PROCEDURE` blocks with the same name (case-insensitive) in
    one file or across `:INCLUDE`d scripts.
  - `unknown_method` (error, also in `lints.compile_errors`): `Me:Method()`
    must target a declared method (or built-in object method); enforced in
    both editor and `--validate` for self-contained classes.
  - `unknown_procedure` (warning): verify `DoProc`, `ExecFunction` and method
    call targets exist; enforced by the LSP in editor workspaces and checked
    by reviewers under single-file `ssl_diagnose`.
  - `datasource_repeated_parameters` (error, also in
    `module_structure.data_source_modules.lint_rules`): declare all SQL
    data-source parameters in a single `:PARAMETERS` statement.
  - `builder_directive_left_in_sql` (error, also in
    `module_structure.data_source_modules.lint_rules`): write `:DSN`,
    `:TABLENAME` and `:NULLASBLANK` once with `:=` and a single-word value
    ending in `;` (for example `true`/`false`, not `.T.`/`.F.`).

### Changed
- The MCP server pins starlims-lsp v0.36.0.
  - `ssl_diagnose` makes `valid` false for six new error codes
    (`missing_semicolon`, `datasource_repeated_parameters`, `unknown_method`,
    `glued_logical_operator`, `duplicate_procedure`,
    `builder_directive_left_in_sql`) and reports the new warning
    `comment_runs_into_code` (`unknown_procedure` is workspace-only and does
    not run under single-file `--validate`). Existing diagnostics also report
    additional invalid code at error severity: `declare_initializer` on
    `:PUBLIC` inline initializers, `named_sql_param_unsupported` on
    `GetSSLDataset` (while treating `?name?` inside single-quoted SQL literals
    as text), `execfunction_missing_quotes` on `RunDS` and `CreateUdObject`,
    `nil_method_call` on literal `NIL:Member`, `builtin_excess_arguments` on
    `IIf` with != 3 arguments, `invariant_date_columns_quoted` on single
    quotes, and `inline_code_naming` on empty quotes or bracket strings.
    Validation also handles UTF-8 BOMs, bare-CR line endings, `.NOT.` on
    signed numbers before comparisons, additional zero-index forms,
    bracket-delimited `Branch()` targets, SSL data-source helper `:PROCEDURE`
    scoping, and `:BEGININLINECODE` body isolation.
  - `ssl_diagnose` and `ssl_format` now accept empty `code: ""` input cleanly
    instead of rejecting it as a missing parameter.
  - `ssl_format` defaults `ssl.format.sql.detectSQLStrings` to `false`: it
    formats SQL strings passed directly to SQL functions and SQL strings held
    in a single-use local variable passed only to a SQL function, leaving
    standalone prose/string literals as written (the CLI adds
    `--detect-sql-strings` to opt in). Under `identifierCase: preserve`,
    unqualified column, table and alias names spelled like SQL function names
    (not followed by `(`) or everyday SQL keywords (`Count`, `Year`, `Level`,
    `Key`, `Date`, `First`, ...) keep their author's casing.
    `:BEGININLINECODE` bodies (and `:ENDREGION`/`:ENDINLINECODE` indentation),
    `:LABEL` spacing, numeric exponents and glued logical operators are
    preserved as written; multi-line comment line breaks normalize to LF; and
    UTF-8 BOMs and bare-CR line endings are handled cleanly.
- `statement_semicolon` is now also enforced by `lsp:diag.missing_semicolon`
  for unterminated final statements and SQL data-source header statements.
- `indent_block_bodies` and `dedent_closing_keywords` exclude `:REGION` and
  `:BEGININLINECODE` (and their closers) because both capture raw text
  verbatim and the formatter preserves their bytes as written.
- Updated `declare_initializer` (now covers `:PUBLIC` inline initializers),
  `no_default_statements_in_datasource` and `datasource_default_required`
  (SSL data-source helper `:PROCEDURE` scoping), `redeclare_is_noop`
  (repeated `:PARAMETERS` binding), `named_sql_param_unsupported`
  (`GetSSLDataset` and quoted literal exemption), `sql_identifier_case`,
  `sql_multiline_strings`, `operator_spacing`, `branch_target_label`,
  `branch_literal_target`, `parenthesize_negated_comparison`,
  `arrays_one_based`, `no_flag_builder_directives`, `datasource_sql_semicolon`,
  `visibility_annotation_form`, the EBNF (including `ArrayAccess` over
  `IndexableExpression` and leading-dot `.5`), Tree-sitter (unary `+`, `+`
  exponents, `.5`, single-quoted `:BEGININLINECODE`, multi-pair `:DEFAULT`,
  inline literal subscripting, `GetSSLDataset` SQL injection), and TextMate
  (single-quoted `:BEGININLINECODE`, leading-dot `.5`, and quote lookbehind on
  bracket strings) grammars, the SQL canonical compact reference, the agent
  guides, skills, `ssl-developer` (v30), and `ssl-handoff` (v15) to align with
  starlims-lsp v0.36.0.

## Schema 1.11.0, MCP 1.18.0 — 2026-12-16

### Added
- `ssl-plan` skill: `ssl-planner`'s survey, spec contents, verification log and
  self-challenge for an agent with no tools that receives its context in the
  prompt, as SSL Studio's planning mode does. Kept under 3 KB for local models
  with small contexts; `check-agent-wiring` enforces the budget and the sections.
- `agent-guides/ssl_design_philosophy.md`: the rationale layer above the
  rules, with a worked before-and-after example. Clarity and simplicity come
  before product style (program decision 0002).
- A `simplicity` rule category and machine pack, with eight reviewer-enforced
  records: `no_guard_for_impossible_state`, `catch_only_to_act`,
  `return_what_callers_use`, `no_shallow_single_use_procedure`,
  `document_real_outcomes_only` and `no_speculative_options`; and
  `trust_query_result_shape` and `trust_built_context_shape`, which stop
  re-checking the rows a procedure's own query selects and the shape of a
  context object an earlier step built.
- A shared `simplicity` partial in the developer, planner, reviewer and
  handoff agents. The reviewer reports excess as findings and refutes them
  by looking for the caller that would need the code.
- `doproc_args_not_array_literal` (error): with a same-file procedure name as
  a string literal, `DoProc` takes its arguments only as an array literal. It
  is enforced by the LSP diagnostic of the same name and is a new entry in
  the schema's `lints.compile_errors`.
- `iif_guard_ineffective` (warning): the condition of an `IIf` does not guard
  a read in its value arguments, because both are evaluated. It is enforced
  by the LSP diagnostic of the same name. `check_alen_before_index` stays
  with the reviewer and points to it.

### Changed
- Script size is a limit, not only a review trigger (program decision 0006):
  new `script_size_ceiling` keeps every script, class and data source under
  50 KB; `script_size_review` aims for about 400 code lines and no longer
  waits for reuse before splitting a responsibility out; new
  `shared_helpers_in_small_scripts` and `banner_history_three_entries`. The
  philosophy page and the agents' simplicity section carry the rule, and the
  reviewer reports oversized scripts. STARLIMS compiles a script whole, so
  size costs time on first use, after every production check-in, and on
  every development save.
- `validate_results_before_access` now asks for a success-flag check
  always and a shape check only for producers outside the caller's control.
- `state_object_for_multistep` applies only when shared state outgrows a few
  parameters.
- Doc blocks, specs, designs and tests describe a failure or empty result
  only when the code produces one, instead of for every procedure.
- `ssl-developer` writes a design file for new scripts and procedures only;
  changes inside existing procedures verify signatures and translate
  directly.
- The MCP server pins starlims-lsp v0.29.0. `ssl_diagnose` reports the new
  `script_size_ceiling` warning: a file over 50 KB (51,200 bytes, line
  endings included) is past the limit the style guide sets. Every file type
  is measured, data sources included, and it reports once on line 1.
  `script_size_review` (info) now says to check the script's
  responsibilities and move each one that stands alone into its own script;
  its thresholds are unchanged. The CLI flags and the formatter output are
  unchanged. The LSP also gains two custom requests for editor clients
  (`ssl/syntaxTree`, `ssl/callGraph`), which the MCP server does not use.
- `script_size_ceiling` is now enforced by the LSP diagnostic of the same
  name instead of the reviewer: the record cites
  `lsp:diag.script_size_ceiling`, and the schema gains
  `lints.style_rules.script_size_ceiling` with `max_script_bytes: 51200`,
  which the LSP catalog entry refers to.
- The MCP server pins starlims-lsp v0.35.0 (#147, #148). The CLI flags and
  JSON fields are unchanged.
  - `ssl_diagnose` makes `valid` false for more code that does not compile:
    the new error `doproc_args_not_array_literal` (`DoProc("Name", aArgs)`),
    more statement shapes under `unexpected_token`, and a quoted `:INHERIT`
    parent under `inherit_qualified_name`. `iif_guard_ineffective` is a new
    warning. False positives are gone from `comment_swallows_code` (lines
    commented out with `/*/`), `unused_variable` (a read inside a code
    block), `nil_method_call` (a guard in parentheses) and the checks that
    took a method named like a built-in for the built-in, and
    `visibility_annotation_usage` leaves the `/*@private;` of a raise-only
    helper alone.
  - `ssl_format` output changes for SQL inside strings: a string continued
    with `+` keeps its closing quote on the last line of the text, tokens
    such as `#Work` and `[Order-Date]` are not split or joined, names after a
    `.` or `AS` keep the author's casing, and queries on a temporary table
    are formatted.
  - `ssl_format` returns an error for a file that is not UTF-8, where it used
    to replace the characters it could not read. It now treats every non-zero
    exit of the formatter as a failure, and no longer returns partial output
    as a result.
- `inherit_qualified_name` states that a quoted parent does not compile
  either, in the rule, its schema message and the schema's class notes.
- `prefer_unannotated_procedures`, `private_raise_only_helpers` and
  `sql_identifier_case` describe what the pinned LSP reports and formats.
  `check_alen_before_index` is now marked as verified on STARLIMS 12.

## MCP 1.17.2 — 2026-10-15

### Changed
- The MCP server pins starlims-lsp v0.28.2. `ssl_format` no longer adds a
  `;` after a stray closing `}`, `)` or `]`, such as the end of a C-style
  block saved as a server script, so formatting such a file no longer adds
  an error. The CLI contract and the diagnostics are unchanged.

## Schema 1.10.1, MCP 1.17.1 — 2026-10-15

### Added
- TextMate grammar: inside double- and single-quoted strings, SQL
  placeholders (`?nId?`) are scoped `keyword.other.database-parameter.ssl`
  and ODBC escapes (`{fn NOW()}`) `support.function.odbc-escape.ssl`. The VS
  Code extension's own grammar highlighted both; this brings them upstream
  so the extension can sync from this grammar
  (mahoskye/vs-code-ssl-formatter#113).

### Changed
- The MCP server pins starlims-lsp v0.28.1. `ssl_format` no longer adds a
  `;` to each line of code that does not parse, such as raw SQL written
  outside a string, so formatting such a file no longer turns one parse
  error into one per line. Those lines are left as written. The CLI
  contract and the diagnostics are unchanged.

## MCP 1.17.0 — 2026-10-15

### Changed
- MCP 1.17.0: pins starlims-lsp v0.28.0. The CLI contract is unchanged and
  no new code is an error, so `valid` does not change; `ssl_diagnose` output
  grows by four style codes. `parenthesize_mixed_logical` is a warning;
  `increment_as_statement` (warning when the statement increments or reads
  the variable again), `one_assignment_per_statement` and
  `prefer_explicit_trim_concat` are info, so with `--info` the loop idioms
  `:WHILE ++i <= n;` and `:WHILE (i += 1) <= n;` draw an info finding. The
  `ssl_diagnose` tool description names the four codes.
- `increment_as_statement`, `parenthesize_mixed_logical`,
  `one_assignment_per_statement` and `prefer_explicit_trim_concat` are
  enforced by the starlims-lsp diagnostics of the same names instead of by
  review. Their Bad examples now produce those codes.
  `increment_as_statement` states that the LSP reports the warning tier;
  `one_assignment_per_statement` keeps a whole-condition assignment as
  `assignment_in_condition`'s; `prefer_explicit_trim_concat` notes that the
  LSP reports only `-` between two known strings, counting `s`-prefixed
  names only with `--hungarian-types`.
- The EBNF guide's array-processing example loops with `:FOR` instead of
  `:WHILE (i += 1) <= nCount;`, which the style guide's own
  `one_assignment_per_statement` reports. The agent guide's
  compound-assignment note cites only `one_assignment_per_statement` for
  `(nIndex += 1) <= nCount`.

## Schema 1.10.0, MCP 1.16.0 — 2026-10-15

### Added
- Rule record `increment_as_statement` (style_only, info, enforced by
  review): use `++` and `--` as a statement of their own, not inside a
  larger expression. Postfix produces the old value and prefix the new, and
  operands are evaluated left to right, so with `i = 1`, `i++ + i++` returns
  `3` and leaves `i` at `3`. Using the same variable's `++`/`--` twice in one
  expression, or incrementing a variable the expression also reads, is the
  case tools should report as a warning. LSP enforcement is requested.
- Rule record `parenthesize_mixed_logical` (style_only, warning, enforced by
  review): parenthesize an expression that mixes `.AND.` and `.OR.`;
  `.AND.` binds tighter, and in `.T. .OR. X .AND. Y` neither `X` nor `Y` is
  evaluated. LSP enforcement is requested.
- Rule record `prefer_explicit_trim_concat` (style_only, info, enforced by
  review): write `Trim(sFirst) + sSecond` instead of string `sFirst - sSecond`.
  The record notes that `Trim()` also removes trailing tabs and line breaks
  while `-` removes only spaces. LSP enforcement is requested.
- The agent guide's operators summary states the three new rules next to
  the `.AND.`/`.OR.`, `++`/`--` and string `-` facts.
- Rule record `bracket_contents_align`: inside an unclosed `(`, `{` or `[`
  whose first item shares the bracket's line, continuation lines align with
  that first item; a bracket that ends its line hangs one level in, with its
  closing delimiter back at the opening line's indentation; an item that
  would not fit at the aligned column makes the bracket hang (#124).
- Schema: `formatting.bracket_continuation`, `formatting.blank_lines.between_sections`
  (1) and `formatting.blank_lines.max_consecutive` (2) (#124, #125).
- Rule records `procedure_length_review` and `script_size_review` (advisory,
  info, enforced by the starlims-lsp diagnostics of the same names): a procedure or class method over 80 code
  lines, or a server script over 400 code lines or 12 local procedures, is a
  prompt to check its responsibilities, not a limit. `script_size_review`
  also gives the shape to aim for: up to about 200 code lines with at most
  one local procedure. The thresholds are confirmed on STARLIMS 12 (the
  procedure trigger is its base layer's 95th percentile, about 83 code
  lines; the ideal script is the base layer's typical shape). The
  server-script style guide and the refactoring guide's Extract Procedure
  section state them.
- Schema: `sql.formatting.statement_patterns.merge.delete_where`.
- Schema: `lints.style_rules.procedure_length_review` (80) and
  `lints.style_rules.script_size_review` (`max_code_lines: 400`,
  `max_local_procedures: 12`, `ideal_code_lines: 200`,
  `ideal_local_procedures: 1`).
- Rule record `parenthesize_negated_comparison` (authoritative, warning,
  enforced by `lsp:diag.parenthesize_negated_comparison`): write a negated comparison as `.NOT. (a = b)`;
  `.NOT.` binds before the comparison operators, so `.NOT. s = "AB"` raises
  on a string and computes `(.NOT. b) = x` on a logical. `!=` and `#` compare
  exactly, so they do not replace `.NOT. (s = x)`.
- Rule record `array_index_whole_number` (authoritative, error, enforced by
  `lsp:diag.array_index_whole_number`): a fractional array index raises at run time, and division
  gives a whole number only when it divides evenly, so wrap a computed index
  in `Integer()`.

### Changed
- `one_assignment_per_statement` (still info) says that an assignment used
  inside a larger expression, other than a chain that gives every target the
  same value, is the reported case. An assignment in a condition stays
  starlims-lsp's `assignment_in_condition` warning. LSP enforcement of the
  wider case is requested.
- Element metadata re-vendored from the reference after its operator-specifics update (starlims-ssl-reference#186, #187).
- `limit_block_depth`: its rationale records that 4 is the 95th percentile
  nesting depth of STARLIMS 12's base layer.
- Severities decided by the style guide (the LSP follows): `limit_public_vars` and `max_params_warning` are info, `global_assignment` is warning.
- `code_block_structure` is an error: a code block with no bound variable
  does not compile.
- `no_semicolon_in_comment_text` covers every comment, banners and doc
  blocks included, with a banner example; its rationale says what the
  stranded text does (usually a syntax error, occasionally valid code such as
  a member access that runs silently).
- MCP: pins starlims-lsp v0.27.0 (through v0.25.0 and v0.26.0). v0.26.0
  keeps the CLI contract, but
  `ssl_format` output changes for most files: brackets and wrapped declaration
  lists align their contents, a blank line separates logical sections, runs
  of three or more blank lines collapse to two, unary operators attach to
  their operands, and MERGE `UPDATE SET` lays out like a plain `UPDATE`.
- `blank_line_between_sections` names its boundaries (after the declarations,
  before a control block that follows code and after its closer, before a
  section comment, before a procedure's final `:RETURN`, none at the start or
  end of a body) and is enforced by the formatter
  (`lsp:fmt.blank_lines_between_sections`) (#125).
- `no_excess_blank_lines` caps a run of blank lines at two instead of one,
  enforced by `lsp:fmt.max_consecutive_blank_lines` (#125).
- `wrapped_list_alignment` is enforced by the formatter (`lsp:fmt.indent_style`),
  which now aligns the hanging lines of a `:DECLARE`, `:PARAMETERS` or
  `:PUBLIC` list under the first item; its examples are validated SSL (#120).
- `continuation_indent_shows_structure` says a continuation outside brackets
  takes one level and points to `bracket_contents_align` for brackets; it is
  formatter-enforced. The schema's `formatting.continuation_indent` now
  describes continuations outside brackets only (#124).
- `sql_merge_layout`, the SQL reference (§2.12, §7.4) and the schema's
  `sql.formatting.statement_patterns.merge.update_set`: MERGE `UPDATE SET` ends
  its line at `SET`, and each assignment takes its own line one level in, as
  in a plain `UPDATE`. The record is formatter-enforced
  (`lsp:fmt.sql_in_strings`) (#123). From v0.27.0 that includes
  `DELETE WHERE`, which stays on one line under its `WHEN` with each
  `AND`/`OR` one level past the `DELETE`; the rule text, the schema and the
  SQL reference's §2.12 formatting rules say so, and the record's examples
  include one (#129).
- Rule and skill examples follow the v0.26.0 formatter layout: Good examples
  gain the section blank lines, and the `ssl-unit-test` skill example aligns
  a wrapped call argument under the bracket's first item.
- The `ssl-handoff` agent (version 9) no longer lists section blank lines as
  something the formatter leaves to it.
- MCP 1.16.0: from starlims-lsp v0.25.0, `ssl_diagnose` reports the new
  error-severity codes (`exitcase_last_in_branch`, `include_quoted_target`,
  `datasource_default_required`, `inline_default_outside_datasource`,
  `inherit_qualified_name`, `inherit_position`, `endclass_invalid`,
  `builder_directive_outside_datasource`, `empty_parameters`,
  `datasource_sql_question_placeholder`, `stray_block_keyword`), so code that
  carries one now comes back `valid: false`. `code_block_structure`,
  `unknown_token`, `scientific_notation` and `named_sql_param_unsupported` are
  now errors, and `global_assignment` is a warning.
- MCP: `ssl_diagnose` and `ssl_format` follow the starlims-lsp CLI contract. A
  usage error (exit 2, nothing on stdout) is returned as an error carrying the
  binary's stderr message, rather than parsed as output, and a file argument
  is passed after `--`. The phantom-entry guard stays for binaries older than
  v0.25.0.
- MCP: `ssl_format` takes `isDataSource` for data-source content passed as
  `code`. From v0.25.0 the formatter leaves a SQL-mode data source unchanged
  only when the input is classified as a data source, and the stability check
  now carries a `.ds` path's classification to its second pass, so a SQL-mode
  data source file no longer reports as unstable.
- Rule records now cite the starlims-lsp diagnostic that enforces them:
  `exitcase_last_in_branch`, `datasource_default_required`,
  `inherit_qualified_name`, `datasource_empty_parameters` (`empty_parameters`),
  `datasource_sql_at_name_placeholders` (`datasource_sql_question_placeholder`),
  `visibility_annotation_exact_form` (`visibility_annotation`) and
  `field_access_via_me` (adds `unqualified_field_read`) were reviewer-enforced
  or partly enforced; `class_ends_at_eof` (`endclass_invalid`) and
  `builder_directives_datasource_only` (`builder_directive_outside_datasource`)
  replace `unknown_keyword`, which also clears their severity disagreement.
  `no_default_on_declare_line` gets a Bad example the re-scoped
  `default_on_declare_line` reports.
- The skill-example check passes `--` before each file and reports a usage
  error from the binary instead of an unparseable result.
- The rules check (`generate-rules`, and `check:consistency` through it)
  reads the sibling `../starlims-lsp` catalog at the LSP tag pinned in
  `ssl-mcp-server/lsp-version.json` instead of whatever that checkout has
  checked out, so local runs check the same catalog as CI. When the tag isn't
  in the checkout, the catalog check is skipped with a warning naming the
  checkout's version and the pin (a failure with `--strict-severity`).
  `--lsp-catalog <dir>` still reads the directory as it is (#126).
- TextMate grammar: label names, joined (`:LABELName;`) and spaced
  (`:LABEL Name;`, `:LABEL Name Alias;`), are scoped `entity.name.label.ssl`;
  the exact access modifiers `/*@private;` and `/*@protected;` are scoped
  `storage.modifier.access.ssl` inside the comment; a code block with no bound
  variable (`{|| ...}`) is `invalid.illegal.ssl`. The built-in function and
  class lists already match the element inventory (330 functions, 29
  classes); `check:consistency` now also checks the class list against the
  element inventory (#127).
- MCP 1.16.0: from starlims-lsp v0.27.0, validation can fail on four more
  codes. `branch_literal_target` (a `Branch()` target that is not a string
  literal), `non_logical_condition` (a literal non-logical condition or
  `.AND.`/`.OR.` left operand) and `array_index_whole_number` (a fractional
  or `/`-computed array index) are new errors, and
  `comment_text_after_terminator` is now an error. The new
  `parenthesize_negated_comparison` warning is an error on a literal operand,
  and `--info` adds `procedure_length_review` and `script_size_review` (#129).
- Rule records cite the v0.27.0 diagnostics that enforce them:
  `branch_literal_target`, `parenthesize_negated_comparison`,
  `array_index_whole_number`, `procedure_length_review`,
  `script_size_review`, and `no_truthy_falsy_coercion`
  (`non_logical_condition`, for literals; a reviewer still checks variables).
  Their Bad examples are validated SSL where the diagnostic reports them; the
  size records keep text examples (#129).
- `no_default_on_declare_line`: `:DECLARE nCount :DEFAULT 0;` is back as a Bad
  example, since v0.27.0 reports it again (#129).
- `no_semicolon_in_comment_text` agrees with v0.27.0's
  `comment_text_after_terminator` severity (error), so CI now runs the rules
  check with `--strict-severity` (#129).

### Removed
- Rule record `banner_has_no_semicolon` (now `status: removed`): a banner
  follows the general comment rule, `no_semicolon_in_comment_text`. Its
  schema entry under `documentation.file_banner.rules` is dropped, since
  `comments.rules` states the rule for every comment.

### Fixed
- TextMate grammar: a code block's parameter list ends at its second `|`.
  Before, the parameter scope never closed, and everything after the first
  code block in a file was scoped as code-block parameters (#127).

## Schema 1.9.0, MCP 1.15.2 — 2026-10-13

### Added
- Rule records `constructor_after_methods` (Constructor last is a style
  convention) and `branch_literal_target` (pass `Branch()` a literal target)
  (#88).

### Changed
- `branch_literal_target` is now authoritative at error severity: a computed `Branch()` target never jumps and falls through silently (verified on STARLIMS 12). Element data re-vendored from the reference.
- `class_member_order` now covers `:INHERIT`, `:DECLARE`, then methods only,
  at level `advisory`. A class that declares `Constructor` before its other
  methods compiles and runs, so the agent guide, `ssl-new-class` skill,
  schema (`classes.signature.notes`, `module_structure.class_modules`), EBNF
  and tree-sitter grammar no longer call Constructor-last a requirement; the
  tree-sitter grammar accepts methods after `Constructor` (#88).
- `.AND.`/`.OR.`: when the left operand does not decide the result, the
  right operand is returned unchanged; `:IF` conditions, like `:WHILE` and
  `:CASE`, must be logical (`no_truthy_falsy_coercion`, agent guide, schema
  `expressions.logical_evaluation`) (#88).
- Labels: matching is case-sensitive, a literal `Branch()` target that matches
  no label fails to compile, an `:ERROR` handler can branch back to a body
  label, and branching from the body into the handler raises (agent guide,
  `branch_target_label`, schema `lints.label_behavior`, EBNF note 20) (#88).
- Inline code and regions: a `:BEGININLINECODE` block is stored when execution
  reaches it; `GetInlineCode` before its block is reached; the
  block body does not run in place; region markers inside comments define
  nothing; `GetRegion` sees regions from an `:INCLUDE`d script (agent guide,
  schema) (#88).
- `CreateUdObject`: missing constructor arguments arrive as NIL and extra
  ones are ignored (agent guide, `ssl-new-class`) (#88).
- `DoProc` in class methods: only a bare procedure name is rejected; the
  schema's `class_method_restriction` and the MCP code-review prompt no longer
  read as if every `DoProc` call were rejected. The element metadata is
  refreshed from the reference (#88).

## MCP 1.15.1 — 2026-10-13

### Fixed
- MCP: templated resources (`ssl://elements/{name}`, `ssl://classes/{name}/members`, `ssl://categories/{name}`, `ssl://machine/categories/{category}`, `ssl://style-guide/{section}`) are registered as resource templates, so reading a concrete URI such as `ssl://machine/categories/loops` works. They were registered as fixed URIs with literal braces.

## Schema 1.8.0, MCP 1.15.0 — 2026-10-13

### Added
- Task-brief and run-record interfaces (`agent-guides/agent-interfaces.md`),
  wired into the planner, developer and reviewer. The README gains a *Role
  and Interfaces* section, and a *Rule proposal* issue template is added.
  `check-agent-contract.mjs` is renamed `check-agent-wiring.mjs` (#97).
- `style-calibration/`: six purpose-built review tasks with specifications,
  unapproved initial drafts and SSL tests, plus local revision and check
  tools (#99).
- A design proposal for a single rules source,
  `docs/design/rules-source.md`, adopted and implemented in #111–#117 (#105).
- This changelog, and `schema-v*` / `mcp-v*` release tags (#100).
- Rules source pilot (#101): the data-source rules are now 17 records in
  `rules/data-sources/`. `tools/generate-rules.mjs` generates the schema's
  `module_structure.data_source_modules`, the rule lists in the
  `ssl-new-datasource` skill and the agent guide's §4A, and `rules/INDEX.md`;
  the data-sources pack lists and the foundation's data-source bullets come
  from the same records. The parsed schema is unchanged.
- Rules source, SQL domain (#101): 33 records in `rules/sql/` generate the
  schema's `sql.formatting` and `sql.parameters`, the `ssl-format` skill's SQL
  rule lists, the agent guide's SQL quick-reference rules, the `database` and
  `sql` pack lists, and the foundation's SQL bullets. The parsed schema is
  unchanged.
- Rules source, server scripts (#101): 66 records in `rules/server-scripts/`
  cover file shape, banners and doc blocks, `:PARAMETERS`/`:DEFAULT` order,
  calling convention, error handling, boundary contracts, transactions,
  logging and access modifiers. They generate the schema's
  `procedures.visibility_annotations`, `error_handling.guidance` and
  `documentation.file_banner`, the transactions, procedures, error-handling,
  logging and module-structure pack lists, the foundation's server-script
  bullets, and rule regions in the `ssl-new-procedure` skill and the
  server-script baseline. The parsed schema is unchanged.
- Rules source, language (#101): 62 records in `rules/language/` cover
  keywords, semicolons and comments, statement structure, operators and
  equality, types and `NIL`, arrays, formatting and variable behavior, plus
  `sqlexecute_no_values_array` in `rules/sql/`. They generate the schema's
  `comments.rules` and most `lints` subtrees, the control-flow, loops,
  strings, arrays, dates, formatting, types and operators pack lists, the
  foundation's language bullets and its whole "SSL Does Not Have" list, and
  rule regions in the review, refactor and new-procedure skills and the
  agent guide's style quick start. The parsed schema is unchanged.
- Rules source, classes (#101): 19 records in `rules/classes/` cover member
  order, `Me:`/`Base:` access, instantiation, `:INHERIT`, constructors and
  class-file shape. They generate the classes and objects pack lists, the
  foundation's class bullets, the class entries of `lints.class_rules`,
  `lints.compile_errors` and `lints.coding_standards`, and the
  `ssl-new-class` rule lists.
- Rules source, naming (#101): 12 records in `rules/naming/` cover Hungarian
  prefixes, length limits, casing and loop counters. They generate the
  schema's `lints.hungarian_notation` (and so the foundation's prefix table),
  the naming pack lists and the review skill's naming checks. Every foundation
  rule bullet is now generated; the `files`, `email` and `security` packs are
  the only hand-written pack lists left.
- Rules bundle (#101): `tools/generate-rules.mjs` also writes
  `rules/rules.json`, every rule record as data (id, level, severity,
  applies_to, rule text, rationale, exceptions, examples, enforcement,
  categories, related elements, schema paths). `--check` covers it, and
  `bundle-data` copies it to `ssl-mcp-server/data/rules.json`.
- MCP: `ssl_style_rule` takes an `id` and returns the full rule record. It
  also resolves a schema lint slug or path (`loop_in_finally`,
  `lints.compile_errors.rules.loop_in_finally.message`) and a starlims-lsp
  code (`lsp:diag.nested_iif`), and reports how it matched. The `topic` form
  is unchanged.
- MCP: new `ssl_rules` tool searches and lists rules by domain, category,
  applies_to, level, severity, enforcement or text, and new resources
  `ssl://rules` and `ssl://rules/{id}` serve the rule index and single
  records.
- `generate-rules.mjs --strict-severity` fails when a record's severity
  differs from the default severity of the LSP diagnostic that enforces it
  (D11). It is off by default, and CI does not pass it yet.
- Rules source, skills (#101 phase 3): the rule statements in every skill
  are now generated regions: the `ssl-review` check lists and additional
  checks, the `ssl-refactor` workflow steps, `ssl-new-procedure` step 6, the
  `ssl-format` SSL scope, the data-source notes of the review, refactor,
  refactor-plan and format skills, and the `ssl-unit-test` rule items.
  21 new records hold the statements that had none, among them the SSL
  indentation, spacing, line-length and blank-line rules, parameter defaults
  by type, `udobject_array_in_clause`, `no_hardcoded_credentials` and
  `validate_dynamic_call_targets`. No pack list changes.
- Rules source, guides (#101 phase 4): the rule lists, checklists and
  rule-like gotchas of the agent guide (quick start, §2, SQL guidance, §5,
  §7, §8), the refactoring guide (layout and data-source rules, Part 3
  formatting, Part 4 naming, Part 7 notes, the Part 8 checklists, the
  quick-reference class rules), the server-script baseline (every rule list)
  and the `_shared` quality bar are generated from records. Mixed items keep
  their facts hand-written beside inline rules. 45 new records, among them
  `bare_logical_operator`, `dot_property_access`, `global_assignment`,
  `exitcase_after_return`, `format_arg_not_array`, `runsql_non_dml`,
  `unicode_literal_prefix` and `unjustified_collate` (all starlims-lsp
  slugs), and the server-script baseline's banner, declaration-group,
  control-flow, SQL and transaction rules. `no_flag_builder_directives` now
  names the directives and says not to flag them. Region `format=checklist`
  is new. `ssl-developer` is v24 (quality bar).

### Changed
- Element data is re-vendored from the published reference: 118 of 460
  elements changed. The drift check now compares content, not only names
  and totals, and reports drift as a warning (`--strict` makes it an
  error) (#94).
- Language corrections across the guides, schema, EBNF and skills. `:ERROR`
  is a trailing handler that protects the statements before it. Class,
  object, data-source, SQL-call, type, member, scope and naming claims are
  corrected, along with assignment targets and access modifiers. Claims are
  re-checked against the published reference (#96, #103, #104).
- Agent tuning: a severity rubric in `ssl-review`, one fallback when the MCP
  server is not attached, a cleanup worked example in the server-script
  guide, and several guide contradictions resolved. Agent versions:
  developer 23, reviewer 15, planner 12, handoff 8, docwriter 4 (#107).
- Tree-sitter: comments parse (the comment token never matched before), the
  joined label form `:LABELName;` gets its own field, and label names and
  the `/*@private;` and `/*@protected;` forms are highlighted. The EBNF
  models `:ERROR` as a trailing handler and assignment as an expression
  (#102).
- README, CONTRIBUTING and the agent, Tree-sitter and MCP READMEs describe
  the repository after the drift audit: its role, the nine skills and six
  agents, sibling checkouts, rule proposals and the full check list (#92).
- `ssl-refactor-plan` writes specs under `docs/specs/`, matching the agents.
- The `ssl-new-datasource` SQL template packs its column list, following the
  compact SQL rules that `ssl-format` applies to data-source bodies.
- `ssl-format` marks its `MERGE` rules as rules for formatting existing code.
  Agents do not write `MERGE`.
- The README no longer hard-codes the schema version.
- The schema's `last_updated` now matches the 1.7.2 release date.
- SQL `CASE` layout follows the formatter: `WHEN`/`ELSE` 4 spaces under
  `CASE`, `END` aligned with `CASE`. The schema, the agent guide and
  `ssl-format` said 2 (#106).

### Removed
- The `agent-quality-lab/` ignore entry. The lab now lives in its own
  private repository.
## MCP 1.14.0 — 2026-09-21
- Agent roster rework. The MCP server's validation runs with strict
  diagnostics, which needs starlims-lsp v0.24.0 or later.

## Schema 1.7.2, MCP 1.12.1 — 2026-09-20
- An explicit `+` exponent sign (`9.0E+1`) is valid (#73).
- Pins starlims-lsp v0.22.0, then v0.23.0.

## MCP 1.12.0 — 2026-08-29
- Validation passes `--hungarian` and `--hungarian-types`. Pins starlims-lsp
  v0.19.0 to v0.21.0.

## Schema 1.7.1, MCP 1.11.1 — 2026-08-28
- Adopts the server-script style baseline (#56).

## Schema 1.7.0, MCP 1.11.0 — 2026-08-28
- SQL identifier casing depends on the dialect, and is preserved by default.
- Validation always passes `--info`. Pins starlims-lsp v0.18.0.

## MCP 1.10.0 — 2026-08-28
- Pins starlims-lsp v0.17.0.

## Schema 1.6.0, MCP 1.9.0 — 2026-08-08
- Documents data-source comments, `@name` placeholders and defaults, the
  scope of `DoProc` in classes, and the 0-based indexing exception for .NET.
- Pins starlims-lsp v0.16.0.

## Schema 1.5.0, MCP 1.8.0 — 2026-08-07
- Adds the `KEEP (DENSE_RANK ...)` layout section to the SQL reference.

Earlier versions (schema 1.3.0 to 1.4.x, MCP 1.4.0 to 1.7.0, March–July 2026)
predate release commits. See the git history.
