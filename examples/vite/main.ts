import { fold, matcher } from "@johnmorrisdotca/ludishtein-match";

const didYouMean = matcher(["Halifax", "Montréal", "Ottawa", "Québec", "Toronto"], { swaps: true, normalize: fold });
const limitFor = (typed: string) => (typed.length < 3 ? 0 : typed.length < 6 ? 1 : 2);
const city = document.querySelector("#city") as HTMLInputElement;
const hint = document.querySelector("#hint") as HTMLElement;

city.addEventListener("input", () => {
  hint.replaceChildren();
  const found = didYouMean(city.value, limitFor(city.value));
  if (!found || found.distance === 0) return;

  const use = document.createElement("button");
  use.type = "button";
  use.textContent = found.word;
  use.addEventListener("click", () => {
    city.value = found.word;
    hint.replaceChildren();
    city.focus();
  });
  hint.append("Did you mean ", use, "?");
});
