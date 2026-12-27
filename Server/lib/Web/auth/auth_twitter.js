import { Strategy } from 'passport-twitter';
import keys from '../../sub/auth.json' with { type: 'json' };

export const config = {
    strategy: Strategy,
    color: '#55ACEE',
    fontColor: '#FFFFFF',
    vendor: 'twitter',
    displayName: 'withTwitter'
}

export const strategyConfig = {
    consumerKey: keys.twitter.consumerKey,  // 보안을 위해서입니다.
    consumerSecret: keys.twitter.consumerSecret, // 이 방법을 사용하는 것을
    callbackURL: keys.twitter.callbackURL, // 적극 권장합니다.
    passReqToCallback: true
}

export const strategy = (process, MainDB) => (req, accessToken, refreshToken, profile, done) => {
        const $p = {};

        $p.authType = "twitter";
        $p.id = profile.id;
        $p.name = profile.displayName;
        $p.title = profile.displayName;
        $p.image = profile.photos[0].value;

        process(req, accessToken, MainDB, $p, done);
    }
