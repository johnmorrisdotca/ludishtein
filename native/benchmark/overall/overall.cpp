// The tests of overall.py with one C++ package. It is compiled once for each package.
//   overall-<package> <file of tests> [file for the results]
// Prints the time of each way to do a test, in nanoseconds of processor time for each item.
#include <algorithm>
#include <chrono>
#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <ctime>
#include <fstream>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>

#include PACKAGE_HEADER

static double now() {
#if defined(_WIN32)  // The processor time of a thread moves in steps of 16 ms there.
    return std::chrono::duration<double, std::nano>(std::chrono::steady_clock::now().time_since_epoch()).count();
#else
    timespec time{};
    clock_gettime(CLOCK_THREAD_CPUTIME_ID, &time);
    return static_cast<double>(time.tv_sec) * 1e9 + static_cast<double>(time.tv_nsec);
#endif
}

static std::u16string widened(const std::string& text) {
    std::u16string out;
    for (std::size_t i = 0; i < text.size();) {
        const auto lead = static_cast<unsigned char>(text[i]);
        const int more = lead < 0x80 ? 0 : lead < 0xE0 ? 1 : lead < 0xF0 ? 2 : 3;
        std::uint32_t point = more == 0 ? lead : lead & (0x3Fu >> more);
        for (int k = 1; k <= more; ++k)
            point = point << 6 | (static_cast<unsigned char>(text[i + static_cast<std::size_t>(k)]) & 0x3Fu);
        if (point >= 0x10000)
            out += static_cast<char16_t>(0xD7C0 + (point >> 10)),
                out += static_cast<char16_t>(0xDC00 + (point & 0x3FF));
        else out += static_cast<char16_t>(point);
        i += static_cast<std::size_t>(more) + 1;
    }
    return out;
}

int main(int argc, char** argv) {
    if (argc < 2) return std::fprintf(stderr, "usage: %s <file of tests> [file for the results]\n", argv[0]), 2;
    std::ifstream in(argv[1]);
    std::string line;
    const auto number = [&] {
        std::getline(in, line);
        return std::stoul(line);
    };
    std::vector<std::vector<std::string>> lists(number());
    for (auto& strings : lists) {
        strings.resize(number());
        for (auto& one : strings) std::getline(in, one);
    }
    std::vector<Test> tests(number());
    for (auto& test : tests) {
        long limit = 0, hint = 0;
        in >> test.kind >> limit >> hint >> test.first >> test.second >> test.wide;
        if (limit >= 0) test.limit = static_cast<std::size_t>(limit);
        if (hint >= 0) test.hint = static_cast<std::size_t>(hint);
    }
    if (!in) return std::fprintf(stderr, "%s cannot be read\n", argv[1]), 1;

    std::ofstream results;
    if (argc > 2) results.open(argv[2]), results.precision(17), results << '{';
    std::ostringstream times;  // Printed as one line at the end, because some packages print lines of their own.
    times.precision(12);
    times << "{\"versions\":{\"" << NAME << "\":\"" << VERSION << "\"},\"times\":{";
    bool any = false;
    const auto measure = [&](std::size_t index, const auto& first, const auto& second) {
        const Test& test = tests[index];
        const Ways all = ways(test, first, second);
        if (all.empty()) return;
        times << (any ? "," : "") << '"' << index << "\":[";
        if (results.is_open()) results << (any ? "," : "") << '"' << index << "\":[";
        any = true;
        for (const Way& way : all) {
            const bool whole_list = way.rows == 0 && (test.kind == "duplicates" || test.kind.starts_with("table"));
            std::size_t items = whole_list ? 1 : first.size();
            const auto timed = [&](std::size_t n) {
                const double started = now();
                way.run(n);
                return now() - started;
            };
            double spent = 0, done = 1;
            if (!whole_list) {
                way.run(2);
                const std::size_t tried = std::min<std::size_t>(20, items);
                spent = timed(tried);
                const double all_items = spent / static_cast<double>(tried) * static_cast<double>(items);
                if (spent > 5e8) items = tried;
                else if (all_items > 1e9)
                    items = std::max<std::size_t>(
                        20, static_cast<std::size_t>(5e8 / all_items * static_cast<double>(items)));
            }
            // The first run of a slow package counts, so that it is not repeated.
            if (spent <= 5e8) spent = timed(items);
            if (results.is_open()) {
                if (&way != &all.front()) results << ',';
                way.show(results);
            }
            if (spent <= 5e8)
                for (spent = done = 0; spent < 5e7; ++done) spent += timed(items);
            times << (&way == &all.front() ? "[" : ",[")
                  << spent / done / static_cast<double>(items) * static_cast<double>(std::max<std::size_t>(way.rows, 1))
                  << ',' << (whole_list ? first.size() : items) << ']';
        }
        times << ']';
        if (results.is_open()) results << ']';
    };
    for (std::size_t index = 0; index < tests.size(); ++index) {
        const auto &first = lists[tests[index].first], &second = lists[tests[index].second];
        if (!tests[index].wide) {
            measure(index, first, second);
            continue;
        }
        std::vector<std::u16string> a, b;
        for (const auto& one : first) a.push_back(widened(one));
        for (const auto& one : second) b.push_back(widened(one));
        measure(index, a, b);
    }
    std::cout << '\n' << times.str() << "}}\n";
    if (results.is_open()) results << "}\n";
    return 0;
}
