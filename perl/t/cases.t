# The results of the TypeScript version, which are those of every version. t/data/cases.txt.gz has a sample; set
# LUDISHTEIN_CASES to the whole file that native/test/vectors.mjs writes to compare with all of it.
use 5.016;
use strict;
use warnings;
use Test::More;
use IO::Uncompress::Gunzip ();
use Text::Ludishtein qw(:all);

my $file = $ENV{LUDISHTEIN_CASES} || 't/data/cases.txt.gz';
my $in =
  $file =~ /\.gz$/
  ? IO::Uncompress::Gunzip->new($file) || die("cannot read $file")
  : do { open my $handle, '<', $file or die "cannot read $file: $!"; $handle };

# Each UTF-16 code unit is one character here, so the answers are those of JavaScript, halves of emoji included.
# Every other string is kept in UTF-8 inside Perl, so that both ways a string can be kept are tested.
my $turn = 0;
sub text {
    my ($hex) = @_;
    return '' if $hex eq '-';
    my $text = join '', map { chr hex } unpack '(A4)*', $hex;
    utf8::upgrade($text) if ++$turn % 2;
    return $text;
}

my (%inputs, %wrong, %checks);

sub check {
    my ($name, $input, $got, $want) = @_;
    $inputs{$name}{$input} = 1;
    $checks{$name}++;
    return if $got eq $want;
    diag "$name differs for $input: got $got, expected $want" if ++$wrong{$name} <= 3;
    return;
}

sub found { my ($found) = @_; return $found ? "$found->{index} $found->{distance}" : '-1 -1' }
sub listed { return join ' ', map { "$_->{index} $_->{distance}" } @_ }

# Scores are compared to the last digit that both write.
sub number { return sprintf '%.14g', $_[0] }

my @measures = (
    \&damerau_distance,        \&indel_distance,          \&lcs_length,          \&hamming_distance,
    \&similarity,              \&jaro,                    \&jaro_winkler,        \&ratio,
    \&quick_ratio,             \&partial_ratio,           \&token_sort_ratio,    \&token_set_ratio,
    \&token_ratio,             \&partial_token_sort_ratio, \&partial_token_set_ratio,
    \&partial_token_ratio,     \&weighted_ratio,
);
my @names = qw(damerau_distance indel_distance lcs_length hamming_distance similarity jaro jaro_winkler ratio
  quick_ratio partial_ratio token_sort_ratio token_set_ratio token_ratio partial_token_sort_ratio
  partial_token_set_ratio partial_token_ratio weighted_ratio);
my @kinds = qw(equal replace insert delete);

my (@words, %matchers, $list, $lookups);
while (my $line = <$in>) {
    chomp $line;
    my ($kind, @field) = split ' ', $line;
    if ($kind eq 'L') {
        @words = map { my $word = <$in>; chomp $word; text($word) } 1 .. $field[0];
        %matchers = ();
        $list++;
    }
    elsif ($kind eq 'Q') {
        my ($swaps, $max, $hex, $index, $distance) = @field;
        my $query = text($hex);
        my $limit = $max < 0 ? undef : $max;
        my $input = "$list $swaps $max $hex";
        my $matcher = $matchers{$swaps} ||= Text::Ludishtein::Matcher->new(\@words, swaps => $swaps);
        check('Matcher->closest', $input, found($matcher->closest($query, $limit)), "$index $distance");
        check('closest', $input, found(closest($query, \@words, max_distance => $limit, swaps => $swaps)),
            "$index $distance")
          if @words <= 300 || ++$lookups % 4 == 0;
    }
    elsif ($kind eq 'S') {
        my ($swaps, $count, $max, $hex, undef, @want) = @field;
        my $matcher = $matchers{$swaps} ||= Text::Ludishtein::Matcher->new(\@words, swaps => $swaps);
        check(
            'Matcher->search', "$list $swaps $count $max $hex",
            listed($matcher->search(text($hex), $count < 0 ? undef : $count, $max < 0 ? undef : $max)), "@want"
        );
    }
    elsif ($kind eq 'D') {
        my ($swaps, $max, undef, @want) = @field;
        my @pairs = near_duplicates(\@words, $max, swaps => $swaps);
        check('near_duplicates', "$list $swaps $max",
            join(' ', map { @{$_}{qw(first second distance)} } @pairs), "@want");
    }
    elsif ($kind eq 'P') {
        my ($x, $y, $distance, $osa) = @field;
        my ($first, $second) = (text($x), text($y));
        check('distance',     "$x $y", distance($first, $second),     $distance);
        check('osa_distance', "$x $y", osa_distance($first, $second), $osa);
        check('distance with a limit', "$x $y 3", distance($first, $second, 3), $distance > 3 ? 4 : $distance);
        check('osa_distance with a limit', "$x $y 3", osa_distance($first, $second, 3), $osa > 3 ? 4 : $osa);
    }
    elsif ($kind eq 'M') {
        my ($x, $y, @want) = @field;
        my ($first, $second) = (text($x), text($y));
        my ($score, $within, $start, $end) = splice @want, -4;
        for my $i (0 .. $#measures) {
            check($names[$i], "$x $y", number($measures[$i]->($first, $second)), number($want[$i]));
        }
        my $part = partial_match($first, $second);
        check(
            'partial_match', "$x $y",
            join(' ', number($part->{score}), $part->{within}, $part->{start}, $part->{end}),
            join(' ', number($score), ('first', 'second')[ $within - 1 ], $start, $end)
        );
    }
    elsif ($kind eq 'W') {
        my ($x, $sorted) = @field;
        check('sort_words', $x, sort_words(text($x)), text($sorted));
    }
    elsif ($kind eq 'E') {
        my ($x, $y, $count, @want) = @field;
        my @edits = edit_operations(text($x), text($y));
        check(
            'edit_operations', "$x $y",
            join(' ', scalar @edits, map { ($_->{kind}, $_->{source_index}, $_->{target_index}) } @edits),
            join(' ', $count, map { $want[$_] =~ /^\d$/ && $_ % 3 == 0 ? $kinds[ $want[$_] ] : $want[$_] } 0 .. $#want)
        );
    }
}

for my $name (sort keys %checks) {
    my $different = keys %{ $inputs{$name} };
    is($wrong{$name} || 0, 0, "$name: $checks{$name} checks, $different different inputs");
    ok($different >= 1000, "$name has at least 1,000 different inputs") unless $ENV{LUDISHTEIN_CASES};
}
is(scalar keys %checks, 28, 'every function was checked');
done_testing;
