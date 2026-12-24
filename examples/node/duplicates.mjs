import { fold, nearDuplicates } from "@johnmorrisdotca/ludishtein-match";

const customers = ["Acme Tools Inc.", "Blue Door Café", "Maple Press", "ACME Tools", "Blue Door Cafe", "Maple Pres"];
const tidy = (name) =>
  fold(name)
    .replace(/[.,]/g, "")
    .replace(/ (inc|ltd|llc)$/, "");

for (const { first, second, distance } of nearDuplicates(customers, 1, { normalize: tidy })) {
  console.log(`${distance}: ${customers[first]} / ${customers[second]}`);
}
// 0: Acme Tools Inc. / ACME Tools
// 0: Blue Door Café / Blue Door Cafe
// 1: Maple Press / Maple Pres
