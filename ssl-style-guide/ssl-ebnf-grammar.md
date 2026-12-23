# Complete SSL Language EBNF Grammar

The following EBNF grammar formally defines the syntax of the STARLIMS Scripting Language (SSL) version 11. It documents the authoritative behavior of the SSL language.

## Purpose and Usage

This EBNF (Extended Backus-Naur Form) grammar serves as a formal definition of the SSL language syntax. It is particularly useful for:

1. **Language Tool Development**: Creating formatters, linters, syntax highlighters, and other tools for SSL.
2. **Parser Implementation**: Building parsers that can validate and process SSL code.
3. **Reference Documentation**: Providing a definitive reference for valid language constructs.

While this grammar defines what is syntactically valid in SSL, it does not prescribe specific formatting preferences or coding conventions - those are covered in the separate SSL Style Guide. For instance, the preferred formatting for skipped parameters in lists (e.g., `param1,,param3`) is to keep skipped-argument commas adjacent with no intervening spaces. Such stylistic choices are handled by the formatter.

**Scope:** This grammar covers standard SSL — server scripts and class files. Data source files (SSL and SQL data sources) are preprocessed server-side before they run. The preprocessing syntax — inline `:=` parameter defaults (`:PARAMETERS p1 := val;`) and builder directives (`:DSN`, `:TABLENAME`, `:NULLASBLANK`, `:INVARIANTDATECOLUMNS`) — is not part of this grammar. See `ssl_agent_instructions.md` §4A for data source syntax.

## Common SSL Code Patterns

The following patterns are frequently seen in SSL code and represent idiomatic usage:

1. **Variable Declaration and Initialization**:

    ```ssl
    :DECLARE sVariable;
    sVariable := "value";
    ```

2. **Procedure Definition and Calling**:

    ```ssl
    :PROCEDURE DoSomething;
        :PARAMETERS param1, param2;

        /* Procedure body;

        :RETURN result;
    :ENDPROC;

    /* Calling the procedure;
    result := DoProc("DoSomething", {value1, value2});
    ```

3. **Conditional Logic**:

    ```ssl
    :IF condition;

        /* True branch;

    :ELSE;

        /* False branch;

    :ENDIF;
    ```

4. **Array Processing**:

    ```ssl
    :DECLARE aItems, nCount, i;
    aItems := {1, 2, 3, 4, 5};
    nCount := Len(aItems);

    /* Process array elements;
    :FOR i := 1 :TO nCount;

        /* Process aItems[i];

    :NEXT;
    ```

5. **Error Handling**:

    ```ssl
    :TRY;

        /* Code that might cause an error;

    :CATCH;

        /* Error handling code;

    :ENDTRY;
    ```

6. **Database Access**:

    ```ssl
    aResults := DatabaseFunction("SELECT field1, field2 FROM tablename WHERE condition = ?param?");

    aResultsAlt := SearchFunction("SELECT field1, field2 FROM tablename WHERE condition = ?",,,{param});
    ```

## Notation

This grammar uses Extended Backus-Naur Form (EBNF) with the following conventions:

-   Terminal symbols are enclosed in double quotes: `"keyword"`
-   Non-terminal symbols are written as identifiers: `Statement`
-   Alternatives are separated by vertical bars: `A | B`
-   Optional elements are enclosed in square brackets: `[A]`
-   Elements that can be repeated zero or more times are enclosed in braces: `{A}`
-   Parentheses are used for grouping: `(A | B) C`
-   The definition symbol is `::=`
-   Comments are preceded by `(* ` and followed by ` *)`
-   Colon-keyword pairs (e.g., `":" "FOR"`) are single units with no intervening whitespace — they are written as two terminals here for readability only

## Grammar Definition

