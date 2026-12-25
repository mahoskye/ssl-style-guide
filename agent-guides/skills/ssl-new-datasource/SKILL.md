---
name: ssl-new-datasource
description: Scaffold a new SSL or SQL data source file with correct parameter syntax, inline defaults, and builder directives. Use when asked to create or scaffold an SSL or SQL data source file.
argument-hint: "<data-source-name> [variant: ssl|sql] [parameters...]"
allowed-tools: Read, Write, Edit, Grep, Glob, mcp__ssl-reference__ssl_lookup, mcp__ssl-reference__ssl_context_pack, mcp__ssl-reference__ssl_diagnose
---

Generate a new data source skeleton using `$ARGUMENTS` (first token is the data
source name, an optional variant token selects `ssl` or `sql`, remaining tokens
are parameter names).

Data source files are **not** ordinary server scripts. They are preprocessed
server-side before SSL compilation and use syntax that does not exist in the
standard SSL language (source: `ssl-style-guide.schema.yaml`
`module_structure.data_source_modules`; `agent-guides/ssl_agent_instructions.md`
§4A). Read those sections — or call `ssl_context_pack` with `data-sources` — if
you are unsure about any rule below.

## Instructions

1. **Parse arguments:**
   - `<data-source-name>` = `$0` — the data source name (PascalCase; convert if not)
   - `[variant]` = `ssl` or `sql` — if absent, ask the user which variant to
     scaffold (the two have different structure)
   - `[parameters...]` = remaining tokens — each becomes an inline `:PARAMETERS`
     entry

2. **Use these core data-source rules in the scaffold:**
   <!-- rules: domain=data-sources applies_to=ssl_data_source,sql_data_source wrap=80 -->
   - Data source files use inline `:PARAMETERS` defaults with `:=` instead of
     separate `:DEFAULT` statements.
   - Give every data-source parameter an inline `:=` default; a parameter
     without one makes the data source fail when it runs.
   - A data source that takes no parameters leaves the `:PARAMETERS` line out;
     an empty `:PARAMETERS;` is an error.
   - Declare all SQL data-source parameters in a single `:PARAMETERS` statement;
     a second `:PARAMETERS` statement declares nothing and is sent to the
     database as SQL.
   - Do not apply normal script `:PARAMETERS`/`:DEFAULT` layout to data-source
     files.
   - Reference SQL data-source parameters in the SQL body as `@name`
     placeholders, not `?name?` or `:name` markers.
   - Declare every `@name` placeholder of a SQL data-source body in
     `:PARAMETERS`; an undeclared one is not substituted and fails when the
     query executes.
   - Use SQL comment syntax (`--` and `/* ... */`) in SQL data-source bodies,
     not the SSL comment form.
   - In a SQL data source, a semicolon only ends a builder directive or
     `:PARAMETERS`; the body runs as one SQL command, so any other semicolon
     outside a comment or string literal is misplaced.
   - In a SQL data source, put the SQL body after the `:PARAMETERS` line; SQL
     text placed before it is discarded.
   - Lay out the query body of a SQL data source in the canonical compact SQL
     style, the same as SQL embedded in SSL strings.
   - SQL data-source builder directives (`:DSN`, `:TABLENAME`, `:NULLASBLANK`,
     `:INVARIANTDATECOLUMNS`) are preprocessed before compilation and are not
     normal SSL keywords; do not flag them as unknown keywords.
   - Write each SQL data-source builder directive (`:DSN`, `:TABLENAME`,
     `:NULLASBLANK`) once with `:=` and a single-word value (for example
     `:NULLASBLANK := true;`, not `.T.`) ending in `;`; malformed or duplicate
     directives are left in the SQL and fail execution.
   - In an SSL data source, comments are SSL comments: they end at the first
     `;`, and `*/` does not close them.
   - In an SSL data source, use parameters as ordinary variables by their bare
     names; `@name` placeholders are not part of this file type.
   - The `RunDS` return-type argument (`"ssldataset"`, `"xml"`, and so on)
     converts only an `SSLDataset` result; an SSL data source that callers
     request in another return type returns an `SSLDataset`, for example from
     `GetSSLDataset`.
   - One file should represent either a class definition, a script, or a data
     source.
   <!-- /rules -->
   <!-- rules: id=keyword_uppercase,statement_semicolon,no_semicolon_in_comment_text wrap=80 -->
   - Colon-prefixed SSL keywords are uppercase and case-sensitive, for example
     `:IF` and `:BEGINCASE`.
   - Almost every SSL statement, including comments, must end with a semicolon.
   - Never include a semicolon inside comment text; the first semicolon ends the
     comment and the remaining text becomes executable code.
   <!-- /rules -->

3. **Infer parameter types from Hungarian notation prefixes** and pick a matching
   inline default:
   - Recognized prefixes (`sName`, `nQty`, `bFlag`, `dDate`, `aItems`, `oObj`,
     `fnFilter`, `vValue`) — keep as-is
   - No recognizable prefix → default to `s` (string) and note the assumption
   <!-- rules: id=default_value_by_type wrap=80 -->
   - Default a parameter to the empty value of its prefix type: `""` for
     strings, `0` for numbers, `.F.` for booleans, `{}` for arrays, and `NIL`
     for dates, objects, code blocks and variants.
   <!-- /rules -->

4. **Generate the data source** for the requested variant (see templates below).

