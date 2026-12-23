// The JSON settings form edits a tree of nodes rather than the value itself,
// so a half-typed name or number can sit in its box until it's finished.
export type JsonKind = "string" | "number" | "boolean" | "null" | "object" | "array";

export interface JsonNode {
  id: number;
  key: string; // its name in a group; unused in a list
  kind: JsonKind;
  text: string; // what's typed, for text and numbers
  on: boolean;
  children: JsonNode[];
}

let lastId = 0;
const node = (kind: JsonKind, rest: Partial<JsonNode> = {}): JsonNode => ({
  id: ++lastId,
  key: "",
  kind,
  text: "",
  on: false,
  children: [],
  ...rest,
});

export const isContainer = (value: unknown): value is object => value !== null && typeof value === "object";

export function fromValue(value: unknown, key = ""): JsonNode {
  if (Array.isArray(value)) return node("array", { key, children: value.map((v) => fromValue(v)) });
  if (isContainer(value)) return node("object", { key, children: Object.entries(value).map(([k, v]) => fromValue(v, k)) });
  if (typeof value === "boolean") return node("boolean", { key, on: value });
  if (typeof value === "number") return node("number", { key, text: String(value) });
  if (typeof value === "string") return node("string", { key, text: value });
  return node("null", { key });
}

export function toValue(n: JsonNode): any {
  switch (n.kind) {
    case "object":
      return Object.fromEntries(n.children.map((c) => [c.key, toValue(c)]));
    case "array":
      return n.children.map(toValue);
    case "boolean":
      return n.on;
    case "number":
      return Number(n.text);
    case "string":
      return n.text;
    default:
      return null;
  }
}

// What stops the form from saving, by node. Boxes nobody has filled in yet are
// "blank": they aren't shown as mistakes while someone is still typing.
export interface Problems {
  names: Map<number, "blank" | "repeated">;
  numbers: Map<number, "blank" | "invalid">;
}

export function findProblems(n: JsonNode, found: Problems = { names: new Map(), numbers: new Map() }): Problems {
  if (n.kind === "number") {
    if (!n.text.trim()) found.numbers.set(n.id, "blank");
    else if (!Number.isFinite(Number(n.text))) found.numbers.set(n.id, "invalid");
  }
  const seen = new Set<string>();
  for (const c of n.children) {
    findProblems(c, found);
    if (n.kind !== "object") continue;
    if (!c.key) found.names.set(c.id, "blank");
    else if (seen.has(c.key)) found.names.set(c.id, "repeated");
    seen.add(c.key);
  }
  return found;
}

export function problemHint(p: Problems): string | null {
  if (!p.names.size && !p.numbers.size) return null;
  const mistakes = [...p.names.values()].includes("repeated") || [...p.numbers.values()].includes("invalid");
  return mistakes ? "Fix the highlighted boxes to save." : "Fill in the empty names and numbers to save.";
}

// Keeps what was typed where the new type can hold it.
export function changeKind(n: JsonNode, kind: JsonKind): JsonNode {
  if (kind === n.kind) return n;
  const asText = n.kind === "boolean" ? String(n.on) : n.text;
  return {
    ...n,
    kind,
    text: kind === "string" ? asText : kind === "number" && Number.isFinite(Number(asText)) ? asText : "",
    on: kind === "boolean" && asText.trim().toLowerCase() === "true",
    children: [],
  };
}

const blankLike = (n: JsonNode): JsonNode =>
  node(n.kind, { key: n.key, children: n.kind === "object" ? n.children.map(blankLike) : [] });

// A new list item takes the shape of the one before it.
export const newChild = (parent: JsonNode): JsonNode => {
  const last = parent.children[parent.children.length - 1];
  return parent.kind === "array" && last ? blankLike(last) : node("string");
};

// The Admin API returns names in snake_case, so one with capitals comes back
// changed and the next save would store the changed name.
export function nameWithCapitals(n: JsonNode): string | null {
  for (const c of n.children) {
    if (n.kind === "object" && /[A-Z]/.test(c.key)) return c.key;
    const inside = nameWithCapitals(c);
    if (inside) return inside;
  }
  return null;
}
