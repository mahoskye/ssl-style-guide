---
id: check_alen_before_index
title: Check ALen before indexing dynamic input
domain: language
status: active
level: advisory
severity: warning
applies_to: [server_script, class, ssl_data_source]
rule: >-
  Check `ALen` before reading an index from dynamic input.
categories: [arrays]
machine: { list: must_follow }
related_elements: [ALen]
enforced_by: [reviewer]
verification:
  basis: observed
  note: >-
    Kept from the arrays pack, which states it word for word. Verified on
    STARLIMS 12: reading element 1 of an empty array raises, and a query that
    matches no rows returns an empty array. Stays with the reviewer, because
    starlims-lsp does not report a missing check; a check written as an IIf
    condition has its own record, iif_guard_ineffective.
---

## Rationale

An index past the end raises, and so does reading element 1 of an empty
array, which is what a query that matches no rows returns. Input from a query
or a caller can be shorter than expected. Make the check with `:IF`: as the
condition of an `IIf` it protects nothing (see `iif_guard_ineffective`).

## Examples

### Good

```ssl
:PROCEDURE FirstItem;
	:PARAMETERS aItems;

	:IF ALen(aItems) < 1;
		:RETURN NIL;
	:ENDIF;

	:RETURN aItems[1];
:ENDPROC;
```

### Bad

```ssl
:PROCEDURE FirstItem;
	:PARAMETERS aItems;
	:RETURN aItems[1];
:ENDPROC;
```
