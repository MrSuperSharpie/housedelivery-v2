import { parseConfigurationId } from "./domain";
import type { StoredLookBook } from "./types";

export class LookBookAssociationError extends Error {}

export function canAssociateLookBook(record: StoredLookBook | null, email: string): record is StoredLookBook {
  return !!record && record.contact.email.toLowerCase() === email.toLowerCase() && !record.configuration.lookBookPersonalization?.project;
}

export function packageLookBookForInquiry(record: StoredLookBook, bytes: Uint8Array) {
  return {
    configurationId: record.id,
    homeName: record.homeDisplayName,
    attachment: {
      filename: `House-Delivery-${record.homeDisplayName.replace(/[^a-z0-9]+/gi, "-")}-Look-Book.pdf`,
      content: Buffer.from(bytes).toString("base64"),
      content_type: "application/pdf",
    },
  };
}

export async function associatedLookBookAttachment(request: Request, id: unknown, email: string) {
  if (id === undefined || id === null || id === "") return null;
  const configurationId = parseConfigurationId(id);
  if (!configurationId) throw new LookBookAssociationError("This Look Book could not be linked to the inquiry. Please use the same email address used to save it.");

  const { getLookBookRepository } = await import("./repository");
  const record = await getLookBookRepository().findById(configurationId);
  if (!canAssociateLookBook(record, email)) {
    throw new LookBookAssociationError("This Look Book could not be linked to the inquiry. Please use the same email address used to save it.");
  }

  const [{ getLookBookPdfArtifact, getLookBookPdfRevision }, { renderLookBookPdf }] = await Promise.all([
    import("./pdf-artifact"), import("./render-pdf"),
  ]);
  const revision = getLookBookPdfRevision(record);
  const sourceUrl = new URL(`/lookbook/${configurationId}?print=1`, request.url);
  const artifact = await getLookBookPdfArtifact(`${configurationId}:${revision}`, () => renderLookBookPdf(request, sourceUrl));
  if (artifact.bytes.byteLength > 25 * 1024 * 1024) throw new Error("Look Book PDF exceeds the email attachment limit.");

  return packageLookBookForInquiry(record, artifact.bytes);
}
