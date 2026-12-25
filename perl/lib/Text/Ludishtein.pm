package Text::Ludishtein;

use 5.016;
use strict;
use warnings;
use Carp     ();
use Exporter qw(import);
use XSLoader ();

our $VERSION = '1.000';

XSLoader::load('Text::Ludishtein', $VERSION);

our @EXPORT_OK = qw(
  closest damerau_distance distance edit_operations hamming_distance indel_distance jaro jaro_winkler lcs_length
  near_duplicates osa_distance partial_match partial_ratio partial_token_ratio partial_token_set_ratio
  partial_token_sort_ratio quick_ratio ratio similarity sort_words token_ratio token_set_ratio token_sort_ratio
  weighted_ratio
);
our %EXPORT_TAGS = (all => \@EXPORT_OK);

sub closest {
    Carp::croak('usage: closest($query, \@words, %options)') if @_ < 2 || @_ % 2;
    my ($query, $words, %options) = @_;
    my ($max, $swaps, $normalize) = _options(\%options, qw(max_distance swaps normalize));
    my ($key, $keys) = ($query, $words);
    if ($normalize) {
        $keys = _normalized($normalize, _strings($words, 'words'));
        $key  = _normalized($normalize, _strings([$query], 'the query'))->[0];
    }
    my ($index, $distance) = _closest($key, $keys, $max, $swaps) or return undef;    ## no critic (ProhibitExplicitReturnUndef)
    return { word => $words->[$index], index => $index, distance => $distance };
}

sub near_duplicates {
    Carp::croak('usage: near_duplicates(\@words, $max_distance, %options)') if @_ < 2 || @_ % 2;
    my ($words, $max, %options) = @_;
    my ($swaps, $normalize) = _options(\%options, qw(swaps normalize));
    Carp::croak('max_distance is needed') unless defined $max;
    $words = _normalized($normalize, _strings($words, 'words')) if $normalize;
    return @{ _near_duplicates($words, $max, $swaps) };
}

# The values of the named options, in the order asked for.
sub _options {
    my ($given, @known) = @_;
    my %known = map { $_ => 1 } @known;
    my @wrong = grep { !$known{$_} } sort keys %{$given};
    Carp::croak("unknown option: @wrong") if @wrong;
    Carp::croak('normalize must be a code reference')
      if defined $given->{normalize} && ref $given->{normalize} ne 'CODE';
    return @{$given}{@known};
}

sub _normalized {
    my ($normalize, $strings) = @_;
    return [ map { scalar $normalize->($_) } @{$strings} ];
}

package Text::Ludishtein::Matcher;    ## no critic (ProhibitMultiplePackages)

sub new {
    Carp::croak('usage: Text::Ludishtein::Matcher->new(\@words, %options)') if @_ < 2 || @_ % 2;
    my ($class, $words, %options) = @_;
    my ($swaps, $normalize, $prepare_for) =
      Text::Ludishtein::_options(\%options, qw(swaps normalize prepare_for));
    my $kept = Text::Ludishtein::_strings($words, 'words');
    my $keys = $normalize ? Text::Ludishtein::_normalized($normalize, $kept) : $kept;
    return bless {
        words     => $kept,
        normalize => $normalize,
        index     => _index($keys, $swaps, $prepare_for),
    }, ref $class || $class;
}

sub size { return scalar @{ $_[0]{words} } }

sub words { return @{ $_[0]{words} } }

sub closest {
    Carp::croak('usage: $matcher->closest($query, $max_distance)') if @_ < 2 || @_ > 3;
    my ($self, $query, $max) = @_;
    my ($index, $distance) = _closest($self->{index}, $self->_key($query), $max)
      or return undef;    ## no critic (ProhibitExplicitReturnUndef)
    return { word => $self->{words}[$index], index => $index, distance => $distance };
}

sub search {
    Carp::croak('usage: $matcher->search($query, $count, $max_distance)') if @_ < 2 || @_ > 4;
    my ($self, $query, $count, $max) = @_;
    my $words = $self->{words};
    return map { { word => $words->[ $_->[0] ], index => $_->[0], distance => $_->[1] } }
      _search($self->{index}, $self->_key($query), $count, $max);
}

sub _key {
    my ($self, $query) = @_;
    my $normalize = $self->{normalize} or return $query;
    my $given     = Text::Ludishtein::_strings([$query], 'the query')->[0];
    return scalar $normalize->($given);
}

1;

__END__

=encoding utf8

=head1 NAME

Text::Ludishtein - did you mean? The closest word in a list and the similarity of two strings

=head1 SYNOPSIS

    use Text::Ludishtein qw(closest);

    my $found = closest('comit', [qw(add commit push)]);
    print "did you mean $found->{word}?\n";    # did you mean commit?

=head1 DESCRIPTION

Fuzzy string matching: the closest word in a list, near-duplicates in a list, and the distance or similarity of two
strings. It is a small XS module over the C++20 version of Ludishtein, whose results are the same as those of the
JavaScript, C++, Python and Rust versions.

