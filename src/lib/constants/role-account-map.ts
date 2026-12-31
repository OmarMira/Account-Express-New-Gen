import type { EntityRole } from './entity-roles';
/** Direction is a domain constraint, never an account-code assignment. */
export type ExpectedDirection='credit'|'debit'|'mixed'|null;
export type RoleDirectionMap=Partial<Record<EntityRole,ExpectedDirection>>;
