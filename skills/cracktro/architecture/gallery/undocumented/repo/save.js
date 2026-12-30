import { keepDraft } from "./drafts.js";

export async function save(photo, cloud) {
  try {
    await cloud.put(photo);
  } catch {
    keepDraft(photo);
  }
}
