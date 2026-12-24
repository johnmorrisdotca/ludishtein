import { Component, computed, signal } from "@angular/core";
import { fold, matcher } from "@johnmorrisdotca/ludishtein-match";

const didYouMean = matcher(["Halifax", "Montréal", "Ottawa", "Québec", "Toronto"], { swaps: true, normalize: fold });
const limitFor = (typed: string) => (typed.length < 3 ? 0 : typed.length < 6 ? 1 : 2);

@Component({
  selector: "city-field",
  template: `
    <label for="city">City</label>
    <input id="city" #field [value]="city()" (input)="city.set(field.value)" autocomplete="off">
    <p role="status">
      @if (suggestion(); as word) {
        Did you mean <button type="button" (click)="city.set(word); field.focus()">{{ word }}</button>?
      }
    </p>
  `,
})
export class CityFieldComponent {
  readonly city = signal("");
  readonly suggestion = computed(() => {
    const found = didYouMean(this.city(), limitFor(this.city()));
    return found && found.distance > 0 ? found.word : undefined;
  });
}
