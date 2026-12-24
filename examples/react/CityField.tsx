import { fold, matcher } from "@johnmorrisdotca/ludishtein-match";
import { useRef, useState } from "react";

const didYouMean = matcher(["Halifax", "Montréal", "Ottawa", "Québec", "Toronto"], { swaps: true, normalize: fold });
const limitFor = (typed: string) => (typed.length < 3 ? 0 : typed.length < 6 ? 1 : 2);

export function CityField() {
  const [city, setCity] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const found = didYouMean(city, limitFor(city));

  function use(word: string) {
    setCity(word);
    field.current?.focus();
  }

  return (
    <>
      <label htmlFor="city">City</label>
      <input id="city" ref={field} value={city} onChange={(event) => setCity(event.target.value)} autoComplete="off" />
      <p role="status">
        {found && found.distance > 0 && (
          <>
            Did you mean{" "}
            <button type="button" onClick={() => use(found.word)}>
              {found.word}
            </button>
            ?
          </>
        )}
      </p>
    </>
  );
}
