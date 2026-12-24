"""Runs every example in the documentation."""

import doctest
import inspect
import unittest
from pathlib import Path

import ludishtein_match as lm
from ludishtein_match import _text


class Examples(unittest.TestCase):
    def run_text(self, text, name):
        test = doctest.DocTestParser().get_doctest(text, {}, name, None, 0)
        found = []
        result = doctest.DocTestRunner(verbose=False).run(test, out=found.append)
        self.assertEqual(result.failed, 0, "".join(found))
        return result.attempted

    def test_docstrings(self):
        self.assertGreater(self.run_text(lm.__doc__, "ludishtein_match"), 0)
        for name in lm.__all__:
            thing = getattr(lm, name)
            if not callable(thing):
                continue
            count = self.run_text(inspect.getdoc(thing) or "", name)
            for part, member in vars(thing).items() if inspect.isclass(thing) else ():
                if not part.startswith("_") and callable(member):
                    count += self.run_text(inspect.getdoc(member) or "", f"{name}.{part}")
            if inspect.isbuiltin(thing) or inspect.getmodule(thing) is _text:
                self.assertGreater(count, 0, f"{name} has no example")

    def test_readme(self):
        readme = Path(__file__).resolve().parent.parent / "README.md"
        text = readme.read_text("utf-8")
        blocks = [block.split("```")[0] for block in text.split("```python\n")[1:]]
        self.assertGreater(self.run_text("\n".join(blocks), "README.md"), 10)


if __name__ == "__main__":
    unittest.main()
