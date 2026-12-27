import { Strategy } from 'passport-instagram';
import keys from '../../sub/auth.json' with { type: 'json' };

export const config = {
    strategy: Strategy,
    color: '#E74610',
    fontColor: '#FFFFFF',
    vendor: 'instagram',
    displayName: 'withInstagram'
}

export const strategyConfig = {
    clientID: keys.instagram.clientID,
    clientSecret: keys.instagram.clientSecret,
    callbackURL: keys.instagram.callbackURL,
    passReqToCallback: true,
}

export const strategy = (process, MainDB) => (req, accessToken, refreshToken, profile, done) => {
        const $p = {};

        // var fullname = profile.username+"#"+profile.discriminator;

        $p.authType = "instagram";
        $p.id = `${$p.authType}-${profile.id}`;
        $p.name = profile.username;
        $p.title = profile.username;
        $p.image = profile.avatar;

        process(req, accessToken, MainDB, $p, done);
    }
