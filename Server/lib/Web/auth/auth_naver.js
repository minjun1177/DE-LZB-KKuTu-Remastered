import { Strategy } from 'passport-naver';
import keys from '../../sub/auth.json' with { type: 'json' };

export const config = {
    strategy: Strategy,
    color: '#1EC800',
    fontColor: '#FFFFFF',
    vendor: 'naver',
    displayName: 'withNaver'
}

export const strategyConfig = {
    clientID: keys.naver.clientID, // 보안을 위해서입니다.
    clientSecret: keys.naver.clientSecret, // 이 방법을 사용하는 것을
    callbackURL: keys.naver.callbackURL, // 적극 권장합니다.
    passReqToCallback: true
}

export const strategy = (process, MainDB) => (req, accessToken, refreshToken, profile, done) => {
        const $p = {};

        $p.authType = "naver";
        $p.id = profile.id;
        $p.name = profile.displayName;
        $p.title = profile.displayName;
        $p.image = profile._json.profile_image;
        
        // $p.sex = profile[0].gender[0];

        process(req, accessToken, MainDB, $p, done);
    }
