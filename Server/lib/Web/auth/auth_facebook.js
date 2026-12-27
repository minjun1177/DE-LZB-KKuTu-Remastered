import { Strategy } from 'passport-facebook';
import keys from '../../sub/auth.json' with { type: 'json' };

export const config = {
    strategy: Strategy,
    color: '#235EE3',
    fontColor: '#FFFFFF',
    vendor: 'facebook',
    displayName: 'withFacebook'
}

export const strategyConfig = {
    clientID: keys.facebook.clientID, // 보안을 위해서입니다.
        clientSecret: keys.facebook.clientSecret, // 이 방법을 사용하는 것을
        callbackURL: keys.facebook.callbackURL, // 적극 권장합니다.
        profileFields: ['id' ,'name' , 'gender', 'age_range', 'displayName'],
        passReqToCallback: true
}

export const strategy = (process, MainDB) => (req, accessToken, refreshToken, profile, done) => {
        const $p = {};

        $p.authType = "facebook";
        $p.id = profile.id;
        $p.name = profile.displayName;
        $p.title = profile.displayName;
        $p.image = `https://graph.facebook.com/${profile.id}/picture`;

        // $p.sex = profile.gender;
    
        process(req, accessToken, MainDB, $p, done);
    }
