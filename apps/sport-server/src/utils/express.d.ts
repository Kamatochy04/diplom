declare global {
  namespace Express {
    interface Request {
      userId?: string;
      user?: {
        id: string;
        role: 'participant' | 'organizer' | 'admin';
        organizerVerified: boolean;
      };
    }
  }
}

export {};

