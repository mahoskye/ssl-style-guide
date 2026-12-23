---
id: no_flag_builder_directives
title: Builder directives are valid in SQL data sources
domain: data-sources
status: active
level: authoritative
severity: info
applies_to: [sql_data_source]
rule: >-
  SQL data-source builder directives (`:DSN`, `:TABLENAME`, `:NULLASBLANK`,
  `:INVARIANTDATECOLUMNS`) are preprocessed before compilation and are not
  normal SSL keywords; do not flag them as unknown keywords.
categories: [data-sources]
machine: { list: must_follow }
enforced_by: [reviewer]
schema:
  - path: module_structure.data_source_modules.lint_rules
    form: lint
    message: >-
      :DSN, :TABLENAME, :NULLASBLANK, :INVARIANTDATECOLUMNS are valid builder
      directives in SQL data source files.
verification:
  basis: reference
  note: >-
    Kept from the data-sources pack; the schema lint message is kept verbatim.
    Merged (#101 phases 3 and 4): the directive list and the "do not flag
    them" instruction that the review, refactor, refactor-plan and format
    skills, the refactoring guide's data-source section and the agent guide's
    gotcha 24 each stated by hand.
    starlims-lsp has no catalog entry for this slug: it accepts well-formed
    directives in SQL data source files without reporting them as unknown
    keywords, and from v0.36.0 reports malformed or conflicting duplicate
    directives left in the SQL as `builder_directive_left_in_sql` (error).
---

## Rationale

`:DSN`, `:TABLENAME`, `:NULLASBLANK` and `:INVARIANTDATECOLUMNS` configure how
a SQL data source runs. The builder handles well-formed directives before the
data source runs, so they are not part of the SSL keyword set. A reviewer or
formatter must not report valid directives as unknown keywords, and must not
remove them. Malformed or duplicate directives that the builder cannot strip
remain in the SQL and fail execution (see `builder_directive_left_in_sql`).

## Examples

### Good

```ssl kind=ds
:DSN := DATABASE;
:TABLENAME := sampleList;
:NULLASBLANK := true;
:INVARIANTDATECOLUMNS := createddate;
:PARAMETERS sStatus := "A";

SELECT sampleid, status, createddate
FROM sample
WHERE status = @sStatus
```

### Bad

```text
Review finding on a SQL data source: ":DSN is not an SSL keyword - remove it."
```
