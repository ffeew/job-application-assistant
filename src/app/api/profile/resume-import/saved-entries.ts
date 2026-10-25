import type { ResumeImportResponse } from "./validators";

type Text = string | null;

/** The saved columns an imported entry is matched on. */
export type SavedEntries = {
  workExperiences: { jobTitle: Text; company: Text; startDate: Text }[];
  education: { degree: Text; institution: Text }[];
  skills: { name: Text }[];
  projects: { title: Text }[];
  certifications: { name: Text; issuingOrganization: Text }[];
  achievements: { title: Text; organization: Text; date: Text }[];
  references: { name: Text }[];
};

// A cleared form input is stored as "" while the importer sends null, so the
// two must match.
const matchKey = (...parts: Text[]) =>
  parts
    .map((part) => (part ?? "").trim().replace(/\s+/g, " ").toLowerCase())
    .join("\n");

// The year tells a rejoined role or a repeated award apart. The month is left
// out because the importer writes 01 when the resume gives only a year, and
// people correct that before saving.
const year = (month: Text) => (month ?? "").slice(0, 4);

const leaveOutSaved = <T extends S, S>(
  imported: T[],
  saved: S[],
  key: (entry: S) => string,
): T[] => {
  const savedKeys = new Set(saved.map(key));
  return imported.filter((entry) => !savedKeys.has(key(entry)));
};

const count = (total: number, singular: string, plural = `${singular}s`) =>
  total > 0 ? `${total} ${total === 1 ? singular : plural}` : null;

// A re-import of the same resume would otherwise add every saved entry a
// second time.
export function skipSavedEntries(
  result: ResumeImportResponse,
  saved: SavedEntries,
): ResumeImportResponse {
  const kept = {
    workExperiences: leaveOutSaved(
      result.workExperiences,
      saved.workExperiences,
      (entry) => matchKey(entry.jobTitle, entry.company, year(entry.startDate)),
    ),
    education: leaveOutSaved(result.education, saved.education, (entry) =>
      matchKey(entry.degree, entry.institution),
    ),
    skills: leaveOutSaved(result.skills, saved.skills, (entry) =>
      matchKey(entry.name),
    ),
    projects: leaveOutSaved(result.projects, saved.projects, (entry) =>
      matchKey(entry.title),
    ),
    certifications: leaveOutSaved(
      result.certifications,
      saved.certifications,
      (entry) => matchKey(entry.name, entry.issuingOrganization),
    ),
    achievements: leaveOutSaved(
      result.achievements,
      saved.achievements,
      (entry) => matchKey(entry.title, entry.organization, year(entry.date)),
    ),
    references: leaveOutSaved(result.references, saved.references, (entry) =>
      matchKey(entry.name),
    ),
  };

  const leftOut = [
    count(
      result.workExperiences.length - kept.workExperiences.length,
      "work experience",
    ),
    count(
      result.education.length - kept.education.length,
      "education entry",
      "education entries",
    ),
    count(result.skills.length - kept.skills.length, "skill"),
    count(result.projects.length - kept.projects.length, "project"),
    count(
      result.certifications.length - kept.certifications.length,
      "certification",
    ),
    count(result.achievements.length - kept.achievements.length, "achievement"),
    count(result.references.length - kept.references.length, "reference"),
  ].filter((part): part is string => part !== null);

  if (leftOut.length === 0) return result;
  return {
    ...result,
    ...kept,
    warnings: [
      ...result.warnings,
      `Already in your profile, so left out: ${leftOut.join(", ")}.`,
    ],
  };
}
