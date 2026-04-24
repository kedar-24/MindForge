export function parseThoughts(input: string): string[] {
  return input
    .split(/[\n.]+/)
    .map((thought) => thought.trim())
    .filter(Boolean);
}
