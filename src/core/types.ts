export interface Diagnostic {
  ruleId: string;
  line: number;
  column: number;
  message: string;
}
