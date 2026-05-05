import { parse } from "@babel/parser";
import _traverse from "@babel/traverse";

const traverse =
  typeof _traverse === "function"
    ? _traverse
    : (_traverse as any).default;

const code = `export default function App() {
  return (
    <div>
      <h2>Software Developer</h2>
    </div>
  );
}`;

const ast = parse(code, { plugins: ["jsx"], sourceType: "module" });

traverse(ast, {
  JSXText(path) {
    console.log("JSXText value:", JSON.stringify(path.node.value));
    console.log("Loc:", path.node.loc);
  }
});
