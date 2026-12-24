import { matcher } from "@johnmorrisdotca/ludishtein-match";

const didYouMean = matcher(["add", "commit", "comment", "push", "pull"]);

console.log(didYouMean("comit", 2));
// { word: 'commit', index: 1, distance: 1 }
console.log(didYouMean("xyzzy", 2));
// undefined
console.log(didYouMean.search("commt", 2, 2).map(({ word }) => word));
// [ 'commit', 'comment' ]
