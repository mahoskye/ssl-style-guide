---
id: doproc_args_not_array_literal
title: DoProc arguments are an array literal when the name is a literal
domain: server-scripts
status: active
level: authoritative
severity: error
applies_to: [server_script]
rule: >-
  When you name a same-file procedure with a string literal, write its
  arguments as an array literal in the `DoProc` call, as in
  `DoProc("Run", {sId, nCount})`; `DoProc("Run", aArgs)`, with the array in a
  variable, does not compile.
categories: [procedures]
machine: { list: must_follow }
related_elements: [DoProc]
enforced_by: [lsp:diag.doproc_args_not_array_literal]
schema:
  - path: lints.compile_errors.rules
    form: lint
    message: >-
      DoProc with a same-file procedure name as a string literal takes its
      arguments only as an array literal, {arg1, arg2}. A variable, a call or
      an empty position there is a compile-time error.
verification:
  basis: observed
  note: >-
    Verified on STARLIMS 12: DoProc("Name", aArgs), DoProc("Name", (aArgs)),
    DoProc("Name",) and DoProc("Name",, vExtra) stop the script from
    compiling with "Invalid arguments for: doproc". An array literal in
    parentheses, an empty array literal, a name held in a variable or built
    by an expression, a Category.Script.Procedure literal and ExecFunction
    all run, the last four with the array in a variable too. DoProc(sName,)
    compiles and raises when the call runs. starlims-lsp reports every
    failing shape as doproc_args_not_array_literal (error): the first from
    v0.32.0, the others from v0.33.0. In a class file it leaves a one-part
    literal name to doproc_in_class.
issues: ["#147"]
---

## Rationale

A one-part literal name is bound to its procedure when the script compiles,
and that form of the call takes its arguments only as `{...}`. Anything else
in that position stops the whole script with `Invalid arguments for: doproc`,
so no `:TRY` can catch it. The call is easy to write by mistake because it
differs from `DoProc(sProcName, aArgs)`, which works, only in the quotes
around the name.

An empty position fails the same way: write `DoProc("Run")` or
`DoProc("Run", {sId})`, not `DoProc("Run",)`.

## Exceptions

A name held in a variable is resolved when the call runs, and that form takes
any array. Use it only when the procedure or the argument list really is
chosen at run time, and never with a name from untrusted input that has not
been checked (see `validate_dynamic_call_targets`). `ExecFunction` and a
`DoProc("Category.Script.Procedure", aArgs)` call also take an array held in
a variable.

## Examples

### Good

```ssl
:PROCEDURE RunCheck;
	:PARAMETERS aCheck;

	:RETURN DoProc("CheckEqual", {aCheck[1], aCheck[2]});
:ENDPROC;

:PROCEDURE CheckEqual;
	:PARAMETERS vExpected, vActual;

	:RETURN vExpected == vActual;
:ENDPROC;
```

### Bad

```ssl
:PROCEDURE RunCheck;
	:PARAMETERS aCheck;

	:RETURN DoProc("CheckEqual", aCheck);
:ENDPROC;

:PROCEDURE CheckEqual;
	:PARAMETERS vExpected, vActual;

	:RETURN vExpected == vActual;
:ENDPROC;
```
