/**
 * Rule the words! KKuTu Online
 * Copyright (C) 2017 JJoriping(op@jjo.kr)
 * 
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 * 
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 * 
 * You should have received a copy of the GNU General Public License
 * along with this program. If not, see <http://www.gnu.org/licenses/>.
 */

(function(){
	const WIDTH = { 'y': 50, 't': 50, 'g': 100, 'l': 200, 'm': 600 };
	const $temp = {};
	
	$(document).ready(() => {
	// 끄투 DB에 단어 추가하기
		$("#db-ok").on('click', (e) => {
			const forView = $("#db-theme").val().charAt() == "~";
			
			if(forView){
				$("#db-list").val("");
				$.get(`/gwalli/kkututheme?theme=${$("#db-theme").val().slice(1)  }&lang=${$("#db-lang").val()}`, (res) => {
					$("#db-list").val(res.list.join('\n'));
				});
			}else{
				$.post("/gwalli/kkutudb", {
					pw: $("#db-password").val(),
					lang: $("#db-lang").val(),
					theme: $("#db-theme").val(),
					list: $("#db-list").val()
				}, (res) => {
					alert(res);
				});
			}
		});
	
	// 어인정 신청
		$("#injeong-go").on('click', (e) => {
			$.get("/gwalli/injeong", (res) => {
				const $table = $("#injeong-data").empty();
				let $r;
				
				res.list.forEach((item) => {
					$table.append($r = $("<tr>").attr('id', ['ir', item._id.replace(/ /g, "-")].join('-')));
					$r
						.append($("<td>").append(putter(`ij-${item._id  }-check`, 'y').attr('type', "checkbox")))
						.append($("<td>").append($("<a>").attr({ 'target': "_blank", 'href': `https://namu.moe/w/${encodeURI(item._id)}` }).html("이동")))
						.append($("<td>").append(putter(`ij-${item._id  }-_id`, 'l', item._id)))
						.append($("<td>").append(putter(`ij-${item._id  }-theme`, 'g', item.theme)))
						.append($("<td>").append(putter(`ij-${item._id  }-writer`, 'g', item.writer)))
						.append($("<td>").append(putter(`ij-${item._id  }-createdAt`, 'g', item.createdAt)))
				});
			});
		});
		$("#injeong-everything").on('click', (e) => {
			$("#injeong-data input[type='checkbox']").prop('checked', true);
		});
		$("#injeong-nothing").on('click', (e) => {
			$("#injeong-data input[type='checkbox']").prop('checked', false);
		});
		$("#injeong-apply").on('click', (e) => {
			const list = [];
			
			$("#injeong-data tr:visible").each((i, o) => {
				const $data = $(o).find("td>input");
				
				list.push({
					_origin: o.id.slice(3).replace(/-/g, " "),
					_id: $data.get(1).value,
					theme: $data.get(2).value,
					ok: $($data.get(0)).is(':checked')
				});
			});
			$.post("/gwalli/injeong", { list: JSON.stringify({ list }), pw: $("#db-password").val() }, (res) => {
				alert(res);
			});
		});
	
	// 상점 DB 다루기
		$("#shop-go").on('click', (e) => {
			$.get(`/gwalli/shop/${$("#shop-word").val()}`, (res) => {
				const $table = $("#shop-data").empty();
				let $r;
				
				res.goods.forEach((item) => {
					$table.append($r = $("<tr>").attr('id', ['gu', item._id].join('-')));
					$r
						.append($("<td>").append(putter(`si-${item._id  }-_id`, 'g', item._id)))
						.append($("<td>").append(putter(`si-${item._id  }-cost`, 'y', item.cost)))
						.append($("<td>").append(putter(`si-${item._id  }-hit`, 'y', item.hit)))
						.append($("<td>").append(putter(`si-${item._id  }-term`, 'y', item.term)))
						.append($("<td>").append(putter(`si-${item._id  }-group`, 'y', item.group)))
						.append($("<td>").append(putter(`si-${item._id  }-updatedAt`, 'y', item.updatedAt)))
						.append($("<td>").append(putter(`si-${item._id  }-options`, 'l', JSON.stringify(item.options || {}))))
						.append($("<td>").append(putter(`si-${item._id  }-name_ko_KR`, 'l')))
						.append($("<td>").append(putter(`si-${item._id  }-desc_ko_KR`, 'l')))
						.append($("<td>").append(putter(`si-${item._id  }-name_en_US`, 'l')))
						.append($("<td>").append(putter(`si-${item._id  }-desc_en_US`, 'l')));
				});
				res.desc.forEach((item) => {
					const id = item._id.replace("$", "\\$");
					
					for(const i in item){
						if(i == "_id") continue;
						$(`#si-${id  }-${i}`).val(item[i]);
					}
				});
			});
		});
		$("#shop-hide").on('click', (e) => {
			$("#shop-data tr:not(.gu-new)").toggle();
		});
		$("#shop-add").on('click', (e) => {
			const nid = prompt("식별자");
			
			if(!nid) return;
			$("#shop-data").append($("<tr>").attr('id', `gu-${nid}`)
				.addClass("gu-new")
				.append($("<td>").append(putter(`si-${nid  }-_id`, 'g', nid)))
				.append($("<td>").append(putter(`si-${nid  }-cost`, 'y')))
				.append($("<td>").append(putter(`si-${nid  }-hit`, 'y')))
				.append($("<td>").append(putter(`si-${nid  }-term`, 'y')))
				.append($("<td>").append(putter(`si-${nid  }-group`, 'y')))
				.append($("<td>").append(putter(`si-${nid  }-updatedAt`, 'y')))
				.append($("<td>").append(putter(`si-${nid  }-options`, 'l', "{}")))
				.append($("<td>").append(putter(`si-${nid  }-name_ko_KR`, 'l')))
				.append($("<td>").append(putter(`si-${nid  }-desc_ko_KR`, 'l')))
				.append($("<td>").append(putter(`si-${nid  }-name_en_US`, 'l')))
				.append($("<td>").append(putter(`si-${nid  }-desc_en_US`, 'l')))
			);
		});
		$("#shop-apply").on('click', (e) => {
			const list = [];
			
			$("#shop-data tr:visible").each((i, o) => {
				const $data = $(o).find("td>input");
				
				list.push({
					_id: $data.get(0).value,
					core: {
						cost: $data.get(1).value,
						hit: $data.get(2).value || 0,
						term: $data.get(3).value || 0,
						group: $data.get(4).value,
						updatedAt: $data.get(5).value || (new Date()).getTime(),
						options: $data.get(6).value,
					},
					text: {
						name_ko_KR: $data.get(7).value,
						desc_ko_KR: $data.get(8).value,
						name_en_US: $data.get(9).value,
						desc_en_US: $data.get(10).value,
					}
				});
			});
			$.post("/gwalli/shop", {
				list: JSON.stringify({ list }),
				pw: $("#db-password").val()
			}, (res) => {
				alert(res);
			});
		});
	// 유저 DB 다루기
		$("#user-go").on('click', (e) => {
			$.get(`/gwalli/users?id=${$("#user-id").val()  }&name=${$("#user-nick").val()}`, (res) => {
				const $table = $("#user-data").empty();
				let $r;
				
				res.list.forEach((item) => {
					$table.append($r = $("<tr>").attr('id', ['ur', item._id].join('-')));
					$r
						.append($("<td>").append(putter(`ud-${item._id  }-_id`, 'g', item._id)))
						.append($("<td>").append(putter(`ud-${item._id  }-money`, 'g', item.money)))
						.append($("<td>").append(putter(`ud-${item._id  }-kkutu`, 'l', JSON.stringify(item.kkutu || {}))))
						.append($("<td>").append(putter(`ud-${item._id  }-box`, 'l', JSON.stringify(item.box || {}))))
						.append($("<td>").append(putter(`ud-${item._id  }-equip`, 'l', JSON.stringify(item.equip || {}))))
						.append($("<td>").append(putter(`ud-${item._id  }-nickname`, 'g', item.nickname)))
						.append($("<td>").append(putter(`ud-${item._id  }-nickChanged`, 'g', item.nickChanged)))
						.append($("<td>").append(putter(`ud-${item._id  }-exordial`, 'g', item.exordial)))
						.append($("<td>").append(putter(`ud-${item._id  }-server`, 't', item.server)))
						.append($("<td>").append(putter(`ud-${item._id  }-lastLogin`, 't', item.lastLogin)))
						.append($("<td>").append(putter(`ud-${item._id  }-black`, 'g', item.black)))
						/* Enhanced User Block System [S] */
						.append($("<td>").append(putter(`ud-${item._id  }-blockedUntil`, 'g', item.blockedUntil)))
						/* Enhanced User Block System [E] */
						.append($("<td>").append(putter(`ud-${item._id  }-friends`, 'g', JSON.stringify(item.friends || {}))));
				});
			});
		});
		$("#user-apply").on('click', (e) => {
			const list = [];
			
			$("#user-data tr:visible").each((i, o) => {
				const $data = $(o).find("td>input");
				
				list.push({
					_id: $data.get(0).value,
					money: $data.get(1).value,
					kkutu: $data.get(2).value,
					box: $data.get(3).value,
					equip: $data.get(4).value,
					nickname: $data.get(5).value,
					nickChanged: $data.get(6).value,
					exordial: $data.get(7).value,
					server: $data.get(8).value,
					lastLogin: $data.get(9).value,
					black: $data.get(10).value,
					/* Enhanced User Block System [S] */
					blockedUntil: $data.get(11).value,
					friends: $data.get(12).value
					/* Enhanced User Block System [E] */
				});
			});
			$.post("/gwalli/users", {
				list: JSON.stringify({ list }),
				pw: $("#db-password").val()
			}, (res) => {
				alert(res);
			});
		});
	
	// 유저 감시하기
		$("#gamsi-go").on('click', (e) => {
			clearInterval($temp._gamsi);
			
			const $data = $("#gamsi-data").empty();
			const list = $("#gamsi-id").val().split(/,\s*/);
			let i;
			const len = list.length;
			
			for(i in list){
				$data.append($("<tr>").attr('id', `gamsi-${list[i]}`).html(`<td>(${list[i]  }) 감시 시작</td>`));
				onGamsi();
			}
			i = 0;
			$temp._gamsi = setInterval(onGamsi, 10000);
			
			function onGamsi(){
				const cid = list[i];
				const $obj = $(`#gamsi-${cid}`);
				
				$.get(`/gwalli/gamsi?id=${cid}`, (res) => {
					if(!res) return $obj.html(`(없는 사용자)${cid}`);
					$obj.html([ res._id, res.title || "-", `<a target='_blank' href='/?server=${res.server  }'>${res.server  }</a>` ].map((v) => `<td>${v  }</td>`));
				});
				i = (i + 1) % len;
			}
		});
	
	// 끄투 DB 다루기
		$("#db-go").on('click', (e) => {
			$.get(`/gwalli/kkutudb/${$("#db-word").val()  }?lang=${$("#db-lang").val()}`, (res) => {
				const $table = $("#wd-data").empty();
				const types = res.type ? res.type.split(',') : [];
				const themes = res.theme ? res.theme.split(',') : [];
				const means = res.mean ? res.mean.split(/＂[0-9]+＂/).slice(1).map((m1) => (m1.indexOf("［") == -1) ? [[ m1 ]] : m1.split(/［[0-9]+］/).slice(1).map((m2) => m2.split(/（[0-9]+）/).slice(1))) : [[[]]];
				
				$("#wd-flag").val(res.flag);
				means.forEach((m1, x1) => {
					m1.forEach((m2, x2) => {
						const type = types.shift();
						
						m2.forEach((m3, x3) => {
							const theme = themes.shift();
							$table.append($("<tr>").attr('id', ['wr', x1, x2, x3].join('-'))
								.append($("<td>").html([x1, x2, x3].join('-')))
								.append($("<td>").append(wrPutter(x1, x2, x3, 'y', type)))
								.append($("<td>").append(wrPutter(x1, x2, x3, 't', theme)))
								.append($("<td>").append(wrPutter(x1, x2, x3, 'm', m3)))
								.append(actionTd(x1, x2, x3))
							);
						});
					});
				});
			});
		});
		$("#word-add").on('click', (e) => {
			let key = prompt('key (-로 구분)');
			
			if(!key) return;
			key = key.split('-');
			$("#wd-data").append($("<tr>").attr('id', ['wr', key[0], key[1], key[2]].join('-'))
				.append($("<td>").html([key[0], key[1], key[2]].join('-')))
				.append($("<td>").append(wrPutter(key[0], key[1], key[2], 'y', "")))
				.append($("<td>").append(wrPutter(key[0], key[1], key[2], 't', "")))
				.append($("<td>").append(wrPutter(key[0], key[1], key[2], 'm', "")))
				.append(actionTd(key[0], key[1], key[2]))
			);
		});
		$("#db-apply").on('click', (e) => {
			const obj = {
				_id: $("#db-word").val(),
				flag: $("#wd-flag").val(),
				type: [], theme: [], mean: []
			};
			let pvt = false;
			
			$("#wd-data tr").each((i, o) => {
				const $o = $(o);
				const key = $o.children("td").first().html().split('-');
				const tk = `${key[0]}-${key[1]}`;
				const data = {
					type: $(`#word-${[key[0],key[1],key[2],'y'].join('-')}`).val(),
					theme: $(`#word-${[key[0],key[1],key[2],'t'].join('-')}`).val(),
					mean: $(`#word-${[key[0],key[1],key[2],'m'].join('-')}`).val()
				};
				if(pvt != tk){
					obj.type.push(data.type);
					pvt = tk;
				}
				obj.theme.push(data.theme);
				if(!obj.mean[key[0]]) obj.mean[key[0]] = [];
				if(!obj.mean[key[0]][key[1]]) obj.mean[key[0]][key[1]] = [];
				obj.mean[key[0]][key[1]][key[2]] = data.mean;
			});
			obj.type = obj.type.join(',');
			obj.theme = obj.theme.join(',');
			obj.mean = obj.mean.map((m1, x1) => {
				if($("#db-lang").val() == "ko") return `＂${x1 + 1  }＂${m1.map((m2, x2) => `［${x2 + 1  }］${m2.map((m3, x3) => `（${x3 + 1  }）${m3}`).join('')}`).join('')}`;
				else return `＂${x1 + 1  }＂${m1}`;
			}).join('');
			
			$.post(`/gwalli/kkutudb/${$("#db-word").val()}`, {
				pw: $("#db-password").val(),
				lang: $("#db-lang").val(),
				data: JSON.stringify(obj)
			}, (res) => {
				alert(res);
			});
		});
	
	// 끄투에서의 인기 단어
		$("#kpw-query").on('click', (e) => {
			const FIELD = [ "한국어 종합", "한국어 최근", "한국어 3글자", "한국어 어인정", "영어 종합" ];
			
			$.get("/gwalli/kkutuhot", (res) => {
				const $table = $("#kpw-table").empty();
				
				res.data.splice(1, 0, getDeltaRank(res.prev, res.data[0]));
				FIELD.forEach((item, index) => {
					$table.append($("<div>")
						.append($("<h3>").html(item))
						.append(getTable(res.prev, res.data[index]))
					);
				});
				$("#kpw-html").html($table.html());
			});
			function getDeltaRank(prev, data){
				return data.slice(0).sort((a, b) => b.hit - (prev[b._id] || 0) - a.hit + (prev[a._id] || 0));
			}
			function getTable(prev, data){
				const $R = $("<table>");
				let pr = 0;
				let ph;
				
				data.forEach((item, index) => {
					if(index >= 30) return;
					let pd = prev[item._id] || 0;
					const rank = (item.hit == ph) ? pr : index;
					
					pd = item.hit - pd;
					item.delta = pd ? (`(+${pd  })`) : '-';
					$R.append($("<tr>")
						.append($("<td style='width: 20px; text-align: center; background-color: #EEEEEE;'>").html(rank + 1))
						.append($("<td style='width: 200px;'>").html(item._id))
						.append($("<td style='width: 40px;'>").html(item.hit))
						.append($("<td style='width: 40px;'>").html(item.delta))
					);
					pr = rank;
					ph = item.hit;
				});
				return $R;
			}
		});
		$("#kpw-flush").on('click', (e) => {
			$.post("/gwalli/kkutuhot", { pw: $("#db-password").val() }, (res) => {
				alert(res);
			});
		});
	});
	function putter(id, w, value){
		return $("<input>").attr('id', id).css('width', WIDTH[w]).val(value);
	}
	function wrPutter(x1, x2, x3, k, v){
		return putter(`word-${[x1,x2,x3,k].join('-')}`, k, v);
	}
	function actionTd(x1, x2, x3){
		const key = `${['wa',x1,x2,x3].join('-')  }-`;
		
		return $("<td>")
			.append($("<button>").attr('id', `${key}u`).css('float', "left").html("▲").on('click', onAction))
			.append($("<button>").attr('id', `${key}x`).css('float', "left").html("X").on('click', onAction))
			.append($("<button>").attr('id', `${key}e`).css('float', "left").html("?").on('click', onAction))
			.append($("<button>").attr('id', `${key}d`).css('float', "left").html("▼").on('click', onAction));
	}
	function onAction(e){
		const key = $(e.currentTarget).attr('id').slice(3).split('-');
		const code = key.pop();
		const $target = $(`#wr-${key.join('-')}`);
		let temp;
		
		switch(code){
			case 'u':
				if(e.shiftKey){
					changeId($target, $target.prev().attr('id').slice(3));
					changeId($target.prev(), key.join('-'));
				}
				$target.prev().before($target);
				break;
			case 'x':
				$target.remove();
				break;
			case 'e':
				if((temp = prompt("새 key"))){
					changeId($target, temp);
				}
				break;
			case 'd':
				if(e.shiftKey){
					changeId($target, $target.next().attr('id').slice(3));
					changeId($target.next(), key.join('-'));
				}
				$target.next().after($target);
				break;
		}
	}
	function changeId($target, cur){
		const prev = $target.attr('id').slice(3);
		
		$target.attr('id', `wr-${cur}`).children("td").first().html(cur);
		$target.find("*").each((i, o) => {
			const $o = $(o);
			
			if(!$o.attr('id')) return;
			if($o.attr('id').indexOf(prev) == -1) return;
			$o.attr('id', $o.attr('id').replace(prev, cur));
		});
	}
})();