---
id: comment_runs_into_code
title: End a comment with a semicolon before the next statement
domain: language
status: active
level: authoritative
severity: warning
applies_to: [server_script, class, ssl_data_source]
rule: >-
  End every `/*` comment with its own `;`; a comment without one runs through
  the next line to that statement's `;` and silently prevents the statement from
  running.
categories: [formatting, control-flow]
machine: { list: must_follow }
enforced_by: [lsp:diag.comment_runs_into_code]
verification:
  basis: reference
  note: >-
    An SSL comment opens with /* and runs until the first ';'. Omitting the
    comment's ';' silently absorbs the next statement up to its own ';'.
    starlims-lsp reports this from v0.36.0 as comment_runs_into_code (warning)
    when a multi-line comment not beginning with code contains a later line
    starting with a colon keyword or assignment that forms one complete
    statement up to the comment's ';'. A comment closed with */ is handled by
    comment_swallows_code, and an unterminated comment by comment_termination.
---

## Rationale

An SSL comment ends at the first semicolon, not at a line break. When a comment
above a line of code is missing its `;`, the file may still compile and run
without error while silently treating the next statement as comment text. Add
`;` to end the comment if the statement should execute, or give the statement
its own `/*` if it is meant to stay commented out so intent is unmistakable.

## Exceptions

Multi-line prose, file banners, and procedure doc blocks that end with their own
`;` (including `;` on its own line) are valid comments, as is intentionally
commented-out code under one `/*`. SQL data sources use `--` and `/* ... */`
comments rather than SSL comments. Note that a swallowed bare function call
(such as `DoProc("SendFeed");` under an unterminated prose comment) is not
currently flagged by the validator, so review comments above calls carefully too.

## Examples

### Good

```ssl
:PROCEDURE ResetCounter;
	:DECLARE nCount;

	/* Reset the count;
	nCount := 0;

	:RETURN nCount;
:ENDPROC;
```

### Bad

```ssl
:PROCEDURE ResetCounter;
	:DECLARE nCount;
	/* Reset the count
	nCount := 0;
	:RETURN nCount;
:ENDPROC;
```