```ebnf
(*
    SSL (STARLIMS Scripting Language) Version 11 EBNF Grammar
    Last updated: 2026-12-22
    Documents the authoritative syntax of SSL v11.
*)

(* Top-level structure *)
Program ::= ClassDefinition | {Statement} [ErrorHandler] (* A script can be a class definition or a series of statements. A legacy :ERROR handler, when used, comes after the statements it protects (see ErrorHandler). :PARAMETERS must appear before any other statements. :DEFAULT must immediately follow :PARAMETERS. :INCLUDE is resolved as a textual paste before the rest of the file is read. :DECLARE and :PUBLIC can appear anywhere. Recommended conventional order: :PARAMETERS, :DEFAULT, :INCLUDE, :PUBLIC, :DECLARE. *)

(* Statement types *)
(* CommentStatement includes its own terminating ";" as part of the comment syntax *)
Statement ::= CommentStatement | SimpleStatement ";" | BlockStatement | ExitWhileStatement | ExitForStatement | LoopContinue (* Loop-control statements include their own ";". Note: :EXITFOR, :EXITWHILE, and :LOOP are rejected outside their respective loop contexts — they appear here for grammar completeness but are context-restricted *)
SimpleStatement ::=
    DeclarationStatement |
    LogicStatement |
    LabelStatement |
    BranchStatement |
    DatabaseStatement
BlockStatement ::=
    ProcedureStatement |
    ConditionalStatement |
    LoopStatement |
    SwitchStatement |
    ErrorHandlingStatement | (* :TRY/:CATCH blocks *)
    RegionBlock |            (* :REGION/:ENDREGION keywords *)
    InlineCodeBlock          (* :BEGININLINECODE/:ENDINLINECODE keywords *)

(* Class definitions *)
ClassDefinition ::= ClassDeclaration [InheritStatement] {ClassFieldDeclaration} {MethodDeclaration} [ConstructorDeclaration {MethodDeclaration}] (* INHERIT, then fields, then methods. Constructor may sit anywhere among the methods; placing it last is a convention *)
ClassDeclaration ::= ":" "CLASS" [Identifier] ";" (* Class name is syntactically optional *)
InheritStatement ::= ":" "INHERIT" (Identifier | QualifiedIdentifier) ";" (* Supports unquoted qualified names like Category.ClassName; a plain or quoted name does not compile *)
ClassFieldDeclaration ::= ":" "DECLARE" IdentifierList ";" (* Used for class fields *)
MethodDeclaration ::= ProcedureStatement (* Methods are defined like procedures within a class context *)
ConstructorDeclaration ::= ProcedureStatement (* Must be named "Constructor" (case-insensitive); if omitted, an empty zero-argument constructor is auto-generated *)

(* Procedure declarations *)
ProcedureStatement ::= [AccessModifier] ProcedureStart [ParameterDeclaration] {DefaultParameterDeclaration} {Statement} [ErrorHandler] ProcedureEnd (* A legacy :ERROR handler, when present, is the last section of the procedure *)
AccessModifier ::= "/*@private;" | "/*@protected;" (* Not a regular comment: SSL reads it as the visibility of the procedure that follows. Exact form only: no space after "/*" and a lowercase name. It must sit on the line immediately before ProcedureStart, with no blank line between. Any other spelling or placement is an ordinary comment and the procedure stays public. Has no effect on class methods. *)
ProcedureStart ::= ":" "PROCEDURE" Identifier ";"
ProcedureEnd ::= ":" "ENDPROC" ";"

(* Parameter declarations — procedure-level; semicolons are explicit here because these are not wrapped by the Statement production *)
ParameterDeclaration ::= ":" "PARAMETERS" IdentifierList ";"
DefaultParameterDeclaration ::= ":" "DEFAULT" DefaultParameterPair {"," DefaultParameterPair} ";" (* Multiple pairs on one :DEFAULT line are valid; one pair per :DEFAULT line is preferred style *)

(* Parameter default values — identifier/expression pairs *)
DefaultParameterPair ::= Identifier "," Expression

(* Conditional statements *)
ConditionalStatement ::= IfStatement {Statement} [ElseBlock] EndIfStatement
IfStatement ::= ":" "IF" Expression ";"
ElseBlock ::= ":" "ELSE" ";" {Statement}
EndIfStatement ::= ":" "ENDIF" ";"

(* Loop statements *)
LoopStatement ::= WhileLoop | ForLoop
WhileLoop ::= WhileStatement {Statement} EndWhileStatement
WhileStatement ::= ":" "WHILE" Expression ";"
EndWhileStatement ::= ":" "ENDWHILE" ";"
ExitWhileStatement ::= ":" "EXITWHILE" ";"
ForLoop ::= ForStatement {Statement} NextStatement
ForStatement ::= ":" "FOR" Identifier ":=" Expression ":" "TO" Expression [":" "STEP" Expression] ";"
NextStatement ::= ":" "NEXT" ";"
ExitForStatement ::= ":" "EXITFOR" ";"
LoopContinue ::= ":" "LOOP" ";" (* Represents a 'continue' for the current loop iteration *)

(* Switch case statements *)
SwitchStatement ::= BeginCaseStatement CaseBlock {CaseBlock} [OtherwiseBlock] EndCaseStatement (* At least one CASE is required *)
BeginCaseStatement ::= ":" "BEGINCASE" ";"
CaseBlock ::= CaseStatement {Statement} [ExitCaseStatement] (* :EXITCASE, when present, is the last statement of the branch, directly in the branch body. A statement after it, or an :EXITCASE nested inside :IF or another block, is rejected. *)
CaseStatement ::= ":" "CASE" Expression ";"
OtherwiseBlock ::= OtherwiseStatement {Statement} [ExitCaseStatement]
OtherwiseStatement ::= ":" "OTHERWISE" ";"
EndCaseStatement ::= ":" "ENDCASE" ";"
ExitCaseStatement ::= ":" "EXITCASE" ";"

(* Error handling statements *)
ErrorHandlingStatement ::= TryBlock (* For :TRY/:CATCH/:FINALLY structure *)
TryBlock ::= TryStatement Statement {Statement} (CatchBlock [FinallyBlock] | FinallyBlock) EndTryStatement (* TRY body requires >=1 statement; at least one of CATCH or FINALLY is required *)
TryStatement ::= ":" "TRY" ";"
CatchBlock ::= CatchStatement {Statement} (* CATCH body allows zero or more statements *)
CatchStatement ::= ":" "CATCH" ";"
FinallyBlock ::= FinallyStatement Statement {Statement} (* FINALLY body requires >=1 statement *)
FinallyStatement ::= ":" "FINALLY" ";"
EndTryStatement ::= ":" "ENDTRY" ";"

(* Legacy :ERROR handler — the last section of a procedure, running to :ENDPROC *)
ErrorHandler ::= ErrorMarker Statement {Statement} [ResumeStatement] (* The statements BEFORE :ERROR are the protected region. The statements after it are the handler body, which runs only when a protected statement fails. The handler body requires >=1 statement. A handler placed first protects nothing: the code after it is handler code and never runs on the success path. *)
ErrorMarker ::= ":" "ERROR" ";"
ResumeStatement ::= ":" "RESUME" ";" (* The last statement of the handler. With it, every failing protected statement runs the handler, and execution continues with the statement after the one that failed. Without it, the first failure runs the handler and the procedure ends. A procedure that uses :RESUME without an :ERROR handler does not compile. *)

(* Declaration statements *)
DeclarationStatement ::= (
    ParametersStatement |
    DeclareStatement |
    DefaultStatement |
    PublicStatement |
    IncludeStatement
)
ParametersStatement ::= ":" "PARAMETERS" IdentifierList (* Must appear before any other statements *)
DeclareStatement ::= ":" "DECLARE" IdentifierList (* Regular statement — can appear anywhere *)
DefaultStatement ::= ":" "DEFAULT" DefaultParameterPair {"," DefaultParameterPair} (* Must immediately follow :PARAMETERS *)
PublicStatement ::= ":" "PUBLIC" IdentifierList (* Regular statement — can appear anywhere *)
IncludeStatement ::= ":" "INCLUDE" IncludeTarget (* Resolved as a textual paste; place early for clarity *)
IncludeTarget ::= Identifier | QualifiedIdentifier | StringLiteral (* quoted targets also occur: :INCLUDE "ScriptName"; *)
QualifiedIdentifier ::= Identifier {"." Identifier}

(* Logic statements *)
LogicStatement ::= Expression | ReturnStatement (* Assignments and function calls are expressions — see AssignmentExpression and FunctionCall *)
ReturnStatement ::= ":" "RETURN" [Expression] (* Inside a Constructor, :RETURN cannot include an expression — bare :RETURN; only *)

(* Function calls *)
FunctionCall ::= DirectFunctionCall | IndirectFunctionCall
DirectFunctionCall ::= Identifier "(" [ArgumentList] ")"
IndirectFunctionCall ::= Identifier "(" StringLiteral ["," ArrayLiteral] ")" (* Canonical indirect call pattern for DoProc / ExecFunction *)
ArgumentList ::= Expression {"," Expression}

(* Comment statements *)
CommentStatement ::= "/*" {Character} ";" (* A comment runs from "/*" to the first ";". Single-line and multi-line comments are the same syntax: a multi-line comment simply contains embedded newlines. Exception: the exact forms "/*@private;" and "/*@protected;" on the line immediately before :PROCEDURE are access modifiers, not regular comments — see AccessModifier. *)

(* Special structures *)
LabelStatement ::= ":" ("LABEL" Identifier {Identifier} | MashedLabelName) (* Accepted forms include :LABEL Name; and :LABELName; *)
MashedLabelName ::= "LABEL" Identifier
RegionBlock ::= RegionStart {Character} RegionEnd (* Keyword-based regions :REGION / :ENDREGION *)
RegionStart ::= ":" "REGION" Identifier ";"
RegionEnd ::= ":" "ENDREGION" ";"
InlineCodeBlock ::= InlineCodeStart [Program] InlineCodeEnd (* Body is captured verbatim up to the first :ENDINLINECODE; with a semicolon and re-parsed as a standalone SSL unit isolated from the host script's procedures, declarations, and labels *)
InlineCodeStart ::= ":" "BEGININLINECODE" (Identifier | QuotedIdentifier) ";" (* Name is required — bare identifier or non-empty double- or single-quoted string *)
QuotedIdentifier ::= '"' Character {Character} '"' | "'" Character {Character} "'" (* Non-empty double- or single-quoted name; empty quotes ("", '') and bracket strings ([...]) are not accepted as inline code names *)
InlineCodeEnd ::= ":" "ENDINLINECODE" ";"
BranchStatement ::= Identifier "(" StringLiteral ")" (* Generic branch/control flow pattern *)

(* Database Integration *)
DatabaseStatement ::= DatabaseFunctionCall
DatabaseFunctionCall ::= Identifier "(" StringLiteral ["," Expression] {"," Expression} ")" (* Database functions take a SQL string plus optional additional arguments such as friendly names, flags, and parameter arrays *)
DatabaseParameter ::= "?" Identifier "?" | "?" (* Parameter placeholders inside SQL string arguments of DatabaseFunctionCall — ?Name? for SQLExecute named params, ? for positional params in RunSQL/LSearch/etc. *)

(* Object-oriented statements specific to SSL classes/UDOs *)
ObjectCreation ::= BuiltInClassInstantiation | DynamicObjectCreation | UserDefinedObjectCreation | AnonymousObjectCreation
BuiltInClassInstantiation ::= Identifier "{" [ArgumentList] "}"
DynamicObjectCreation ::= "CreateUdObject" "(" ")"
UserDefinedObjectCreation ::= "CreateUdObject" "(" StringLiteral ["," ArrayLiteral] ")"
AnonymousObjectCreation ::= "CreateUdObject" "(" ArrayLiteral ")"
MemberReceiver ::= Identifier | PropertyAccess | MethodCall | ArrayAccess | FunctionCall | MeLiteral | BaseAccess | "(" Expression ")" (* Any postfix expression that can appear before ":" in member access — this production is left-recursive; implementations resolve via precedence climbing or iterative parsing *)
MethodCall ::= MemberReceiver ":" Identifier "(" [ArgumentList] ")" (* Object:Method() — distinguished from PropertyAccess by presence of parentheses; receiver can be any postfix expression, enabling chaining like obj:Method():Prop *)

(* Expressions *)
Expression ::= AssignmentExpression | OrExpression (* Assignment has the lowest precedence *)
AssignmentExpression ::= AssignmentTarget AssignmentOperator Expression (* Right-associative and value-producing: the expression evaluates to the stored value. sStatus := sDefault := "PENDING" assigns to sDefault, then to sStatus. (i += 1) <= nCount compares the updated value. *)
AssignmentTarget ::= VariableAccess | PropertyAccess | ArrayAccess (* Storable targets only: variables, properties, and elements of storable values; a bare literal, function result, or other non-storable left side is rejected *)
AssignmentOperator ::= ":=" | "+=" | "-=" | "*=" | "/=" | "^=" | "%="
OrExpression ::= AndExpression {".OR." AndExpression} (* .OR. — lowest logical precedence *)
AndExpression ::= ComparisonExpression {".AND." ComparisonExpression} (* .AND. — binds tighter than .OR. *)
ComparisonExpression ::= RelationalExpression {(EqualityOperator | ContainmentOperator) RelationalExpression}
EqualityOperator ::= "=" | "==" | "!=" | "<>" | "#" (* "=" is loose equality (prefix match for strings); "==" is strict equality; "#", "<>", "!=" are equivalent not-equals (negate ==, not =) *)
ContainmentOperator ::= "$" (* containment: left $ right is .T. if left found inside right *)
RelationalExpression ::= ShiftExpression {RelationalOperator ShiftExpression}
RelationalOperator ::= "<" | ">" | "<=" | ">="
ShiftExpression ::= ArithmeticExpression {ShiftOperator ArithmeticExpression}
ArithmeticExpression ::= Term {AdditiveOperator Term}
AdditiveOperator ::= "+" | "-"
Term ::= Factor {MultiplicativeOperator Factor}
MultiplicativeOperator ::= "*" | "/" | "%"
Factor ::= PowerOperand [PowerOperator Factor] (* Right-associative: 2^3^2 = 2^(3^2) = 512 *)
PowerOperator ::= "^" | "**" (* Both forms are equivalent for exponentiation *)
PowerOperand ::= [UnaryOperator] Primary
UnaryOperator ::= "+" | "-" | "!" | ".NOT."

(* Bitwise operations — SSL uses function call syntax, not infix operators *)
(* << and >> are infix shift operators, integrated into the expression precedence chain above *)
ShiftOperator ::= "<<" | ">>"
BitwiseOperation ::= "_AND" "(" Expression "," Expression ")" |
                    "_OR" "(" Expression "," Expression ")" |
                    "_XOR" "(" Expression "," Expression ")" |
                    "_NOT" "(" Expression ")"

(* Primary expressions *)
Primary ::=
    Literal |
    VariableAccess |
    PropertyAccess |     (* Object:Property syntax for UDOs and system objects *)
    ArrayAccess |
    FunctionCall |
    BitwiseOperation |
    "(" Expression ")" |
    IncrementExpression |
    MeLiteral |          (* Me — reference to the current class instance *)
    BaseAccess |         (* Base:Member — reference to the parent class for inherited member access *)
    MethodCall |         (* Object:Method() syntax *)
    ObjectCreation       (* CreateUdObject() and built-in class instantiation *)

IncrementExpression ::= IncrementTarget ("++" | "--") | ("++" | "--") IncrementTarget (* Applies to variables, properties, and array elements *)
IncrementTarget ::= Identifier | PropertyAccess | ArrayAccess
VariableAccess ::= Identifier
MeLiteral ::= "Me" (* Case-insensitive; reference to the current class instance; used as Me:Method() or Me:Property *)
BaseAccess ::= "Base" ":" Identifier ["(" [ArgumentList] ")"] (* Case-insensitive; Base must always be followed by a member name; it cannot stand alone *)
PropertyAccess ::= MemberReceiver ":" Identifier (* SSL uses colon for property access — receiver can be any postfix expression, enabling chaining like obj:prop:subprop *)
ArrayAccess ::= IndexableExpression ArraySubscript (* General 1-based indexing — supports aItems[1], oObj:Items[1], GetRows()[1], "abc"[1], {"a", "b"}[1]; this production is left-recursive through IndexableExpression *)
IndexableExpression ::= VariableAccess | PropertyAccess | MethodCall | FunctionCall | StringLiteral | ArrayLiteral | MeLiteral | BaseAccess | "(" Expression ")"
ArraySubscript ::= "[" Expression {"," Expression} "]" | "[" Expression "]" {("[" Expression "]")} (* Supports arr[1,2] and arr[1][2] *)

(* Literals *)
Literal ::= NumberLiteral | StringLiteral | BooleanLiteral | ArrayLiteral | NilLiteral | CodeBlockLiteral
NumberLiteral ::= IntegerPart [DecimalPart [Exponent]] | DecimalPart (* Scientific notation requires both an integer part and a decimal part: '7.0e2' and '0.5e1' work, '7e2' and '.5e1' do not; leading-dot decimals like '.5' work without an exponent *)
IntegerPart ::= Digit {Digit}
DecimalPart ::= "." Digit {Digit} (* Ensures at least one digit after the decimal point *)
Exponent    ::= ("e" | "E") ["+" | "-"] Digit {Digit} (* Either sign is optional; the decimal part before the exponent is not *)

StringLiteral ::= '"' {Character} '"' | "'" {Character} "'" | BracketString (* Double-quoted, single-quoted, or bracket strings; no escape sequences — backslashes are literal *)
BracketString ::= "[" {BracketChar} "]" (* Bracket strings allow one level of nesting: [[a]b] yields the string [a]b. An inner "[" opens a nested span that consumes characters until its paired "]", then the outer "]" closes the string. Deeper nesting is not supported. *)
BooleanLiteral ::= ".T." | ".F." (* Case-insensitive: .t. and .f. are also valid. .T./.F. are the canonical forms *)
ArrayLiteral ::= "{" [ExpressionList] "}" (* Nested arrays are naturally supported since Expression includes ArrayLiteral; mixed content like {1, {2,3}, "x"} is valid *)
NilLiteral ::= "NIL" (* Case-insensitive: nil, Nil, etc. are also valid *)
CodeBlockLiteral ::= "{|" IdentifierList "|" Expression "}" (* At least one parameter required; e.g. {|x| x*x} *)


(* Lists *)
IdentifierList ::= Identifier {"," Identifier}
ExpressionList ::= Expression {"," Expression}

(* Basic elements *)
Identifier ::= (Letter | "_") {Letter | Digit | "_"}
Letter ::= "A" | "B" | ... | "Z" | "a" | "b" | ... | "z"
Digit ::= "0" | "1" | ... | "9"
Character ::= Letter | Digit | Symbol (* Define Symbol appropriately, excluding delimiter of current context *)
Symbol ::= (* Any printable character, specific exclusions depend on context like string delimiters *)
Newline ::= "\n" | "\r\n" | "\r" (* Line termination characters *)
```

