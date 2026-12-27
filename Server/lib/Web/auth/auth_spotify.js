import { Strategy } from 'passport-spotify';
import keys from '../../sub/auth.json' with { type: 'json' };

export const config = {
    strategy: Strategy,
    color: '#1ED760',
    fontColor: '#000000',
    vendor: 'spotify',
    displayName: 'withSpotify'
}

export const strategyConfig = {
    clientID: keys.spotify.clientID,
    clientSecret: keys.spotify.clientSecret,
    callbackURL: keys.spotify.callbackURL,
    passReqToCallback: true
}

export const strategy = (process, MainDB) => (req, accessToken, refreshToken, profile, done) => {
        const $p = {};
		
		// var fullname = profile.username+"#"+profile.discriminator;

        $p.authType = "spotify";
        $p.id = `${$p.authType}-${profile.id}`;
        $p.name = profile.displayName;
        $p.title = profile.displayName;
        $p.image = profile._json.profile_image;

        process(req, accessToken, MainDB, $p, done);
    }
