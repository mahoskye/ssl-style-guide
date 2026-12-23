---
id: duplicate_procedure
title: Procedure names are unique within a script or class
domain: server-scripts
status: active
level: authoritative
severity: error
applies_to: [server_script, class, ssl_data_source]
rule: >-
  Do not define two `:PROCEDURE` blocks with the same name (case-insensitive)
  in one file or across scripts joined by `:INCLUDE`; duplicate procedure names
  stop the file from compiling.
categories: [procedures]
machine: { list: avoid }
related_elements: [PROCEDURE, INCLUDE]
enforced_by: [lsp:diag.duplicate_procedure]
schema:
  - path: lints.compile_errors.rules
    form: lint
    message: >-
      Duplicate :PROCEDURE name (case-insensitive) in the same file or across
      :INCLUDEd scripts stops the file from compiling.
verification:
  basis: observed
  note: >-
    Validated behavior: defining two procedures with the same name (ignoring
    letter case) in a script, class, or SSL data source — or colliding with a
    procedure brought in by a top-level :INCLUDE — stops compilation with
    "Duplicate procedure <name>". A :PROCEDURE inside a :BEGININLINECODE body is
    stored text and does not collide. starlims-lsp reports same-file duplicates
    in both the editor and --validate from v0.36.0 as duplicate_procedure
    (error), and also reports :INCLUDE collisions in an editor workspace.
---

## Rationale

Procedure names in SSL are case-insensitive, so `:PROCEDURE Total;` and
`:PROCEDURE total;` declare the same procedure. Because top-level `:INCLUDE`
splices the included script's text into the host script before compilation, a
procedure defined in an included script shares the same namespace and collides
the same way. A duplicate stops the entire file from compiling, making every
procedure in it unreachable.

## Exceptions

A `:PROCEDURE` inside a `:BEGININLINECODE` body is stored text retrieved via
`GetInlineCode()`, not a procedure of the enclosing file, so it does not collide
with the host script's procedures. Two separate scripts or classes that are not
joined by `:INCLUDE` may each define a procedure with the same name.

## Examples

### Good

```ssl
:PROCEDURE Total;
	:RETURN 1;
:ENDPROC;

:PROCEDURE Subtotal;
	:RETURN 2;
:ENDPROC;
```

### Bad

```ssl
:PROCEDURE Total;
	:RETURN 1;
:ENDPROC;

:PROCEDURE total;
	:RETURN 2;
:ENDPROC;
```