5. **Physical layout and invocation:**
   - A data source file lives at `Data Sources/CATEGORY/NAME.ds` (dispatched as
     `Category.Name`); development checkouts may be flat `.ds` or `.ds.txt`
     files
   - Callers invoke it at runtime with `RunDS`, passing overrides as an array of
     values **in `:PARAMETERS` order**. Values bind by position, not by name;
     trailing values left out take their inline defaults. Passing
     `{name, value}` pairs does not work — each pair is bound whole to one
     parameter:
     ```ssl
     oResult := RunDS("Category.DataSourceName");
     oResult := RunDS("Category.DataSourceName", {"P", 25});
     oDs := RunDS("Category.DataSourceName",, "ssldataset");
     ```
   - The `"ssldataset"` (or `"xml"`) return type converts only an `SSLDataset`
     result. An SSL data source whose body returns an array returns that array
     whatever return type the caller asks for
   - `GetDSParameters("Category.DataSourceName")` returns the parameter names
     in declaration order, which is the order `RunDS` binds them

6. **Verify:** if the scaffold was written to a file and MCP `ssl_diagnose` is
   available, run it on the file and confirm it parses (the validator applies
   data-source-specific rules). Without MCP, state that the scaffold has not been
   machine-validated.

7. **Output:** Present the generated data source as an SSL code block. If the
   user provided a target file path, write it there; otherwise return the
   scaffold directly. The templates below display spaces for readability — emit
   tabs in the generated file (preserve 4-space indentation only when adapting an
   existing space-indented file).

---

## Variant: SSL data source

Structure: optional header comment, `:PARAMETERS` with inline `:=` defaults, then
the SSL script body.

```ssl
/* =============================================================================;
/* DATA SOURCE: SampleList (SSL);
/* PURPOSE:     [Describe what this data source returns];
/* PARAMS:      sStatus — record status filter;
/*              sFromId — first sample ID to return;
/* =============================================================================;
:PARAMETERS sStatus := "A", sFromId := "";

/* SSL body: SQLExecute marks parameters as ?name?;
:RETURN SQLExecute("
	SELECT sample_id, status, logdate
	FROM sample
	WHERE status = ?sStatus?
		AND sample_id >= ?sFromId?
	ORDER BY sample_id
");
```

The body returns the rows as an array. If callers need `RunDS(...,
"ssldataset")`, return an `SSLDataset` instead, for example from
`GetSSLDataset`, which marks SQL Server parameters as `@name` in both the SQL
text and the names array:
`GetSSLDataset("SELECT * FROM sample WHERE status = @sStatus",, {"@sStatus"}, {sStatus})`.

## Variant: SQL data source

Structure: optional header comment, optional builder directives, optional
`:PARAMETERS` with inline `:=` defaults, then the SQL query body. The query
references parameters as `@name`; the `?name?` markers used by `SQLExecute`
and the `:name` markers of some databases do not work here. The SQL
preprocessor rewrites the file into an SSL script that calls
`GetSSLDataset()`.

Builder directives (preprocessed — not SSL keywords, do not treat them as
reusable elsewhere):

| Directive | Purpose |
| --- | --- |
| `:DSN := name;` | Database connection to use |
| `:TABLENAME := name;` | Table name for the resulting dataset |
| `:NULLASBLANK := true;` | Null-to-blank conversion |
| `:INVARIANTDATECOLUMNS := col1, col2;` | Columns treated as invariant dates |

Write `:DSN`, `:TABLENAME`, and `:NULLASBLANK` once with `:=` and a single-word
value ending in `;` (use `true`/`false`, never `.T.`/`.F.`), and declare all
parameters in a single `:PARAMETERS` statement. Malformed or duplicate
directives, or a second `:PARAMETERS` line, are left in the SQL and fail at run
time.

> **How a banner comment ends depends on the document's mode, and the
> two modes want opposite things.** Get this wrong in either direction
> and it bites.
>
> | Document | End the banner | Getting it wrong |
> | --- | --- | --- |
> | **SQL data source** (this one) | `*/` — or use `--` lines | a `;` after it → the server refuses the whole document: `Invalid SQL statement: remove any misplaced semicolons(;)` |
> | **SSL data source**, and any SSL script | `;` | a bare `*/` does not end the comment, so it swallows the next statement |
>
> The reason they differ: a SQL data source's body is SQL, where
> `/* ... */` is a real comment and a stray `;` is a stray statement
> separator. An SSL document's comments end at the first `;` and at
> nothing else — a `*/` there is ordinary comment text with no closing
> effect, so the comment runs on and eats whatever statement follows.
> That statement never executes while still reading as live code.
>
> `*/;` is therefore correct and near-universal in SSL data sources and
> a hard error in SQL ones. You will read it constantly; copy it only
> into SSL documents.
>
> More generally, a SQL data source's body runs as **one** SQL command,
> so any semicolon that is not terminating a builder directive is
> misplaced — after a banner, on a line of its own, or doubled up.
> `ssl_diagnose` reports all of them, and the SSL swallowing mistake
> too.

```ssl
/* =============================================================================
   DATA SOURCE: SampleList (SQL)
   PURPOSE:     [Describe what this query returns]
   ============================================================================= */
:DSN := DATABASE;
:TABLENAME := sampleList;
:NULLASBLANK := true;
:PARAMETERS sStatus := "A", nLimit := 50;

SELECT sampleid, status, createddate
FROM sample
WHERE status = @sStatus
ORDER BY createddate DESC
```

---

## Output

Present the generated data source as an SSL code block and note the expected file
location (`Data Sources/CATEGORY/NAME.ds`) and the `RunDS("Category.Name", ...)`
invocation. If the user provided a target file path, write the scaffold there and,
when MCP `ssl_diagnose` is available, report that it validated cleanly.
