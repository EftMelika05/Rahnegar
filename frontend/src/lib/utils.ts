
/** Builds the public profile URL from the author's display name. */
export const authorProfileHref = (author: string) => `/people/${encodeURIComponent(author)}`;
