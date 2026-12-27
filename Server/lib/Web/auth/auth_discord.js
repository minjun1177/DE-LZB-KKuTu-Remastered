import { Strategy } from 'passport-discord';
import keys from '../../sub/auth.json' with { type: 'json' };

export const config = {
    strategy: Strategy,
    color: '#7289DA',
    fontColor: '#FFFFFF',
    vendor: 'discord',
    displayName: 'withDiscord'
}

export const strategyConfig = {
    clientID: keys.discord.clientID,
    clientSecret: keys.discord.clientSecret,
    callbackURL: keys.discord.callbackURL,
    passReqToCallback: true,
    scope: "identify"
}

export const strategy = (process, MainDB) => (req, accessToken, refreshToken, profile, done) => {
        const $p = {};

        // var fullname = profile.username+"#"+profile.discriminator;

        $p.authType = "discord";
        $p.id = `${$p.authType}-${profile.id}`;
        $p.name = profile.username;
        $p.title = profile.username;
        $p.image = `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.png`;

        process(req, accessToken, MainDB, $p, done);
    }
