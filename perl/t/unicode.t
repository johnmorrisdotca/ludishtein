# Character strings with and without the UTF-8 flag, characters outside the first 65,536, and strings of bytes.
use 5.016;
use strict;
use warnings;
use utf8;
use Test::More;
use Encode ();
use Text::Ludishtein qw(:all);

binmode Test::More->builder->$_, ':encoding(UTF-8)' for qw(output failure_output todo_output);

# The textbook way, to compare with.
sub slow {
    my @a = split //, $_[0];
    my @b = split //, $_[1];
    my @row = (0 .. @b);
    for my $i (1 .. @a) {
        my $before = $row[0];
        $row[0] = $i;
        for my $j (1 .. @b) {
            my $best = $before + ($a[ $i - 1 ] eq $b[ $j - 1 ] ? 0 : 1);
            $before = $row[$j];
            for my $other ($row[$j] + 1, $row[ $j - 1 ] + 1) { $best = $other if $other < $best }
            $row[$j] = $best;
        }
    }
    return $row[-1];
}

is(distance('東京都', '京都府'), 2, 'Japanese');
is(distance('😀a', '😃a'), 1, 'a character outside the first 65,536 is one character');
is(distance("\x{20BB7}野", '吉野'), 1, 'a rare kanji');
is(distance("a\x00b", "a\x00c"), 1, 'U+0000 is a character');
is(distance("é", "e\x{301}"), 2, 'nothing is normalized');

my $flagged = "caf\xE9";
utf8::upgrade($flagged);
is(distance($flagged, "caf\xE9"), 0, 'the UTF-8 flag changes nothing');
ok(utf8::is_utf8($flagged), 'and stays');
my $plain = "caf\xE9";
distance($plain, 'cafe 東');
ok(!utf8::is_utf8($plain), 'a string is not changed by a lookup');

my $bytes = Encode::encode('UTF-8', '東京');
is(distance($bytes, ''), 6, 'bytes are characters: decode first');
is(distance(Encode::decode('UTF-8', $bytes), '東京'), 0, 'decoded');

is(sort_words("b\xA0a"), 'a b', 'a no-break space separates words');
is(sort_words("\x{3000}い あ"), 'あ い', 'an ideographic space too');
is(sort_words("\xE9 a"), "a \xE9", 'bytes stay bytes');

# Every width of string against every other, with all kinds of characters.
srand 1225;
my @alphabets = (
    [ 'a', 'b', "\xE9" ],
    [ 'a', 'b', 'あ', '京' ],
    [ 'a', '京', '😀', "\x{20BB7}" ],
    [ 'a', chr 0xD800, chr 0x10FFFF, chr 0x110000 ],
);
my $wrong = 0;
for (1 .. 1500) {
    my @two = map {
        my $alphabet = $alphabets[ rand @alphabets ];
        my $text = join '', map { $alphabet->[ rand @{$alphabet} ] } 1 .. rand 20;
        utf8::upgrade($text) if rand() < 0.5;
        $text;
    } 1, 2;
    $wrong++ if distance(@two) != slow(@two);
}
is($wrong, 0, '1,500 pairs of every width against the textbook way');

# A list of one width, and queries of another.
for my $list ([qw(abc abd)], [qw(東京 京都)], [ '😀😃', 'a😀' ]) {
    my $matcher = Text::Ludishtein::Matcher->new($list);
    for my $query ('', 'abc', "ab\xE9", '東京', '京', '😀', 'a😀') {
        my @slow = sort { $a->[1] <=> $b->[1] || $a->[0] <=> $b->[0] }
          map { [ $_, slow($query, $list->[$_]) ] } 0 .. $#{$list};
        is_deeply(
            [ map { [ $_->{index}, $_->{distance} ] } $matcher->search($query) ],
            \@slow, "search '$query' in '@{$list}'"
        );
        is(closest($query, $list)->{index}, $slow[0][0], "closest '$query' in '@{$list}'");
    }
}

done_testing;
