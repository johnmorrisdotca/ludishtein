import shutil
import sysconfig
from pathlib import Path

from setuptools import Extension, setup
from setuptools.command.build_ext import build_ext
from setuptools.command.sdist import sdist

here = Path(__file__).resolve().parent
# The C++ headers are beside this folder in the repository, and inside it in a source package.
include = here / "include" if (here / "include").is_dir() else here.parent / "include"
mac = sysconfig.get_platform().startswith("macosx")
# A Python for both kinds of Mac builds for both at once.
x86 = sysconfig.get_platform().endswith(("x86_64", "amd64", "universal2"))


class BuildExt(build_ext):
    def build_extension(self, extension):
        if self.compiler.compiler_type == "msvc":
            flags = ["/std:c++20", "/O2", "/EHsc", "/utf-8"]
            avx2 = ["/arch:AVX2"]
        else:
            flags = ["-std=c++20", "-O3", "-g0", "-fvisibility=hidden"]
            avx2 = ["-mpopcnt", "-mavx2", "-mbmi", "-mbmi2"]
            if mac:
                avx2 = [part for flag in avx2 for part in ("-Xarch_x86_64", flag)]
        extension.extra_compile_args = flags + (avx2 if extension.name.endswith("_avx2") else [])
        # Two of them are made from one source, so each has a folder of its own.
        shared, self.build_temp = self.build_temp, str(Path(self.build_temp) / extension.name)
        super().build_extension(extension)
        self.build_temp = shared


class Sdist(sdist):
    def make_release_tree(self, base_dir, files):
        super().make_release_tree(base_dir, files)
        shutil.copytree(include, Path(base_dir) / "include", dirs_exist_ok=True)


# Relative where they are inside this folder, because setuptools warns about every other path.
headers = [
    str(path.relative_to(here) if path.is_relative_to(here) else path) for path in sorted(include.rglob("*.hpp"))
]


def native(name):
    return Extension(
        f"ludishtein_match.{name}",
        sources=["src/native.cpp"],
        include_dirs=[str(include)],
        depends=[*headers, *(str(path.relative_to(here)) for path in sorted(here.glob("src/native/*.hpp")))],
        define_macros=[("LUDISHTEIN_INIT", f"PyInit_{name}")],
        language="c++",
    )


extensions = [native("_native")]
if x86:
    # The second is for processors with AVX2. `_cpu` tells which of the two to load.
    extensions += [native("_native_avx2"), Extension("ludishtein_match._cpu", sources=["src/cpu.cpp"], language="c++")]
setup(ext_modules=extensions, cmdclass={"build_ext": BuildExt, "sdist": Sdist})
