/**
 * Rule the words! DE LZB KKuTu
 * You can see this file in <https://github.com/minjun1177/DE-LZB-KKuTu>
 */

/**
 * 사용자별 요청 직렬화
 *
 * 상점(구매/환불/장착/강화/조합/사용) 요청은 "DB에서 읽기 → 계산 → 덮어쓰기" 순서로 동작한다.
 * 같은 사용자가 요청을 동시에 여러 번 보내면 모두 같은 옛 값을 읽어 아이템이나 돈이 복사될 수 있으므로,
 * 한 사용자의 요청은 이전 요청의 처리가 끝난 뒤에 처리한다. (응답이 아니라 처리가 기준이다. 클라이언트가 연결을 끊어도 처리는 계속된다.)
 * (웹 서버 워커가 여러 개인 경우를 위해 돈이 바뀌는 요청은 DB 조건부 갱신도 함께 사용한다.)
 */
const LAST = new Map(); // user id -> the end of the last request

/** Wraps a route so that the requests of one member are handled one after another. */
export function exclusive(handler){
	return async (req, res) => {
		const uid = req.session.profile?.id;
		
		if(!uid) return handler(req, res);
		const turn = (LAST.get(uid) ?? Promise.resolve()).then(() => handler(req, res));
		const end = turn.catch(() => { /* reported to the request that failed */ });
		
		LAST.set(uid, end);
		try{
			await turn;
		}finally{
			if(LAST.get(uid) === end) LAST.delete(uid);
		}
	};
}
