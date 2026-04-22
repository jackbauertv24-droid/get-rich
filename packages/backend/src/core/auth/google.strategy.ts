import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { config } from '../../config';
import { createLogger } from '../../utils/logger';

const logger = createLogger('GoogleStrategy');

export function setupGoogleStrategy(): void {
  if (!config.google.clientId || !config.google.clientSecret) {
    logger.warn('Google OAuth not configured - GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET required');
    return;
  }

  passport.use(
    new GoogleStrategy(
      {
        clientID: config.google.clientId,
        clientSecret: config.google.clientSecret,
        callbackURL: config.google.callbackUrl,
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          return done(null, {
            id: profile.id,
            displayName: profile.displayName,
            emails: profile.emails || [],
          });
        } catch (err) {
          return done(err as Error, undefined);
        }
      }
    )
  );

  logger.info('Google OAuth strategy configured');
}
