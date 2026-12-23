---
id: glued_logical_operator
title: Space before dot-wrapped logical operators and after colon keywords
domain: language
status: active
level: authoritative
severity: error
applies_to: [server_script, class, ssl_data_source]
rule: >-
  Put a space before `.AND.`, `.OR.` and `.NOT.` after a name or whole number,
  and after a colon keyword before a dot: `nA.AND.nB`, `nA>0.AND.nB>0` and
  `:IF.NOT.b` do not parse as operators.
categories: [operators]
machine: { list: must_follow }
related_elements: [and, or, not]
enforced_by: [lsp:diag.glued_logical_operator]
schema:
  - path: lints.compile_errors.rules
    form: lint
    message: >-
      Do not glue .AND., .OR. or .NOT. directly to a preceding name or whole
      number (nA.AND.nB, 0.AND.b), or a dot directly to a colon keyword
      (:IF.NOT.b, :RETURN.T.): SSL absorbs the dot into the preceding token, so
      the statement fails to compile or raises an undefined-variable error.
verification:
  basis: observed
  note: >-
    Validated behavior: SSL absorbs a dot written directly after an identifier
    or whole number into that token (nA.AND.nB reads as one undefined variable;
    nA>0.AND.nB>0 reads 0. followed by AND.nB; .5.AND. reads .5.) and absorbs a
    dot directly after a colon keyword into the directive (:IF.NOT.b,
    :RETURN.T., :RETURN.5). starlims-lsp reports these from v0.36.0 as
    glued_logical_operator (error), and its formatter leaves them untouched
    rather than turning failing code into running code.
---

## Rationale

Although `nA.AND.nB` and `nA>0.AND.nB>0` look like ordinary missing spaces, SSL
does not parse them as logical operators at all. A leading dot immediately after
an identifier or underscore becomes part of the name (`nA.AND.nB` raises an
undefined-variable error at run time), a dot immediately after a whole number
becomes its decimal point (`0.` followed by `AND.nB`, which fails to compile),
and a dot immediately after a colon keyword (`:IF.NOT.b`, `:RETURN.T.`) becomes
part of an unrecognized directive. Because inserting a space would change broken
code into running code, the formatter deliberately leaves these forms as written.

## Exceptions

An operator with a space before it (`nA .AND.nB`), after a closing delimiter
(`(nA > 0).AND.(nB > 0)`, `aItems[1].AND.bFlag`, `IsValid(x).OR.bFlag`), after
a dot literal (`.T..AND.bFlag`), or after a decimal number that already has a
leading digit and decimal point (`2.5.AND.bFlag`, `0.5.AND.bFlag`, though not
`.5.AND.bFlag`) still parses as the operator. Keep spaces on both sides for
readability (see `operator_spacing`).

## Examples

### Good

```ssl
:PROCEDURE CheckBounds;
	:PARAMETERS nA, nB, bReady;
	:DECLARE bValid;

	bValid := nA > 0 .AND. nB > 0;

	:IF .NOT. bReady;
		:RETURN .F.;
	:ENDIF;

	:RETURN bValid;
:ENDPROC;
```

### Bad

```ssl
:PROCEDURE CheckBounds;
	:PARAMETERS nA, nB;
	:DECLARE bBoth;
	bBoth := nA.AND.nB;
	:RETURN bBoth;
:ENDPROC;
```

```ssl
:PROCEDURE CheckBounds;
	:PARAMETERS nA, nB;
	:IF nA>0.AND.nB>0;
		:RETURN .T.;
	:ENDIF;
	:RETURN .F.;
:ENDPROC;
```

```ssl
:PROCEDURE CheckReady;
	:PARAMETERS bReady;
	:IF.NOT.bReady;
		:RETURN.F.;
	:ENDIF;
	:RETURN .T.;
:ENDPROC;
```
