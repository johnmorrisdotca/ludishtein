//! The crates take turns, and the processor time of each turn is measured.

use std::collections::HashSet;
use std::ops::Range;
use std::time::Duration;

/// One crate at one benchmark.
pub struct Package<'a, T> {
    pub name: &'static str,
    /// Its results for some of the queries.
    pub run: Box<dyn Fn(Range<usize>) -> Vec<T> + 'a>,
    /// How long making the list ready took.
    pub ready: Option<Duration>,
}

pub struct Timing {
    pub name: &'static str,
    pub median: f64,
    pub low: f64,
    pub high: f64,
    pub ready: Option<Duration>,
    /// How many different queries it got.
    pub asked: usize,
    pub wrong: usize,
}

const TURNS: usize = 15;
const TURN: Duration = Duration::from_millis(4);
/// The least number of different pairs in a test of two strings, so that a processor cannot learn them.
pub const PAIRS: usize = 1_000;
/// The same for a crate that takes more than a millisecond for each, where that makes no difference.
const SLOW_PAIRS: usize = 100;

/// How long the processor has worked for this thread. What it does for other programs is not in it.
#[cfg(unix)]
pub fn worked() -> Duration {
    let mut time = libc::timespec { tv_sec: 0, tv_nsec: 0 };
    // SAFETY: the call only writes to `time`, which it is given whole.
    let failed = unsafe { libc::clock_gettime(libc::CLOCK_THREAD_CPUTIME_ID, &mut time) };
    assert_eq!(failed, 0, "no clock for the time of a thread");
    Duration::new(time.tv_sec as u64, time.tv_nsec as u32)
}

/// The time that has passed, where there is no such clock.
#[cfg(not(unix))]
pub fn worked() -> Duration {
    static START: std::sync::OnceLock<std::time::Instant> = std::sync::OnceLock::new();
    START.get_or_init(std::time::Instant::now).elapsed()
}

/// `wrong_of` gives how many of the results of some of the `count` queries are not right, with the name of the package
/// before them. Each package gets `least` different queries or more.
pub fn measure<T>(
    packages: &[Package<T>],
    count: usize,
    least: usize,
    wrong_of: impl Fn(&str, Range<usize>, &[T]) -> usize,
) -> Vec<Timing> {
    // How many queries fill a turn, from a first try that is not counted.
    let first_try = |package: &Package<T>| {
        let mut size = 1;
        loop {
            let started = worked();
            std::hint::black_box((package.run)(0..size));
            let took = worked() - started;
            if size == count || took >= TURN {
                // One that takes far longer than a turn is steady enough with fewer of them.
                let turns = match took {
                    took if took < 20 * TURN => TURNS,
                    took if took < Duration::from_secs(1) => 3,
                    _ => 1,
                };
                let slow = took > Duration::from_millis(1) * size as u32;
                let least = if slow { least.min(SLOW_PAIRS) } else { least };
                return if size * turns < least { (least.div_ceil(TURNS), TURNS) } else { (size, turns) };
            }
            size = (size * 2).min(count);
        }
    };
    let sizes: Vec<(usize, usize)> = packages.iter().map(first_try).collect();
    let mut times = vec![Vec::new(); packages.len()];
    let mut asked = vec![HashSet::new(); packages.len()];
    let mut wrong = vec![0; packages.len()];
    for turn in 0..TURNS {
        for (i, package) in packages.iter().enumerate() {
            let (size, turns) = sizes[i];
            if turn >= turns {
                continue;
            }
            let from = turn * size % (count - size + 1);
            let started = worked();
            let mut runs = 0;
            let mut answers = Vec::new();
            while runs == 0 || (worked() - started) < TURN {
                answers = std::hint::black_box((package.run)(from..from + size));
                runs += 1;
            }
            times[i].push((worked() - started).as_nanos() as f64 / (runs * size) as f64);
            asked[i].extend(from..from + size);
            wrong[i] += wrong_of(package.name, from..from + size, &answers);
        }
    }
    let results = packages.iter().enumerate().map(|(i, package)| {
        let times = &mut times[i];
        times.sort_by(f64::total_cmp);
        Timing {
            name: package.name,
            median: times[times.len() / 2],
            low: times[0],
            high: times[times.len() - 1],
            ready: package.ready,
            asked: asked[i].len(),
            wrong: wrong[i],
        }
    });
    results.collect()
}

pub fn differences<T: PartialEq>(found: &[T], right: &[T]) -> usize {
    found.iter().zip(right).filter(|(a, b)| a != b).count() + found.len().abs_diff(right.len())
}
