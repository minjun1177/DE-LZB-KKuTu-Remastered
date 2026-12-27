import { Strategy } from 'passport-github';
import keys from '../../sub/auth.json' with { type: 'json' };

export const config = {
    strategy: Strategy,
    color: '#B6B9BD',
    fontColor: '#000000',
    vendor: 'github',
    displayName: 'withGithub'
}

export const strategyConfig = {
    clientID: keys.github.clientID, // 보안을 위해서입니다.
    clientSecret: keys.github.clientSecret, // 이 방법을 사용하는 것을
    callbackURL: keys.github.callbackURL, // 적극 권장합니다.
    passReqToCallback: true,
}

export const strategy = (process, MainDB) => (req, accessToken, refreshToken, profile, done) => {
        const $p = {};

        // var fullname = profile.username+"#"+profile.discriminator;

        $p.authType = "github";
        $p.id = `${$p.authType}-${profile.id}`;
        $p.name = profile.username;
        $p.title = profile.username;
        $p.image = profile.avatar;

        process(req, accessToken, MainDB, $p, done);
    }
