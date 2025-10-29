export type UserSession = { id: string; email: string; role: string; name: string } | null;
class SessionModel {
  user: UserSession = null;
}

export const session = new SessionModel();
