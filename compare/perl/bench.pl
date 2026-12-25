# Checks every answer against a textbook implementation, then times. Writes a Markdown report to standard output.
# Run it with compare/perl/run.sh.
use 5.016;
use strict;
use warnings;
use utf8;
use Config;
use Time::HiRes qw(time);
use Text::Ludishtein ();
use Text::Levenshtein::XS ();
use Text::LevenshteinXS ();
use Text::Levenshtein::Flexible ();
use Text::Levenshtein::BV;
use Text::Fuzzy ();
use Text::Levenshtein::Damerau::XS ();
use String::Approx ();
use Text::JaroWinkler ();

binmode STDOUT, ':encoding(UTF-8)';
srand 20261225;

# ---- The textbook ways ----

sub slow_distance {
    my ($one, $other, $swaps) = @_;
    my @a = split //, $one;
    my @b = split //, $other;
    my @two;
    my @row = (0 .. @b);
    for my $i (1 .. @a) {
        my @next = ($i);
        for my $j (1 .. @b) {
            my $best = $row[ $j - 1 ] + ($a[ $i - 1 ] eq $b[ $j - 1 ] ? 0 : 1);
            $best = $row[$j] + 1      if $row[$j] + 1 < $best;
            $best = $next[ $j - 1 ] + 1 if $next[ $j - 1 ] + 1 < $best;
            $best = $two[ $j - 2 ] + 1
              if $swaps && $i > 1 && $j > 1 && $a[ $i - 1 ] eq $b[ $j - 2 ] && $a[ $i - 2 ] eq $b[ $j - 1 ]
              && $two[ $j - 2 ] + 1 < $best;
            push @next, $best;
        }
        @two = @row;
        @row = @next;
    }
    return $row[-1];
}

# The full Damerau-Levenshtein distance (Lowrance and Wagner).
sub slow_damerau {
    my @a = split //, $_[0];
    my @b = split //, $_[1];
    my $far = @a + @b;
    my @d;
    $d[0][0] = $far;
    for my $i (0 .. @a) { $d[ $i + 1 ][0] = $far; $d[ $i + 1 ][1] = $i }
    for my $j (0 .. @b) { $d[0][ $j + 1 ] = $far; $d[1][ $j + 1 ] = $j }
    my %last;
    for my $i (1 .. @a) {
        my $seen = 0;
        for my $j (1 .. @b) {
            my ($k, $l) = ($last{ $b[ $j - 1 ] } || 0, $seen);
            my $cost = 1;
            if ($a[ $i - 1 ] eq $b[ $j - 1 ]) { $cost = 0; $seen = $j }
            my $best = $d[$i][$j] + $cost;
            for my $other ($d[ $i + 1 ][$j] + 1, $d[$i][ $j + 1 ] + 1, $d[$k][$l] + ($i - $k - 1) + 1 + ($j - $l - 1)) {
                $best = $other if $other < $best;
            }
            $d[ $i + 1 ][ $j + 1 ] = $best;
        }
        $last{ $a[ $i - 1 ] } = $i;
    }
    return $d[ @a + 1 ][ @b + 1 ];
}

# ---- What is compared ----

open my $in, '-|', 'gzip', '-dc', '/repo/compare/scowl/words.txt.gz' or die "no word list: $!";
chomp(my @scowl = <$in>);
close $in;
utf8::decode($_) for @scowl;
my @english = map { $scowl[ rand @scowl ] } 1 .. 20_000;

sub typo {
    my ($word, $alphabet, $edits) = @_;
    for (1 .. $edits) {
        my $at     = int rand(length($word) + 1);
        my $letter = substr $alphabet, int rand length $alphabet, 1;
        my $how    = int rand 3;
        if    ($how == 0 && $at < length $word) { substr($word, $at, 1) = '' }
        elsif ($how == 1 && $at < length $word) { substr($word, $at, 1) = $letter }
        else                                    { substr($word, $at, 0) = $letter }
    }
    return $word;
}

