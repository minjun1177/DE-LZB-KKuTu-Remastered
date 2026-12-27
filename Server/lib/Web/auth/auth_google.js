import { Strategy } from 'passport-google-oauth2';
import keys from '../../sub/auth.json' with { type: 'json' };

export const config = {
    strategy: Strategy,
    color: '#FFFFFF',
    fontColor: '#000000',
    vendor: 'google',
    displayName: 'withGoogle'
}

export const strategyConfig = {
    clientID: keys.google.clientID, // 보안을 위해서입니다.
    clientSecret: keys.google.clientSecret, // 이 방법을 사용하는 것을
    callbackURL: keys.google.callbackURL, // 적극 권장합니다.
    passReqToCallback: true,
    scope: ['profile', 'email']
}

export const strategy = (process, MainDB) => (req, accessToken, refreshToken, profile, done) => {
        const $p = {};

        $p.authType = "google";
        $p.id = profile.id;
        $p.name = (profile.name.familyName ? `${profile.name.familyName  } ` : '') + profile.name.givenName;
        $p.title = profile.nickname;
        $p.image = profile.photos[0].value;

        process(req, accessToken, MainDB, $p, done);
    }
