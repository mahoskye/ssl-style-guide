---
id: datasource_repeated_parameters
title: At most one :PARAMETERS statement in a SQL data source
domain: data-sources
status: active
level: authoritative
severity: error
applies_to: [sql_data_source]
rule: >-
  Declare all SQL data-source parameters in a single `:PARAMETERS` statement; a
  second `:PARAMETERS` statement declares nothing and is sent to the database as
  SQL.
categories: [data-sources]
machine: { list: must_follow }
related_elements: [PARAMETERS, RunDS]
enforced_by: [lsp:diag.datasource_repeated_parameters]
schema:
  - path: module_structure.data_source_modules.lint_rules
    form: lint
    message: >-
      Put every SQL data-source parameter in one :PARAMETERS statement; a second
      :PARAMETERS statement declares nothing and is sent to the database as SQL.
verification:
  basis: observed
  note: >-
    Validated behavior: the SQL data-source preprocessor reads only the first
    :PARAMETERS statement through its ';' and leaves any later :PARAMETERS
    statement in the SQL body sent to the database, causing a SQL syntax error.
    starlims-lsp reports every :PARAMETERS statement after the first in a SQL
    data source from v0.36.0 as datasource_repeated_parameters (error).
---

## Rationale

A SQL data source is preprocessed from its first `:PARAMETERS` statement only.
Any second `:PARAMETERS` line neither declares parameters nor strips its text
from the query — the raw `:PARAMETERS ...;` line reaches the database and fails
as invalid SQL, and any `@name` placeholder referencing its names is undeclared.

## Exceptions

A `:PARAMETERS` sequence inside a SQL comment (`--` or `/* ... */`) is comment
text, not a statement. A single `:PARAMETERS` statement may span multiple lines
with comma-separated parameter entries.

## Examples

### Good

```ssl kind=ds
:DSN := DATABASE;
:PARAMETERS sStatus := "A", nLimit := 50;

SELECT sampleid, status
FROM sample
WHERE status = @sStatus
```

### Bad

```ssl kind=ds
:PARAMETERS sStatus := "A";
:PARAMETERS nLimit := 50;

SELECT sampleid, status
FROM sample
WHERE status = @sStatus
```
