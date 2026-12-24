---
"neverthrow": patch
---

Declare `asyncAndThrough` on the `IResult` interface, mirroring the overloads already implemented by `Ok` (and `Err`). This makes the interface match the implemented API, consistent with `andThrough`, `asyncAndThen`, and `asyncMap`.
