use 5.016;
use strict;
use warnings;
use Config;

BEGIN {
    if (!$Config{useithreads}) {
        print "1..0 # SKIP this Perl has no threads\n";
        exit 0;
    }
}
use threads;
use Test::More;
use Text::Ludishtein qw(:all);

my $matcher = Text::Ludishtein::Matcher->new([qw(add commit push)]);
my @workers = map {
    threads->create(
        sub {
            my $lived = eval { $matcher->closest('comit'); 1 };
            my $error = $lived ? 'no error' : $@;
            my $own   = Text::Ludishtein::Matcher->new([qw(add commit push)]);
            my $right = 0;
            for (1 .. 500) {
                $right++ if $own->closest('comit')->{index} == 1 && distance('kitten', 'sitting') == 3;
            }
            return "$right|$error";
        }
    );
} 1 .. 4;

for my $worker (@workers) {
    my ($right, $error) = split /\|/, $worker->join, 2;
    is($right, 500, 'a thread with its own Matcher');
    like($error, qr/no index here/, 'and the Matcher of another thread dies with a message');
}
is($matcher->closest('comit')->{index}, 1, 'the Matcher still works where it was made');

done_testing;
