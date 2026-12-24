# Benchmarks of the Rust version

These compare ludishtein-match with the other Rust crates that do the same jobs. Run them from the `rust` folder:

```sh
cargo run --release --manifest-path benchmark/Cargo.toml -- pairs limits list duplicates scores ranking edits
```

- To use real words, add `words --words` and a file with one word on each line. The top of [src/main.rs](src/main.rs) lists every option and says how the benchmarks stay fair.
- On an x86 processor, put `RUSTFLAGS="-C target-cpu=native"` before the command. Some of the crates are faster with it.
- To run them on GitHub's x86-64 Linux machine: `gh workflow run rust.yml -f benchmark=true`. The results are in the log and are kept as an artifact. Do not put them in one table with results from another machine.

## Which crates take part

Every crate whose public documentation shows a function for the job, used the fastest way that the documentation gives. One that has only some of the measures takes part in those. These are left out:

| Crate | Why |
|---|---|
| `fuzzengine` | Its ratio is a different formula, as its documentation says |
| `matchr-rs` | It always changes case and accents first |
| `sesdiff` and other crates that show a difference | They do not give the shortest list of edits with replacements |
| `edlib_rs` | It compiles the C++ library Edlib, which is in the C++ benchmarks |
| `bio` | A general aligner for DNA and proteins |
| `natural`, only its Jaro-Winkler function | It panics on some short strings |

`fuzzywuzzy` and `fuzzy-score` count the letters in common as Python's `difflib` does, so some of their scores differ. The results show how many.
