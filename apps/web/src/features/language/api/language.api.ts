import { gql } from 'graphql-request';

export const GET_USER_LOCALE = gql`
  query GetUserLocale($id: UUID!) {
    userById(id: $id) {
      id
      locale
    }
  }
`;

export interface UserLocaleData {
  userById: { id: string; locale: string | null } | null;
}

export function userLocaleQueryKey(userId: string | undefined) {
  return ['userLocale', userId] as const;
}
