---
id: redeclare_is_noop
title: Re-declaring a variable keeps its value
domain: language
status: active
level: authoritative
severity: hint
applies_to: [server_script, class, ssl_data_source]
rule: >-
  Re-declaring an existing variable with `:DECLARE` is silently ignored — no
  error, existing value preserved.
categories: [procedures]
related_elements: [DECLARE]
enforced_by: [lsp:diag.redeclare_is_noop]
schema:
  - path: lints.variable_behavior.rules.redeclare_is_noop.message
    form: text
verification:
  basis: reference
  note: >-
    Kept from the schema's lints.variable_behavior entry, which states it word
    for word. The agent guide's declaration section says the same. From
    starlims-lsp v0.36.0, redeclare_is_noop distinguishes a repeated :DECLARE
    (silently ignored, value preserved) from a name repeated within one
    :PARAMETERS list (binds to the later positional argument rather than being
    ignored).
---

## Rationale

A second `:DECLARE` in the same scope (or `:DECLARE`-ing a parameter name) does
not reset the variable: SSL silently ignores it and keeps the existing value.
By contrast, repeating a name inside a single `:PARAMETERS` list is not
ignored — SSL binds that parameter to the later positional argument, discarding
the earlier one. Avoid repeating names in either declaration.

## Examples

### Good

```ssl
:DECLARE nCount;

nCount := 5;
nCount := 0;
```

### Bad

```ssl
:DECLARE nCount;
nCount := 5;
:DECLARE nCount;
```
