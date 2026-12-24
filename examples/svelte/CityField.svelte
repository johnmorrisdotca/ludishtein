<script lang="ts">
  import { fold, matcher } from "@johnmorrisdotca/ludishtein-match";

  const didYouMean = matcher(["Halifax", "Montréal", "Ottawa", "Québec", "Toronto"], { swaps: true, normalize: fold });
  const limitFor = (typed: string) => (typed.length < 3 ? 0 : typed.length < 6 ? 1 : 2);

  let city = $state("");
  let field: HTMLInputElement;
  const found = $derived(didYouMean(city, limitFor(city)));

  function use(word: string) {
    city = word;
    field.focus();
  }
</script>

<label for="city">City</label>
<input id="city" bind:this={field} bind:value={city} autocomplete="off">
<p role="status">
  {#if found && found.distance > 0}
    Did you mean <button type="button" onclick={() => use(found.word)}>{found.word}</button>?
  {/if}
</p>
