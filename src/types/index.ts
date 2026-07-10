import type { SkillArea } from "@/lib/constants";

export type Scores = Record<SkillArea, number>;

export interface GradingResult {
  scores: Scores;
  overallScore: number;
  feedbackText: string;
  modelAnswer: string;
  nextStepSuggestion: string;
}

export interface GuesstimateAnswer {
  assumptions: { label: string; value: string }[];
  steps: string[];
  finalAnswer: string;
}

export interface CaseAnswer {
  situation: string;
  keyIssues: string[];
  hypotheses: string;
  analysis: string;
  recommendation: string;
  risks: string;
}

export type StructuredAnswer = GuesstimateAnswer | CaseAnswer | null;
