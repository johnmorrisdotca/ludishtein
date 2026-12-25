# Values that run Perl code when they are read, and what that code does to the other arguments.
use 5.016;
use strict;
use warnings;
use Test::More;
use Text::Ludishtein qw(:all);

{
    package Acts;
    use overload '""' => sub { my $self = shift; $self->{code}->() if $self->{code}; return $self->{text} },
      '0+' => sub { my $self = shift; $self->{code}->() if $self->{code}; return $self->{text} }, fallback => 1;
    sub new { my ($class, $text, $code) = @_; return bless { text => $text, code => $code }, $class }
}

# A later value changes an earlier one: the earlier one is read as it was.
{
    my $first = 'kitten';
    is(distance($first, Acts->new('kitten', sub { $first = 'something else' })), 0, 'the first string is kept');
    my @words = ('comit', 'push');
    my $changing = Acts->new('pull', sub { $words[0] = Acts->new('x', sub { die "too late\n" }) });
    my $found = eval { closest('comit', [ $words[0], $changing ]) };
    is($@, '', 'an earlier word is not read again');
    is($found && $found->{distance}, 0, 'and its value is the one it had');
    my @list = ('commit', undef);
    $list[1] = Acts->new('push', sub { $list[0] = 'zzzzzzzz' });
    is_deeply([ near_duplicates([ @list, 'commit' ], 0) ], [ { first => 0, second => 2, distance => 0 } ], 'near_duplicates');
}

# A later value frees an earlier one, or one not read yet.
{
    my %held = (key => 'kitten' . 'x' x 200);
    is(distance($held{key}, Acts->new('kitten', sub { delete $held{key}; my @filler = ('q' x 206) x 20 })), 200,
        'an argument already read may be freed');
    %held = (key => 'kitten');
    is(distance(Acts->new('kitten', sub { delete $held{key}; my @filler = ('q' x 6) x 20 }), $held{key}), 0,
        'an argument not read yet may be freed');
    my @words;
    @words = (Acts->new('abc', sub { @words = () }), 'abd');
    my $found = eval { closest('abc', \@words) };
    ok($found || $@ =~ /must be a string/, 'a list that empties itself');
    my $list = [ 'abc', 'abd' ];
    unshift @{$list}, Acts->new('zzz', sub { undef $list });
    ok(eval { closest('abc', $list); 1 } || $@ =~ /must be/, 'a list that lets go of itself');
    my $matcher = Text::Ludishtein::Matcher->new([ 'add', 'commit' ]);
    my $handle = $matcher;
    ok(eval { $handle->closest(Acts->new('comit', sub { undef $matcher })); 1 }, 'a Matcher let go of by its query');
}

# The other arguments run their code before the list is read.
{
    my @words = ('commit');
    my $limit = Acts->new(2, sub { $words[0] = 'zzzzzzzz' });
    is(closest('comit', \@words, max_distance => $limit), undef, 'a limit that changes the list');
    @words = ('commit');
    is(scalar(() = near_duplicates(\@words, Acts->new(1, sub { push @words, 'comit' }))), 1,
        'a limit that adds to the list');
}

# Objects that are numbers.
require Math::BigInt;
is(distance('kitten', 'sitting', Math::BigInt->new(1)), 2, 'a Math::BigInt limit');
is(jaro_winkler('abcd', 'abce', Acts->new(0)), jaro('abcd', 'abce'), 'an object as a weight');

# A query that is not there is named without a number.
for my $case (
    [ closest => sub { closest(undef, ['a'], normalize => sub { lc $_[0] }) } ],
    [ matcher => sub { Text::Ludishtein::Matcher->new(['a'], normalize => sub { lc $_[0] })->closest(undef) } ],
  )
{
    my ($name, $code) = @{$case};
    eval { $code->() };
    like($@, qr/^the query must be a string, not undef/, "$name, normalize and no query");
}

# A limit larger than any number of this computer is no limit.
for my $huge (2**32, 2**32 + 1, 2**64, 1e300, 9**9**9) {
    is(distance('kitten', 'sitting', $huge), 3, "max_distance $huge");
    is(closest('comit', ['commit'], max_distance => $huge)->{distance}, 1, "closest, max_distance $huge");
}
my $small = Text::Ludishtein::Matcher->new([ 'add', 'commit' ]);
is(scalar(() = $small->search('comit', 2**32)), 2, 'a count of 2**32');
is(scalar(() = $small->search('comit', 1e15)), 2, 'a count of 1e15');

# A reference is not a number, though Perl would make its address one.
eval { distance('a', 'b', []) };
like($@, qr/max_distance must be a whole number/, 'a reference as a limit');
eval { jaro_winkler('a', 'b', {}) };
like($@, qr/prefix_weight must be a number from 0 to 1/, 'a reference as a weight');

# Perl's own warnings, made fatal, leave nothing behind.
{
    local $SIG{__WARN__} = sub { die @_ };
    for my $text ("b\x{D800} a", "b\x{FFFF} a", "b\x{110000} a") {
        my $sorted = eval { use warnings FATAL => 'all'; sort_words($text) };
        is($@, '', 'sort_words says nothing about rare characters');
        is($sorted && length $sorted, 4, 'and keeps them');
    }
}

done_testing;
