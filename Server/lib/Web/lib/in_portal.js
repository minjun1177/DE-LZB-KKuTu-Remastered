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
	let $stage;
	const LIMIT = 400;
	let LIST;

	$(document).ready(() => {
		$stage = {
			list: $("#server-list"),
			total: $("#server-total"),
			start: $("#game-start"),
			ref: $("#server-refresh"),
			refi: $("#server-refresh>i")
		};

		$("#Background").attr('src', "").addClass("jt-image").css({
			'background-image': "url(/img/kkutu/gamebg.png)",
			'background-size': "200px 200px"
		});
		$stage.start.prop('disabled', true).on('click', (e) => {

			if($("#account-info").html() === L['LOGIN']){
				return $("#server-0").trigger('click');
			}
			for(let i=0.9; i<1; i+=0.01){
				for(const j in LIST){
					if(LIST[j] < i * LIMIT){
						$(`#server-${j}`).trigger('click');
						return;
					}
				}
			}
		});
		$stage.ref.on('click', (e) => {
			if($stage.refi.hasClass("fa-spin")){
				return alert(L['serverWait']);
			}
			$stage.refi.addClass("fa-spin");
			setTimeout(seekServers, 1000);
		});
		setInterval(() => {
			$stage.ref.trigger('click');
		}, 60000);
		seekServers();
	});
	function seekServers(){
		$.get("/servers", (data) => {
			let sum = 0;

			$stage.list.empty();
			LIST = data.list;
			data.list.forEach((v, i) => {
				let status = (v === null) ? "x" : "o";
				const people = (status == "x") ? "-" : (`${v  } / ${LIMIT}`);
				const limp = v / LIMIT * 100;
				let $e;

				sum += v || 0;
				if(status == "o"){
					if(limp >= 99) status = "q";
					else if(limp >= 90) status = "p";
				}
				$stage.list.append($e = $("<div>").addClass("server").attr('id', `server-${i}`)
					.append($("<div>").addClass(`server-status ss-${status}`))
					.append($("<div>").addClass("server-name").html(L[`server_${i}`]))
					.append($("<div>").addClass("server-people graph")
						.append($("<div>").addClass("graph-bar").width(`${limp  }%`))
						.append($("<label>").html(people))
					)
					.append($("<div>").addClass("server-enter").html(L['serverEnter']))
				);
				if(data.rooms[i]){
					const stats = { online: v, ...data.rooms[i] };

					$e.children(".server-people").append($("<div>").addClass("expl")
						.html(L['serverStats'].replace(/\{(\w+)\}/g, (_, key) => stats[key])));
					global.expl($e);
				}
				if (status != "x") $e.on('click', (e) => {
					location.href = `/?server=${i}`;
				}); else $e.children(".server-enter").html("-");
			});
			$stage.total.html(`&nbsp;${L['TOTAL']  } ${sum  }${L['MN']}`);
			$stage.refi.removeClass("fa-spin");
			$stage.start.prop('disabled', false);
		});
	}
})();