## Notes on the Grammar

1. **Hungarian Notation**: While not explicitly defined in the grammar, SSL uses Hungarian notation for variable naming (e.g., `sName`, `nValue`, `bIsValid`).

2. **Case Sensitivity**: SSL keywords are case-sensitive and must be UPPERCASE (e.g., `:IF` not `:if`). Identifiers and function names are case-insensitive. SSL literals (`.T.`, `.F.`, `NIL`) and class-context forms (`Me`, `Base`, `Constructor`) are also case-insensitive.

3. **Statement Termination**: All statements in SSL are terminated with a semicolon (`;`).

4. **Property Access**: SSL uses a colon (`:`) for property access rather than the more common dot notation.

5. **Logical Literals**: Boolean values true and false are represented as `.T.` and `.F.` with surrounding periods.

6. **Increment/Decrement**: The language supports both prefix and postfix increment/decrement operators.

7. **Block Structure**: Control structures like conditionals and loops follow a block-based structure with explicit end markers (`:ENDIF`, `:ENDWHILE`, etc.).

8. **Comments**: Comments in SSL start with `/*` and end at the first semicolon `;`, rather than using traditional comment delimiters like `*/`. **A semicolon inside comment text will prematurely end the comment** — never include `;` within comment text. Comments are classified as:

    - **Single-line comments**: Comments that appear entirely on one line (e.g., `/* This is a comment ;`)
    - **Block comments**: Comments that span multiple lines (e.g., `/* This is a \n multi-line comment ;`)
    - **IDE folding comments**: Comments like `/* region` that provide editor folding hints (not language constructs)

    **Access modifiers are not comments.** `/*@private;` and `/*@protected;` use comment syntax, but SSL reads them as the visibility of the procedure on the next line. They must be written exactly so: no space after `/*`, a lowercase name, and on the line immediately before `:PROCEDURE` with no blank line between. Any other spelling or placement is an ordinary comment, and the procedure stays public. They have no effect on class methods. See `AccessModifier` in the grammar.

