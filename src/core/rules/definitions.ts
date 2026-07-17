import type { RuleAnalysisInput, RuleAnalysisResult, RuleDefinition, RuleId } from '../../types';
import { analyzeContentRules, analyzePathRules, analyzeRepositoryRules } from './analyzers';
import { RULE_METADATA } from './metadata';

function analyzeForRule(ruleId: RuleId, input: RuleAnalysisInput): RuleAnalysisResult[] {
  const matches: RuleAnalysisResult[] = [];
  if (input.repositoryPaths !== undefined) {
    matches.push(...analyzeRepositoryRules(input.repositoryPaths));
  }
  if (input.path !== undefined) {
    matches.push(...analyzePathRules(input.path, input.size ?? 0));
    if (input.content !== undefined) {
      matches.push(...analyzeContentRules(input.path, input.content));
    }
  }
  return matches.filter((match) => match.ruleId === ruleId);
}

export const RULES: readonly RuleDefinition[] = Object.freeze(
  RULE_METADATA.map((metadata) =>
    Object.freeze({
      ...metadata,
      analyze: (input: RuleAnalysisInput) => analyzeForRule(metadata.ruleId, input),
    }),
  ),
);

const definitionsById = new Map<RuleId, RuleDefinition>(
  RULES.map((rule) => [rule.ruleId, rule] as const),
);

export function getRuleDefinition(ruleId: RuleId): RuleDefinition {
  const rule = definitionsById.get(ruleId);
  if (!rule) throw new Error(`Unknown PushReady rule: ${ruleId}`);
  return rule;
}
