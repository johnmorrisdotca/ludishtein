# What Perl can hand over that is not a plain string, and errors: always an exception, never a crash.
use 5.016;
use strict;
use warnings;
use Test::More;
use Encode ();
use Text::Ludishtein qw(:all);

sub dies_like {
    my ($code, $pattern, $name) = @_;
    my $lived = eval { $code->(); 1 };
    my $error = $lived ? 'no error' : $@;
    return like($error, $pattern, $name);
}

dies_like(sub { distance(undef, 'a') }, qr/first must be a string, not undef/, 'undef');
dies_like(sub { distance('a', []) },    qr/second must be a string, not a reference/, 'a reference');
dies_like(sub { distance('a') },        qr/Usage/, 'one string');
dies_like(sub { distance('a', 'b', -1) }, qr/max_distance must be a whole number/, 'a negative limit');
dies_like(sub { distance('a', 'b', 1.5) }, qr/max_distance must be a whole number/, 'a fraction');
dies_like(sub { distance('a', 'b', 'x') }, qr/max_distance must be a whole number/, 'not a number');
dies_like(sub { ratio('a', 'b', 1) }, qr/ratio takes two strings/, 'no third argument');
dies_like(sub { jaro_winkler('a', 'b', 2) }, qr/prefix_weight must be a number from 0 to 1/, 'from C++');
dies_like(sub { closest('a', 'abc') }, qr/words must be an array reference/, 'not a list');
dies_like(sub { closest('a', [ 'b', undef ]) }, qr/words 1 must be a string, not undef/, 'undef in a list');
dies_like(sub { closest('a', [], wrong => 1) }, qr/unknown option: wrong/, 'a wrong option');
dies_like(sub { closest('a', [], normalize => 'lc') }, qr/normalize must be a code reference/, 'normalize');
dies_like(sub { closest('a', ['b'], normalize => sub { die "mine\n" }) }, qr/^mine$/, 'normalize can die');
dies_like(sub { closest('a', ['b'], normalize => sub { undef }) }, qr/not undef/, 'normalize returns undef');
dies_like(sub { near_duplicates(['a'], undef) }, qr/max_distance is needed/, 'near_duplicates without a limit');
dies_like(sub { Text::Ludishtein::Matcher->new([ 'a', {} ]) }, qr/words 1 must be a string/, 'a hash in a list');
dies_like(sub { Text::Ludishtein::Matcher->new(['a'])->search('a', 0) }, qr/count must be a whole number, 1/,
    'a count of 0');
dies_like(sub { bless({ words => [], index => \1 }, 'Text::Ludishtein::Matcher')->closest('a') },
    qr/no index/, 'a Matcher that was made by hand');

my $broken = "\xFF\xFE";
Encode::_utf8_on($broken);
dies_like(sub { distance($broken, 'a') }, qr/not well-formed UTF-8/, 'broken UTF-8, from C++');
dies_like(sub { Text::Ludishtein::Matcher->new([ 'a', $broken ]) }, qr/not well-formed UTF-8/, 'in a list too');
dies_like(sub { closest('a', [$broken]) }, qr/not well-formed UTF-8/, 'and in closest');
is(distance('a', 'b'), 1, 'all is well after an error');

is(distance(123, 1234), 1, 'numbers are their strings');
is(distance(1.5, '1.5'), 0, 'a fraction too');
is(distance('a', 'b', '1'), 1, 'a limit given as a string');
is(closest(12, [ 10, 12 ])->{word}, 12, 'numbers in a list');

{

    package Named;
    use overload '""' => sub { $_[0][0] }, fallback => 1;
}
my $object = bless(['commit'], 'Named');
is(distance($object, 'commit'), 0, 'an object with a string form');
is(closest('comit', [$object])->{index}, 0, 'in a list');

{

    package Changing;
    sub TIESCALAR { my $count = 0; return bless(\$count, __PACKAGE__) }
    sub FETCH     { my ($self) = @_; return 'a' x ++${$self} }
}
tie my $tied, 'Changing';
is(distance($tied, ''), 1, 'a tied value is read once');
is(distance($tied, $tied), 1, 'and once for each argument');

{

    package Grows;
    sub TIEARRAY  { return bless({}, __PACKAGE__) }
    sub FETCHSIZE { return 2 }
    sub FETCH     { my (undef, $i) = @_; return "word$i" }
}
tie my @tied, 'Grows';
is(closest('word1', \@tied)->{index}, 1, 'a tied list');

for my $word ('abc') {
    is(distance(substr($word, 1), 'bc'), 0, 'substr');
}
'abc' =~ /(b)/;
is(distance($1, 'b'), 0, 'a match variable');

done_testing;
