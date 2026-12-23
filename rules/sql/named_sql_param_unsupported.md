---
id: named_sql_param_unsupported
title: Only SQLExecute substitutes ?name? markers
domain: sql
status: active
level: authoritative
severity: error
applies_to: [server_script, class, ssl_data_source]
rule: >-
  `SQLExecute` is the only database API that supports named `?param?`
  substitution; do not use `?param?` markers with other database functions.
  Its markers reference in-scope SSL variables by name. Canonical shape: `SQLExecute("UPDATE T SET COL = ?sValue? WHERE ID = ?nId?");`
categories: [database]
machine: { list: must_follow, foundation: non_negotiable }
related_elements: [SQLExecute, RunSQL, LSearch, LSelect, LSelect1, LSelectC, GetDataSet, GetSSLDataset]
enforced_by: [lsp:diag.named_sql_param_unsupported]
schema:
  - path: sql.parameters.named_supported_by
    form: value
    value: [SQLExecute]
verification:
  basis: reference
  note: >-
    Kept from the foundation's SQLExecute bullet, which is the fullest copy,
    with the database pack's avoid item ("Do not use ?param? named
    substitution with non-SQLExecute database functions.") merged in. The
    pack's must-follow item, the agent guide's quick start #8 and gotcha #20,
    and the schema's sql.parameters.named_supported_by say the same. The
    connection-name clause moved to sqlexecute_no_values_array (#101 phase
    2), so the statement has one record. From starlims-lsp v0.36.0,
    named_sql_param_unsupported also covers GetSSLDataset (which uses @name
    placeholders) and treats ?name? inside a single-quoted SQL literal of a
    whole-argument query (`SELECT '?x?' AS a`) as literal text rather than a
    marker.
issues: ["#82"]
---

## Rationale

`SQLExecute` reads each `?name?` marker as an SSL expression, usually a
variable in scope, and substitutes its value. The other database functions do
not substitute `?name?` — `RunSQL`, `LSearch`, `LSelect`, `LSelect1`,
`LSelectC`, `GetDataSet`, and related functions treat `?` as a positional
marker and bind values from an array, while `GetSSLDataset` uses `@name`
markers with parallel name and value arrays — so a `?name?` marker reaches the
database as text and the query fails. Because `SQLExecute` takes its values
from the markers, its second argument is a connection name: an array passed
there is not a values array.

## Exceptions

`GetSSLDataset` uses `@name` markers with name and value arrays (see
`getssldataset_at_name_markers`). A `?name?` sequence inside a single-quoted
SQL literal of a complete SQL argument (such as `LSearch("SELECT '?x?' AS a")`)
is literal SQL text, not a placeholder.

## Examples

### Good

```ssl
:DECLARE sStatus, aRows;

sStatus := "Logged";
aRows := SQLExecute("SELECT ordno FROM ordtask WHERE status = ?sStatus?");
```

### Bad

```ssl
:DECLARE sStatus, aRows;
sStatus := "Logged";
aRows := LSelect1("SELECT ordno FROM ordtask WHERE status = ?sStatus?");
```

```ssl
:DECLARE sStatus, oDs;
sStatus := "Logged";
oDs := GetSSLDataset("SELECT ordno FROM ordtask WHERE status = ?sStatus?", {}, {});
```

## Notes

The values-array half ("the second parameter is a connection name") moved to
`sqlexecute_no_values_array`, which the foundation's "SSL Does Not Have" list
is generated from.
