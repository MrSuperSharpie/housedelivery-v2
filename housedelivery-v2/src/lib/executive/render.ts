import { readFile } from "node:fs/promises";
import path from "node:path";

export const executiveRepresentatives = {
  edgar: {
    label: "Edgar Davis, CEO",
    firstName: "Edgar",
    email: "edavis@housedelivery.ca",
    pathname: "/executive",
  },
  brian: {
    label: "Brian Fong",
    firstName: "Brian",
    email: "bfong@housedelivery.ca",
    pathname: "/executive/brian",
  },
} as const;

type Representative = keyof typeof executiveRepresentatives;

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]!);
}

// Both routes prerender this one approved document, independent of the site layout.
export async function renderExecutive(representative: Representative) {
  const contact = executiveRepresentatives[representative];
  const template = await readFile(
    path.join(process.cwd(), "src/lib/executive/template.html"), "utf8",
  );
  const body = `Hi ${contact.firstName},\n\nI reviewed the House Delivery executive experience and would like to explore a housing opportunity.\n\nOrganization / community:\nProject location:\nApproximate number of homes:\nCurrent stage / target timing:\n\nBest regards,`;
  const values: Record<string, string> = {
    EXECUTIVE_URL: `https://www.housedelivery.ca${contact.pathname}`,
    CONTACT_LABEL: contact.label,
    CONTACT_EMAIL: contact.email,
    CONTACT_HREF: `mailto:${contact.email}?subject=${encodeURIComponent("House Delivery — Housing opportunity")}&body=${encodeURIComponent(body)}`,
  };
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (_, key: string) => {
    if (!(key in values)) throw new Error(`Unknown executive template field: ${key}`);
    return escapeHtml(values[key]);
  });
}
