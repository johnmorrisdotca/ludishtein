//! What the public types promise.

use std::fmt::Debug;

use ludishtein_match::*;

#[test]
fn public_types_can_be_shared_and_shown() {
    fn check<T: Send + Sync + Debug>() {}
    check::<Matcher>();
    check::<MatchOptions>();
    check::<Match>();
    check::<Pair>();
    check::<Ranker>();
    check::<RankOptions>();
    check::<Ranked>();
    check::<Scorer>();
    check::<Change>();
    check::<EditOperation>();
    check::<EditBlock>();
    check::<PartialMatch>();
    check::<Which>();
}
