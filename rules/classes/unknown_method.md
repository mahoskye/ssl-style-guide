---
id: unknown_method
title: Me method calls must target a declared method
domain: classes
status: active
level: authoritative
severity: error
applies_to: [class]
rule: >-
  Every `Me:Method()` call in a `:CLASS` must name a declared method (or a
  built-in object method); calling a nonexistent method on `Me` stops the class
  from compiling.
categories: [classes]
machine: { list: must_follow }
related_elements: [me, base, CLASS]
enforced_by: [lsp:diag.unknown_method]
schema:
  - path: lints.compile_errors.rules
    form: lint
    message: >-
      Calling a nonexistent method via Me:Method() stops the class from
      compiling.
verification:
  basis: observed
  note: >-
    Validated behavior: a class that calls Me:Nope() where no method Nope exists
    fails to compile with "Invalid method", even when the call is never reached.
    starlims-lsp reports this in both the editor and --validate from v0.36.0 as
    unknown_method (error) for self-contained classes (no :INHERIT and no
    :INCLUDE); classes with :INHERIT or :INCLUDE are checked in editor
    workspaces by unknown_procedure (warning).
---

## Rationale

`Me:Method()` calls are resolved when the class compiles. A typo in a method
name stops the entire class from loading, even if the branch containing the call
is never reached at run time. Method names are matched case-insensitively.

## Exceptions

Built-in methods available on every SSL object (`AddProperty`, `GetProperty`,
`SetProperty`, `IsProperty`, `IsMethod`, `InvokeMethod`, `Serialize`,
`GetMethods`, `GetProperties`, `ToJson`, `OverridePropertyHandlers`, `Invoke`,
`GetDynamicFieldNames`, and the `_CallBuiltin*Property` property-handler
methods) and `Constructor` are valid without being declared in the class.
Field reads and writes (`Me:nCount`, `Me:nNew := 1`) are not method calls, and
text inside a `:BEGININLINECODE` body is not part of the enclosing class.

## Examples

### Good

```ssl
:CLASS DueRule;

:PROCEDURE Check;
	:PARAMETERS nValue;

	:RETURN Me:Triple(nValue);
:ENDPROC;

:PROCEDURE Triple;
	:PARAMETERS nValue;

	:RETURN nValue * 3;
:ENDPROC;
```

### Bad

```ssl
:CLASS DueRule;

:PROCEDURE Check;
	:PARAMETERS nValue;
	:RETURN Me:Tripel(nValue);
:ENDPROC;

:PROCEDURE Triple;
	:PARAMETERS nValue;
	:RETURN nValue * 3;
:ENDPROC;
```
