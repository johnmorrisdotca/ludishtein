<script setup lang="ts">
import { fold, matcher } from "@johnmorrisdotca/ludishtein-match";
import { computed, ref, useTemplateRef } from "vue";

const didYouMean = matcher(["Halifax", "Montréal", "Ottawa", "Québec", "Toronto"], { swaps: true, normalize: fold });
const limitFor = (typed: string) => (typed.length < 3 ? 0 : typed.length < 6 ? 1 : 2);

const city = ref("");
const field = useTemplateRef<HTMLInputElement>("field");
const found = computed(() => didYouMean(city.value, limitFor(city.value)));

function use(word: string) {
  city.value = word;
  field.value?.focus();
}
</script>

<template>
  <label for="city">City</label>
  <input id="city" ref="field" v-model="city" autocomplete="off">
  <p role="status">
    <template v-if="found && found.distance > 0">
      Did you mean <button type="button" @click="use(found.word)">{{ found.word }}</button>?
    </template>
  </p>
</template>
