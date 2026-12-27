/** The page to open after signing in. Only paths on this site are accepted ("//evil" is another site). */
export function safeNext(next: string | null): string {
  return next && /^\/(?![/\\])/.test(next) ? next : '/';
}
