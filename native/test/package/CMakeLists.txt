# A program outside this repository that uses the installed package:
#   cmake -S native -B build -DCMAKE_INSTALL_PREFIX=prefix && cmake --install build
#   cmake -S native/test/package -B other -DCMAKE_PREFIX_PATH=$PWD/prefix && cmake --build other && ctest --test-dir other
# With -DFETCH=<folder of the repository> it takes the source as FetchContent does.
cmake_minimum_required(VERSION 3.21)
project(uses_ludishtein_match LANGUAGES CXX)
if(FETCH)
    include(FetchContent)
    FetchContent_Declare(ludishtein_match SOURCE_DIR ${FETCH} SOURCE_SUBDIR native)
    FetchContent_MakeAvailable(ludishtein_match)
else()
    find_package(ludishtein_match 1.0 REQUIRED)
endif()
add_executable(example ../../example/example.cpp)
target_link_libraries(example PRIVATE ludishtein_match::ludishtein_match)
if(WIN32)  # A program there often includes this one first, and it has macros with the names of ordinary functions.
    target_compile_options(example PRIVATE $<IF:$<CXX_COMPILER_ID:MSVC>,/FIwindows.h,-includewindows.h>)
endif()
enable_testing()
add_test(NAME example COMMAND example)
