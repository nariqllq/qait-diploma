import { readFileSync } from 'node:fs';
import { Ajv2020, type ValidateFunction } from 'ajv/dist/2020.js';

const defectSchema = JSON.parse(
  readFileSync(new URL('../../shared/defect.schema.json', import.meta.url), 'utf8'),
);

const codeTypes = (defectSchema.properties.type.enum as string[]).filter((t) => !t.startsWith('ui-'));

/**
 * What the model must return. It is flat, and every field is required, because strict
 * structured output does not allow optional fields. Enums come from the defect schema.
 */
export const answerSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['findings'],
  properties: {
    findings: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['type', 'severity', 'title', 'explanation', 'suggestion', 'confidence', 'file', 'startLine', 'endLine'],
        properties: {
          type: { type: 'string', enum: codeTypes },
          severity: { type: 'string', enum: defectSchema.properties.severity.enum as string[] },
          title: { type: 'string', maxLength: defectSchema.properties.title.maxLength as number },
          explanation: { type: 'string' },
          suggestion: { type: ['string', 'null'] },
          confidence: { type: 'number', minimum: 0, maximum: 1 },
          file: { type: 'string' },
          startLine: { type: 'integer', minimum: 1 },
          endLine: { type: 'integer', minimum: 1 },
        },
      },
    },
  },
};

export interface AnswerFinding {
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  explanation: string;
  suggestion: string | null;
  confidence: number;
  file: string;
  startLine: number;
  endLine: number;
}

const ajv = new Ajv2020({ allErrors: true, allowUnionTypes: true });
const answerValidator = ajv.compile(answerSchema);
const defectValidator = ajv.compile(defectSchema);

function errorsOf(validate: ValidateFunction, value: unknown): string[] {
  if (validate(value)) return [];
  return (validate.errors ?? []).map((e) => `${e.instancePath || '/'} ${e.message ?? 'is invalid'}`);
}

export const validateDefect = (value: unknown): string[] => errorsOf(defectValidator, value);

/** Returns the findings, or a list of problems to show to the model on retry. */
export function parseAnswer(text: string): { findings: AnswerFinding[] } | { errors: string[] } {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { errors: ['the answer is not valid JSON'] };
  }
  const errors = errorsOf(answerValidator, value);
  return errors.length > 0 ? { errors } : (value as { findings: AnswerFinding[] });
}