A character is one code point, as C<length> counts them. Text read from a file or a terminal as bytes has one
character for each byte, so decode it first (C<< open my $in, '<:encoding(UTF-8)', $path >>, or L<Encode>). Strings
are compared as Perl sees them: nothing is normalized unless you ask, so an C<é> and an C<e> followed by a combining
accent differ (see L<Unicode::Normalize>).

Nothing is exported unless you ask. C<:all> imports every function.

=head1 MANY LOOKUPS IN ONE LIST

    use Text::Ludishtein;

    my $commands = Text::Ludishtein::Matcher->new([qw(add commit push pull)]);
    my $best     = $commands->closest('comit', 2);    # { word => 'commit', index => 1, distance => 1 }
    my @three    = $commands->search('pus', 3);       # closest first, then in list order

A Matcher keeps a copy of the list and builds an index when it needs one, so that a lookup does not read every word.

=over

=item C<< Text::Ludishtein::Matcher->new(\@words, swaps => 0, normalize => \&sub, prepare_for => 0) >>

With C<swaps>, two adjacent characters that changed places are one edit. C<normalize> is applied to every word and
every query before they are compared, and the word you get back is as it is in the list. C<prepare_for> builds the
indexes for that many edits at once.

=item C<< $matcher->closest($query, $max_distance) >>

The closest word within C<$max_distance> edits (any number if undef), as a hash reference with C<word>, C<index>
and C<distance>, or undef. Of equally close words, the first in the list.

=item C<< $matcher->search($query, $count, $max_distance) >>

The closest C<$count> words (all if undef), closest first and then in list order, as hash references.

=item C<< $matcher->size >>, C<< $matcher->words >>

How many words there are, and the words.

=back

=head1 FUNCTIONS

=head2 closest($query, \@words, %options)

The closest word in a list, for a single lookup: no index is built. The options are C<max_distance>, C<swaps> and
C<normalize>. It returns a hash reference as L</MANY LOOKUPS IN ONE LIST> does, or undef.

=head2 near_duplicates(\@words, $max_distance, %options)

Every pair of entries within C<$max_distance> edits, in list order, as hash references with C<first>, C<second> (the
two indexes) and C<distance>. The options are C<swaps> and C<normalize>.

=head2 Edit distances

=over

=item C<distance($first, $second, $max_distance)>

The Levenshtein distance. With a limit, a distance above it is given as the limit plus 1, and found sooner.

=item C<osa_distance($first, $second, $max_distance)>

The same with a swap of two adjacent characters as one edit (optimal string alignment).

=item C<damerau_distance($first, $second)>

The full Damerau-Levenshtein distance.

=item C<indel_distance>, C<lcs_length>, C<hamming_distance>

Insertions and deletions only; the length of the longest common subsequence; positions that differ.

=item C<edit_operations($source, $target)>

The edits that turn one string into the other, as hash references with C<kind> (C<replace>, C<insert> or
C<delete>), C<source_index> and C<target_index>.

=back

=head2 Similarity, 0 to 1

C<similarity($first, $second)> is 1 minus the distance divided by the longer length. C<jaro($first, $second)> and
C<jaro_winkler($first, $second, $prefix_weight)> were made for the names of people.

=head2 Ratios, 0 to 100

C<ratio>, C<quick_ratio>, C<partial_ratio>, C<token_sort_ratio>, C<token_set_ratio>, C<token_ratio>,
C<partial_token_sort_ratio>, C<partial_token_set_ratio>, C<partial_token_ratio> and C<weighted_ratio>, each of two
strings. C<partial_match($first, $second)> says where the best part is, as a hash reference with C<score>, C<within>
(C<first> or C<second>), C<start> and C<end>. C<sort_words($text)> gives the words of a string, sorted.

=head1 ARGUMENTS AND ERRORS

A number is compared as the string Perl makes of it, and an object with overloaded stringification as that string.
undef and other references are errors. Errors are exceptions: catch them with C<eval>.

=head1 THREADS

Functions can be called from any thread. A Matcher belongs to the thread that made it: in a thread started
afterwards it has no index, and a lookup dies with a message. Make it in the thread that uses it. After C<fork>, the
child can use it. The module starts no threads.

=head1 NOT IN THIS VERSION

The C++, Python and JavaScript versions also rank a list by score (C<Ranker>), score many pairs or a whole table in
one call, look up many queries on several cores, and give edit blocks. This version does not yet.

=head1 INSTALLATION

A C++20 compiler is needed to install: GCC 11 or later, or Clang 14 or later. On Windows, use Strawberry Perl 5.38
or later. Nothing outside the Perl core is needed to run.

=head1 日本語

Ludishtein（ルーディシュタイン）は、入力にいちばん近い単語をリストから探す、あいまい検索のモジュールです。

    use utf8;
    use Text::Ludishtein qw(closest);

    my $found = closest('とうきう', [ 'とうきょう', 'おおさか' ]);    # word => 'とうきょう'

文字はコードポイント単位で数えます。ファイルや端末から読んだ文字列は、先にデコードしてください。
インストールには C++20 に対応したコンパイラーが必要です。関数の説明は上の英語の節にあります。

=head1 SEE ALSO

L<https://github.com/johnmorrisdotca/ludishtein>

=head1 AUTHOR

John Morris

=head1 LICENSE

MIT. See the file LICENSE.

=cut