9. **Regions**: SSL supports functional regions for code templating:
    - **Functional regions**: `:REGION identifier; ... :ENDREGION;` - stored at runtime for dynamic code retrieval
    - **IDE folding regions**: `/* region description; ... /* endregion;` - editor folding markers, not language constructs. Closers are nameless (`/* endregion;`); nested regions pair last-opened-first-closed (LIFO), and any text after `endregion` is prose, never a name to match.

10. **Database Integration**: Database queries are typically represented as string literals. Parameters in database statements can be represented as `?PARAMETER?` (named parameters) or simply `?` (positional parameters).

11. **For Loop Structure**: For loops require an immediate iterator assignment (`:FOR i := 1 :TO 10;`) which cannot be set outside the loop declaration. The loop terminator is `:NEXT`, not `:ENDFOR`. Although `:ENDFOR` is a reserved word, it is not usable — writing it is rejected as a syntax error.

12. **Array and String Indexing**: Multi-dimensional arrays can be accessed using comma notation `array[1,2]` or chained bracket notation `array[1][2]`. Subscripting applies to variables, properties, call results, and array or string literals (`oObj:Items[1]`, `GetRows()[1]`, `"abc"[1]`, `{"a", "b"}[1]`). Indexing is 1-based (the first element or character is at index 1, not 0).

