//! Many distances and searches at once, on 1, 4 and every core, for `compare/parallel.mjs`, which writes the lists this
//! reads and reads the line of JSON this prints. `RapidFuzz`'s crate has no threads of its own, so the same rows are
//! shared over the same number of threads here.

use std::sync::Mutex;
use std::time::Instant;
use std::{env, fs, thread};

use ludishtein::{distance_table, Matcher};
use rapidfuzz::distance::levenshtein;

fn lines(folder: &str, name: &str) -> Vec<String> {
    fs::read_to_string(format!("{folder}/{name}.txt")).expect("a list").lines().map(String::from).collect()
}

// The best of three after one that is not timed, in milliseconds, and what the last one summed to.
fn timed(mut run: impl FnMut() -> u64) -> (f64, u64) {
    let mut sum = run();
    let mut best = f64::INFINITY;
    for _ in 0..3 {
        let started = Instant::now();
        sum = run();
        best = best.min(started.elapsed().as_secs_f64() * 1000.0);
    }
    (best, sum)
}

fn rapid_table(queries: &[String], choices: &[String], threads: usize) -> Vec<usize> {
    let columns = choices.len();
    let mut out = vec![0; queries.len() * columns];
    // Lots of a part of a row at most, so that one query can be shared too.
    let lot = (out.len() / (threads * 8)).clamp(1, columns);
    {
        let lots =
            Mutex::new(out.chunks_mut(columns).enumerate().flat_map(|(row, places)| {
                places.chunks_mut(lot).enumerate().map(move |(at, part)| (row, at * lot, part))
            }));
        let work = || loop {
            let next = lots.lock().expect("no panic").next();
            let Some((row, from, part)) = next else { return };
            let held = levenshtein::BatchComparator::new(queries[row].chars());
            for (place, choice) in part.iter_mut().zip(&choices[from..]) {
                *place = held.distance(choice.chars());
            }
        };
        thread::scope(|scope| {
            for _ in 1..threads {
                scope.spawn(work);
            }
            work();
        });
    }
    out
}

fn main() {
    let folder = env::args().nth(1).expect("the folder of the lists");
    let words = lines(&folder, "words");
    let cores = thread::available_parallelism().map_or(1, |count| count.get());
    let mut results = Vec::new();
    let mut add = |task: &str, name: &str, threads: usize, (time, sum): (f64, u64)| {
        results
            .push(format!(r#"{{"task":"{task}","name":"{name}","threads":{threads},"time":{time:.4},"sum":{sum}}}"#));
    };
    let total = |table: Vec<usize>| table.iter().map(|&one| one as u64).sum();
    for threads in [1, 4, cores] {
        for count in [1, 100, 1000] {
            let queries = &lines(&folder, "queries")[..count];
            let task = format!("table {count}");
            add(&task, "ludishtein", threads, timed(|| total(distance_table(queries, &words, threads))));
            add(&task, "rapidfuzz", threads, timed(|| total(rapid_table(queries, &words, threads))));
        }
        let matcher = Matcher::new(&words);
        for (count, name) in [(1000, "queries"), (100_000, "many")] {
            let queries = &lines(&folder, name)[..count];
            let found =
                |all: Vec<Option<ludishtein::Match>>| all.iter().flatten().map(|one| one.distance as u64 + 1).sum();
            add(
                &format!("closest {count}"),
                "ludishtein",
                threads,
                timed(|| found(matcher.closest_many(queries, 2, threads))),
            );
        }
    }
    println!("[{}]", results.join(","));
}
