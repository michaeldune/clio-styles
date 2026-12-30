// @ts-check
// The prompt a style makes: the same text as the Clio Style Library ComfyUI node with its default template.

/** "Film Noir (2)" is a suffix that keeps names apart, not part of the name. @param {string} name */
export const displayName = (name) => name.replace(/\s*\(\d+\)$/, '');

/**
 * @param {{ name: string, prose: string } | null} style null leaves the subject as it is
 * @param {string} subject
 */
export function styledPrompt(style, subject) {
  const plain = subject.trim();
  return style ? `Style: ${displayName(style.name)}: ${style.prose}. Subject: ${plain}` : plain;
}