13. **Date Values**: SSL has no date literal syntax. Dates are created via functions such as `CToD(sDateString)`, `DateFromNumbers(vYear, vMonth, vDay, ...)`, `Today()`, and `Now()`. Brace-delimited forms like `{2026, 3, 23}` are array literals, not dates.

14. **Scientific Notation**: Number literals can include scientific notation using 'e' or 'E' followed by an optional sign (`+` or `-`) and exponent. The formats `1.23e5`, `4.56E-3`, `9.0E+1`, and `0.5e1` are supported, while formats without a decimal point before the 'e' (`7e2`, `9E+1`) or with a leading decimal point without a zero (`.5e1`) are not supported.

15. **Function Calls**: Functions are called using two primary patterns:

    - Direct call: `functionName(param1, param2)`
    - Indirect call: `indirectFunction("functionName", {param1, param2})`

16. **Parameter Passing**: Parameters are passed positionally as an array. To skip parameters, use adjacent commas with no intervening spaces: `indirectFunction("function", {param1,,param3})`. Trailing optional parameters can be omitted entirely.

17. **Default Parameters**: Default values for parameters can be specified using the `:DEFAULT` keyword after the `:PARAMETERS` declaration.

18. **Object Creation**: Objects are created using constructor functions and properties are accessed using colon notation: `object:property`.

