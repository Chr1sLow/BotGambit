const MB = 1024 * 1024;

export const formatSize = (bytes: number) =>
  bytes < MB / 10 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${Number((bytes / MB).toFixed(bytes < 10 * MB ? 1 : 0))} MB`;

export const formatThinkingTime = (ms: number) => (ms === 1000 ? '1 second' : `${ms / 1000} seconds`);

const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
export const formatDate = (iso: string) => date.format(new Date(iso));
