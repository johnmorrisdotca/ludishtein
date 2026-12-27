# Checks every answer against a textbook implementation, then times. Writes a Markdown report to standard output.
# Each cell is measured in a process of its own that loads one module: a module can then neither disturb another
# (Text::Fuzzy and Text::LevenshteinXS do when both are loaded) nor end the whole report when it crashes.
# Run it with compare/perl/run.sh.
use 5.016;
use strict;
use warnings;
use utf8;
use Config;
use File::Temp ();
use JSON::PP ();
use Time::HiRes qw(time);

binmode STDOUT, ':encoding(UTF-8)';

my @sets = ('English words', 'Japanese, 2 to 8 characters', 'Emoji and rare kanji', 'Long strings, 200 characters');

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

# ---- What is compared: each module called as its documentation says ----

# A row: the module, and code that makes the function to time once the module is loaded. The function of a pair
# returns a distance; that of a query returns the index of a word.
my %pair_rows = (
    distance => [
        [ 'Text::Ludishtein', 'Text::Ludishtein', sub { \&Text::Ludishtein::distance } ],
        [ 'Text::Levenshtein::XS', 'Text::Levenshtein::XS', sub { \&Text::Levenshtein::XS::distance } ],
        [ 'Text::LevenshteinXS', 'Text::LevenshteinXS', sub { \&Text::LevenshteinXS::distance } ],
        [ 'Text::Levenshtein::Flexible', 'Text::Levenshtein::Flexible',
            sub { \&Text::Levenshtein::Flexible::levenshtein } ],
        [ 'Text::Levenshtein::BV (takes array references: the split is timed)', 'Text::Levenshtein::BV',
            sub {
                my $bv = Text::Levenshtein::BV->new;
                sub { $bv->distance([ split //, $_[0] ], [ split //, $_[1] ]) }
            } ],
        [ 'Text::Fuzzy', 'Text::Fuzzy', sub { sub { Text::Fuzzy->new($_[0])->distance($_[1]) } } ],
    ],
    limit => [
        [ 'Text::Ludishtein', 'Text::Ludishtein',
            sub { sub { Text::Ludishtein::distance($_[0], $_[1], 2) } } ],
        [ 'Text::Levenshtein::XS', 'Text::Levenshtein::XS',
            sub { sub { Text::Levenshtein::XS::distance($_[0], $_[1], 2) // 3 } } ],
        [ 'Text::Levenshtein::Flexible', 'Text::Levenshtein::Flexible',
            sub { sub { Text::Levenshtein::Flexible::levenshtein_l($_[0], $_[1], 2) // 3 } } ],
        [ 'Text::Fuzzy', 'Text::Fuzzy',
            sub { sub { my $d = Text::Fuzzy->new($_[0], max => 2)->distance($_[1]); $d > 2 ? 3 : $d } } ],
    ],
    osa => [
        [ 'Text::Ludishtein osa_distance', 'Text::Ludishtein', sub { \&Text::Ludishtein::osa_distance } ],
    ],
    damerau => [
        [ 'Text::Ludishtein damerau_distance', 'Text::Ludishtein', sub { \&Text::Ludishtein::damerau_distance } ],
        [ 'Text::Levenshtein::Damerau::XS', 'Text::Levenshtein::Damerau::XS',
            sub { \&Text::Levenshtein::Damerau::XS::xs_edistance } ],
    ],
);

my @matcher = (
    'Text::Ludishtein Matcher (index)', 'Text::Ludishtein',
    sub {
        my ($words, $limit) = @_;
        my $matcher = Text::Ludishtein::Matcher->new($words);
        sub { my $found = $matcher->closest($_[0], $limit); $found && $found->{index} }
    }
);
my @scan = (
    'Text::Ludishtein closest (no index)', 'Text::Ludishtein',
    sub {
        my ($words, $limit) = @_;
        sub { my $found = Text::Ludishtein::closest($_[0], $words, max_distance => $limit); $found && $found->{index} }
    }
);
my @fuzzy = (
    'Text::Fuzzy nearest', 'Text::Fuzzy',
    sub {
        my ($words, $limit) = @_;
        sub { scalar Text::Fuzzy->new($_[0], defined $limit ? (max => $limit) : ())->nearest($words) }
    }
);
my @flexible = (
    'Text::Levenshtein::Flexible levenshtein_l_all', 'Text::Levenshtein::Flexible',
    sub {
        my ($words, $limit) = @_;
        my %first = map { $words->[$_] => $_ } reverse 0 .. $#{$words};
        sub {
            my ($best) = sort { $a->[1] <=> $b->[1] }
              Text::Levenshtein::Flexible::levenshtein_l_all($limit, $_[0], @{$words});
            return $best && $first{ $best->[0] };
        }
    }
);
my %query_rows = (limited => [ \@matcher, \@scan, \@fuzzy, \@flexible ], unlimited => [ \@matcher, \@scan, \@fuzzy ]);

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

# ---- One cell, in its own process ----

sub load {
    my ($module) = @_;
    (my $file = "$module.pm") =~ s{::}{/}g;
    require $file;
    return;
}

# The words `wrong` and `died`, with how often, or a time.
sub checked {
    my ($code, $inputs, $right) = @_;
    my ($wrong, $died) = (0, 0);
    local $SIG{__WARN__} = sub { };
    for my $i (0 .. $#{$inputs}) {
        my $got;
        if    (!eval { $got = $code->(@{ $inputs->[$i] }); 1 }) { $died++ }
        elsif (!$right->($i, $got))                              { $wrong++ }
    }
    return { wrong => $wrong, died => $died, of => scalar @{$inputs} } if $wrong || $died;
    return { time => timed(sub { $code->(@{$_}) for @{$inputs} }, scalar @{$inputs}) };
}

sub cell {
    my ($data, $kind, $row, $column) = @_;
    if ($kind eq 'version') { load($row); return { version => $row->VERSION } }
    if ($kind eq 'build') {
        load('Text::Ludishtein');
        my $start = time;
        Text::Ludishtein::Matcher->new($data->{words})->closest($data->{queries}[0]) for 1 .. 20;
        return { time => (time - $start) / 20 };
    }
    if ($kind eq 'jaro') {
        my $pairs = $data->{pairs}{'English words'};
        load($row);
        my $code = $row eq 'Text::JaroWinkler'
          ? sub {
            Text::JaroWinkler::strcmp95($_[0], $_[1], length($_[0]) > length($_[1]) ? length $_[0] : length $_[1]);
          }
          : \&Text::Ludishtein::jaro_winkler;
        return { time => timed(sub { $code->(@{$_}) for @{$pairs} }, scalar @{$pairs}), scores => [ map { $code->(@{$_}) } @{$pairs} ] };
    }
    if ($kind eq 'approx') {
        load('String::Approx');
        my $pairs = $data->{pairs}{'English words'};
        return { right => scalar grep {
                String::Approx::adist(@{ $pairs->[$_] }) == $data->{want}{distance}{'English words'}[$_]
            } 0 .. $#{$pairs} };
    }
    if (my $rows = $query_rows{$kind}) {
        my (undef, $module, $make) = @{ $rows->[$row] };
        load($module);
        my $code = $make->($data->{words}, $kind eq 'limited' ? 2 : undef);
        my $later = 0;
        my $result = checked(
            $code,
            [ map { [$_] } @{ $data->{queries} } ],
            sub {
                my ($i, $at) = @_;
                return 0 if !defined $at;
                my ($distance, $first) = @{ $data->{closest}[$i] };
                return 0 if slow_distance($data->{queries}[$i], $data->{words}[$at]) != $distance;
                $later++ if $at != $first;
                return 1;
            }
        );
        $result->{later} = $later;
        return $result;
    }
    my (undef, $module, $make) = @{ $pair_rows{$kind}[$row] };
    load($module);
    my $want = $data->{want}{$kind}{$column};
    return checked($make->(), $data->{pairs}{$column}, sub { defined $_[1] && $_[1] == $want->[ $_[0] ] });
}

my $json = JSON::PP->new->utf8->canonical;

if (@ARGV) {
    my ($file, @which) = @ARGV;
    utf8::decode($_) for @which;
    open my $in, '<:raw', $file or die "cannot read $file: $!";
    my $data = $json->decode(do { local $/; <$in> });
    print $json->encode(cell($data, @which)), "\n";
    exit 0;
}

# ---- The data and the right answers, made once ----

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

my @queries = map { typo($english[ rand @english ], $latin, 1 + int rand 2) } 1 .. 100;
my @closest;
for my $query (@queries) {
    my ($best, $at) = (1e9);
    for my $i (0 .. $#english) {
        next if abs(length($english[$i]) - length $query) >= $best;
        my $d = slow_distance($query, $english[$i]);
        ($best, $at) = ($d, $i) if $d < $best;
    }
    push @closest, [ $best, $at ];
}

my %want = (
    distance => { map { $_ => [ map { slow_distance(@{$_}) } @{ $pairs{$_} } ] } @sets },
    osa      => { map { $_ => [ map { slow_distance(@{$_}, 1) } @{ $pairs{$_} } ] } @sets },
    damerau  => { map { $_ => [ map { slow_damerau(@{$_}) } @{ $pairs{$_} } ] } @sets },
);
# With a limit, a distance above it may be answered in each module's own way; all are turned into the limit plus 1.
$want{limit} = { map { $_ => [ map { $_ > 2 ? 3 : $_ } @{ $want{distance}{$_} } ] } @sets };

my $file = File::Temp->new(SUFFIX => '.json');
binmode $file;
print {$file} $json->encode({ pairs => \%pairs, want => \%want, words => \@english, queries => \@queries,
        closest => \@closest });
close $file or die "cannot write: $!";

sub measured {
    my @which = @_;
    my @command = ($^X, (map {"-I$_"} @INC), $0, "$file", @which);
    utf8::encode($_) for @command;
    open my $out, '-|', @command or die "cannot run: $!";
    my $line = <$out>;
    return $json->decode($line) if close $out && defined $line;
    return { crashed => $? & 127 ? 'signal ' . ($? & 127) : 'exit ' . ($? >> 8) };
}

# What a cell says: the time, the fastest in bold, or what went wrong.
sub said {
    my ($result, $best) = @_;
    if (defined $result->{time}) {
        return $result->{time} == $best ? '**' . shown($result->{time}) . '**' : shown($result->{time});
    }
    return "crashed ($result->{crashed})" if $result->{crashed};
    return join ', ', map {"$_: $result->{$_} of $result->{of}"} grep { $result->{$_} } qw(wrong died);
}

sub fastest {
    my (@times) = sort { $a <=> $b } grep {defined} map { $_->{time} } @_;
    return $times[0] // -1;
}

sub pair_table {
    my ($title, $kind) = @_;
    print "\n## $title\n\n| Module | ", join(' | ', @sets), " |\n|---", '|---:' x @sets, "|\n";
    my @rows = @{ $pair_rows{$kind} };
    my @results = map {
        my $row = $_;
        [ map { measured($kind, $row, $_) } @sets ]
    } 0 .. $#rows;
    my @best = map {
        my $column = $_;
        fastest(map { $_->[$column] } @results)
    } 0 .. $#sets;
    for my $row (0 .. $#rows) {
        print "| $rows[$row][0] | ", join(' | ', map { said($results[$row][$_], $best[$_]) } 0 .. $#sets), " |\n";
    }
    return;
}

sub query_table {
    my ($title, $kind) = @_;
    print "\n## $title\n\n| Module | Time for one query | Gave a later word of equal distance |\n|---|---:|---:|\n";
    my @rows = @{ $query_rows{$kind} };
    my @results = map { measured($kind, $_) } 0 .. $#rows;
    my $best = fastest(@results);
    for my $row (0 .. $#rows) {
        print "| $rows[$row][0] | ", said($results[$row], $best), ' | ', $results[$row]{later} // '', " |\n";
    }
    return;
}

my $perl = sprintf '%vd', $^V;
print <<"HEAD";
# Text::Ludishtein and other CPAN modules

Written by `sh compare/perl/run.sh`. **The times are provisional:** they were not measured on a quiet computer.

Perl $perl, $Config{archname}, in Docker. Every answer of a module is first checked against a textbook
implementation. A cell with a time had every answer right; otherwise it says how many answers were wrong, or how
often the module died, and has no time. Each cell is measured in a process of its own. A time is for one pair (or one
query), the best of three runs.
Of words equally close, `Text::Fuzzy` gives the last one, as its documentation says. The fastest right answer in a column is bold. Lower is better.
HEAD
for my $module (
    qw(Text::Ludishtein Text::Levenshtein::XS Text::LevenshteinXS Text::Levenshtein::Flexible Text::Levenshtein::BV
    Text::Fuzzy Text::Levenshtein::Damerau::XS String::Approx Text::JaroWinkler)
  )
{
    print "\n- $module ", measured('version', $module)->{version};
}
print "\n";

pair_table('Levenshtein distance of two strings', 'distance');
pair_table('Distance with a limit of 2', 'limit');
pair_table('With swaps: optimal string alignment', 'osa');
pair_table('With swaps: full Damerau-Levenshtein distance', 'damerau');
query_table('The closest of 20,000 English words, within 2 edits', 'limited');
query_table('The closest of 20,000 English words, with no limit given', 'unlimited');
printf "\nMaking a Matcher for these words and one lookup takes %s. The other rows build no index beforehand.\n",
  shown(measured('build')->{time});

# ---- Different questions ----

my @jaro = map { measured('jaro', $_) } qw(Text::Ludishtein Text::JaroWinkler);
my $differ = grep { abs($jaro[0]{scores}[$_] - $jaro[1]{scores}[$_]) > 1e-6 } 0 .. $#{ $jaro[0]{scores} };
my $best = fastest(@jaro);
print "\n## Jaro-Winkler, English words\n\n| Module | Time for one pair |\n|---|---:|\n",
  '| Text::Ludishtein jaro_winkler | ', said($jaro[0], $best), " |\n",
  '| Text::JaroWinkler strcmp95 | ', said($jaro[1], $best), " |\n";
print <<"END";

These two are not the same measure: the scores differed on $differ of 1,000 pairs. `strcmp95` is Winkler's later
program, which also counts similar-looking characters; `jaro_winkler` is the plain Jaro-Winkler score.

`String::Approx` answers another question (whether a pattern is found approximately **inside** a text), so it is in no
table: its `adist` gave the Levenshtein distance on only @{[ measured('approx')->{right} ]} of the 1,000 English pairs.
END
