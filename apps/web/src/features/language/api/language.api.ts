import { gql } from 'graphql-request';

export const GET_USER_LOCALE = gql`
  query GetUserLocale($id: UUID!) {
    userById(id: $id) {
      id
      locale
    }
  }
`;

export const SET_LOCALE = gql`
  mutation SetLocale($locale: String) {
    setLocale(input: { newLocale: $locale }) {
      user {
        id
        locale
      }
    }
  }
`;

export interface UserLocaleData {
  userById: { id: string; locale: string | null } | null;
}

export function userLocaleQueryKey(userId: string | undefined) {
  return ['userLocale', userId] as const;
}

export function setLocaleMutationKey(userId: string | undefined) {
  return ['setLocale', userId] as const;
}
