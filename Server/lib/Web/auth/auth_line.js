import { Strategy } from 'passport-line';
import keys from '../../sub/auth.json' with { type: 'json' };

export const config = {
    strategy: Strategy,
    color: '#1EC800',
    fontColor: '#FFFFFF',
    vendor: 'line',
    displayName: 'withLine'
}

export const strategyConfig = {
    channelID: keys.line.clientID,
    channelSecret: keys.line.clientSecret,
    callbackURL: keys.line.callbackURL,
    passReqToCallback: true,
}

export const strategy = (process, MainDB) => (req, accessToken, refreshToken, profile, done) => {
        const $p = {};

        // var fullname = profile.username+"#"+profile.discriminator;

        $p.authType = "line";
        $p.id = `${$p.authType}-${profile.id}`;
        $p.name = profile.displayName;
        $p.title = profile.displayName;
        $p.image = profile.avatar;

        process(req, accessToken, MainDB, $p, done);
    }