my $latin    = 'abcdefghijklmnopqrstuvwxyz';
my $japanese = 'あいうえおかきくけこさしすせそたちつてとなにぬねの東京都大阪府山川田中村';
my $emoji    = 'abc😀😃👍🎌𠮷';

sub made {
    my ($alphabet, $length) = @_;
    return join '', map { substr $alphabet, int rand length $alphabet, 1 } 1 .. $length;
}

my %pairs = (
    'English words'            => [ map { [ $_, typo($_, $latin, 1 + int rand 3) ] } @english[ 0 .. 999 ] ],
    'Japanese, 2 to 8 characters' =>
      [ map { my $w = made($japanese, 2 + int rand 7); [ $w, typo($w, $japanese, 1 + int rand 3) ] } 1 .. 1000 ],
    'Emoji and rare kanji' =>
      [ map { my $w = made($emoji, 2 + int rand 7); [ $w, typo($w, $emoji, 1 + int rand 3) ] } 1 .. 1000 ],
    'Long strings, 200 characters' =>
      [ map { my $w = made($latin, 200); [ $w, typo($w, $latin, 1 + int rand 20) ] } 1 .. 100 ],
);
my @sets = ('English words', 'Japanese, 2 to 8 characters', 'Emoji and rare kanji', 'Long strings, 200 characters');

# ---- Timing ----

# The best of three runs of at least a fifth of a second each, per unit of work.
sub timed {
    my ($work, $units) = @_;
    my $best;
    for (1 .. 3) {
        my ($rounds, $start, $spent) = (0, time);
        do { $work->(); $rounds++; $spent = time - $start } while $spent < 0.2;
        my $each = $spent / $rounds / $units;
        $best = $each if !defined $best || $each < $best;
    }
    return $best;
}

sub shown {
    my ($seconds) = @_;
    return sprintf '%.3g ns', $seconds * 1e9 if $seconds < 1e-6;
    return sprintf '%.3g µs', $seconds * 1e6 if $seconds < 1e-3;
    return sprintf '%.3g ms', $seconds * 1e3;
}

# One table: the modules down, the sets across. A cell is a time, or how many answers were wrong.
sub table {
    my ($title, $columns, $rows) = @_;
    print "\n## $title\n\n| Module | ", join(' | ', @{$columns}), " |\n|---", '|---:' x @{$columns}, "|\n";
    my @best;
    for my $column (0 .. $#{$columns}) {
        for my $row (@{$rows}) {
            my $cell = $row->[ $column + 1 ];
            next if ref $cell ne 'SCALAR';
            $best[$column] = ${$cell} if !defined $best[$column] || ${$cell} < $best[$column];
        }
    }
    for my $row (@{$rows}) {
        my ($name, @cells) = @{$row};
        my @text = map {
            my $cell = $cells[$_];
            ref $cell eq 'SCALAR'
              ? (${$cell} == $best[$_] ? '**' . shown(${$cell}) . '**' : shown(${$cell}))
              : $cell
        } 0 .. $#cells;
        print "| $name | ", join(' | ', @text), " |\n";
    }
    return;
}

# Runs `code` on every pair of a set: a time if every answer is right, otherwise the number of wrong ones.
sub measure {
    my ($code, $pairs, $want) = @_;
    my @warned;
    local $SIG{__WARN__} = sub { push @warned, @_ };
    my $wrong = 0;
    for my $i (0 .. $#{$pairs}) {
        my $got = eval { $code->(@{ $pairs->[$i] }) };
        $wrong++ if !defined $got || $got != $want->[$i];
    }
    return "wrong: $wrong of " . @{$pairs} if $wrong;
    my $time = timed(sub { $code->(@{$_}) for @{$pairs} }, scalar @{$pairs});
    return \$time;
}

my $bv = Text::Levenshtein::BV->new;

