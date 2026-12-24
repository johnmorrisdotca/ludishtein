;; Two blocks of 64 units, one above the other, walked along a text together: the lower one is a letter behind the upper,
;; so the processor can work on both at once. The method, and the names, are those of `twoBlocks` in long.ts.
;; `node scripts/wasm.mjs` turns this file into long-wasm.ts.
;;
;; Memory: 16 bytes for each UTF-16 code unit, its places in the upper block and then in the lower one; 16 bytes with
;; what the two blocks' columns start from; then the text and what is carried from stripe to stripe, where long.ts puts
;; them. Twenty pages are the first two and some room, and long.ts asks for more when a text needs it.
(module
  (memory (export "memory") 20)

  ;; $text: the first letter to walk along. $carry: what enters the upper block there, a byte for each letter, replaced
  ;; by what leaves the lower one. $end: where in the carry to stop. Gives the sum of what left.
  (func (export "plain") (param $text i32) (param $carry i32) (param $end i32) (result i32)
    (local $begin i32) (local $unit i32) (local $score i64)
    (local $rises i64) (local $falls i64) (local $up i64) (local $down i64)
    (local $rises2 i64) (local $falls2 i64) (local $up2 i64) (local $down2 i64)
    (local $same i64) (local $across i64) (local $sum i64) (local $plus i64) (local $minus i64)
    (local.set $begin (local.get $carry))
    (local.set $rises (i64.load (i32.const 0x100000)))
    (local.set $rises2 (i64.load (i32.const 0x100008)))
    (loop $next
      ;; The lower block, at the letter before.
      (if (i32.ne (local.get $carry) (local.get $begin))
        (then
          (local.set $same (i64.load offset=8 (local.get $unit)))
          (local.set $across (i64.or (local.get $same) (local.get $falls2)))
          (local.set $same (i64.or (local.get $same) (local.get $down2)))
          (local.set $sum (i64.add (i64.and (local.get $same) (local.get $rises2)) (local.get $rises2)))
          (local.set $plus (i64.or (local.get $falls2) (i64.xor (i64.const -1)
            (i64.or (local.get $sum) (i64.or (local.get $rises2) (local.get $same))))))
          (local.set $minus (i64.and (local.get $rises2) (i64.or (local.get $same) (i64.xor (local.get $sum) (i64.const -1)))))
          (local.set $up (i64.shr_u (local.get $plus) (i64.const 63)))
          (local.set $down (i64.shr_u (local.get $minus) (i64.const 63)))
          (local.set $score (i64.sub (i64.add (local.get $score) (local.get $up)) (local.get $down)))
          (i64.store8 (i32.sub (local.get $carry) (i32.const 1)) (i64.or (local.get $up) (i64.shl (local.get $down) (i64.const 1))))
          (local.set $plus (i64.or (i64.shl (local.get $plus) (i64.const 1)) (local.get $up2)))
          (local.set $minus (i64.or (i64.shl (local.get $minus) (i64.const 1)) (local.get $down2)))
          (local.set $rises2 (i64.or (local.get $minus) (i64.xor (i64.or (local.get $across) (local.get $plus)) (i64.const -1))))
          (local.set $falls2 (i64.and (local.get $plus) (local.get $across)))))
      ;; The upper block.
      (if (i32.ne (local.get $carry) (local.get $end))
        (then
          (local.set $unit (i32.shl (i32.load16_u (local.get $text)) (i32.const 4)))
          (local.set $down (i64.load8_u (local.get $carry)))
          (local.set $up (i64.and (local.get $down) (i64.const 1)))
          (local.set $down (i64.shr_u (local.get $down) (i64.const 1)))
          (local.set $same (i64.load (local.get $unit)))
          (local.set $across (i64.or (local.get $same) (local.get $falls)))
          (local.set $same (i64.or (local.get $same) (local.get $down)))
          (local.set $sum (i64.add (i64.and (local.get $same) (local.get $rises)) (local.get $rises)))
          (local.set $plus (i64.or (local.get $falls) (i64.xor (i64.const -1)
            (i64.or (local.get $sum) (i64.or (local.get $rises) (local.get $same))))))
          (local.set $minus (i64.and (local.get $rises) (i64.or (local.get $same) (i64.xor (local.get $sum) (i64.const -1)))))
          (local.set $up2 (i64.shr_u (local.get $plus) (i64.const 63)))
          (local.set $down2 (i64.shr_u (local.get $minus) (i64.const 63)))
          (local.set $plus (i64.or (i64.shl (local.get $plus) (i64.const 1)) (local.get $up)))
          (local.set $minus (i64.or (i64.shl (local.get $minus) (i64.const 1)) (local.get $down)))
          (local.set $rises (i64.or (local.get $minus) (i64.xor (i64.or (local.get $across) (local.get $plus)) (i64.const -1))))
          (local.set $falls (i64.and (local.get $plus) (local.get $across)))
          (local.set $text (i32.add (local.get $text) (i32.const 2)))
          (local.set $carry (i32.add (local.get $carry) (i32.const 1)))
          (br $next))))
    (i32.wrap_i64 (local.get $score)))

  ;; The same with a swap of neighbours as one edit. The third bit of a carried byte says that a swap can begin there.
  (func (export "swaps") (param $text i32) (param $carry i32) (param $end i32) (result i32)
    (local $begin i32) (local $unit i32) (local $score i64)
    (local $rises i64) (local $falls i64) (local $up i64) (local $down i64) (local $across i64) (local $before i64)
    (local $rises2 i64) (local $falls2 i64) (local $up2 i64) (local $down2 i64) (local $across2 i64) (local $before2 i64)
    (local $same i64) (local $seen i64) (local $open i64) (local $begins i64) (local $begins2 i64) (local $plus i64) (local $minus i64)
    (local.set $begin (local.get $carry))
    (local.set $rises (i64.load (i32.const 0x100000)))
    (local.set $rises2 (i64.load (i32.const 0x100008)))
    (loop $next
      (if (i32.ne (local.get $carry) (local.get $begin))
        (then
          (local.set $same (i64.load offset=8 (local.get $unit)))
          (local.set $open (i64.and (i64.xor (local.get $across2) (i64.const -1)) (local.get $same)))
          (local.set $seen (i64.or (local.get $same) (local.get $down2)))
          (local.set $across2 (i64.or
            (i64.or (i64.xor (i64.add (i64.and (local.get $seen) (local.get $rises2)) (local.get $rises2)) (local.get $rises2)) (i64.or (local.get $seen) (local.get $falls2)))
            (i64.and (i64.or (i64.shl (local.get $open) (i64.const 1)) (local.get $begins2)) (local.get $before2))))
          (local.set $plus (i64.or (local.get $falls2) (i64.xor (i64.or (local.get $across2) (local.get $rises2)) (i64.const -1))))
          (local.set $minus (i64.and (local.get $across2) (local.get $rises2)))
          (local.set $up (i64.shr_u (local.get $plus) (i64.const 63)))
          (local.set $down (i64.shr_u (local.get $minus) (i64.const 63)))
          (local.set $score (i64.sub (i64.add (local.get $score) (local.get $up)) (local.get $down)))
          (i64.store8 (i32.sub (local.get $carry) (i32.const 1)) (i64.or
            (i64.or (local.get $up) (i64.shl (local.get $down) (i64.const 1)))
            (i64.shl (i64.shr_u (local.get $open) (i64.const 63)) (i64.const 2))))
          (local.set $plus (i64.or (i64.shl (local.get $plus) (i64.const 1)) (local.get $up2)))
          (local.set $minus (i64.or (i64.shl (local.get $minus) (i64.const 1)) (local.get $down2)))
          (local.set $rises2 (i64.or (local.get $minus) (i64.xor (i64.or (local.get $across2) (local.get $plus)) (i64.const -1))))
          (local.set $falls2 (i64.and (local.get $plus) (local.get $across2)))
          (local.set $before2 (local.get $same))))
      (if (i32.ne (local.get $carry) (local.get $end))
        (then
          (local.set $unit (i32.shl (i32.load16_u (local.get $text)) (i32.const 4)))
          (local.set $begins (i64.load8_u (local.get $carry)))
          (local.set $up (i64.and (local.get $begins) (i64.const 1)))
          (local.set $down (i64.and (i64.shr_u (local.get $begins) (i64.const 1)) (i64.const 1)))
          (local.set $begins (i64.shr_u (local.get $begins) (i64.const 2)))
          (local.set $same (i64.load (local.get $unit)))
          (local.set $open (i64.and (i64.xor (local.get $across) (i64.const -1)) (local.get $same)))
          (local.set $seen (i64.or (local.get $same) (local.get $down)))
          (local.set $across (i64.or
            (i64.or (i64.xor (i64.add (i64.and (local.get $seen) (local.get $rises)) (local.get $rises)) (local.get $rises)) (i64.or (local.get $seen) (local.get $falls)))
            (i64.and (i64.or (i64.shl (local.get $open) (i64.const 1)) (local.get $begins)) (local.get $before))))
          (local.set $plus (i64.or (local.get $falls) (i64.xor (i64.or (local.get $across) (local.get $rises)) (i64.const -1))))
          (local.set $minus (i64.and (local.get $across) (local.get $rises)))
          (local.set $up2 (i64.shr_u (local.get $plus) (i64.const 63)))
          (local.set $down2 (i64.shr_u (local.get $minus) (i64.const 63)))
          (local.set $begins2 (i64.shr_u (local.get $open) (i64.const 63)))
          (local.set $plus (i64.or (i64.shl (local.get $plus) (i64.const 1)) (local.get $up)))
          (local.set $minus (i64.or (i64.shl (local.get $minus) (i64.const 1)) (local.get $down)))
          (local.set $rises (i64.or (local.get $minus) (i64.xor (i64.or (local.get $across) (local.get $plus)) (i64.const -1))))
          (local.set $falls (i64.and (local.get $plus) (local.get $across)))
          (local.set $before (local.get $same))
          (local.set $text (i32.add (local.get $text) (i32.const 2)))
          (local.set $carry (i32.add (local.get $carry) (i32.const 1)))
          (br $next))))
    (i32.wrap_i64 (local.get $score)))

  ;; The longest common subsequence, for lcs-long.ts: $size units, 128 at most, that stand from $units on, and the $count
  ;; units 256 bytes after them. It sets the places of the first ones itself, and clears them again. A bit of the two blocks
  ;; turns to 0 where the subsequence gets longer, and $carry has a byte for each letter with what the sum of the block above
  ;; carried (Hyyrö, 2004). Gives the number of zeros. Up to 64 units take one block only, and leave $carry as it was: there
  ;; are none after them.
  (func (export "common") (param $units i32) (param $size i32) (param $count i32) (param $carry i32) (result i32)
    (local $at i32) (local $place i32) (local $end i32) (local $middle i32) (local $last i32)
    (local $rest i64) (local $rest2 i64) (local $same i64) (local $sum i64) (local $over i64) (local $bit i64)
    (local.set $last (i32.add (local.get $units) (i32.shl (local.get $size) (i32.const 1))))
    (local.set $middle (i32.add (local.get $units) (i32.const 128)))
    (local.set $rest (i64.const -1))
    (local.set $rest2 (i64.const -1))
    (local.set $end (i32.add (local.get $carry) (local.get $count)))
    (local.set $bit (i64.const 1))
    (local.set $at (local.get $units))
    (loop $set
      (local.set $place (i32.shl (i32.load16_u (local.get $at)) (i32.const 4)))
      (i64.store (local.get $place) (i64.or (i64.load (local.get $place)) (local.get $bit)))
      (local.set $bit (i64.shl (local.get $bit) (i64.const 1)))
      (local.set $at (i32.add (local.get $at) (i32.const 2)))
      (br_if $set (i32.and (i32.lt_u (local.get $at) (local.get $last)) (i32.lt_u (local.get $at) (local.get $middle)))))
    (if (i32.le_u (local.get $size) (i32.const 64))
      (then
        (local.set $at (i32.add (local.get $units) (i32.const 256)))
        (loop $next
          (local.set $same (i64.and (i64.load (i32.shl (i32.load16_u (local.get $at)) (i32.const 4))) (local.get $rest)))
          (local.set $rest (i64.or
            (i64.add (i64.add (local.get $rest) (i64.load8_u (local.get $carry))) (local.get $same))
            (i64.xor (local.get $rest) (local.get $same))))
          (local.set $at (i32.add (local.get $at) (i32.const 2)))
          (br_if $next (i32.ne (local.tee $carry (i32.add (local.get $carry) (i32.const 1))) (local.get $end)))))
      (else
        (local.set $bit (i64.const 1))
        (loop $set
          (local.set $place (i32.shl (i32.load16_u (local.get $at)) (i32.const 4)))
          (i64.store offset=8 (local.get $place) (i64.or (i64.load offset=8 (local.get $place)) (local.get $bit)))
          (local.set $bit (i64.shl (local.get $bit) (i64.const 1)))
          (br_if $set (i32.lt_u (local.tee $at (i32.add (local.get $at) (i32.const 2))) (local.get $last))))
        (local.set $at (i32.add (local.get $units) (i32.const 256)))
        (loop $next
          (local.set $place (i32.shl (i32.load16_u (local.get $at)) (i32.const 4)))
          (local.set $same (i64.and (i64.load (local.get $place)) (local.get $rest)))
          (local.set $sum (i64.add (i64.add (local.get $rest) (i64.load8_u (local.get $carry))) (local.get $same)))
          (local.set $over (i64.shr_u (i64.or (local.get $same) (i64.and (local.get $rest) (i64.xor (local.get $sum) (i64.const -1)))) (i64.const 63)))
          (local.set $rest (i64.or (local.get $sum) (i64.xor (local.get $rest) (local.get $same))))
          (local.set $same (i64.and (i64.load offset=8 (local.get $place)) (local.get $rest2)))
          (local.set $sum (i64.add (i64.add (local.get $rest2) (local.get $over)) (local.get $same)))
          (i64.store8 (local.get $carry)
            (i64.shr_u (i64.or (local.get $same) (i64.and (local.get $rest2) (i64.xor (local.get $sum) (i64.const -1)))) (i64.const 63)))
          (local.set $rest2 (i64.or (local.get $sum) (i64.xor (local.get $rest2) (local.get $same))))
          (local.set $at (i32.add (local.get $at) (i32.const 2)))
          (br_if $next (i32.ne (local.tee $carry (i32.add (local.get $carry) (i32.const 1))) (local.get $end))))))
    (local.set $at (local.get $units))
    (loop $clear
      (local.set $place (i32.shl (i32.load16_u (local.get $at)) (i32.const 4)))
      (i64.store (local.get $place) (i64.const 0))
      (i64.store offset=8 (local.get $place) (i64.const 0))
      (br_if $clear (i32.lt_u (local.tee $at (i32.add (local.get $at) (i32.const 2))) (local.get $last))))
    (i32.wrap_i64 (i64.sub (i64.const 128) (i64.add (i64.popcnt (local.get $rest)) (i64.popcnt (local.get $rest2)))))))
