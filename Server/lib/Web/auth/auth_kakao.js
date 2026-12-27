import { Strategy } from 'passport-kakao';
import keys from '../../sub/auth.json' with { type: 'json' };

export const config = {
    strategy: Strategy,
    color: '#FFDE00',
    fontColor: '#3C1E1E',
    vendor: 'kakao',
    displayName: 'withKakao'
}

export const strategyConfig = {
    clientID: keys.kakao.clientID, // 보안을 위해서입니다.
    callbackURL: keys.kakao.callbackURL,  // 이 방법을 사용하는 것을
    passReqToCallback: true,  // 적극 권장합니다.
	scope: [ "profile_nickname", "profile_image" ]
}

export const strategy = (process, MainDB) => (req, accessToken, refreshToken, profile, done) => {
        const $p = {};

        $p.authType = "kakao";
        $p.id = profile.id.toString();
        $p.name = profile.username;
        $p.title = profile.displayName;
        $p.image = profile._json.properties.profile_image;

        process(req, accessToken, MainDB, $p, done);
    }
