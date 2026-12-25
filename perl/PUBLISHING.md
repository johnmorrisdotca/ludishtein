# Publishing to CPAN

The distribution is `Text-Ludishtein`, the module `Text::Ludishtein`. Nothing is set up to upload it: a release is uploaded by hand from the owner's PAUSE account.

1. Once, ask for a PAUSE account at https://pause.perl.org/ (it is free; a person approves it, which can take a few days).
2. Raise `$VERSION` in `lib/Text/Ludishtein.pm` and add an entry to `Changes`. PAUSE never takes the same file name twice.
3. Build and test the archive: `sh perl/tools/dist.sh`. It prints where the archive is.
4. Upload it, either on the "Upload a file to CPAN" page of PAUSE, or with `cpan-upload` from the module `CPAN::Uploader`:

   - Keep the account name and password in a file only you can read, `~/.pause` (`chmod 600 ~/.pause`):

         user YOUR_PAUSE_ID
         password YOUR_PASSWORD

     If PAUSE offers your account an upload token by then, put it there instead of the password. Check the PAUSE site.

   - Run `cpan-upload Text-Ludishtein-<version>.tar.gz`.

To upload from GitHub Actions later, keep the same two values as repository secrets and write them to `~/.pause` in the job before `cpan-upload`. No such workflow exists now.

After the first upload, PAUSE gives the uploader the permissions for `Text::Ludishtein` and `Text::Ludishtein::Matcher`. MetaCPAN shows the release within an hour or so, and CPAN Testers reports follow over the next days.
