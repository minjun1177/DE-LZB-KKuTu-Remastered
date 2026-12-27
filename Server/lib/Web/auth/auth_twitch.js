import { Strategy } from 'passport-twitch';
import keys from '../../sub/auth.json' with { type: 'json' };

export const config = {
    strategy: Strategy,
    color: '#5C4EB0',
    fontColor: '#FFFFFF',
    vendor: 'twitch',
    displayName: 'withTwitch'
}

export const strategyConfig = {
    clientID: keys.twitch.clientID,
    clientSecret: keys.twitch.clientSecret,
    callbackURL: keys.twitch.callbackURL,
    passReqToCallback: true,
    scope: "user_read"
}

export const strategy = (process, MainDB) => (req, accessToken, refreshToken, profile, done) => {
        const $p = {};

        // var fullname = profile.username+"#"+profile.discriminator;

        $p.authType = "twitch";
        $p.id = `${$p.authType}-${profile.id}`;
        $p.name = profile.username;
        $p.title = profile.username;
        $p.image = profile.avatar;

        process(req, accessToken, MainDB, $p, done);
    }
