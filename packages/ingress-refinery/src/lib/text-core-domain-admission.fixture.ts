// Historical fixture compatibility for the existing PostgreSQL producer/reader.
export {
  matchesOwnerRequest,
  hasAllMemberDecisions,
  type ScopedTapestryReadRequest as FixtureReadRequest,
  type TapestryMemberDecision as FixtureMemberDecision,
  type CurrentTapestryOwnerSnapshot as FixtureOwnerSnapshot,
} from '@entif-ai/rosetta-tapestry';