my @levenshtein = (
    [ 'Text::Ludishtein'            => sub { Text::Ludishtein::distance($_[0], $_[1]) } ],
    [ 'Text::Levenshtein::XS'       => sub { Text::Levenshtein::XS::distance($_[0], $_[1]) } ],
    [ 'Text::LevenshteinXS'         => sub { Text::LevenshteinXS::distance($_[0], $_[1]) } ],
    [ 'Text::Levenshtein::Flexible' => sub { Text::Levenshtein::Flexible::levenshtein($_[0], $_[1]) } ],
    [ 'Text::Levenshtein::BV'       => sub { $bv->distance($_[0], $_[1]) } ],
    [ 'Text::Fuzzy'                 => sub { Text::Fuzzy->new($_[0])->distance($_[1]) } ],
);

my $perl = sprintf '%vd', $^V;
print <<"HEAD";
# Text::Ludishtein and other CPAN modules

Written by `sh compare/perl/run.sh`. **The times are provisional:** they were not measured on a quiet computer.

Perl $perl, $Config{archname}, in Docker. Every answer of a module is first checked against a textbook
implementation: a cell with a wrong answer has no time. A time is for one pair (or one query), the best of three
runs. The fastest right answer in a column is bold. Lower is better.
HEAD
for my $module (
    qw(Text::Ludishtein Text::Levenshtein::XS Text::LevenshteinXS Text::Levenshtein::Flexible Text::Levenshtein::BV
    Text::Fuzzy Text::Levenshtein::Damerau::XS String::Approx Text::JaroWinkler)
  )
{
    print "\n- $module ", $module->VERSION;
}
print "\n";

my %want = map {
    $_ => [ map { slow_distance(@{$_}) } @{ $pairs{$_} } ]
} @sets;
table(
    'Levenshtein distance of two strings',
    \@sets,
    [ map { my ($name, $code) = @{$_}; [ $name, map { measure($code, $pairs{$_}, $want{$_}) } @sets ] } @levenshtein ]
);

# With a limit, a distance above it may be answered in each module's own way; all are turned into the limit plus 1.
my %limited = map {
    $_ => [ map { $_ > 2 ? 3 : $_ } @{ $want{$_} } ]
} @sets;
my @with_limit = (
    [ 'Text::Ludishtein' => sub { Text::Ludishtein::distance($_[0], $_[1], 2) } ],
    [
        'Text::Levenshtein::Flexible' =>
          sub { my $d = Text::Levenshtein::Flexible::levenshtein_l($_[0], $_[1], 2); defined $d ? $d : 3 }
    ],
    [
        'Text::Fuzzy' =>
          sub { my $d = Text::Fuzzy->new($_[0], max => 2)->distance($_[1]); $d > 2 ? 3 : $d }
    ],
);
table(
    'Distance with a limit of 2',
    \@sets,
    [ map { my ($name, $code) = @{$_}; [ $name, map { measure($code, $pairs{$_}, $limited{$_}) } @sets ] } @with_limit ]
);

my %osa = map {
    $_ => [ map { slow_distance(@{$_}, 1) } @{ $pairs{$_} } ]
} @sets;
my %damerau = map {
    $_ => [ map { slow_damerau(@{$_}) } @{ $pairs{$_} } ]
} @sets;
table(
    'With swaps: optimal string alignment',
    \@sets,
    [ [ 'Text::Ludishtein osa_distance',
            map { measure(sub { Text::Ludishtein::osa_distance($_[0], $_[1]) }, $pairs{$_}, $osa{$_}) } @sets ] ]
);
table(
    'With swaps: full Damerau-Levenshtein distance',
    \@sets,
    [
        [ 'Text::Ludishtein damerau_distance',
            map { measure(sub { Text::Ludishtein::damerau_distance($_[0], $_[1]) }, $pairs{$_}, $damerau{$_}) } @sets ],
        [ 'Text::Levenshtein::Damerau::XS',
            map {
                measure(sub { Text::Levenshtein::Damerau::XS::xs_edistance($_[0], $_[1]) }, $pairs{$_}, $damerau{$_})
            } @sets ],
    ]
);

# ---- The closest word in a list ----

my @queries = map { typo($english[ rand @english ], $latin, 1 + int rand 2) } 1 .. 100;
my @closest;
for my $query (@queries) {
    my ($best, $at) = (1e9);
    for my $i (0 .. $#english) {
        next if abs(length($english[$i]) - length $query) >= $best;
        my $d = Text::Levenshtein::XS::distance($query, $english[$i]);
        ($best, $at) = ($d, $i) if $d < $best;
    }
    push @closest, [ $best, $at ];
}

