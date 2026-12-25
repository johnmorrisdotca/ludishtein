// Many answers in one call, shared over threads. The calling thread does the first ones and times them, and starts
// others only when what is left is worth it. The answers are those of one thread, in the same order.

use alloc::vec::Vec;
use std::sync::Mutex;
use std::thread;
use std::time::{Duration, Instant};

use crate::{Match, Matcher};

// How long the calling thread works before it estimates what is left, and what it costs to start one more thread.
const PROBE: Duration = Duration::from_micros(100);
const START: Duration = Duration::from_micros(30);
// How many lots each thread gets, so that a slow core does not hold up the rest.
const LOTS: usize = 8;

/// Fills `out`, whose places are numbered from 0, on up to `threads` threads. 0 is one for each core.
pub(crate) fn shared<T: Send>(out: &mut [T], threads: usize, work: impl Fn(usize, &mut [T]) + Sync) {
    let cores = thread::available_parallelism().map_or(1, |count| count.get());
    let most = if threads == 0 { cores } else { threads.min(cores) };
    let total = out.len();
    let started = Instant::now();
    let mut done = 0;
    let mut step = 1;
    while done < total && (most == 1 || started.elapsed() < PROBE) {
        let to = if most == 1 { total } else { total.min(done + step) };
        work(done, &mut out[done..to]);
        done = to;
        step *= 2;
    }
    let left = total - done;
    if left == 0 {
        return;
    }
    let count = most.min(left);
    let remaining = started.elapsed().as_secs_f64() / done as f64 * left as f64;
    if remaining - remaining / count as f64 <= 2.0 * START.as_secs_f64() * count as f64 {
        work(done, &mut out[done..]);
        return;
    }
    let lot = (left / (count * LOTS)).max(1);
    let lots = Mutex::new(out[done..].chunks_mut(lot).enumerate());
    let run = || loop {
        // Taken in its own statement, so that the lock is let go before the work.
        let next = lots.lock().map(|mut lots| lots.next());
        match next {
            Ok(Some((at, places))) => work(done + at * lot, places),
            _ => return,
        }
    };
    thread::scope(|scope| {
        for _ in 1..count {
            scope.spawn(run);
        }
        run();
    });
}

/// Applies a measure to every query with every choice, on several threads. Needs the `threads` feature.
///
/// The result has `queries.len() * choices.len()` values, row by row: that of query `r` and choice `c` is at
/// `r * choices.len() + c`. `threads` is the most threads to use, and 0 is one for each core. No more are used than
/// there are cores, and none are started for a small table.
///
/// # Examples
///
/// ```
/// use ludishtein::{distance, score_table};
///
/// let table = score_table(distance, &["comit", "psh"], &["commit", "push"], 0);
/// assert_eq!(table, [1, 5, 6, 1]);
/// ```
///
/// # Panics
///
/// Panics if the table has more values than a `usize` can count, or if `measure` panics.
pub fn score_table<Q, C, V>(
    measure: impl Fn(&str, &str) -> V + Sync,
    queries: &[Q],
    choices: &[C],
    threads: usize,
) -> Vec<V>
where
    Q: AsRef<str> + Sync,
    C: AsRef<str> + Sync,
    V: Clone + Default + Send,
{
    let columns = choices.len();
    let cells = queries.len().checked_mul(columns).expect("the table is too large");
    let mut out = alloc::vec![V::default(); cells];
    shared(&mut out, threads, |from, places| {
        for (at, place) in places.iter_mut().enumerate() {
            let cell = from + at;
            *place = measure(queries[cell / columns].as_ref(), choices[cell % columns].as_ref());
        }
    });
    out
}

impl Matcher {
    /// [`closest`](Self::closest) for many queries, on several threads. Needs the `threads` feature.
    ///
    /// `threads` is the most threads to use, and 0 is one for each core. No more are used than there are cores, and none
    /// are started for a few queries. The answers are in the order of the queries.
    ///
    /// # Examples
    ///
    /// ```
    /// use ludishtein::Matcher;
    ///
    /// let matcher = Matcher::new(&["commit", "push"]);
    /// let found = matcher.closest_many(&["comit", "psh", "xyzzy"], 2, 0);
    /// assert_eq!(found.iter().map(|one| one.map(|found| found.index)).collect::<Vec<_>>(), [Some(0), Some(1), None]);
    /// ```
    #[must_use]
    pub fn closest_many<Q: AsRef<str> + Sync>(
        &self,
        queries: &[Q],
        max: impl Into<Option<usize>>,
        threads: usize,
    ) -> Vec<Option<Match>> {
        let max = max.into();
        let mut out = alloc::vec![None; queries.len()];
        shared(&mut out, threads, |from, places| {
            for (place, query) in places.iter_mut().zip(&queries[from..]) {
                *place = self.closest(query.as_ref(), max);
            }
        });
        out
    }
}
