cmake_minimum_required(VERSION 3.21)
project(ludishtein_match VERSION 1.0.0 LANGUAGES CXX
    DESCRIPTION "Fuzzy string matching: the closest word in a list, near-duplicates, and the similarity of two strings")

include(CMakePackageConfigHelpers)
include(GNUInstallDirs)
find_package(Threads REQUIRED)

add_library(ludishtein_match INTERFACE)
add_library(ludishtein_match::ludishtein_match ALIAS ludishtein_match)
target_compile_features(ludishtein_match INTERFACE cxx_std_20)
target_link_libraries(ludishtein_match INTERFACE Threads::Threads)
target_include_directories(ludishtein_match INTERFACE
    $<BUILD_INTERFACE:${CMAKE_CURRENT_SOURCE_DIR}/include>
    $<INSTALL_INTERFACE:${CMAKE_INSTALL_INCLUDEDIR}>)

option(LUDISHTEIN_MATCH_INSTALL "Add the install rules" ${PROJECT_IS_TOP_LEVEL})
option(LUDISHTEIN_MATCH_TESTS "Build the tests and the example" ${PROJECT_IS_TOP_LEVEL})

if(LUDISHTEIN_MATCH_INSTALL)
    set(package_dir ${CMAKE_INSTALL_DATADIR}/cmake/ludishtein_match)
    install(DIRECTORY include/ DESTINATION ${CMAKE_INSTALL_INCLUDEDIR})
    install(FILES LICENSE DESTINATION ${CMAKE_INSTALL_DATADIR}/licenses/ludishtein_match)
    install(TARGETS ludishtein_match EXPORT ludishtein_match)
    install(EXPORT ludishtein_match NAMESPACE ludishtein_match:: FILE ludishtein_matchTargets.cmake
        DESTINATION ${package_dir})
    configure_package_config_file(cmake/ludishtein_matchConfig.cmake.in ludishtein_matchConfig.cmake
        INSTALL_DESTINATION ${package_dir})
    write_basic_package_version_file(ludishtein_matchConfigVersion.cmake
        COMPATIBILITY SameMajorVersion ARCH_INDEPENDENT)
    install(FILES ${CMAKE_CURRENT_BINARY_DIR}/ludishtein_matchConfig.cmake
        ${CMAKE_CURRENT_BINARY_DIR}/ludishtein_matchConfigVersion.cmake DESTINATION ${package_dir})
endif()

if(LUDISHTEIN_MATCH_TESTS)
    enable_testing()
    if(NOT CMAKE_BUILD_TYPE AND NOT CMAKE_CONFIGURATION_TYPES)
        set(CMAKE_BUILD_TYPE Release)
    endif()
    add_executable(ludishtein_match_example example/example.cpp)
    target_link_libraries(ludishtein_match_example PRIVATE ludishtein_match::ludishtein_match)
    add_test(NAME example COMMAND ludishtein_match_example)

    # With Node and the built JavaScript package at hand, the tests compare with its results too.
    find_program(NODE node)
    set(results)
    if(NODE AND EXISTS ${CMAKE_CURRENT_SOURCE_DIR}/../dist/index.js)
        set(results ${CMAKE_CURRENT_BINARY_DIR}/vectors.txt)
        add_test(NAME results COMMAND ${NODE} ${CMAKE_CURRENT_SOURCE_DIR}/test/vectors.mjs ${results})
        set_tests_properties(results PROPERTIES FIXTURES_SETUP results)
    endif()
    set(warnings -Wall -Wextra -Wpedantic -Wconversion -Wsign-conversion -Wshadow -Wold-style-cast)
    if(MSVC)
        set(warnings /W4 /utf-8)
    endif()
    foreach(name lookup matcher scores edits ranker)
        add_executable(ludishtein_match_test_${name} test/test_${name}.cpp)
        target_link_libraries(ludishtein_match_test_${name} PRIVATE ludishtein_match::ludishtein_match)
        target_compile_options(ludishtein_match_test_${name} PRIVATE ${warnings})
        add_test(NAME ${name} COMMAND ludishtein_match_test_${name} ${results})
        set_tests_properties(${name} PROPERTIES FIXTURES_REQUIRED results)
    endforeach()
endif()
