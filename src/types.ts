export type SkillLevel = 'expert' | 'learning' | 'none';

export interface Person {
  id: string;
  name: string;
  role: string;
  color: string;
  initials: string;
  skills: Record<string, SkillLevel>;
}

export interface SkillCategory {
  name: string;
  category: string;
}

export interface ProjectType {
  id: string;
  icon: string;
  label: string;
  skills: string[];
}

export interface FlowState {
  type: string | null;
  subtype: string | null;
  reqSkills: string[];
  level: 'expert' | 'learning' | null;
}
