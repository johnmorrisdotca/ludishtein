//! The results as text or as JSON.

use crate::measure::Timing;

pub struct Report {
    json: bool,
    tasks: Vec<String>,
}

impl Report {
    pub fn new(json: bool) -> Self {
        Self { json, tasks: Vec::new() }
    }

    pub fn add(&mut self, group: &str, task: &str, swaps: bool, results: &[Timing]) {
        if self.json {
            let results: Vec<String> = results.iter().map(json).collect();
            self.tasks.push(format!(
                r#"{{"group":"{group}","task":"{task}","swaps":{swaps},"unit":"ns","results":[{}]}}"#,
                results.join(",")
            ));
            return;
        }
        println!("\n{task}{}", if swaps { ", swaps as one edit" } else { "" });
        for one in results {
            let ready =
                one.ready.map_or(String::new(), |ready| format!("   ready in {}", time(ready.as_nanos() as f64)));
            let wrong = match one.wrong {
                0 => String::new(),
                wrong => format!("   {wrong} results differ{}", why(one.name)),
            };
            let note = note(one.name).map_or(String::new(), |note| format!("   {note}"));
            println!(
                "  {:30} {:>10}  {:>8.2}x   {} to {}, {} queries{ready}{wrong}{note}",
                one.name,
                time(one.median),
                one.median / results[0].median,
                time(one.low),
                time(one.high),
                one.asked
            );
        }
    }

    /// To be called after the last group.
    pub fn finish(self) {
        if self.json {
            println!("[\n{}\n]", self.tasks.join(",\n"));
        }
    }
}

fn json(one: &Timing) -> String {
    let Timing { name, median, low, high, ready, asked, wrong } = one;
    let ready = ready.map_or("null".into(), |ready| ready.as_nanos().to_string());
    let note = note(name).map_or(String::new(), |note| format!(r#","note":"{note}""#));
    let times = format!(r#""median":{median:.1},"low":{low:.1},"high":{high:.1},"ready":{ready}"#);
    format!(r#"{{"name":"{name}",{times},"asked":{asked},"wrong":{wrong}{note}}}"#)
}

fn time(nanoseconds: f64) -> String {
    match nanoseconds {
        n if n < 1e3 => format!("{n:.1} ns"),
        n if n < 1e6 => format!("{:.2} µs", n / 1e3),
        n => format!("{:.2} ms", n / 1e6),
    }
}

/// What to know about the times of a crate on this computer.
fn note(name: &str) -> Option<&'static str> {
    let plain = name == "triple_accel" && !cfg!(any(target_arch = "x86", target_arch = "x86_64"));
    plain.then_some("its SIMD code is only for x86, so this is its plain code")
}

/// Why some results of a crate differ from ours.
fn why(name: &str) -> &'static str {
    match name {
        "fst" => ": it misses a word when the typo starts with the same byte in UTF-8, as è and é or two kana do",
        "symspell" => ": it allows other edits between two swapped characters, so a few distances are smaller",
        "symspell_rs" => ": it ignores case",
        "fuzzywuzzy" | "fuzzy-score" => ": as in Python's difflib, letters in common are counted in another way",
        _ => "",
    }
}
