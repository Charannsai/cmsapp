import { applyPatches } from "./src/lib/patcher/patch";

const source = `import React from 'react';`;

const patched = applyPatches(source, [
  {
    fieldKey: "title",
    newValue: "World",
    astNodeType: "JSXAttribute",
    location: { line: 6, column: 10, endLine: 6, endColumn: 25 },
  }
]);

console.log("Original length:", source.length);
console.log("Patched length:", patched.length);
console.log("Are equal:", source === patched);
