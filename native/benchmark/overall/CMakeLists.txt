# One program for each C++ package of overall.py. The other packages are fetched from GitHub.
cmake_minimum_required(VERSION 3.24)
project(overall LANGUAGES C CXX)

set(PACKAGES ludishtein-match rapidfuzz-cpp edlib StringZilla WFA2-lib symspell-c99 seqan3 liblevenshtein-cpp
    levenshtein.c CACHE STRING "The packages to make a program for")
set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_POLICY_VERSION_MINIMUM 3.5)
set(CMAKE_RUNTIME_OUTPUT_DIRECTORY $<1:${CMAKE_BINARY_DIR}>)
if(NOT CMAKE_BUILD_TYPE)
    set(CMAKE_BUILD_TYPE Release)
endif()

# The same for every package: the instructions of the computer that it runs on.
include(CheckCXXCompilerFlag)
check_cxx_compiler_flag(-march=native HAS_NATIVE)
if(HAS_NATIVE)
    add_compile_options(-march=native)
endif()

include(FetchContent)
function(program name header package version library)
    add_executable(${name} overall.cpp)
    target_compile_definitions(${name} PRIVATE PACKAGE_HEADER="${header}" NAME="${package}" VERSION="${version}")
    target_link_libraries(${name} PRIVATE ${library})
endfunction()
if("ludishtein-match" IN_LIST PACKAGES)
    add_subdirectory(${CMAKE_CURRENT_SOURCE_DIR}/../.. ludishtein_match)
    program(overall-ludishtein-match with_ludishtein.hpp ludishtein-match 1.0.0 ludishtein_match::ludishtein_match)
endif()
if("rapidfuzz-cpp" IN_LIST PACKAGES)
    FetchContent_Declare(rapidfuzz URL https://github.com/rapidfuzz/rapidfuzz-cpp/archive/refs/tags/v4.1.0.tar.gz)
    FetchContent_MakeAvailable(rapidfuzz)
    program(overall-rapidfuzz-cpp with_rapidfuzz.hpp rapidfuzz-cpp 4.1.0 rapidfuzz::rapidfuzz)
endif()
if("edlib" IN_LIST PACKAGES)
    FetchContent_Declare(edlib URL https://github.com/Martinsos/edlib/archive/refs/tags/v1.2.7.tar.gz)
    FetchContent_MakeAvailable(edlib)
    program(overall-edlib with_edlib.hpp edlib 1.2.7 edlib)
endif()
if("StringZilla" IN_LIST PACKAGES)
    set(STRINGZILLAS_BUILD_SHARED ON CACHE BOOL "" FORCE)
    # From Git, because its release files have no submodules.
    FetchContent_Declare(stringzilla GIT_REPOSITORY https://github.com/ashvardanian/StringZilla.git GIT_TAG v5.3.2
        GIT_SHALLOW ON)
    FetchContent_MakeAvailable(stringzilla)
    program(overall-stringzilla with_stringzilla.hpp StringZilla 5.3.2 stringzillas::cpus_shared)
endif()
if("WFA2-lib" IN_LIST PACKAGES)
    # Its own CMake file wants pkg-config, which many computers do not have.
    FetchContent_Declare(wfa2 URL https://github.com/Marco-Sola-Lab/WFA2-lib/archive/refs/tags/v2.3.6.tar.gz
        SOURCE_SUBDIR none)
    FetchContent_MakeAvailable(wfa2)
    file(GLOB wfa2_files ${wfa2_SOURCE_DIR}/alignment/*.c ${wfa2_SOURCE_DIR}/system/*.c ${wfa2_SOURCE_DIR}/utils/*.c
        ${wfa2_SOURCE_DIR}/wavefront/*.c ${wfa2_SOURCE_DIR}/bindings/cpp/*.cpp)
    add_library(wfa2 STATIC ${wfa2_files})
    target_include_directories(wfa2 PUBLIC ${wfa2_SOURCE_DIR})
    target_link_libraries(wfa2 PUBLIC m)
    program(overall-wfa2-lib with_wfa2.hpp WFA2-lib 2.3.6 wfa2)
endif()
if("symspell-c99" IN_LIST PACKAGES)
    FetchContent_Declare(symspell URL https://github.com/sumanpokhrel-11/symspell-c99/archive/refs/tags/v1.1.0.tar.gz
        SOURCE_SUBDIR none)
    FetchContent_MakeAvailable(symspell)
    add_library(symspell STATIC ${symspell_SOURCE_DIR}/src/symspell.c)
    target_include_directories(symspell PUBLIC ${symspell_SOURCE_DIR}/include)
    target_link_libraries(symspell PUBLIC m)
    program(overall-symspell-c99 with_symspell.hpp symspell-c99 1.1.0 symspell)
endif()
if("seqan3" IN_LIST PACKAGES)
    # Only headers. This is the commit of release 3.4.2.
    FetchContent_Declare(seqan3
        URL https://github.com/seqan/seqan3/archive/a23ab4eb28b5ea39af2353cd691dd2443fcd93a6.tar.gz SOURCE_SUBDIR none)
    FetchContent_MakeAvailable(seqan3)
    add_library(seqan3 INTERFACE)
    target_include_directories(seqan3 SYSTEM INTERFACE ${seqan3_SOURCE_DIR}/include)
    program(overall-seqan3 with_seqan3.hpp seqan3 3.4.2 seqan3)
    set_target_properties(overall-seqan3 PROPERTIES CXX_STANDARD 23)
endif()
if("liblevenshtein-cpp" IN_LIST PACKAGES)
    # It has no releases. Its own CMake file wants Protobuf, which only saves a list to a file.
    FetchContent_Declare(liblevenshtein
        URL https://github.com/vinary-tree/liblevenshtein-cpp/archive/5c0f9e9169aad0f3d2dd5350a0dca0049231feea.tar.gz
        SOURCE_SUBDIR none)
    FetchContent_MakeAvailable(liblevenshtein)
    set(from ${liblevenshtein_SOURCE_DIR})
    file(GLOB liblevenshtein_files ${from}/src/liblevenshtein/collection/*.cpp ${from}/src/liblevenshtein/distance/*.cpp
        ${from}/src/liblevenshtein/transducer/*.cpp ${from}/third-party/*.cpp)
    add_library(liblevenshtein STATIC ${liblevenshtein_files})
    target_include_directories(liblevenshtein PUBLIC ${from}/src ${from}/third-party ${from})
    program(overall-liblevenshtein-cpp with_liblevenshtein.hpp liblevenshtein-cpp 4.0.0 liblevenshtein)
endif()
if("levenshtein.c" IN_LIST PACKAGES)
    # The commit of release 2.0.2.
    FetchContent_Declare(levenshtein
        URL https://github.com/wooorm/levenshtein.c/archive/ca084af84e591ec126093dc1607c235fbf00d6db.tar.gz
        SOURCE_SUBDIR none)
    FetchContent_MakeAvailable(levenshtein)
    add_library(levenshtein STATIC ${levenshtein_SOURCE_DIR}/levenshtein.c)
    target_include_directories(levenshtein PUBLIC ${levenshtein_SOURCE_DIR})
    program(overall-levenshtein.c with_levenshtein_c.hpp levenshtein.c 2.0.2 levenshtein)
endif()
