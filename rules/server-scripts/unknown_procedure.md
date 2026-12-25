---
id: unknown_procedure
title: Procedure and method call targets must exist
domain: server-scripts
status: active
level: authoritative
severity: warning
applies_to: [server_script, class]
rule: >-
  Verify every `DoProc`, `ExecFunction` and method call target exists in the
  target script or class; calling a procedure or method that does not exist
  fails at compile time or run time.
categories: [procedures]
machine: { list: must_follow }
related_elements: [DoProc, ExecFunction]
enforced_by: [lsp:diag.unknown_procedure, reviewer]
verification:
  basis: observed
  note: >-
    Validated behavior: a bare DoProc("Name") targeting a nonexistent same-file
    procedure fails to compile, while ExecFunction("Category.Script.Proc") and
    oObj:Method() targeting missing procedures or methods fail at run time.
    starlims-lsp reports these in editor workspaces from v0.36.0 as
    unknown_procedure (warning) when the target script or class chain is present
    in the workspace (and reports missing Me: methods in standalone classes as
    the unknown_method error). Single-file --validate / ssl_diagnose has no
    workspace index and does not run unknown_procedure, so a reviewer checks
    call targets there.
---

## Rationale

A single-letter typo in a `DoProc`, `ExecFunction`, or object method target
turns a call into a compile-time or run-time failure. In an editor workspace,
the language server checks same-file `DoProc("Name")` calls, three-part
`ExecFunction("Category.Script.Proc")` / `DoProc(...)` calls whose target script
is in the workspace, `oObj:Method()` calls whose variable's class hierarchy is
in the workspace, and `Me:` / `Base:` calls in classes whose parent chain is in
the workspace. A target whose category or script is not in the workspace at all
is a separate warning, `unknown_script`, which is off by default because it is
right only for a workspace that holds the whole system.

## Exceptions

Built-in object methods (such as `AddProperty`, `GetProperty`, `SetProperty`,
`IsProperty`, `IsMethod`, `InvokeMethod`, `Serialize`, `GetMethods`,
`GetProperties`, `ToJson`, `OverridePropertyHandlers`, `Invoke`,
`GetDynamicFieldNames`, and the `_CallBuiltin*Property` handlers) and
`Constructor` exist on every object. Dynamic properties/fields can be added at
run time and are not method calls. A script included into another script may
call procedures declared in the host script, and scripts or classes outside the
local workspace cannot be resolved locally.

## Examples

### Good

```ssl
:DECLARE nTotal;

nTotal := DoProc("AddUp", {1, 2});

:RETURN nTotal;

:PROCEDURE AddUp;
	:PARAMETERS nA, nB;

	:RETURN nA + nB;
:ENDPROC;
```

### Bad

```text
nTotal := DoProc("AddUpp", {1, 2});
nTotal := ExecFunction("Orders.Helpers.Totl", {1, 2});
```

`unknown_procedure` requires a workspace index (editor mode only) and does not
run under single-file `--validate`, so the bad calls are shown as text.
