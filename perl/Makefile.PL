use 5.016;
use strict;
use warnings;
use Config;
use ExtUtils::MakeMaker;
use File::Spec;
use File::Temp ();

# In the repository the C++ headers are beside this folder; in the CPAN archive they are inside it.
my ($include) = grep { -f "$_/ludishtein.hpp" } 'include', '../native/include';
die "The C++ headers of Ludishtein are missing: expected include/ludishtein.hpp\n" unless defined $include;

my $msvc = $Config{cc} =~ /\bcl(\.exe)?$/i;
die "OS unsupported\nText::Ludishtein does not build with Microsoft's compiler yet. Use a Perl built with GCC or Clang,\n"
    . "such as Strawberry Perl 5.38 or later.\n"
    if $msvc;

my $cxx = find_compiler();

my @ccflags = ('-std=c++20', '-x', 'c++');
my @lddlflags;
my $arch = $Config{archname};
if ($Config{ccflags} =~ /-arch\s+x86_64/) {
    push @ccflags, '-Xarch_x86_64', '-mpopcnt';    # a universal Perl on macOS
}
elsif ($arch =~ /x86_64|amd64|x64/i && $Config{ccflags} !~ /-arch\s/) {
    push @ccflags, '-mpopcnt';
}
elsif ($arch =~ /\bi[3-6]86|MSWin32-x86-/) {
    push @ccflags, '-msse2', '-mfpmath=sse';
}
if ($^O ne 'MSWin32') {
    push @ccflags,   '-pthread';
    push @lddlflags, '-pthread';
}

WriteMakefile(
    NAME             => 'Text::Ludishtein',
    DISTNAME         => 'Text-Ludishtein',
    VERSION_FROM     => 'lib/Text/Ludishtein.pm',
    ABSTRACT         => 'did you mean? The closest word in a list and the similarity of two strings',
    AUTHOR           => 'John Morris <john@johnmorris.ca>',
    LICENSE          => 'mit',
    MIN_PERL_VERSION => '5.016',
    CONFIGURE_REQUIRES => { 'ExtUtils::MakeMaker' => '6.52' },
    (eval { ExtUtils::MakeMaker->VERSION('6.64'); 1 }
        ? (TEST_REQUIRES => { 'Test::More' => '0.96', 'IO::Uncompress::Gunzip' => 0 }) : ()),
    PREREQ_PM        => { 'XSLoader' => 0, 'Exporter' => 0, 'Carp' => 0 },
    INC              => "-I$include",
    CC               => $cxx,
    LD               => $cxx,
    XSOPT            => '-C++',
    CCFLAGS          => join(' ', $Config{ccflags}, @ccflags),
    LDDLFLAGS        => join(' ', $Config{lddlflags}, @lddlflags),
    OPTIMIZE         => '-O3',
    META_MERGE       => {
        'meta-spec' => { version => 2 },
        dynamic_config => 1,
        resources   => {
            repository => {
                type => 'git',
                url  => 'https://github.com/johnmorrisdotca/ludishtein.git',
                web  => 'https://github.com/johnmorrisdotca/ludishtein',
            },
            bugtracker => { web => 'https://github.com/johnmorrisdotca/ludishtein/issues' },
            homepage   => 'https://johnmorrisdotca.github.io/ludishtein/',
        },
        keywords => [
            qw(levenshtein damerau jaro-winkler fuzzy edit-distance did-you-mean spelling similarity
              deduplication closest-word japanese)
        ],
    },
    clean => { FILES => 'Ludishtein.c' },
);

# The header dependencies: a change to a header rebuilds the module.
sub MY::postamble {
    require File::Find;
    my @headers;
    File::Find::find(sub { push @headers, $File::Find::name if /\.hpp$/ }, $include);
    return "Ludishtein\$(OBJ_EXT) : @{[ sort @headers ]}\n";
}

# A C++ compiler that can build the headers, or a plain message about what is missing.
sub find_compiler {
    my @candidates;
    if (defined $ENV{CXX} && length $ENV{CXX}) { @candidates = ($ENV{CXX}) }
    else {
        my $cc = $Config{cc};
        my $plus = $cc;
        $plus =~ s/\bgcc\b/g++/ or $plus =~ s/\bclang\b/clang++/;
        @candidates = (($plus ne $cc ? $plus : ()), 'c++', 'g++', 'clang++');
    }
    my $dir = File::Temp->newdir;
    my $source = File::Spec->catfile($dir->dirname, 'check.cpp');
    my $program = File::Spec->catfile($dir->dirname, "check$Config{_exe}");
    open my $out, '>', $source or die "cannot write $source: $!\n";
    print {$out} <<'CPP';
#include <string>
#include <vector>
#include "ludishtein.hpp"
int main() {
    const std::vector<std::u32string> words{U"commit"};
    return ludishtein::Matcher<char32_t>(words).closest(U"comit") ? 0 : 1;
}
CPP
    close $out or die "cannot write $source: $!\n";
    my %seen;
    for my $candidate (grep { !$seen{$_}++ } @candidates) {
        my @command = split ' ', $candidate;
        my @run = (@command, '-std=c++20', ($^O eq 'MSWin32' ? () : '-pthread'), "-I$include", '-o', $program, $source);
        return $candidate if system(@run) == 0;
        print STDERR "Text::Ludishtein: $candidate cannot build C++20 code.\n";
    }
    print STDERR <<"MESSAGE";

Text::Ludishtein needs a C++20 compiler: GCC 11 or later, or Clang 14 or later (Apple's: Xcode 14 or later).
None was found (tried: @candidates). Install one, or name it in the CXX environment variable, for example
CXX=g++-13 perl Makefile.PL

MESSAGE
    die "OS unsupported\n";
}
