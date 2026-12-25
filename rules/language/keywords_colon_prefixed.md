---
id: keywords_colon_prefixed
title: Keywords always carry the colon prefix
domain: language
status: active
level: authoritative
severity: error
applies_to: [server_script, class, ssl_data_source]
rule: >-
  Bare `If`/`Else`/`EndIf`/`While`/`EndWhile` and
  `EXITFOR`/`EXITWHILE`/`EXITCASE`/`LOOP`/`RETURN` keywords: SSL keywords are
  colon-prefixed uppercase only (`:IF`/`:ELSE`/`:ENDIF`/`:WHILE`/`:ENDWHILE`,
  `:EXITFOR`/`:EXITWHILE`/`:EXITCASE`/`:LOOP`/`:RETURN`) — a bare form is an
  identifier, not a keyword.
categories: [control-flow]
machine: { foundation: does_not_have }
related_elements: [IF, ELSE, ENDIF, WHILE, ENDWHILE, EXITFOR, EXITWHILE, EXITCASE, LOOP, RETURN]
enforced_by: [lsp:diag.bare_keyword_statement, reviewer]
schema:
  - path: keywords.require_colon_prefix
    form: value
    value: true
verification:
  basis: reference
  note: >-
    Kept from the foundation's "SSL Does Not Have" list, and widened to the
    five statement keywords (#152). The schema's keywords.require_colon_prefix
    says the same. From v0.37.0, starlims-lsp reports a bare `EXITFOR;`,
    `EXITWHILE;`, `EXITCASE;`, `LOOP;` or `RETURN;` as bare_keyword_statement
    (error). It reports the bare block keywords only through general errors
    such as unexpected_token, so a reviewer names the cause there, and the
    `If` example is shown as text.
issues: ["#152"]
---

## Rationale

Authors coming from Visual Basic or xBase write `If`, `Else` and `EndIf`.
Without the colon these are ordinary identifiers, so the line does not parse
as the statement that was meant.

A bare `EXITFOR;`, `EXITWHILE;`, `EXITCASE;`, `LOOP;` or `RETURN;` is harder to
see, because it compiles: it reads a variable of that name, and fails when the
line runs.

## Examples

### Good

```ssl
:DECLARE nCount;

nCount := 0;

:WHILE nCount < 3;
	nCount += 1;
:ENDWHILE;
```

### Bad

```ssl
:DECLARE i, aItems;
aItems := {1, 2, 3};
:FOR i := 1 :TO Len(aItems);
	:IF aItems[i] == 2;
		EXITFOR;
	:ENDIF;
:NEXT;
```

```text
If nCount > 0;
	nCount := 1;
EndIf;
```
