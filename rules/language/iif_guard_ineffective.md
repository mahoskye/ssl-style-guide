---
id: iif_guard_ineffective
title: An IIf condition does not guard its value arguments
domain: language
status: active
level: authoritative
severity: warning
applies_to: [server_script, class, ssl_data_source]
rule: >-
  Do not use the condition of an `IIf` to guard a read in its value
  arguments: both are evaluated, so `IIf(Empty(aRows), 0, aRows[1, 1])` raises
  when `aRows` is empty. Test with `:IF` and read inside it.
categories: [arrays, control-flow]
machine: { list: avoid }
related_elements: [IIf, Empty, ALen, IF]
enforced_by: [lsp:diag.iif_guard_ineffective]
verification:
  basis: observed
  note: >-
    Verified on STARLIMS 12: IIf evaluates both value arguments whatever the
    condition is. An element read of an empty array behind an Empty or a Len
    test raises, and so do an element read and a method call on NIL behind a
    NIL test. A query that matches no rows returns an empty array, so the
    array case is an ordinary one. starlims-lsp reports both shapes from
    v0.33.0 as iif_guard_ineffective (warning). It does not see a test made
    elsewhere or where the value came from, so it also reports a read of an
    aggregate query's result, which always has a row; the test there is dead
    code (see trust_query_result_shape).
issues: ["#147"]
---

## Rationale

`IIf` is an ordinary function, so both value arguments are evaluated before it
chooses one. A length, emptiness or `NIL` test in its condition looks like a
guard and is not one: the call raises on exactly the input the test was
written for, instead of returning the default. Rewriting an `:IF` as an `IIf`
can introduce the failure.

## Exceptions

A condition that tests the element itself is safe, as in
`IIf(Empty(aRow[1]), "", aRow[1])`, because the element exists either way.

## Examples

### Good

```ssl
:PROCEDURE GetOwnerName;
	:PARAMETERS sSampleId;
	:DECLARE aRows, sOwner;

	aRows := SQLExecute("SELECT OwnerName FROM Samples WHERE SampleID = ?sSampleId?");
	sOwner := "";

	:IF !Empty(aRows);
		sOwner := aRows[1, 1];
	:ENDIF;

	:RETURN sOwner;
:ENDPROC;
```

### Bad

```ssl
:PROCEDURE GetOwnerName;
	:PARAMETERS sSampleId;
	:DECLARE aRows;

	aRows := SQLExecute("SELECT OwnerName FROM Samples WHERE SampleID = ?sSampleId?");

	:RETURN IIf(Empty(aRows), "", aRows[1, 1]);
:ENDPROC;
```

```ssl
:PROCEDURE OwnerLabel;
	:PARAMETERS oOwner;

	:RETURN IIf(oOwner == NIL, "Unassigned", oOwner:displayName);
:ENDPROC;
```
