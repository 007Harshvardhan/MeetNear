/** "1 member", "2 members", "1,204 members" (Indian digit grouping). */
export function plural(n: number, one: string, many = `${one}s`, format: (n: number) => string = (x) => x.toLocaleString("en-IN")): string {
  return `${format(n)} ${n === 1 ? one : many}`;
}
