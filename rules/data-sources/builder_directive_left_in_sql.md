---
id: builder_directive_left_in_sql
title: Write SQL data-source builder directives in valid single-word form
domain: data-sources
status: active
level: authoritative
severity: error
applies_to: [sql_data_source]
rule: >-
  Write each SQL data-source builder directive (`:DSN`, `:TABLENAME`,
  `:NULLASBLANK`) once with `:=` and a single-word value (for example
  `:NULLASBLANK := true;`, not `.T.`) ending in `;`; malformed or duplicate
  directives are left in the SQL and fail execution.
categories: [data-sources]
machine: { list: must_follow }
related_elements: [RunDS]
enforced_by: [lsp:diag.builder_directive_left_in_sql]
schema:
  - path: module_structure.data_source_modules.lint_rules
    form: lint
    message: >-
      SQL data-source builder directives (:DSN, :TABLENAME, :NULLASBLANK)
      require := and a one-word value (letters, digits, underscores) ending in
      ';', with no conflicting duplicates; directives the builder cannot strip
      remain in the SQL and cause a database error.
verification:
  basis: observed
  note: >-
    Validated behavior: for :DSN, :TABLENAME and :NULLASBLANK the SQL
    data-source builder strips only the first uppercase ':NAME := value;' whose
    value is a single word of letters, digits and underscores
    (:INVARIANTDATECOLUMNS accepts a comma-separated column list up to ';'). A
    directive with a non-word value (such as :NULLASBLANK := .F.; or
    :DSN := my-db;), missing :=, empty value, wrong case after SQL, or a
    conflicting duplicate after :PARAMETERS stays in the SQL sent to the
    database and fails. starlims-lsp reports these from v0.36.0 as
    builder_directive_left_in_sql (error).
---

## Rationale

The SQL data-source preprocessor extracts directives before sending the query
to the database. When a directive does not match the syntax the builder strips
— for example using an SSL boolean literal (`.T.` or `.F.`) instead of `true` /
`false`, writing `=` instead of `:=`, leaving the value blank, or repeating a
directive with a different value after `:PARAMETERS` — the directive text is
left in the SQL string and causes a database syntax error at run time.

## Exceptions

`:INVARIANTDATECOLUMNS` accepts a comma-separated list of column names up to
`;`. Directives before the first `:PARAMETERS` are stripped along with the
header before `:PARAMETERS` (though `:NULLASBLANK` still expects `true` or
`false`). SSL data sources do not use builder directives.

## Examples

### Good

```ssl kind=ds
:DSN := DATABASE;
:TABLENAME := sampleList;
:NULLASBLANK := false;
:PARAMETERS sStatus := "A";

SELECT sampleid, status
FROM sample
WHERE status = @sStatus
```

### Bad

```ssl kind=ds
:NULLASBLANK := .F.;

SELECT sampleid, status
FROM sample
```

```ssl kind=ds
:PARAMETERS sStatus := "A";
:DSN := DATABASE;
:DSN := DICTIONARY;

SELECT sampleid, status
FROM sample
WHERE status = @sStatus
```
