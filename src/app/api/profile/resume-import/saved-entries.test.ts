import { describe, expect, test } from "vitest";
import { skipSavedEntries, type SavedEntries } from "./saved-entries";
import type { ResumeImportResponse } from "./validators";

const nothingSaved: SavedEntries = {
  workExperiences: [],
  education: [],
  skills: [],
  projects: [],
  certifications: [],
  achievements: [],
  references: [],
};

const imported: ResumeImportResponse = {
  profile: {
    firstName: null,
    lastName: null,
    email: null,
    phone: null,
    address: null,
    city: null,
    state: null,
    zipCode: null,
    country: null,
    linkedinUrl: null,
    githubUrl: null,
    portfolioUrl: null,
    professionalSummary: null,
  },
  workExperiences: [
    {
      jobTitle: "Software Engineer",
      company: "Example Co",
      location: null,
      startDate: "2024-01",
      endDate: null,
      isCurrent: true,
      description: null,
      technologies: [],
    },
  ],
  education: [
    {
      degree: "BSc Computer Science",
      fieldOfStudy: null,
      institution: "Example University",
      location: null,
      startDate: null,
      endDate: null,
      gpa: null,
      honors: null,
      relevantCoursework: [],
    },
  ],
  skills: [
    {
      name: "TypeScript",
      category: null,
      proficiencyLevel: null,
      yearsOfExperience: null,
    },
    {
      name: "Go",
      category: null,
      proficiencyLevel: null,
      yearsOfExperience: null,
    },
  ],
  projects: [
    {
      title: "Route Planner",
      description: null,
      technologies: [],
      projectUrl: null,
      githubUrl: null,
      startDate: null,
      endDate: null,
      isOngoing: null,
    },
  ],
  certifications: [
    {
      name: "CKA",
      issuingOrganization: "CNCF",
      issueDate: null,
      expirationDate: null,
      credentialId: null,
      credentialUrl: null,
    },
  ],
  achievements: [
    {
      title: "Hackathon winner",
      description: null,
      organization: null,
      date: null,
      url: null,
    },
  ],
  references: [
    {
      name: "Jordan Lee",
      title: null,
      company: null,
      email: null,
      phone: null,
      relationship: null,
    },
  ],
  markdown: "resume",
  warnings: ["Phone number was not detected."],
};

describe("entries already in the profile", () => {
  test("every section leaves out a saved entry, ignoring case, spacing and month", () => {
    const result = skipSavedEntries(imported, {
      workExperiences: [
        {
          jobTitle: "software  engineer",
          company: "EXAMPLE CO",
          startDate: "2024-06",
        },
      ],
      education: [
        { degree: "BSc Computer Science", institution: " example university " },
      ],
      skills: [{ name: "typescript" }],
      projects: [{ title: "route planner" }],
      certifications: [{ name: "cka", issuingOrganization: "cncf" }],
      achievements: [
        { title: "Hackathon Winner", organization: null, date: null },
      ],
      references: [{ name: "jordan lee" }],
    });
    expect(result.workExperiences).toEqual([]);
    expect(result.education).toEqual([]);
    expect(result.skills.map((skill) => skill.name)).toEqual(["Go"]);
    expect(result.projects).toEqual([]);
    expect(result.certifications).toEqual([]);
    expect(result.achievements).toEqual([]);
    expect(result.references).toEqual([]);
    expect(result.warnings).toEqual([
      "Phone number was not detected.",
      "Already in your profile, so left out: 1 work experience, 1 education entry, 1 skill, 1 project, 1 certification, 1 achievement, 1 reference.",
    ]);
  });

  test("an entry matching only in part is kept", () => {
    const result = skipSavedEntries(imported, {
      ...nothingSaved,
      workExperiences: [
        {
          jobTitle: "Software Engineer",
          company: "Other Co",
          startDate: "2024-01",
        },
        {
          jobTitle: "Software Engineer",
          company: "Example Co",
          startDate: "2019-01",
        },
      ],
      achievements: [
        { title: "Hackathon winner", organization: "Other Org", date: null },
        { title: "Hackathon winner", organization: null, date: "2019-03" },
      ],
    });
    expect(result).toEqual(imported);
  });

  test("a saved blank matches an imported null", () => {
    const result = skipSavedEntries(imported, {
      ...nothingSaved,
      achievements: [{ title: "Hackathon winner", organization: "", date: "" }],
    });
    expect(result.achievements).toEqual([]);
  });

  test("counts are plural when several entries are left out", () => {
    const result = skipSavedEntries(imported, {
      ...nothingSaved,
      skills: [{ name: "TypeScript" }, { name: "Go" }],
    });
    expect(result.warnings.at(-1)).toBe(
      "Already in your profile, so left out: 2 skills.",
    );
  });

  test("nothing saved leaves the import unchanged", () => {
    expect(skipSavedEntries(imported, nothingSaved)).toBe(imported);
  });
});