19. **Error Handling**: SSL supports both legacy error handling with `:ERROR` and structured exception handling with `:TRY`/`:CATCH`/`:FINALLY`/`:ENDTRY`. `:ERROR` is the last section of a procedure: it protects the statements **before** it, and the statements after it, up to `:ENDPROC`, are the handler. A handler placed first protects nothing. `:RESUME`, when used, is the last statement of the handler.

20. **Labels and Branching**: SSL supports legacy `:LABEL` and `Branch()` for label-based branching. The `StringLiteral` argument should typically be of the format `"LABEL actualLabelName"`. Labels are local to one procedure or script body, and a target must match the stored label text exactly, including case and whitespace (spaces and tabs inside `:LABEL` text are significant). A literal target that matches no label fails to compile. Only a single- or double-quoted literal target jumps: a computed target (any variable, expression, or bracket-delimited string `[...]`) never matches a label and falls through silently. An `:ERROR` handler can branch back to a label in the body; branching from the body into the handler raises at run time. Structured control flow is generally preferred when it expresses the logic clearly.

21. **Dynamic Code**: SSL supports dynamic code execution through dynamic execution functions and code blocks.

22. **Inline Code and Regions**: Special blocks for storing and retrieving code snippets or raw text can be created using `:BEGININLINECODE`/`:ENDINLINECODE` and `:REGION`/`:ENDREGION`. Both capture their body text verbatim (including whitespace before the closing keyword) and end at their respective closer with its semicolon; `:BEGININLINECODE` bodies are isolated from the host script's procedures, declarations, and labels. `:REGION` requires a bare identifier name (no quotes or spaces).

