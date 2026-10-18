import { AbilityBuilder, createMongoAbility } from '@casl/ability';
import { Actions, Subjects, PermissionRules } from '@dormio/shared';

/**
 * Build CASL MongoAbility for an authenticated or guest user within an optional scope
 * @param {object} user - Authenticated user object (req.user)
 * @param {object} scope - Active tenancy scope (orgRole, propertyRole, organizationId, propertyId)
 */
export function defineAbilityFor(user, scope = {}) {
  const { can, cannot, build } = new AbilityBuilder(createMongoAbility);

  // Unauthenticated visitors
  if (!user) {
    can(Actions.READ, Subjects.LISTING, { isPublished: true });
    return build();
  }

  // Platform admin: universal access
  if (user.role === 'PLATFORM_ADMIN' || user.role === 'ADMIN') {
    can(Actions.MANAGE, Subjects.ALL);
    return build();
  }

  // Platform moderator
  if (user.role === 'MODERATOR') {
    can(Actions.READ, Subjects.ALL);
    can(Actions.UPDATE, Subjects.LISTING);
    can(Actions.UPDATE, Subjects.KYC);
  }

  // Base user / seeker permissions
  can(Actions.READ, Subjects.LISTING);
  can(Actions.CREATE, Subjects.BOOKING);
  can(Actions.READ, Subjects.BOOKING, { userId: user.id });
  can(Actions.READ, Subjects.USER, { id: user.id });
  can(Actions.UPDATE, Subjects.USER, { id: user.id });
  can(Actions.CREATE, Subjects.KYC);
  can(Actions.READ, Subjects.KYC, { userId: user.id });

  // Organization-level role rules
  if (scope.orgRole) {
    const orgRules = PermissionRules[`ORG_${scope.orgRole}`] || [];
    for (const rule of orgRules) {
      can(rule.action, rule.subject);
    }
  }

  // Property-level role rules
  if (scope.propertyRole) {
    const propRules = PermissionRules[`PROP_${scope.propertyRole}`] || [];
    for (const rule of propRules) {
      can(rule.action, rule.subject);
    }
  }

  return build();
}
