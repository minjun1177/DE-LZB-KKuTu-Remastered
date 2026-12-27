/**
 * Created by horyu1234 on 2017-11-14.
 */
import GLOBAL from './global.json' with { type: 'json' };

/** Resolves whether Google accepts the token. */
export async function verifyRecaptcha(responseToken, remoteIp){
	// URLSearchParams는 사용자가 보낸 토큰이 쿼리 문자열에 다른 매개변수를 끼워 넣지 못하도록 인코딩한다.
	const params = new URLSearchParams({
		secret: GLOBAL.GOOGLE_RECAPTCHA_SECRET_KEY || "",
		response: responseToken || "",
		remoteip: remoteIp || ""
	});
	
	try{
		const response = await fetch(`https://google.com/recaptcha/api/siteverify?${params}`);
		
		return (await response.json()).success;
	}catch{
		// Treat as failure if no response is received or the response is not valid JSON.
		return false;
	}
}
