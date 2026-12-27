# Every Perl example in README.md prints what the README says it prints.
use 5.016;
use strict;
use warnings;
use Test::More;
use File::Temp ();

open my $in, '<:raw', 'README.md' or plan skip_all => 'no README.md here';
my $readme = do { local $/ = undef; <$in> };
$readme =~ s/\r//g;    # a checkout on Windows
my @examples = $readme =~ /^```perl\n(.*?)^```\n\n```text\n(.*?)^```$/gms;
ok(@examples >= 6, 'the examples are there');

while (my ($code, $printed) = splice @examples, 0, 2) {
    my $file = File::Temp->new(SUFFIX => '.pl');
    print {$file} "use strict; use warnings;\n", $code;
    close $file or die "cannot write: $!";
    my @perl = ($^X, (map { "-I$_" } grep { !ref } @INC), "$file");
    open my $out, '-|', @perl or die "cannot run perl: $!";
    my $got = do { local $/ = undef; <$out> };
    close $out;
    $got =~ s/\r//g;
    is($got, $printed, (split /\n/, $code)[-1]);
}

done_testing;
