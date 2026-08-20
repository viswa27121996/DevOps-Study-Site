import { z } from "zod";

export const DiagramNodeSchema = z.object({
  id: z.string(),
  label: z.string(),
  description: z.string().optional(),
});
export type DiagramNode = z.infer<typeof DiagramNodeSchema>;

export const DiagramSpecSchema = z.object({
  type: z.enum(["flow", "mermaid"]),
  direction: z.enum(["vertical", "horizontal"]).default("vertical").optional(),
  nodes: z.array(DiagramNodeSchema).optional(),
  mermaidCode: z.string().optional(),
  caption: z.string().optional(),
});
export type DiagramSpec = z.infer<typeof DiagramSpecSchema>;

export const CommandEntrySchema = z.object({
  id: z.string(),
  command: z.string(),
  syntax: z.string(),
  description: z.string(),
  example: z.string(),
  devOpsUseCase: z.string(),
  productionUseCase: z.string(),
  commonMistake: z.string(),
  interviewQuestion: z.string(),
});
export type CommandEntry = z.infer<typeof CommandEntrySchema>;

export const QuizOptionSchema = z.object({
  text: z.string(),
  correct: z.boolean(),
  explanation: z.string(),
});
export const QuizQuestionSchema = z.object({
  id: z.string(),
  question: z.string(),
  options: z.array(QuizOptionSchema).min(2),
});
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;

export const FlashcardEntrySchema = z.object({
  id: z.string(),
  front: z.string(),
  back: z.string(),
});
export type FlashcardEntry = z.infer<typeof FlashcardEntrySchema>;

export const InterviewQuestionSchema = z.object({
  id: z.string(),
  level: z.enum([
    "beginner",
    "intermediate",
    "advanced",
    "scenario",
    "architecture",
    "senior",
  ]),
  question: z.string(),
  answer: z.string(),
});
export type InterviewQuestion = z.infer<typeof InterviewQuestionSchema>;

export type TroubleshootingNode = {
  id: string;
  question: string;
  conclusion?: string;
  branches?: {
    label: string;
    next: TroubleshootingNode;
  }[];
};

export const TroubleshootingNodeSchema: z.ZodType<TroubleshootingNode> = z.lazy(() =>
  z.object({
    id: z.string(),
    question: z.string(),
    conclusion: z.string().optional(),
    branches: z
      .array(
        z.object({
          label: z.string(),
          next: TroubleshootingNodeSchema,
        }),
      )
      .optional(),
  }),
);

export const TroubleshootingScenarioSchema = z.object({
  id: z.string(),
  title: z.string(),
  symptoms: z.array(z.string()),
  possibleCauses: z.array(z.string()),
  commands: z.array(z.string()).optional(),
  rootCause: z.string(),
  fix: z.string(),
  prevention: z.string(),
});
export type TroubleshootingScenario = z.infer<typeof TroubleshootingScenarioSchema>;

export const ComparisonTableSchema = z.object({
  id: z.string(),
  title: z.string(),
  columns: z.array(z.string()),
  rows: z.array(
    z.object({
      aspect: z.string(),
      values: z.array(z.string()),
    }),
  ),
});
export type ComparisonTable = z.infer<typeof ComparisonTableSchema>;

export const RelatedConceptSchema = z.object({
  label: z.string(),
  href: z.string(),
});

export const LabSchema = z.object({
  objective: z.string(),
  architecture: z.string().optional(),
  prerequisites: z.array(z.string()),
  steps: z.array(z.string()),
  expectedOutput: z.string().optional(),
  challenge: z.string().optional(),
  solution: z.string().optional(),
  interviewTakeaway: z.string().optional(),
});
export type Lab = z.infer<typeof LabSchema>;

export const ChapterSchema = z.object({
  id: z.string(),
  slug: z.string(),
  categoryId: z.string(),
  title: z.string(),
  description: z.string(),
  summary: z.string(),
  whyItExists: z.string().optional(),
  simpleExplanation: z.string().optional(),
  underTheHood: z.string().optional(),
  architecture: DiagramSpecSchema.optional(),
  howItWorks: z.string().optional(),
  realWorldExample: z.string().optional(),
  commands: z.array(CommandEntrySchema).optional(),
  lab: LabSchema.optional(),
  troubleshootingScenarios: z.array(TroubleshootingScenarioSchema).optional(),
  troubleshootingTree: TroubleshootingNodeSchema.optional(),
  commonMistakes: z.array(z.string()).optional(),
  bestPractices: z.array(z.string()).optional(),
  relatedConcepts: z.array(RelatedConceptSchema).optional(),
  interviewQuestions: z.array(InterviewQuestionSchema).optional(),
  quickRecall: z.string().optional(),
  selfCheck: z.array(QuizQuestionSchema).optional(),
  flashcards: z.array(FlashcardEntrySchema).optional(),
  comparisons: z.array(ComparisonTableSchema).optional(),
});
export type Chapter = z.infer<typeof ChapterSchema>;

export const GlossaryTermSchema = z.object({
  id: z.string(),
  term: z.string(),
  definition: z.string(),
  relatedIds: z.array(z.string()).optional(),
});
export type GlossaryTerm = z.infer<typeof GlossaryTermSchema>;

export const ArchitecturePatternSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  group: z.enum(["infrastructure", "deployment-strategy", "resilience"]),
  summary: z.string(),
  diagram: DiagramSpecSchema,
  components: z.string(),
  dataFlow: z.string(),
  networkFlow: z.string().optional(),
  failurePoints: z.array(z.string()),
  scalingStrategy: z.string(),
  securityNotes: z.string(),
  monitoringNotes: z.string(),
  costConsiderations: z.string(),
  recoveryStrategy: z.string(),
  relatedConcepts: z.array(RelatedConceptSchema).optional(),
  interviewQuestions: z.array(InterviewQuestionSchema).optional(),
});
export type ArchitecturePattern = z.infer<typeof ArchitecturePatternSchema>;

export const ChecklistSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  items: z.array(z.string()).min(1),
});
export type Checklist = z.infer<typeof ChecklistSchema>;

export const DecisionTreeEntrySchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  root: TroubleshootingNodeSchema,
});
export type DecisionTreeEntry = z.infer<typeof DecisionTreeEntrySchema>;

export type CategoryStatus = "available" | "coming-soon";

export interface Category {
  id: string;
  label: string;
  icon: string;
  order: number;
  status: CategoryStatus;
  description: string;
}
