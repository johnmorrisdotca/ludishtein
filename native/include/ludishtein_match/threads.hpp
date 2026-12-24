// Work shared out over threads that are started once and then kept. After its work a thread waits in a loop for 25
// microseconds at most, so that a call that soon follows need not wake it, and then it sleeps. A call wakes two threads,
// and each of them two more, until there are enough.
#pragma once

#include <algorithm>
#include <atomic>
#include <chrono>
#include <condition_variable>
#include <cstddef>
#include <cstdint>
#include <exception>
#include <mutex>
#include <thread>

#if defined(__unix__) || defined(__APPLE__)
#include <unistd.h>
#endif
#if defined(_MSC_VER) && !defined(__clang__)
#include <intrin.h>
#endif

#include "letters.hpp"

namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail {

using Clock = std::chrono::steady_clock;

// Some nanoseconds in which this core does next to nothing.
inline void rest_a_moment() {
#if defined(__aarch64__)
    __asm__ volatile("isb");  // NOLINT(portability-no-assembler): No compiler has a function for it everywhere.
#elif defined(__x86_64__) || defined(__i386__)
    __builtin_ia32_pause();
#elif defined(_M_X64) || defined(_M_IX86)
    _mm_pause();
#elif defined(_M_ARM64)
    __isb(_ARM64_BARRIER_SY);
#else
    std::this_thread::yield();
#endif
}

class Pool {
public:
    // Never destroyed: its threads sleep until the program ends, which spares every program a wait at its end.
    static Pool& shared() {
        static std::atomic<Pool*> pool{nullptr};
        Pool* now = pool.load(std::memory_order_acquire);
        // A forked process has the memory of the pool but none of its threads, so it gets a new one.
        if (now != nullptr && now->process_ == process()) return *now;
        Pool* const made = new Pool;
        if (pool.compare_exchange_strong(now, made, std::memory_order_acq_rel)) return *made;
        delete made;
        return *now;
    }

    static std::size_t cores() {
        static const std::size_t count = std::max(1u, std::thread::hardware_concurrency());
        return count;
    }

    // Whether a thread waits in its loop, and so can be had for next to nothing.
    bool awake() const { return threads_ > asleep_; }

    // Calls `run(context)` on up to `helpers` threads besides this one, which calls it too, and returns when all are
    // done. When the pool is busy with another call, this thread does the work alone.
    void help(std::size_t helpers, void (*run)(void*), void* context) {
        if (helpers == 0 || taken_.test_and_set(std::memory_order_acquire)) return run(context);
        run_ = run, context_ = context, wanted_ = helpers = std::min<std::size_t>(helpers, most_helpers);
        call_ = (number(call_) + 1) << 20 | static_cast<std::uint32_t>(helpers) << 10;
        if (!awake()) wake_more();
        run(context);
        call_ &= ~(most_helpers << 10);  // Whoever has not come by now is not needed any more.
        const auto done = [this] { return working(call_) == 0; };
        if (!soon(done)) {
            std::unique_lock lock(guard_);
            caller_sleeps_ = true;
            done_.wait(lock, done);
            caller_sleeps_ = false;
        }
        taken_.clear(std::memory_order_release);
    }

private:
    static constexpr std::uint32_t most_helpers = 1023;

    std::atomic_flag taken_;  // Not a mutex: `run` may come back here in the same thread.
    void (*run_)(void*) = nullptr;
    void* context_ = nullptr;
    // The number of the call, how many more may help with it, and how many are at work: 12, 10 and 10 bits. The threads
    // that wait read it all the time, so nothing else is near it in memory.
    [[maybe_unused]] char apart_[128];
    std::atomic<std::uint32_t> call_{0};
    [[maybe_unused]] char apart_too_[128];
    std::atomic<std::size_t> threads_{0}, asleep_{0}, wanted_{0};
    std::atomic<bool> caller_sleeps_{false};
    std::mutex guard_;  // Of the threads that sleep.
    std::condition_variable wake_, done_;
    std::size_t called_ = 0;
    const long process_ = process();

    static std::uint32_t number(std::uint32_t call) { return call >> 20; }
    static std::uint32_t open(std::uint32_t call) { return call >> 10 & most_helpers; }
    static std::uint32_t working(std::uint32_t call) { return call & most_helpers; }

    static long process() {
#if defined(__unix__) || defined(__APPLE__)
        return static_cast<long>(::getpid());
#else
        return 0;
#endif
    }

    // Waits in a loop until `ready()`, but not for long, and not at all where that would keep the only core.
    template <class Ready>
    static bool soon(const Ready& ready) {
        if (cores() == 1) return ready();
        const auto end = Clock::now() + std::chrono::microseconds(25);
        do {
            for (int i = 0; i < 16; ++i) {
                if (ready()) return true;
                rest_a_moment();
            }
        } while (Clock::now() < end);
        return false;
    }

    // Wakes two threads, or starts them, unless those that are awake are enough.
    void wake_more() {
        for (int i = 0; i < 2; ++i) {
            const std::uint32_t call = call_;
            if (open(call) + working(call) + asleep_ <= threads_) return;
            std::unique_lock lock(guard_);
            if (asleep_ > 0) {
                --asleep_, ++called_;
                lock.unlock();  // Or the thread that wakes would have to wait for it.
                wake_.notify_one();
            } else if (threads_ < wanted_) {
                try {
                    std::thread([this] { serve(); }).detach();
                    ++threads_;
                } catch (const std::exception&) {  // NOLINT(bugprone-empty-catch): Those there are do the work.
                }
            }
        }
    }

    void serve() {
        std::uint32_t last = 0;  // The call that this thread helped with last.
        const auto wanted = [&](std::uint32_t call) { return open(call) > 0 && number(call) != last; };
        const auto called = [&] { return wanted(call_); };
        for (;;) {
            if (!soon(called)) {
                std::unique_lock lock(guard_);
                ++asleep_;
                if (called()) --asleep_;  // By someone who has still seen this thread awake.
                else wake_.wait(lock, [this] { return called_ > 0; }), --called_;
            }
            std::uint32_t call = call_;
            while (wanted(call) && !call_.compare_exchange_weak(call, call - (1u << 10) + 1)) {
            }
            if (!wanted(call)) continue;
            last = number(call);
            wake_more();
            run_(context_);
            if (working(call_.fetch_sub(1)) == 1 && caller_sleeps_) {
                {
                    const std::lock_guard lock(guard_);
                }
                done_.notify_one();
            }
        }
    }
};

// Runs `work(from, to)` over 0 to `total`, `chunk` or more at a time, on up to `threads` threads. 0 is one for each
// core. This thread works alone at first, and only gets help when what is left is worth it.
template <class Work>
void shared_out(std::size_t total, std::size_t chunk, unsigned threads, Work&& work) {
    const std::size_t most = threads == 0 ? Pool::cores() : threads;
    if (most == 1 || total <= chunk) {
        if (total > 0) work(std::size_t{0}, total);
        return;
    }
    struct Shared {
        std::atomic<std::size_t> next{0};
        std::size_t total, chunk;
        Work& work;
        std::mutex guard;
        std::exception_ptr failure;
    } shared{{}, total, chunk, work, {}, {}};
    Pool& pool = Pool::shared();
    // Seconds: until the first estimate, for each thread to be worth it, and for a lot to be worth taking. To wake a
    // thread takes long, above all where Linux is a guest of another system.
    const bool awake = pool.awake();
    const double alone = awake ? 1e-6 : 20e-6, worth = awake ? 5e-6 : 40e-6;
    constexpr double lot = 1e-6;
    std::size_t helpers = 0;
    const auto started = Clock::now();
    for (std::size_t from; (from = shared.next) < total;) {
        const std::size_t to = std::min(total, from + chunk);
        shared.next = to;
        work(from, to);
        const double spent = std::chrono::duration<double>(Clock::now() - started).count();
        if (spent < alone) continue;
        const double each = spent / static_cast<double>(to), left = each * static_cast<double>(total - to);
        helpers = std::min({most - 1, (total - to + chunk - 1) / chunk, static_cast<std::size_t>(left / worth)});
        // Larger lots where they are too small, but still a few for each thread.
        const auto larger = std::min(static_cast<std::size_t>(lot / each), (total - to) / (helpers + 1) / 4);
        shared.chunk = std::max(chunk, larger);
        break;
    }
    pool.help(
        helpers,
        [](void* context) {
            Shared& s = *static_cast<Shared*>(context);
            try {
                for (std::size_t from; (from = s.next.fetch_add(s.chunk)) < s.total;)
                    s.work(from, std::min(s.total, from + s.chunk));
            } catch (...) {
                const std::lock_guard lock(s.guard);
                s.failure = std::current_exception();
                s.next = s.total;
            }
        },
        &shared);
    if (shared.failure) std::rethrow_exception(shared.failure);
}

}  // namespace ludishtein_match::inline LUDISHTEIN_MATCH_BUILD::detail
