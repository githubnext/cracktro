const drafts = new Map();

export function keepDraft(photo) {
  drafts.set(photo.id, photo);
}
