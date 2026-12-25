# Many calls, errors included, take no more memory than a few.
use 5.016;
use strict;
use warnings;
use Test::More;
use Text::Ludishtein qw(:all);

sub resident {
    return 0 if $^O eq 'MSWin32';
    my $size = `ps -o rss= -p $$ 2>/dev/null`;
    return $size && $size =~ /(\d+)/ ? $1 : 0;    # in KiB
}
plan skip_all => 'cannot read how much memory is used here' unless resident();

my $long  = "\x{6771}\x{4EAC}" x 200;
my @words = map { "word$_" . "\x{3042}" x ($_ % 7) } 1 .. 200;

sub work {
    distance($long,  substr $long, 1);
    ratio('a b c',   'c b a');
    weighted_ratio($long, 'abc');
    partial_match('abc',  $long);
    sort_words($long);
    my @edits = edit_operations('kitten', 'sitting');
    closest($words[5], \@words, max_distance => 2);
    my $matcher = Text::Ludishtein::Matcher->new(\@words);
    $matcher->closest($words[7], 2);
    my @found = $matcher->search('word1', 3);
    my @pairs = near_duplicates([ @words[ 0 .. 40 ] ], 1);
    eval { distance(undef, 'a') };
    eval { jaro_winkler('a', 'b', 2) };
    eval { closest('a', [ 'b', undef ]) };
    eval { Text::Ludishtein::Matcher->new([ 'b', [] ]) };
    eval { closest('a', ['b'], normalize => sub { die "no\n" }) };
    return;
}

work() for 1 .. 300;
my $before = resident();
work() for 1 .. 3000;
my $grown = resident() - $before;
ok($grown < 12_000, "3,000 more rounds took $grown KiB more");

done_testing;