# Every module must find a word as close as the closest; which of equally close words it gives is counted apart.
my $matcher = Text::Ludishtein::Matcher->new(\@english);
my @lists = (
    [ 'Text::Ludishtein Matcher (index)' => sub { my $f = $matcher->closest($_[0]); $f && $f->{index} } ],
    [ 'Text::Ludishtein closest (no index)' => sub { Text::Ludishtein::closest($_[0], \@english)->{index} } ],
    [ 'Text::Fuzzy nearest'                 => sub { scalar Text::Fuzzy->new($_[0])->nearest(\@english) } ],
    [
        'Text::Levenshtein::Flexible levenshtein_l_all' => sub {
            my ($query) = @_;
            my @found;
            for my $limit (1, 2, 4, 8, 16, 32, 64) {
                @found = Text::Levenshtein::Flexible::levenshtein_l_all($limit, $query, @english);
                last if @found;
            }
            my ($best) = sort { $a->[1] <=> $b->[1] } @found;
            state %first;
            %first = map { $english[$_] => $_ } reverse 0 .. $#english unless %first;
            return $first{ $best->[0] };
        }
    ],
);
my @rows;
for (@lists) {
    my ($name, $code) = @{$_};
    my ($wrong, $other) = (0, 0);
    for my $i (0 .. $#queries) {
        my $at = $code->($queries[$i]);
        if (!defined $at || slow_distance($queries[$i], $english[$at]) != $closest[$i][0]) { $wrong++ }
        elsif ($at != $closest[$i][1]) { $other++ }
    }
    my $cell;
    if ($wrong) { $cell = "wrong: $wrong of " . @queries }
    else {
        my $time = timed(sub { $code->($_) for @queries }, scalar @queries);
        $cell = \$time;
    }
    push @rows, [ $name, $cell, $other ];
}
table('The closest of 20,000 English words, per query', [ 'time', 'gave a later word of equal distance' ], \@rows);

my $start = time;
Text::Ludishtein::Matcher->new(\@english)->closest($queries[0]) for 1 .. 20;
printf "\nMaking a Matcher for these words and one lookup takes %s; `Text::Fuzzy` and `closest` build nothing.\n",
  shown((time - $start) / 20);

# ---- Different questions ----

my $jaro_differs = grep {
    my ($x, $y) = @{$_};
    my $length = length($x) > length($y) ? length $x : length $y;
    abs(Text::JaroWinkler::strcmp95($x, $y, $length) - Text::Ludishtein::jaro_winkler($x, $y)) > 1e-6
} @{ $pairs{'English words'} };
my @jaro = map {
    my $code = $_->[1];
    my @p    = @{ $pairs{'English words'} };
    my $time = timed(sub { $code->(@{$_}) for @p }, scalar @p);
    [ $_->[0], \$time ]
} (
    [ 'Text::Ludishtein jaro_winkler' => sub { Text::Ludishtein::jaro_winkler($_[0], $_[1]) } ],
    [
        'Text::JaroWinkler strcmp95' => sub {
            Text::JaroWinkler::strcmp95($_[0], $_[1], length($_[0]) > length($_[1]) ? length $_[0] : length $_[1]);
        }
    ],
);
table('Jaro-Winkler, English words', ['time'], \@jaro);
print <<"END";

These two are not the same measure: the scores differed on $jaro_differs of 1,000 pairs. `strcmp95` is Winkler's
later program, which also counts similar-looking characters; `jaro_winkler` is the plain Jaro-Winkler score.

`String::Approx` answers another question (whether a pattern is found approximately **inside** a text), so it is in no
table: its `adist` gave the Levenshtein distance on only @{[
    scalar grep { String::Approx::adist($_->[0], $_->[1]) == slow_distance(@{$_}) } @{ $pairs{'English words'} }
]} of the 1,000 English pairs.
END
