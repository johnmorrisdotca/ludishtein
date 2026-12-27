use 5.016;
use strict;
use warnings;
use utf8;
use Test::More;
use Text::Ludishtein qw(:all);

is(distance('kitten', 'sitting'), 3, 'distance');
is(distance('kitten', 'sitting', 1), 2, 'above the limit: the limit plus 1');
is(distance('kitten', 'sitting', undef), 3, 'undef is no limit');
is(osa_distance('form', 'from'), 1, 'a swap is one edit');
is(distance('form', 'from'), 2, 'and two without');
is(damerau_distance('ca', 'abc'), 2, 'Damerau');
is(similarity('abcd', 'abcf'), 0.75, 'similarity');
is(sprintf('%.4f', jaro('MARTHA', 'MARHTA')), '0.9444', 'jaro');
is(sprintf('%.4f', jaro_winkler('MARTHA', 'MARHTA')), '0.9611', 'jaro_winkler');
is(jaro_winkler('MARTHA', 'MARHTA', 0), jaro('MARTHA', 'MARHTA'), 'no weight for the prefix');
is(ratio('abc', 'abc'), 100, 'ratio');
is(token_sort_ratio('fox quick', 'quick fox'), 100, 'word order');
is(sort_words("  b  a\tc "), 'a b c', 'sort_words');

is_deeply(closest('comit', [qw(add commit push)]), { word => 'commit', index => 1, distance => 1 }, 'closest');
is(closest('zzzzzz', [qw(add commit)], max_distance => 2), undef, 'nothing close enough');
is(closest('x', []), undef, 'an empty list');
is(closest('a', [qw(b c)])->{index}, 0, 'the first of equally close words');
is(closest('ab', [qw(ba)], swaps => 1)->{distance}, 1, 'swaps');
is(closest('COMMIT', [qw(Add Commit)], normalize => sub { lc $_[0] })->{word}, 'Commit', 'normalize');
my @list = (closest('a', [], max_distance => 1));
is(scalar @list, 1, 'one value in list context');

my $matcher = Text::Ludishtein::Matcher->new([qw(add commit push pull)]);
is($matcher->size, 4, 'size');
is_deeply([ $matcher->words ], [qw(add commit push pull)], 'words');
is_deeply($matcher->closest('comit', 2), { word => 'commit', index => 1, distance => 1 }, 'Matcher->closest');
is($matcher->closest('zzzzzz', 1), undef, 'nothing close enough');
is_deeply([ map { $_->{word} } $matcher->search('pus', 3) ], [qw(push pull add)], 'search');
is(scalar(() = $matcher->search('pus')), 4, 'search for all');
is(scalar(() = $matcher->search('pus', undef, 1)), 1, 'search within a limit');
is(Text::Ludishtein::Matcher->new([])->closest('a'), undef, 'an empty Matcher');

my $folded = Text::Ludishtein::Matcher->new([qw(Add Commit)], normalize => sub { lc $_[0] });
is($folded->closest('COMMIT')->{word}, 'Commit', 'Matcher with normalize');

for my $prepare (0, 3, 9) {
    my $made = Text::Ludishtein::Matcher->new([qw(abcdefgh abcdefgx)], swaps => 1, prepare_for => $prepare);
    is($made->closest('abcdefgh')->{index}, 0, "prepare_for $prepare");
}

is_deeply(
    [ near_duplicates([qw(apple appel banana)], 2) ],
    [ { first => 0, second => 1, distance => 2 } ],
    'near_duplicates'
);
is(scalar(() = near_duplicates([qw(apple appel)], 1, swaps => 1)), 1, 'near_duplicates with swaps');
is(scalar(() = near_duplicates([qw(Apple apple)], 0, normalize => sub { lc $_[0] })), 1, 'with normalize');
is(scalar near_duplicates([qw(a a a)], 0), 3, 'the number of pairs in scalar context');

is_deeply(
    [ map { $_->{kind} } edit_operations('kitten', 'sitting') ],
    [qw(replace replace insert)],
    'edit_operations'
);
is_deeply(partial_match('abc', 'xxabcxx'), { score => 100, within => 'second', start => 2, end => 5 },
    'partial_match');

done_testing;
