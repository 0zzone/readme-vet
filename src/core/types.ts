export interface Diagnostic {
  ruleId: string;
  line: number;
  column: number;
  message: string;
}

export interface ProjectDiagnostic extends Diagnostic {
  source: string;
}
