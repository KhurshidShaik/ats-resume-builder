export type Status = "idle" | "analyzing" | "complete" | "error";

export type ExperienceEntry = {
  title: string;
  company: string;
  dates: string;
  bullets: string[];
};

export type EducationEntry = {
  degree: string;
  school: string;
  dates: string;
};

export type TailorResult = {
  name: string;
  contact: string;
  matchScore: number;
  summary: string;
  skills: string[];
  experience: ExperienceEntry[];
  education: EducationEntry[];
  certifications: string[];
};
