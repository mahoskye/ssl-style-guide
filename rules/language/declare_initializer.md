---
id: declare_initializer
title: :DECLARE and :PUBLIC take no initializer
domain: language
status: active
level: authoritative
severity: error
applies_to: [server_script, class, ssl_data_source]
rule: >-
  `:DECLARE` or `:PUBLIC` initializers (`:DECLARE x := 1;`, `:PUBLIC g := 1;`):
  both take bare identifiers only — assign in a separate statement. Class
  constants are assigned in the Constructor.
categories: [procedures]
machine: { foundation: does_not_have }
related_elements: [DECLARE, PUBLIC]
enforced_by: [lsp:diag.declare_initializer]
schema:
  - path: declarations.declare_rule
    form: value
    value: ":DECLARE a, b, c;"
verification:
  basis: reference
  note: >-
    Kept from the foundation's "SSL Does Not Have" list. The schema's
    declarations.declare_rule shows the bare form. From starlims-lsp v0.36.0,
    declare_initializer also reports inline initializers in :PUBLIC statements
    (:PUBLIC gCount := 1;), which fail to compile the same way.
---

## Rationale

`:DECLARE` and `:PUBLIC` only create names. A value goes in an assignment on
the next line.

## Examples

### Good

```ssl
:DECLARE nCount;

nCount := 1;
```

### Bad

```ssl
:DECLARE nCount := 1;
```

```ssl
:PUBLIC gCount := 1;
```
