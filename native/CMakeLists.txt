cmake_minimum_required(VERSION 3.21)
project(ludishtein VERSION 1.0.0 LANGUAGES CXX
    DESCRIPTION "Fuzzy string matching: the closest word in a list, near-duplicates, and the similarity of two strings")

include(CMakePackageConfigHelpers)
include(GNUInstallDirs)
find_package(Threads REQUIRED)

add_library(ludishtein INTERFACE)
add_library(ludishtein::ludishtein ALIAS ludishtein)
target_compile_features(ludishtein INTERFACE cxx_std_20)
target_link_libraries(ludishtein INTERFACE Threads::Threads)
target_include_directories(ludishtein INTERFACE
    $<BUILD_INTERFACE:${CMAKE_CURRENT_SOURCE_DIR}/include>
    $<INSTALL_INTERFACE:${CMAKE_INSTALL_INCLUDEDIR}>)

option(LUDISHTEIN_INSTALL "Add the install rules" ${PROJECT_IS_TOP_LEVEL})
option(LUDISHTEIN_TESTS "Build the tests and the example" ${PROJECT_IS_TOP_LEVEL})

if(LUDISHTEIN_INSTALL)
    set(package_dir ${CMAKE_INSTALL_DATADIR}/cmake/ludishtein)
    install(DIRECTORY include/ DESTINATION ${CMAKE_INSTALL_INCLUDEDIR})
    install(FILES LICENSE DESTINATION ${CMAKE_INSTALL_DATADIR}/licenses/ludishtein)
    install(TARGETS ludishtein EXPORT ludishtein)
    install(EXPORT ludishtein NAMESPACE ludishtein:: FILE ludishteinTargets.cmake
        DESTINATION ${package_dir})
    configure_package_config_file(cmake/ludishteinConfig.cmake.in ludishteinConfig.cmake
        INSTALL_DESTINATION ${package_dir})
    write_basic_package_version_file(ludishteinConfigVersion.cmake
        COMPATIBILITY SameMajorVersion ARCH_INDEPENDENT)
    install(FILES ${CMAKE_CURRENT_BINARY_DIR}/ludishteinConfig.cmake
        ${CMAKE_CURRENT_BINARY_DIR}/ludishteinConfigVersion.cmake DESTINATION ${package_dir})
endif()

if(LUDISHTEIN_TESTS)
    enable_testing()
    if(NOT CMAKE_BUILD_TYPE AND NOT CMAKE_CONFIGURATION_TYPES)
        set(CMAKE_BUILD_TYPE Release)
    endif()
    add_executable(ludishtein_example example/example.cpp)
    target_link_libraries(ludishtein_example PRIVATE ludishtein::ludishtein)
    add_test(NAME example COMMAND ludishtein_example)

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
        add_executable(ludishtein_test_${name} test/test_${name}.cpp)
        target_link_libraries(ludishtein_test_${name} PRIVATE ludishtein::ludishtein)
        target_compile_options(ludishtein_test_${name} PRIVATE ${warnings})
        add_test(NAME ${name} COMMAND ludishtein_test_${name} ${results})
        set_tests_properties(${name} PROPERTIES FIXTURES_REQUIRED results)
    endforeach()
endif()