23. **String Delimiters**: Strings can be delimited using double quotes (`"`), single quotes (`'`), or brackets (`[text]`). SSL has no escape sequences — backslashes are literal characters.

24. **String Operators**: `+` concatenates two strings. `-` trims trailing spaces from the left operand, then concatenates. `$` tests containment (`left $ right` returns `.T.` if left is found inside right). `=` is loose (prefix) equality and `==` is exact equality (see note 26).

25. **Assignment Operators**: In addition to the standard assignment operator (`:=`), SSL supports compound assignment operators (`+=`, `-=`, `*=`, `/=`, `%=`, `^=`). Assignment is an expression with the lowest precedence. It is right-associative and evaluates to the stored value, so `sStatus := sDefault := "PENDING";` is valid. Targets are variables, properties (`oTask:Status`), and array elements (`aItems[1]`).

26. **Object-Oriented Programming**: SSL supports class definitions with inheritance and methods using the `:CLASS`, `:INHERIT`, and `:PROCEDURE` keywords. A class definition encompasses the script in which it is declared, and there is no explicit `:ENDCLASS` keyword; the class structure ends with the file. One class per file (enforced by the language). A file is either a class OR a script, never both. Built-in classes use curly-brace instantiation (`Email{}`, `SSLDataset{}`); user-defined classes use `CreateUdObject("Category.ClassName")`, where the name is the category-qualified class script name.

