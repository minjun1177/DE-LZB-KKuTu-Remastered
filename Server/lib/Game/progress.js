// Merges what a game changed in an account into the stored account.
//
// The web server changes the same account (shop, equipment, enhancements) while a
// player is in a room. Storing the game server's copy as a whole would undo that,
// so only the differences since the copy was loaded are applied.
import { isDeepStrictEqual } from 'node:util';

const isObject = (value) => typeof value == 'object' && value !== null;

/**
 * Applies the difference between `loaded` and `current` to `stored`: numbers are added
 * up, objects are merged key by key, and a removed key is removed unless it was changed.
 */
export function mergeChanges(stored, loaded, current){
	if(isDeepStrictEqual(loaded, current)) return stored;
	if(typeof current == 'number'){
		const sum = (Number(stored) || 0) + current - (Number(loaded) || 0);
		
		return Number.isFinite(sum) ? sum : stored;
	}
	if(!isObject(current) || !isObject(loaded)) return current;
	
	const merged = structuredClone(stored ?? (Array.isArray(current) ? [] : {}));
	for(const key of new Set([ ...Object.keys(loaded), ...Object.keys(current) ])){
		if(Object.hasOwn(current, key)){
			const value = mergeChanges(merged[key], loaded[key], current[key]);
			
			if(value !== undefined) merged[key] = value;
		}else if(isDeepStrictEqual(merged[key], loaded[key])) delete merged[key];
	}
	return merged;
}
/** Merges the `kkutu` column. Enhancements belong to the web server; the play time of the day is not a sum. */
export function mergeRecord(stored, loaded, current){
	return {
		...mergeChanges(stored, loaded, current),
		playTime: current.playTime,
		connectDate: current.connectDate,
		enhance: stored.enhance
	};
}
