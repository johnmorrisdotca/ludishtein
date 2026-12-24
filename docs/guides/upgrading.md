---
title: "Upgrading"
section: upgrading
order: 51
description: "What a new version may change, and what it will not."
---

This is the first version, so there is nothing to migrate. If you use another package now, see [Migrating from another package](coming-from-another-package.md).

Versions follow [semantic versioning](https://semver.org/).

| Version | What it may do |
|---|---|
| 1.0.**1** | Run faster, use less memory, or correct a wrong result. |
| 1.**1**.0 | Add a function or an option. Your code keeps working. |
| **2**.0.0 | Remove something, change the form of a result, or drop support for an old version of Node. |

These count as part of the public API:

- the distances and the scores;
- which of two equally close words comes first;
- the kind of error a wrong argument throws.

The text of an error message does not. Check for `RangeError`, not for the message.

The [changelog](https://github.com/johnmorrisdotca/ludishtein-match/blob/main/CHANGELOG.md) lists every change.