27. **Comparison Operators**: `=` is loose equality (for strings: returns `.T.` if right is empty or if left starts with right; for numbers: exact). `==` is strict equality. `!=` is the preferred not-equals operator; `<>` and `#` are equivalent but not preferred. All three negate `==` (strict), not `=` (loose) — so for strings, `=` and `!=` are **not logical opposites**. The operators `===` and `!==` are not supported. `$` is containment: `left $ right` returns `.T.` if left is found inside right.

28. **Bitwise Operations**: Bitwise operations are performed using function call syntax (`_AND()`, `_OR()`, `_XOR()`, `_NOT()`), not infix operators. Only `<<` and `>>` are infix shift operators.

29. **BEGINCASE Multi-Match Behavior**: `:BEGINCASE` is not a value-matching switch. Each `:CASE` evaluates its own boolean expression. Without `:EXITCASE`, later `:CASE` expressions are still evaluated and additional matching bodies may execute. `:OTHERWISE` executes only if no earlier `:CASE` body ran, even if a matching `:CASE` omitted `:EXITCASE`. At least one `:CASE` block is required.

30. **TRY/CATCH/FINALLY**: At least one of `:CATCH` or `:FINALLY` is required. Bare `:TRY`...`:ENDTRY` without either is rejected. `:EXITFOR`, `:EXITWHILE`, `:LOOP`, and `:RETURN` are rejected inside `:FINALLY` blocks.

## Implementation Considerations for Formatting Tools

When implementing a formatter for SSL, consider the following specifics that may not be explicitly defined in the grammar but affect code readability:

1. **Indentation**: Code blocks within control structures (`:IF`/`:ENDIF`, `:WHILE`/`:ENDWHILE`, etc.) should be indented consistently. Tabs are preferred; spaces are also accepted (4-space width when used).

2. **Alignment**: Parameters in multi-line function calls or array declarations are often aligned for readability.

3. **Empty Lines**: Use empty lines to separate logical sections of code, particularly between procedure definitions.

4. **Line Length**: Break long lines at logical points (typically around 90 characters), especially for:

    - Long parameter lists in function calls
    - Complex logical expressions
    - SQL queries
    - Array declarations

5. **SQL Formatting**: SQL statements embedded in strings should follow SQL formatting conventions, with clauses (SELECT, FROM, WHERE) aligned and properly indented.

6. **Comment Alignment**: End-of-line comments should be aligned at a consistent column position when appearing on consecutive lines.

7. **Section Headers**: Consider preserving region markers and section headers as structural elements of the code.

8. **Access Modifiers**: Treat `/*@private;` and `/*@protected;` as code, not as comments. Never add a space after `/*`, change the case of the name, reflow it, or insert a blank line between it and the `:PROCEDURE` line that follows. Any of these changes makes the procedure public.

9. **Special Case Handling**: Take special care with:
    - String concatenation operators
    - Spacing around property access colons
    - Logical operators preceded by dots (`.AND.`, `.OR.`, `.NOT.`, `.T.`, `.F.`) — never glue a dot directly after an identifier, whole number, or colon keyword (`nA.AND.nB`, `0.AND.b`, `:IF.NOT.b`, `:RETURN.T.`), because SSL absorbs the dot into the preceding token; formatters leave glued forms as written so broken code is not silently turned into running code
    - Increment/decrement operators which should not have spaces
