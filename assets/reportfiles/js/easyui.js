(function (factory) {
    if (typeof define === 'function' && define.amd) {
        // AMD. Register as an anonymous module.
        define(['jquery'], factory);
    } else if (typeof exports === 'object') {
        // Node/CommonJS style for Browserify
        module.exports = factory;
    } else {
        // Browser globals
        factory(jQuery);
    }
}
(function ($) {
    $.fn.bgiframe = function(s) {
        s = $.extend({
            top         : 'auto', // auto == borderTopWidth
            left        : 'auto', // auto == borderLeftWidth
            width       : 'auto', // auto == offsetWidth
            height      : 'auto', // auto == offsetHeight
            opacity     : true,
            src         : 'javascript:false;',
            conditional : /MSIE 6\.0/.test(navigator.userAgent) // expresion or function. return false to prevent iframe insertion
        }, s);
        // wrap conditional in a function if it isn't already
        if (!$.isFunction(s.conditional)) {
            var condition = s.conditional;
            s.conditional = function() { return condition; };
        }
        var $iframe = $('<iframe class="bgiframe"frameborder="0"tabindex="-1"src="'+s.src+'"'+
                           'style="display:block;position:absolute;z-index:-1;"/>');
        return this.each(function() {
            var $this = $(this);
            if ( s.conditional(this) === false ) { return; }
            var existing = $this.children('iframe.bgiframe');
            var $el = existing.length === 0 ? $iframe.clone() : existing;
var h = Math.max(this.scrollHeight,this.offsetHeight);
            $el.css({
                'top': s.top == 'auto' ?
                    ((parseInt($this.css('borderTopWidth'),10)||0)*-1)+'px' : prop(s.top),
                'left': s.left == 'auto' ?
                    ((parseInt($this.css('borderLeftWidth'),10)||0)*-1)+'px' : prop(s.left),
                'width': s.width == 'auto' ? (this.offsetWidth + 'px') : prop(s.width),
                'height': s.height == 'auto' ? (h + 'px') : prop(s.height),
                'opacity': s.opacity === true ? 0 : undefined
            });
            if ( existing.length === 0 ) {
                $this.prepend($el);
            }
        });
    };
    // old alias
    $.fn.bgIframe = $.fn.bgiframe;
    function prop(n) {
        return n && n.constructor === Number ? n + 'px' : n;
    }
}));
(function(a) {
	a.fn.resizable = function(g) {
		function f(n) {
			var m = n.data;
			var k = a.data(m.target, "resizable").options;
			if (m.dir.indexOf("e") != -1) {
				var j = m.startWidth + n.pageX - m.startX;
				j = Math.min(Math.max(j, k.minWidth), k.maxWidth);
				m.width = j
			}
			if (m.dir.indexOf("s") != -1) {
				var h = m.startHeight + n.pageY - m.startY;
				h = Math.min(Math.max(h, k.minHeight), k.maxHeight);
				m.height = h
			}
			if (m.dir.indexOf("w") != -1) {
				m.width = m.startWidth - n.pageX + m.startX;
				if (m.width >= k.minWidth && m.width <= k.maxWidth) {
					m.left = m.startLeft + n.pageX - m.startX
				}
			}
			if (m.dir.indexOf("n") != -1) {
				m.height = m.startHeight - n.pageY + m.startY;
				if (m.height >= k.minHeight && m.height <= k.maxHeight) {
					m.top = m.startTop + n.pageY - m.startY
				}
			}
		}
		function c(k) {
			var j = k.data;
			var h = j.target;
			if (a.boxModel == true) {
				a(h).css({
					width: j.width - j.deltaWidth,
					height: j.height - j.deltaHeight,
					left: j.left,
					top: j.top
				})
			} else {
				a(h).css({
					width: j.width,
					height: j.height,
					left: j.left,
					top: j.top
				})
			}
		}
		function e(h) {
			a.data(h.data.target, "resizable").options.onStartResize.call(h.data.target, h);
			return false
		}
		function d(h) {
			f(h);
			if (a.data(h.data.target, "resizable").options.onResize.call(h.data.target, h) != false) {
				c(h)
			}
			return false
		}
		function b(h) {
			f(h, true);
			c(h);
			a(document).unbind(".resizable");
			a.data(h.data.target, "resizable").options.onStopResize.call(h.data.target, h);
			return false
		}
		return this.each(function() {
			var j = null;
			var h = a.data(this, "resizable");
			if (h) {
				a(this).unbind(".resizable");
				j = a.extend(h.options, g || {})
			} else {
				j = a.extend({},
				a.fn.resizable.defaults, g || {})
			}
			if (j.disabled == true) {
				return
			}
			a.data(this, "resizable", {
				options: j
			});
			var p = this;
			a(this).addClass("ui_resizable");
			a(this).bind("mousemove.resizable", o).bind("mousedown.resizable", n);
			function o(r) {
				var q = m(r);
				if (q == "") {
					a(p).css("cursor", "default")
				} else {
					a(p).css("cursor", q + "-resize")
				}
			}
			function n(s) {
				var q = m(s);
				if (q == "") {
					return
				}
				var r = {
					target: this,
					dir: q,
					startLeft: k("left"),
					startTop: k("top"),
					left: k("left"),
					top: k("top"),
					startX: s.pageX,
					startY: s.pageY,
					startWidth: a(p).outerWidth(),
					startHeight: a(p).outerHeight(),
					width: a(p).outerWidth(),
					height: a(p).outerHeight(),
					deltaWidth: a(p).outerWidth() - a(p).width(),
					deltaHeight: a(p).outerHeight() - a(p).height()
				};
				a(document).bind("mousedown.resizable", r, e);
				a(document).bind("mousemove.resizable", r, d);
				a(document).bind("mouseup.resizable", r, b)
			}
			function m(y) {
				var u = "";
				var v = a(p).offset();
				var t = a(p).outerWidth();
				var s = a(p).outerHeight();
				var r = j.edge;
				if (y.pageY > v.top && y.pageY < v.top + r) {
					u += "n"
				} else {
					if (y.pageY < v.top + s && y.pageY > v.top + s - r) {
						u += "s"
					}
				}
				if (y.pageX > v.left && y.pageX < v.left + r) {
					u += "w"
				} else {
					if (y.pageX < v.left + t && y.pageX > v.left + t - r) {
						u += "e"
					}
				}
				var q = j.handles.split(",");
				for (var x = 0; x < q.length; x++) {
					var w = q[x].replace(/(^\s*)|(\s*$)/g, "");
					if (w == "all" || w == u) {
						return u
					}
				}
				return ""
			}
			function k(q) {
				var r = parseInt(a(p).css(q));
				if (isNaN(r)) {
					return 0
				} else {
					return r
				}
			}
		})
	};
	a.fn.resizable.defaults = {
		disabled: false,
		handles: "n, e, s, w, ne, se, sw, nw, all",
		minWidth: 10,
		minHeight: 10,
		maxWidth: 10000,
		maxHeight: 10000,
		edge: 5,
		onStartResize: function(b) {},
		onResize: function(b) {},
		onStopResize: function(b) {}
	}
})(jQuery); (function(o) {
	function p(D) {
		var C = o(D);
		C.addClass("tree");
		return C
	}
	function m(E) {
		var D = [];
		C(D, o(E));
		function C(G, F) {
			F.find(">li").each(function() {
				var H = o(this);
				var J = {};
				J.text = H.find(">span").html();
				if (!J.text) {
					J.text = H.html()
				}
				J.id = H.attr("id");
				J.iconCls = H.attr("icon");
				J.checked = H.attr("checked") == "true";
				J.state = H.attr("state") || "open";
				var I = H.find(">ul");
				if (I.length) {
					J.children = [];
					C(J.children, I)
				}
				G.push(J)
			})
		}
		return D
	}
	function n(D) {
		var C = o.data(D, "tree").options;
		var E = o.data(D, "tree").tree;
		o("div.tree-node", E).unbind(".tree").bind("dblclick.tree",
		function() {
			s(D, this);
			C.onDblClick.call(D, x(D))
		}).bind("click.tree",
		function() {
			if(!C.only_leaf_selected||h(D, this)){
				s(D, this);
				C.onClick.call(D, x(D));
			}
		}).bind("mouseenter.tree",
		function() {
			o(this).addClass("tree-node-hover");
			return false
		}).bind("mouseleave.tree",
		function() {
			o(this).removeClass("tree-node-hover");
			return false
		});
		o("span.tree-hit", E).unbind(".tree").bind("click.tree",
		function() {
			var F = o(this).parent();
			e(D, F[0]);
			return false
		}).bind("mouseenter.tree",
		function() {
			if (o(this).hasClass("tree-expanded")) {
				o(this).addClass("tree-expanded-hover")
			} else {
				o(this).addClass("tree-collapsed-hover")
			}
		}).bind("mouseleave.tree",
		function() {
			if (o(this).hasClass("tree-expanded")) {
				o(this).removeClass("tree-expanded-hover")
			} else {
				o(this).removeClass("tree-collapsed-hover")
			}
		});
		o("span.tree-checkbox", E).unbind(".tree").bind("click.tree",
		function() {
			var F = o(this).parent();
			g(D, F[0], !o(this).hasClass("tree-checkbox1"));
			return false
		})
	}
	function g(J, I, H) {
		var G = o.data(J, "tree").options;
		if (!G.checkbox) {
			return
		}
		var F = o(I);
		var E = F.find(".tree-checkbox");
		E.removeClass("tree-checkbox0 tree-checkbox1 tree-checkbox2");
		if (H) {
			E.addClass("tree-checkbox1")
		} else {
			E.addClass("tree-checkbox0")
		}
		if (!G.checkboxLink) {
			return
		}
		D(F);
		C(F);
		function C(L) {
			var K = L.next().find(".tree-checkbox");
			K.removeClass("tree-checkbox0 tree-checkbox1 tree-checkbox2");
			if (L.find(".tree-checkbox").hasClass("tree-checkbox1")) {
				K.addClass("tree-checkbox1")
			} else {
				K.addClass("tree-checkbox0")
			}
		}
		function D(O) {
			var N = w(J, O[0]);
			if (N) {
				var M = o(N.target).find(".tree-checkbox");
				M.removeClass("tree-checkbox0 tree-checkbox1 tree-checkbox2");
				if (L(O)) {
					M.addClass("tree-checkbox1")
				} else {
					if (K(O)) {
						M.addClass("tree-checkbox0")
					} else {
						M.addClass("tree-checkbox2")
					}
				}
				D(o(N.target))
			}
			function L(R) {
				var Q = R.find(".tree-checkbox");
				if (Q.hasClass("tree-checkbox0") || Q.hasClass("tree-checkbox2")) {
					return false
				}
				var P = true;
				R.parent().siblings().each(function() {
					if (!o(this).find(">div.tree-node .tree-checkbox").hasClass("tree-checkbox1")) {
						P = false
					}
				});
				return P
			}
			function K(R) {
				var Q = R.find(".tree-checkbox");
				if (Q.hasClass("tree-checkbox1") || Q.hasClass("tree-checkbox2")) {
					return false
				}
				var P = true;
				R.parent().siblings().each(function() {
					if (!o(this).find(">div.tree-node .tree-checkbox").hasClass("tree-checkbox0")) {
						P = false
					}
				});
				return P
			}
		}
	}
	function v(E, F, D, C) {
		var K = o.data(E, "tree").options;
		if (!C) {
			o(F).empty()
		}
		var J = o(F).prev().find(">span.tree-indent,>span.tree-hit").length;
		I(F, D, J);
		n(E);
		var H = null;
		if (E != F) {
			var G = o(F).prev();
			H = o.extend({},
			o.data(G[0], "tree-node"), {
				target: G[0],
				checked: G.find(".tree-checkbox").hasClass("tree-checkbox1")
			})
		}
		K.onLoadSuccess.call(E, H, D);
		function I(O, P, L) {
			for (var N = 0; N < P.length; N++) {
				var Q = o("<li></li>").appendTo(O);
				var T = P[N];
				if (T.state != "open" && T.state != "closed") {
					T.state = "open"
				}
				var S = o('<div class="tree-node"></div>').appendTo(Q);
				S.attr("node-id", T.id);
				o.data(S[0], "tree-node", {
					id: T.id,
					text: T.text,
					iconCls: T.iconCls,
					attributes: T.attributes
				});
				o('<span class="tree-title"></span>').html(T.text).appendTo(S);
				if (K.checkbox) {
					if (T.checked) {
						o('<span class="tree-checkbox tree-checkbox1"></span>').prependTo(S)
					} else {
						o('<span class="tree-checkbox tree-checkbox0"></span>').prependTo(S)
					}
				}
				if (T.children && T.children.length) {
					var R = o("<ul></ul>").appendTo(Q);
					if (T.state == "open") {
						o('<span class="tree-icon tree-folder tree-folder-open"></span>').addClass(T.iconCls).prependTo(S);
						o('<span class="tree-hit tree-expanded"></span>').prependTo(S)
					} else {
						o('<span class="tree-icon tree-folder"></span>').addClass(T.iconCls).prependTo(S);
						o('<span class="tree-hit tree-collapsed"></span>').prependTo(S);
						R.css("display", "none")
					}
					I(R, T.children, L + 1)
				} else {
					if (T.state == "closed") {
						o('<span class="tree-folder"></span>').addClass(T.iconCls).prependTo(S);
						o('<span class="tree-hit tree-collapsed"></span>').prependTo(S)
					} else {
						o('<span class="tree-icon tree-file"></span>').addClass(T.iconCls).prependTo(S);
						o('<span class="tree-indent"></span>').prependTo(S)
					}
				}
				for (var M = 0; M < L; M++) {
					o('<span class="tree-indent"></span>').prependTo(S)
				}
			}
		}
	}
	function q(F, H, G, E) {
		var D = o.data(F, "tree").options;
		G = G || {};
		var C = null;
		if (F != H) {
			var J = o(H).prev();
			C = o.extend({},
			o.data(J[0], "tree-node"), {
				target: J[0],
				checked: J.find(".tree-checkbox").hasClass("tree-checkbox1")
			})
		}
		if (D.onBeforeLoad.call(F, C, G) == false) {
			return
		}
		if (!D.url) {
			return
		}
		var I = o(H).prev().find(">span.tree-folder");
		I.addClass("tree-loading");
		var method=D.method?D.method:"post";
		o.ajax({
			type: method,
			url: D.url,
			data: G,
			dataType: "json",
			success: function(K) {
				I.removeClass("tree-loading");
				v(F, H, K);
				if (E) {
					E()
				}
			},
			error: function() {
				I.removeClass("tree-loading");
				D.onLoadError.apply(F, arguments);
				if (E) {
					E()
				}
			}
		})
	}
	function y(F, D) {
		var J = o.data(F, "tree").options;
		var I = o(D);
		var H = I.find(">span.tree-hit");
		if (H.length == 0) {
			return
		}
		if (H.hasClass("tree-expanded")) {
			return
		}
		var G = o.extend({},
		o.data(D, "tree-node"), {
			target: D,
			checked: I.find(".tree-checkbox").hasClass("tree-checkbox1")
		});
		if (J.onBeforeExpand.call(F, G) == false) {
			return
		}
		H.removeClass("tree-collapsed tree-collapsed-hover").addClass("tree-expanded");
		H.next().addClass("tree-folder-open");
		var C = I.next();
		if (C.length) {
			if (J.animate) {
				C.slideDown("normal",
				function() {
					J.onExpand.call(F, G)
				})
			} else {
				C.css("display", "block");
				J.onExpand.call(F, G)
			}
		} else {
			var E = o('<ul style="display:none"></ul>').insertAfter(I);
			q(F, E[0], {
				id: G.id
			},
			function() {
				if (J.animate) {
					E.slideDown("normal",
					function() {
						J.onExpand.call(F, G)
					})
				} else {
					E.css("display", "block");
					J.onExpand.call(F, G)
				}
			})
		}
	}
	function z(F, G) {
		var E = o.data(F, "tree").options;
		var D = o(G);
		var H = D.find(">span.tree-hit");
		if (H.length == 0) {
			return
		}
		if (H.hasClass("tree-collapsed")) {
			return
		}
		var C = o.extend({},
		o.data(G, "tree-node"), {
			target: G,
			checked: D.find(".tree-checkbox").hasClass("tree-checkbox1")
		});
		if (E.onBeforeCollapse.call(F, C) == false) {
			return
		}
		H.removeClass("tree-expanded tree-expanded-hover").addClass("tree-collapsed");
		H.next().removeClass("tree-folder-open");
		if (E.animate) {
			D.next().slideUp("normal",
			function() {
				E.onCollapse.call(F, C)
			})
		} else {
			D.next().css("display", "none");
			E.onCollapse.call(F, C)
		}
	}
	function e(C, E) {
		var D = o(E).find(">span.tree-hit");
		if (D.length == 0) {
			return
		}
		if (D.hasClass("tree-expanded")) {
			z(C, E)
		} else {
			y(C, E)
		}
	}
	function a(F) {
		var E = j(F);
		for (var D = 0; D < E.length; D++) {
			y(F, E[D].target);
			var G = f(F, E[D].target);
			for (var C = 0; C < G.length; C++) {
				y(F, G[C].target)
			}
		}
	}
	function c(F, D) {
		var E = [];
		var G = w(F, D);
		while (G) {
			E.unshift(G);
			G = w(F, G.target)
		}
		for (var C = 0; C < E.length; C++) {
			y(F, E[C].target)
		}
	}
	function u(G) {
		var E = j(G);
		for (var F = 0; F < E.length; F++) {
			z(G, E[F].target);
			var C = f(G, E[F].target);
			for (var D = 0; D < C.length; D++) {
				z(G, C[D].target)
			}
		}
	}
	function r(C) {
		var D = j(C);
		if (D.length) {
			return D[0]
		} else {
			return null
		}
	}
	function j(D) {
		var C = [];
		o(D).find(">li").each(function() {
			var E = o(this).find(">div.tree-node");
			C.push(o.extend({},
			o.data(E[0], "tree-node"), {
				target: E[0],
				checked: E.find(".tree-checkbox").hasClass("tree-checkbox1")
			}))
		});
		return C
	}
	function f(C, H) {
		var G = [];
		if (H) {
			E(o(H))
		} else {
			var F = j(C);
			for (var D = 0; D < F.length; D++) {
				G.push(F[D]);
				E(o(F[D].target))
			}
		}
		function E(I) {
			I.next().find("div.tree-node").each(function() {
				G.push(o.extend({},
				o.data(this, "tree-node"), {
					target: this,
					checked: o(this).find(".tree-checkbox").hasClass("tree-checkbox1")
				}))
			})
		}
		return G
	}
	function w(E, D) {
		var C = o(D).parent().parent().prev();
		if (C.length) {
			return o.extend({},
			o.data(C[0], "tree-node"), {
				target: C[0],
				checked: C.find(".tree-checkbox").hasClass("tree-checkbox1")
			})
		} else {
			return null
		}
	}
	function A(D) {
		var C = [];
		o(D).find(".tree-checkbox1").each(function() {
			var E = o(this).parent();
			C.push(o.extend({},
			o.data(E[0], "tree-node"), {
				target: E[0],
				checked: E.find(".tree-checkbox").hasClass("tree-checkbox1")
			}))
		});
		return C
	}
	function x(D) {
		var C = o(D).find("div.tree-node-selected");
		if (C.length) {
			return o.extend({},
			o.data(C[0], "tree-node"), {
				target: C[0],
				checked: C.find(".tree-checkbox").hasClass("tree-checkbox1")
			})
		} else {
			return null
		}
	}
	function B(E, D) {
		var H = o(D.parent);
		var F;
		if (H.length == 0) {
			F = o(E)
		} else {
			F = H.next();
			if (F.length == 0) {
				F = o("<ul></ul>").insertAfter(H)
			}
		}
		if (D.data && D.data.length) {
			var C = H.find("span.tree-icon");
			if (C.hasClass("tree-file")) {
				C.removeClass("tree-file").addClass("tree-folder");
				var G = o('<span class="tree-hit tree-expanded"></span>').insertBefore(C);
				if (G.prev().length) {
					G.prev().remove()
				}
			}
		}
		v(E, F[0], D.data, true)
	}
	function k(G, F) {
		var E = o(F);
		var C = E.parent();
		var D = C.parent();
		C.remove();
		if (D.find(">li").length == 0) {
			var E = D.prev();
			E.find(".tree-icon").removeClass("tree-folder").addClass("tree-file");
			E.find(".tree-hit").remove();
			o('<span class="tree-indent"></span>').prependTo(E);
			if (D[0] != G) {
				D.remove()
			}
		}
	}
	function d(G, F) {
		function D(I, H) {
			H.find(">li").each(function() {
				var J = o(this).find(">div.tree-node");
				var L = o.extend({},
				o.data(J[0], "tree-node"), {
					target: J[0],
					checked: J.find(".tree-checkbox").hasClass("tree-checkbox1")
				});
				if (!h(G, J[0])) {
					L.state = J.find(".tree-hit").hasClass("tree-expanded") ? "open": "closed"
				}
				var K = o(this).find(">ul");
				if (K.length) {
					L.children = [];
					D(L.children, K)
				}
				I.push(L)
			})
		}
		var E = o(F);
		var C = o.extend({},
		o.data(F, "tree-node"), {
			target: F,
			checked: E.find(".tree-checkbox").hasClass("tree-checkbox1"),
			children: []
		});
		D(C.children, E.next());
		k(G, F);
		return C
	}
	function b(E, G) {
		var D = o(G.target);
		var C = o.data(G.target, "tree-node");
		if (C.iconCls) {
			D.find(".tree-icon").removeClass(C.iconCls)
		}
		o.extend(C, G);
		o.data(G.target, "tree-node", C);
		D.attr("node-id", C.id);
		D.find(".tree-title").html(C.text);
		if (C.iconCls) {
			D.find(".tree-icon").addClass(C.iconCls)
		}
		var F = D.find(".tree-checkbox");
		F.removeClass("tree-checkbox0 tree-checkbox1 tree-checkbox2");
		if (C.checked) {
			F.addClass("tree-checkbox1")
		} else {
			F.addClass("tree-checkbox0")
		}
	}
	function t(D, E) {
		var C = o(D).find("div.tree-node[node-id=" + E + "]");
		if (C.length) {
			return o.extend({},
			o.data(C[0], "tree-node"), {
				target: C[0],
				checked: C.find(".tree-checkbox").hasClass("tree-checkbox1")
			})
		} else {
			return null
		}
	}
	function s(D, C) {
		o("div.tree-node-selected", D).removeClass("tree-node-selected");
		o(C).addClass("tree-node-selected")
	}
	function h(C, F) {
		var E = o(F);
		var D = o(">span.tree-hit", E);
		return D.length == 0
	}
	o.fn.tree = function(D, C) {
		if (typeof D == "string") {
			switch (D) {
			case "options":
				return o.data(this[0], "tree").options;
			case "loadData":
				return this.each(function() {
					v(this, this, C)
				});
			case "reload":
				return this.each(function() {
					o(this).empty();
					q(this, this)
				});
			case "getRoot":
				return r(this[0]);
			case "getRoots":
				return j(this[0]);
			case "getParent":
				return w(this[0], C);
			case "getChildren":
				return f(this[0], C);
			case "getChecked":
				return A(this[0]);
			case "getSelected":
				return x(this[0]);
			case "isLeaf":
				return h(this[0], C);
			case "find":
				return t(this[0], C);
			case "select":
				return this.each(function() {
					var E = o("div.tree-node[node-id=" + C + "]", this)[0];
					if (E) {
						s(this, E)
					}
				});
			case "check":
				return this.each(function() {
					var E = o("div.tree-node[node-id=" + C + "]", this)[0];
					g(this, E, true)
				});
			case "uncheck":
				return this.each(function() {
					g(this, C, false)
				});
			case "collapse":
				return this.each(function() {
					z(this, C)
				});
			case "expand":
				return this.each(function() {
					y(this, C)
				});
			case "collapseAll":
				return this.each(function() {
					u(this)
				});
			case "expandAll":
				return this.each(function() {
					a(this)
				});
			case "expandTo":
				return this.each(function() {
					c(this, C)
				});
			case "toggle":
				return this.each(function() {
					e(this, C)
				});
			case "append":
				return this.each(function() {
					B(this, C)
				});
			case "remove":
				return this.each(function() {
					k(this, C)
				});
			case "pop":
				return d(this[0], C);
			case "update":
				return this.each(function() {
					b(this, C)
				})
			}
		}
		var D = D || {};
		return this.each(function() {
			var G = o.data(this, "tree");
			var E;
			if (G) {
				E = o.extend(G.options, D);
				G.options = E
			} else {
				E = o.extend({},
				o.fn.tree.defaults, {
					url: o(this).attr("url"),
					checkbox: (o(this).attr("checkbox") ? o(this).attr("checkbox") == "true": undefined),
					animate: (o(this).attr("animate") ? o(this).attr("animate") == "true": undefined)
				},
				D);
				o.data(this, "tree", {
					options: E,
					tree: p(this)
				});
				var F = m(this);
				v(this, this, F)
			}
			if (E.data) {
				v(this, this, E.data)
			}
			if (E.url) {
				q(this, this)
			}
		})
	};
	o.fn.tree.defaults = {
		url: null,
		animate: false,
		checkbox: false,
		data: null,
		method:null,
		only_leaf_selected:false,
		onBeforeLoad: function(D, C) {},
		onLoadSuccess: function(D, C) {},
		onLoadError: function() {},
		onClick: function(C) {},
		onDblClick: function(C) {},
		onBeforeExpand: function(C) {},
		onExpand: function(C) {},
		onBeforeCollapse: function(C) {},
		onCollapse: function(C) {}
	}
})(jQuery); (function(g) {
	function q(x, w) {
		var v = g.data(x, "combobox").options;
		var u = g.data(x, "combobox").combobox;
		var t = g.data(x, "combobox").content;
		if (w) {
			v.width = w
		}
		if (isNaN(v.width)) {
			v.width = u.find("input.combobox-text").outerWidth()
		}
		var s = u.find(".combobox-arrow").outerWidth();
		var w = v.width - s - (u.outerWidth() - u.width());
		u.find("input.combobox-text").width(w);
		if (v.listWidth) {
			t.width(v.listWidth)
		} else {
			t.width(g.boxModel == true ? u.outerWidth() - (t.outerWidth() - t.width()) : u.outerWidth())
		}
		if (v.listHeight) {
			t.height(v.listHeight)
		}
	}
	function j(s) {
		if (g.trim(g(s).attr("type")) == "text") {
			var w = g('<span class="combobox"></span>').insertAfter(s);
			g('<input type="hidden" class="combobox-value"></input>').appendTo(w);
			g(s).addClass("combobox-text").appendTo(w);
			g('<span><span class="combobox-arrow"></span></span>').appendTo(w);
			var u = g('<div class="combobox-content"></div>').appendTo("body")
		} else {
			g(s).hide();
			var w = g('<span class="combobox"></span>').insertAfter(s);
			g('<input type="hidden" class="combobox-value"></input>').appendTo(w);
			var v = g('<input type="text" class="combobox-text"></input>').appendTo(w);
			g('<span><span class="combobox-arrow"></span></span>').appendTo(w);
			var u = g('<div class="combobox-content"></div>').appendTo("body");
			var t = g(s).attr("name");
			if (t) {
				w.find("input.combobox-value").attr("name", t);
				g(s).removeAttr("name").attr("comboboxName", t)
			}
			v.attr("autocomplete", "off")
		}
		return {
			combobox: w,
			content: u
		}
	}
	function k(s) {
		g.data(s, "combobox").content.remove();
		g.data(s, "combobox").combobox.remove();
		g(s).remove()
	}
	function h(x) {
		var w = g.data(x, "combobox").options;
		var v = g.data(x, "combobox").combobox;
		var u = g.data(x, "combobox").content;
		var t = v.find(".combobox-text");
		var s = v.find(".combobox-arrow");
		g(document).unbind(".combobox");
		u.unbind(".combobox");
		t.unbind(".combobox");
		s.unbind(".combobox");
		if (!w.disabled) {
			g(document).bind("mousedown.combobox",
			function() {
				g("body>div.combobox-content").hide()
			});
			u.bind("mousedown.combobox",
			function() {
				return false
			});
			t.bind("focus.combobox",
			function() {
				d(x, "")
			}).bind("blur.combobox",
			function() {
				bd(x, "")
			}).bind("keyup.combobox",
			function(B) {
				var A = u.find("div.combobox-item-selected");
				switch (B.keyCode) {
				case 38:
					var z = A.prev();
					if (z.length) {
						A.removeClass("combobox-item-selected");
						z.addClass("combobox-item-selected")
					}
					break;
				case 40:
					if ((!A.length) && (g(this).val() == "")) {
						u.find("div.combobox-item:first").addClass("combobox-item-selected")
					}
					var y = A.next();
					if (y.length) {
						A.removeClass("combobox-item-selected");
						y.addClass("combobox-item-selected")
					}
					break;
				case 13:
					e(x, A.attr("value"));
					u.hide();
					break;
				case 27:
					u.hide();
					break;
				default:
					d(x, g(this).val())
				}
				return false
			});
			s.bind("click.combobox",
			function() {
				t.focus()
			}).bind("mouseenter.combobox",
			function() {
				g(this).addClass("combobox-arrow-hover")
			}).bind("mouseleave.combobox",
			function() {
				g(this).removeClass("combobox-arrow-hover")
			})
		}
	}
	function e(z, x) {
		var w = g.data(z, "combobox").data;
		var v = g.data(z, "combobox").options;
		var u = g.data(z, "combobox").combobox;
		var t = g.data(z, "combobox").content;
		t.find("div.combobox-item-selected").removeClass("combobox-item-selected");
		for (var A = 0; A < w.length; A++) {
			var y = w[A];
			if (y[v.valueField] == x) {
				var s = u.find("input.combobox-value").val();
				u.find("input.combobox-value").val(y[v.valueField]);
				u.find("input.combobox-text").val(y[v.textField]);
				t.find("div.combobox-item[value=" + x + "]").addClass("combobox-item-selected");
				v.onSelect.call(z, y);
				if (s != x) {
					v.onChange.call(z, x, s)
				}
				b(z, true);
				return
			}
		}
	}
	function a(t) {
		var s = g.data(t, "combobox").combobox;
		s.find("input.combobox-value").val("");
		s.find("input.combobox-text").val("")
	}
	function r(w, v) {
		var u = g.data(w, "combobox").combobox;
		var s = g.data(w, "combobox").options;
		var A = g.data(w, "combobox").data;
		var z,
		y;
		var x = u.find("input.combobox-value").val();
		if (typeof v == "object") {
			z = v[s.valueField];
			y = v[s.textField]
		} else {
			z = v;
			for (var t = 0; t < A.length; t++) {
				if (A[t][s.valueField] == z) {
					y = A[t][s.textField];
					break
				}
			}
		}
		if (y == undefined) {
			y = z
		}
		u.find("input.combobox-value").val(z);
		u.find("input.combobox-text").val(y);
		b(w, true);
		if (x != z) {
			s.onChange.call(w, z, x)
		}
	}
	function p(t) {
		var s = g.data(t, "combobox").combobox;
		return s.find("input.combobox-value").val()
	}
	function o(s) {
		var t = g.data(s, "combobox").combobox;
		return t.find("input.combobox-text").val()
	}
	function m(u) {
		var t = g.data(u, "combobox").options;
		var s = [];
		g(">option", u).each(function() {
			var v = {};
			v[t.valueField] = g(this).attr("value") || g(this).html();
			v[t.textField] = g(this).html();
			v.selected = g(this).attr("selected");
			s.push(v)
		});
		return s
	}
	function n(y, x) {
		var w = g.data(y, "combobox").options;
		g.data(y, "combobox").data = x;
		var w = g.data(y, "combobox").options;
		var v = g.data(y, "combobox").content;
		var t = null;
		v.empty();
		for (var s = 0; s < x.length; s++) {
			var u = g('<div class="combobox-item"></div>').appendTo(v);
			u.attr("value", x[s][w.valueField]);
			u.html(x[s][w.textField]);
			if (x[s]["selected"]) {
				t = x[s]
			}
		}
		if (t) {
			r(y, t)
		}
		w.onLoadSuccess.call(y, x);
		g(".combobox-item", v).hover(function() {
			g(this).addClass("combobox-item-hover")
		},
		function() {
			g(this).removeClass("combobox-item-hover")
		}).click(function() {
			v.hide();
			e(y, g(this).attr("value"))
		})
	}
	function f(u, t) {
		var s = g.data(u, "combobox").options;
		if (t) {
			s.url = t
		}
		if (!s.url) {
			return
		}
		g.ajax({
			url: s.url,
			dataType: "json",
			success: function(v) {
				g.each(v,
				function(w, x) {
					x[s.valueField] = x[s.valueField] ? x[s.valueField] : x[s.textField]
				});
				n(u, v)
			},
			error: function() {
				s.onLoadError.apply(this, arguments)
			}
		})
	}
	function d(w, v) {
		v = v || "";
		var u = g.data(w, "combobox").combobox;
		var t = g.data(w, "combobox").content;
		var s = u.find("input.combobox-text").val();
		t.find("div.combobox-item-selected").removeClass("combobox-item-selected");
		t.find("div.combobox-item").each(function() {
			var x = g(this);
			var inValue = UI.trim(v);
			var reg = new RegExp(inValue,"i");  //鎷奸煶姝ｅ垯琛ㄨ揪寮�
			if (reg.test(x.text())) {
				x.show();
				if (x.text() == s) {
					x.addClass("combobox-item-selected")
				}
			} else {
				x.hide()
			}
		});
		if (t.find("div.combobox-item-selected").length == 0) {
			t.find("div.combobox-item:visible:first").addClass("combobox-item-selected")
		}
		if (g.fn.window) {
			t.css("z-index", g.fn.window.defaults.zIndex++)
		}
		t.show(); (function() {
			if (t.is(":visible")) {
				var x = u.offset().top + u.outerHeight();
				if (x + t.outerHeight() > g(window).height() + g(document).scrollTop()) {
					x = u.offset().top - t.outerHeight()
				}
				if (x < g(document).scrollTop()) {
					x = u.offset().top + u.outerHeight()
				}
				t.css({
					display: "block",
					left: u.offset().left,
					top: x
				});
				setTimeout(arguments.callee, 200)
			}
		})()
	}
	function bd(w, v) {
		var o = g.data(w, "combobox").options;
		if(!o.fillin)
		{
			v = v || "";
			var u = g.data(w, "combobox").combobox;
			var t = g.data(w, "combobox").content;
			var s = u.find("input.combobox-text").val();
			var _bool = false;
			t.find("div.combobox-item").each(function() {
				if (g(this).text()==s) {
					_bool = true;
				} 
			});
			if(!_bool){u.find("input.combobox-text")[0].value="";}
		}
	}
	function b(v, u) {
		if (g.fn.validatebox) {
			var t = g.data(v, "combobox").options;
			var s = g.data(v, "combobox").combobox.find("input.combobox-text");
			s.validatebox(t);
			if (u) {
				s.validatebox("validate");
				s.trigger("mouseleave")
			}
		}
	}
	function c(v, u) {
		var t = g.data(v, "combobox").options;
		var s = g.data(v, "combobox").combobox;
		if (u) {
			t.disabled = true;
			g(v).attr("disabled", true);
			s.find(".combobox-value").attr("disabled", true);
			s.find(".combobox-text").attr("disabled", true)
		} else {
			t.disabled = false;
			g(v).removeAttr("disabled");
			s.find(".combobox-value").removeAttr("disabled");
			s.find(".combobox-text").removeAttr("disabled")
		}
	}
	g.fn.combobox = function(t, s) {
		if (typeof t == "string") {
			switch (t) {
			case "destroy":
				return this.each(function() {
					k(this)
				});
			case "resize":
				return this.each(function() {
					q(this, s)
				});
			case "select":
				return this.each(function() {
					e(this, s)
				});
			case "clear":
				return this.each(function() {
					a(this)
				});
			case "setValue":
				return this.each(function() {
					r(this, s)
				});
			case "getValue":
				return p(this[0]);
			case "getText":
				return o(this[0]);
			case "loadData":
				return this.each(function() {
					n(this, s)
				});
			case "reload":
				return this.each(function() {
					f(this, s)
				});
			case "disable":
				return this.each(function() {
					c(this, true);
					h(this)
				});
			case "enable":
				return this.each(function() {
					c(this, false);
					h(this)
				})
			}
		}
		t = t || {};
		return this.each(function() {
			var u = g.data(this, "combobox");
			if (u) {
				g.extend(u.options, t)
			} else {
				var w = j(this);
				var v = g(this);
				u = g.data(this, "combobox", {
					options: g.extend({},
					g.fn.combobox.defaults, {
						width: (parseInt(v.css("width")) || undefined),
						listWidth: v.attr("listWidth"),
						listHeight: v.attr("listHeight"),
						valueField: v.attr("valueField"),
						textField: v.attr("textField"),
						editable: (v.attr("editable") ? v.attr("editable") == "true": undefined),
						disabled: (v.attr("disabled") ? true: undefined),
						fillin: (v.attr("fillin") ? false: true),
						url: v.attr("url"),
						required: (v.attr("required") ? (v.attr("required") == "true" || v.attr("required") == true) : undefined),
						missingMessage: (v.attr("missingMessage") || undefined)
					},
					t),
					combobox: w.combobox,
					content: w.content
				});
				v.removeAttr("disabled");
				n(this, m(this))
			}
			g("input.combobox-text", u.combobox).attr("readonly", !u.options.editable);
			if (u.options.data) {
				n(this, u.options.data)
			}
			f(this);
			c(this, u.options.disabled);
			h(this);
			q(this);
			b(this)
		})
	};
	g.fn.combobox.defaults = {
		width: "auto",
		listWidth: null,
		listHeight: null,
		valueField: "value",
		textField: "text",
		editable: true,
		disabled: false,
		url: null,
		data: null,
		required: false,
		fillin:true,
		missingMessage: "This field is required.",
		onLoadSuccess: function() {},
		onLoadError: function() {},
		onSelect: function(s) {},
		onChange: function(t, s) {}
	}
})(jQuery); (function(f) {
	function p(w, v) {
		var u = f.data(w, "combotree").options;
		var t = f.data(w, "combotree").combotree;
		var s = f.data(w, "combotree").content;
		if (v) {
			u.width = v
		}
		if (isNaN(u.width)) {
			u.width = t.find("input.combotree-text").outerWidth()
		}
		var r = t.find(".combotree-arrow").outerWidth();
		var v = u.width - r - (t.outerWidth() - t.width());
		t.find("input.combotree-text").width(v);
		if (u.treeWidth) {
			s.width(u.treeWidth)
		} else {
			s.width(f.boxModel == true ? t.outerWidth() - (s.outerWidth() - s.width()) : t.outerWidth())
		}
		if (u.treeHeight) {
			s.height(u.treeHeight)
		}
		s.bgiframe().resizable({
			handles: "se"
		})
	}
	function j(s) {
		f(s).hide();
		var v = f('<span class="combotree"></span>').insertAfter(s);
		f('<input type="hidden" class="combotree-value"></input>').appendTo(v);
		f('<input class="combotree-text" readonly="true"></input>').appendTo(v);
		f('<span><span class="combotree-arrow"></span></span>').appendTo(v);
		var u = f('<div class="combotree-content"><ul id="tree_' + f(s).attr("id") + '"></ul></div>').appendTo("body");
		var t = f(s).attr("name");
		var r = f(s).attr("rel");
		v.find("input.combotree-value").val(f(s).val());
		if (t) {
			v.find("input.combotree-value").attr("name", t);
			f(s).removeAttr("name").attr("combotreeName", t)
		}
		if (r) {
			v.find("input.combotree-text").val(r)
		}
		return {
			combotree: v,
			content: u
		}
	}
	function m(r) {
		f.data(r, "combotree").content.remove();
		f.data(r, "combotree").combotree.remove();
		f(r).remove()
	}
	function h(w) {
		var v = f.data(w, "combotree").options;
		var u = f.data(w, "combotree").combotree;
		var t = f.data(w, "combotree").content;
		var s = u.find(".combotree-arrow");
		f(document).unbind(".combotree");
		u.unbind(".combotree");
		t.unbind(".combotree");
		s.unbind(".combotree");
		if (!v.disabled) {
			f(document).bind("mousedown.combotree",
			function() {
				f("body>div.combotree-content").hide()
			});
			t.bind("mousedown.combotree",
			function() {
				return false
			});
			u.bind("click.combotree",
			function() {
				r();
				return false
			});
			s.bind("mouseenter.combotree",
			function() {
				f(this).addClass("combotree-arrow-hover")
			}).bind("mouseleave.combotree",
			function() {
				f(this).removeClass("combotree-arrow-hover")
			})
		}
		function r() {
			if (f.fn.window) {
				t.css("z-index", f.fn.window.defaults.zIndex++)
			}
			t.show(); (function() {
				if (t.is(":visible")) {
					var x = u.offset().top + u.outerHeight();
					if (x + t.outerHeight() > f(window).height() + f(document).scrollTop()) {
						x = u.offset().top - t.outerHeight()
					}
					if (x < f(document).scrollTop()) {
						x = u.offset().top + u.outerHeight()
					}
					t.css({
						display: "block",
						left: u.offset().left,
						top: x
					});
					setTimeout(arguments.callee, 200)
				}
			})()
		}
	}
	function d(t) {
		var s = f.data(t, "combotree").options;
		var r = f.data(t, "combotree").combotree;
		var u = f.data(t, "combotree").content;
		u.find(">ul").tree({
			checkbox: s.checkbox,
			checkboxLink: s.checkboxLink,
			only_leaf_selected:s.only_leaf_selected,
			method:s.method,
			onClick: function(w) {
				if (s.onBeforeSelect.call(t, w) == false) {
					return
				}
				if (s.checkbox) {
					return false
				}
				var v = r.find("input.combotree-value").val();
				r.find("input.combotree-value").val(w.id);
				r.find("input.combotree-text").val(w.text);
				u.hide();
				c(t, true);
				s.onSelect.call(t, w);
				if (v != w.id) {
					s.onChange.call(t, w.id, v)
				}
			},
			
			onLoadSuccess: function(nul,data) {
				if (!s.checkbox) {
					//璁剧疆selected涓簍rue鐨勮妭鐐归粯璁よ閫変腑
					var selected_id=null;
					var selected_text=null;
					function return_selected_id(d){
						for(var i=0;i<d.length;i++)
						{
							if(d[i].selected=='true'){
								 selected_id = d[i].id.toString();
								 selected_text=d[i].text;
								}
							else d[i].children!=undefined && return_selected_id(d[i].children)
						}
					}
					data.length>0 &&(return_selected_id(data));
					var v = f.trim(selected_id);
					if (v != "") {
						u.find(">ul").tree("select", v);
						r.find("input.combotree-value").val(v);
						r.find("input.combotree-text").val(selected_text);
						
					}
					return false
				} else {
					var v = f.trim(r.find("input.combotree-value").val()).split(",");
					if (v.length > 1) {
						r.find("input.combotree-text").val(s.title + " X " + v.length)
					}
					f.each(v,
					function(w, x) {
						u.find(">ul").tree("check", x)
					});
					u.find("ul .tree-checkbox").click(function() {
						
						s.checkbox&&s.onCheckClick(this.parentElement);
					
						var w = u.find(">ul").tree("getChecked");
						var z = "",
						y = "";
						for (var x = 0; x < w.length; x++) {
							if (z != "") {
								z += ","
							}
							if (y != "") {
								y += ","
							}
							z += w[x].id;
							y += w[x].text
						}
						if (w.length > 1) {
							r.find("input.combotree-text").val(s.title + " X " + w.length)
						} else {
							r.find("input.combotree-text").val(y)
						}
						r.find("input.combotree-value").val(z)
					})
				}
			}
		})
	}
	function b(r) {
		var s = f.data(r, "combotree").combotree;
		s.find("input.combotree-value").val("");
		s.find("input.combotree-text").val("")
	}
	function a(t, s) {
		var A = f.data(t, "combotree").options;
		var y = f.data(t, "combotree").combotree;
		var x = f.data(t, "combotree").content.find(">ul");
		var w,
		v;
		var u = y.find("input.combotree-value").val();
		if (typeof s == "object") {
			w = s.id;
			v = s.text
		} else {
			w = s
		}
		x.tree("select", w);
		var z = x.tree("getSelected");
		if (z) {
			w = z.id;
			v = z.text
		}
		if (v == undefined) {
			v = w
		}
		y.find("input.combotree-value").val(w);
		y.find("input.combotree-text").val(v);
		c(t, true);
		if (u != w) {
			A.onChange.call(t, w, u)
		}
	}
	function q(s) {
		var r = f.data(s, "combotree").combotree;
		return r.find("input.combotree-value").val()
	}
	function o(s) {
		var r = f.data(s, "combotree").combotree;
		return r.find("input.combotree-text").val()
	}
	function n(r, t) {
		var s = f.data(r, "combotree").content;
		s.find(">ul").tree("loadData", t)
	}
	function k(u, r) {
		var t = f.data(u, "combotree").options;
		var s = f.data(u, "combotree").content;
		if (r) {
			t.url = r
		}
		s.find(">ul").tree({
			url: t.url
		})//.tree("reload")
	}
	function c(u, t) {
		if (f.fn.validatebox) {
			var s = f.data(u, "combotree").options;
			var r = f.data(u, "combotree").combotree.find("input.combotree-text");
			r.validatebox(s);
			if (t) {
				r.validatebox("validate");
				r.trigger("mouseleave")
			}
		}
	}
	function g(r) {
		var s = f.data(r, "combotree").content;
		return s.find(">ul.tree")
	}
	function e(u, t) {
		var s = f.data(u, "combotree").options;
		var r = f.data(u, "combotree").combotree;
		if (t) {
			s.disabled = true;
			f(u).attr("disabled", true);
			r.find("input.combotree-value").attr("disabled", true);
			r.find("input.combotree-text").attr("disabled", true)
		} else {
			s.disabled = false;
			f(u).removeAttr("disabled");
			r.find("input.combotree-value").removeAttr("disabled");
			r.find("input.combotree-text").removeAttr("disabled")
		}
	}
	f.fn.combotree = function(s, r) {
		if (typeof s == "string") {
			switch (s) {
			case "destroy":
				return this.each(function() {
					m(this)
				});
			case "resize":
				return this.each(function() {
					p(this, r)
				});
			case "tree":
				return g(this[0]);
			case "clear":
				return this.each(function() {
					b(this)
				});
			case "setValue":
				return this.each(function() {
					a(this, r)
				});
			case "getValue":
				return q(this[0]);
			case "getText":
				return o(this[0]);
			case "loadData":
				return this.each(function() {
					n(this, r)
				});
			case "reload":
				return this.each(function() {
					k(this, r)
				});
			case "disable":
				return this.each(function() {
					e(this, true);
					h(this)
				});
			case "enable":
				return this.each(function() {
					e(this, false);
					h(this)
				})
			}
		}
		s = s || {};
		return this.each(function() {
			var w = f.data(this, "combotree");
			if (w) {
				f.extend(w.options, s)
			} else {
				var v = j(this);
				var u = f(this);
				w = f.data(this, "combotree", {
					options: f.extend({},
					f.fn.combotree.defaults, {
						rel: u.attr("rel") || "",
						title: u.attr("title") || "",
						width: (parseInt(u.css("width")) || undefined),
						treeWidth: u.attr("treeWidth"),
						treeHeight: u.attr("treeHeight"),
						url: u.attr("url"),
						disabled: (u.attr("disabled") ? true: undefined),
						required: (u.attr("required") ? (u.attr("required") == "true" || u.attr("required") == true) : undefined),
						missingMessage: (u.attr("missingMessage") || undefined)
					},
					s),
					combotree: v.combotree,
					content: v.content
				});
				u.removeAttr("disabled")
			}
			d(this);
			if (w.options.data) {
				n(this, w.options.data)
			}
			if (w.options.url) {
				k(this, w.options.url)

			}
			e(this, w.options.disabled);
			h(this);
			p(this);
			c(this)
		})
	};
	f.fn.combotree.defaults = {
		width: 120,
		treeWidth: null,
		treeHeight: 200,
		only_leaf_selected:false,
		url: null,
		data: null,
		method:null,
		disabled: false,
		required: false,
		missingMessage: "This field is required.",
		onBeforeSelect: function(r) {},
		onSelect: function(r) {},
		onChange: function(s, r) {},
		onCheckClick:function(r){}
	}
})(jQuery); (function(a) {
	a.fn.extend({
		autocomplete: function(b, c) {
			var d = typeof b == "string";
			c = a.extend({},
			a.Autocompleter.defaults, {
				url: d ? b: null,
				data: d ? null: b,
				delay: d ? a.Autocompleter.defaults.delay: 10,
				max: c && !c.scroll ? 10: 150
			},
			c);
			c.highlight = c.highlight ||
			function(e) {
				return e
			};
			c.formatMatch = c.formatMatch || c.formatItem;
			return this.each(function() {
				new a.Autocompleter(this, c)
			})
		},
		result: function(b) {
			return this.bind("result", b)
		},
		search: function(b) {
			return this.trigger("search", [b])
		},
		flushCache: function() {
			return this.trigger("flushCache")
		},
		setOptions: function(b) {
			return this.trigger("setOptions", [b])
		},
		unautocomplete: function() {
			return this.trigger("unautocomplete")
		}
	});
	a.Autocompleter = function(n, g) {
		var c = {
			UP: 38,
			DOWN: 40,
			DEL: 46,
			TAB: 9,
			RETURN: 13,
			ESC: 27,
			COMMA: 188,
			PAGEUP: 33,
			PAGEDOWN: 34,
			BACKSPACE: 8
		};
		var b = a(n).attr("autocomplete", "off").addClass(g.inputClass);
		var k;
		var r = "";
		var o = a.Autocompleter.Cache(g);
		var e = 0;
		var w;
		var z = {
			mouseDownOnSelect: false
		};
		var t = a.Autocompleter.Select(g, n, d, z);
		var y;
		a.browser.opera && a(n.form).bind("submit.autocomplete",
		function() {
			if (y) {
				y = false;
				return false
			}
		});
		b.bind((a.browser.opera ? "keypress": "keydown") + ".autocomplete",
		function(A) {
			e = 1;
			w = A.keyCode;
			switch (A.keyCode) {
			case c.UP:
				A.preventDefault();
				if (t.visible()) {
					t.prev()
				} else {
					v(0, true)
				}
				break;
			case c.DOWN:
				A.preventDefault();
				if (t.visible()) {
					t.next()
				} else {
					v(0, true)
				}
				break;
			case c.PAGEUP:
				A.preventDefault();
				if (t.visible()) {
					t.pageUp()
				} else {
					v(0, true)
				}
				break;
			case c.PAGEDOWN:
				A.preventDefault();
				if (t.visible()) {
					t.pageDown()
				} else {
					v(0, true)
				}
				break;
			case g.multiple && a.trim(g.multipleSeparator) == "," && c.COMMA: case c.TAB:
			case c.RETURN:
				if (d()) {
					A.preventDefault();
					y = true;
					return false
				}
				break;
			case c.ESC:
				t.hide();
				break;
			default:
				clearTimeout(k);
				k = setTimeout(v, g.delay);
				break
			}
		}).focus(function() {
			e++
		}).blur(function() {
			e = 0;
			if (!z.mouseDownOnSelect) {
				u()
			}
		}).click(function() {
			if (e++>1 && !t.visible()) {
				v(0, true)
			}
		}).bind("search",
		function() {
			var A = (arguments.length > 1) ? arguments[1] : null;
			function B(F, E) {
				var C;
				if (E && E.length) {
					for (var D = 0; D < E.length; D++) {
						if (E[D].result.toLowerCase() == F.toLowerCase()) {
							C = E[D];
							break
						}
					}
				}
				if (typeof A == "function") {
					A(C)
				} else {
					b.trigger("result", C && [C.data, C.value])
				}
			}
			a.each(h(b.val()),
			function(C, D) {
				f(D, B, B)
			})
		}).bind("flushCache",
		function() {
			o.flush()
		}).bind("setOptions",
		function() {
			a.extend(g, arguments[1]);
			if ("data" in arguments[1]) {
				o.populate()
			}
		}).bind("unautocomplete",
		function() {
			t.unbind();
			b.unbind();
			a(n.form).unbind(".autocomplete")
		});
		function d() {
			var D = t.selected();
			if (!D) {
				return false
			}
			var A = D.result;
			r = A;
			if (g.multiple) {
				var G = h(b.val());
				if (G.length > 1) {
					var C = g.multipleSeparator.length;
					var F = a(n).selection().start;
					var E,
					B = 0;
					a.each(G,
					function(H, I) {
						B += I.length;
						if (F <= B) {
							E = H;
							return false
						}
						B += C
					});
					G[E] = A;
					A = G.join(g.multipleSeparator)
				}
				A += g.multipleSeparator
			}
			b.val(A);
			x();
			b.trigger("result", [D.data, D.value]);
			return true
		}
		function v(C, B) {
			if (w == c.DEL) {
				t.hide();
				return
			}
			var A = b.val();
			if (!B && A == r) {
				return
			}
			r = A;
			A = j(A);
			if (A.length >= g.minChars) {
				b.addClass(g.loadingClass);
				if (!g.matchCase) {
					A = A.toLowerCase()
				}
				f(A, m, x)
			} else {
				p();
				t.hide()
			}
		}
		function h(A) {
			if (!A) {
				return [""]
			}
			if (!g.multiple) {
				return [a.trim(A)]
			}
			return a.map(A.split(g.multipleSeparator),
			function(B) {
				return a.trim(A).length ? a.trim(B) : null
			})
		}
		function j(A) {
			if (!g.multiple) {
				return A
			}
			var C = h(A);
			if (C.length == 1) {
				return C[0]
			}
			var B = a(n).selection().start;
			if (B == A.length) {
				C = h(A)
			} else {
				C = h(A.replace(A.substring(B), ""))
			}
			return C[C.length - 1]
		}
		function s(A, B) {
			if (g.autoFill && (j(b.val()).toLowerCase() == A.toLowerCase()) && w != c.BACKSPACE) {
				b.val(b.val() + B.substring(j(r).length));
				a(n).selection(r.length, r.length + B.length)
			}
		}
		function u() {
			clearTimeout(k);
			k = setTimeout(x, 200)
		}
		function x() {
			var A = t.visible();
			t.hide();
			clearTimeout(k);
			p();
			if (g.mustMatch) {
				b.search(function(B) {
					if (!B) {
						if (g.multiple) {
							var C = h(b.val()).slice(0, -1);
							b.val(C.join(g.multipleSeparator) + (C.length ? g.multipleSeparator: ""))
						} else {
							b.val("");
							b.trigger("result", null)
						}
					}
				})
			}
		}
		function m(B, A) {
			if (A && A.length && e) {
				p();
				t.display(A, B);
				s(B, A[0].value);
				t.show()
			} else {
				x()
			}
		}
		function f(B, D, A) {
			if (!g.matchCase) {
				B = B.toLowerCase()
			}
			var C = o.load(B);
			if (C && C.length) {
				D(B, C)
			} else {
				if ((typeof g.url == "string") && (g.url.length > 0)) {
					var E = {
						timestamp: +new Date()
					};
					a.each(g.extraParams,
					function(F, G) {
						E[F] = typeof G == "function" ? G() : G
					});
					a.ajax({
						mode: "abort",
						port: "autocomplete" + n.name,
						dataType: g.dataType,
						url: g.url,
						data: a.extend({
							q: j(B),
							limit: g.max
						},
						E),
						success: function(G) {
							var F = g.parse && g.parse(G) || q(G);
							o.add(B, F);
							D(B, F)
						}
					})
				} else {
					t.emptyList();
					A(B)
				}
			}
		}
		function q(D) {
			var A = [];
			var C = D.split("\n");
			for (var B = 0; B < C.length; B++) {
				var E = a.trim(C[B]);
				if (E) {
					E = E.split("|");
					A[A.length] = {
						data: E,
						value: E[0],
						result: g.formatResult && g.formatResult(E, E[0]) || E[0]
					}
				}
			}
			return A
		}
		function p() {
			b.removeClass(g.loadingClass)
		}
	};
	a.Autocompleter.defaults = {
		inputClass: "ac_input",
		resultsClass: "ac_results",
		loadingClass: "ac_loading",
		minChars: 1,
		delay: 400,
		matchCase: false,
		matchSubset: true,
		matchContains: false,
		cacheLength: 10,
		max: 100,
		mustMatch: false,
		extraParams: {},
		selectFirst: true,
		formatItem: function(b) {
			return b[0]
		},
		formatMatch: null,
		autoFill: false,
		width: 0,
		multiple: false,
		multipleSeparator: ", ",
		highlight: function(c, b) {
			return c.replace(new RegExp("(?![^&;]+;)(?!<[^<>]*)(" + b.replace(/([\^\$\(\)\[\]\{\}\*\.\+\?\|\\])/gi, "\\$1") + ")(?![^<>]*>)(?![^&;]+;)", "gi"), "<strong>$1</strong>")
		},
		scroll: true,
		scrollHeight: 180
	};
	a.Autocompleter.Cache = function(c) {
		var f = {};
		var d = 0;
		function h(m, k) {
			if (!c.matchCase) {
				m = m.toLowerCase()
			}
			var j = m.indexOf(k);
			if (c.matchContains == "word") {
				j = m.toLowerCase().search("\\b" + k.toLowerCase())
			}
			if (j == -1) {
				return false
			}
			return j == 0 || c.matchContains
		}
		function g(k, j) {
			if (d > c.cacheLength) {
				b()
			}
			if (!f[k]) {
				d++
			}
			f[k] = j
		}
		function e() {
			if (!c.data) {
				return false
			}
			var k = {},
			j = 0;
			if (!c.url) {
				c.cacheLength = 1
			}
			k[""] = [];
			for (var n = 0, m = c.data.length; n < m; n++) {
				var q = c.data[n];
				q = (typeof q == "string") ? [q] : q;
				var p = c.formatMatch(q, n + 1, c.data.length);
				if (p === false) {
					continue
				}
				var o = p.charAt(0).toLowerCase();
				if (!k[o]) {
					k[o] = []
				}
				var r = {
					value: p,
					data: q,
					result: c.formatResult && c.formatResult(q) || p
				};
				k[o].push(r);
				if (j++<c.max) {
					k[""].push(r)
				}
			}
			a.each(k,
			function(s, t) {
				c.cacheLength++;
				g(s, t)
			})
		}
		setTimeout(e, 25);
		function b() {
			f = {};
			d = 0
		}
		return {
			flush: b,
			add: g,
			populate: e,
			load: function(o) {
				if (!c.cacheLength || !d) {
					return null
				}
				if (!c.url && c.matchContains) {
					var n = [];
					for (var j in f) {
						if (j.length > 0) {
							var p = f[j];
							a.each(p,
							function(q, k) {
								if (h(k.value, o)) {
									n.push(k)
								}
							})
						}
					}
					return n
				} else {
					if (f[o]) {
						return f[o]
					} else {
						if (c.matchSubset) {
							for (var m = o.length - 1; m >= c.minChars; m--) {
								var p = f[o.substr(0, m)];
								if (p) {
									var n = [];
									a.each(p,
									function(q, k) {
										if (h(k.value, o)) {
											n[n.length] = k
										}
									});
									return n
								}
							}
						}
					}
				}
				return null
			}
		}
	};
	a.Autocompleter.Select = function(e, k, n, r) {
		var j = {
			ACTIVE: "ac_over"
		};
		var m,
		f = -1,
		t,
		o = "",
		u = true,
		c,
		q;
		function p() {
			if (!u) {
				return
			}
			c = a("<div/>").hide().addClass(e.resultsClass).css("position", "absolute").appendTo(document.body);
			q = a("<ul/>").appendTo(c).mouseover(function(v) {
				if (s(v).nodeName && s(v).nodeName.toUpperCase() == "LI") {
					f = a("li", q).removeClass(j.ACTIVE).index(s(v));
					a(s(v)).addClass(j.ACTIVE)
				}
			}).click(function(v) {
				a(s(v)).addClass(j.ACTIVE);
				n();
				k.focus();
				return false
			}).mousedown(function() {
				r.mouseDownOnSelect = true
			}).mouseup(function() {
				r.mouseDownOnSelect = false
			});
			if (e.width > 0) {
				c.css("width", e.width)
			}
			u = false
		}
		function s(w) {
			var v = w.target;
			while (v && v.tagName != "LI") {
				v = v.parentNode
			}
			if (!v) {
				return []
			}
			return v
		}
		function h(v) {
			m.slice(f, f + 1).removeClass(j.ACTIVE);
			g(v);
			var x = m.slice(f, f + 1).addClass(j.ACTIVE);
			if (e.scroll) {
				var w = 0;
				m.slice(0, f).each(function() {
					w += this.offsetHeight
				});
				if ((w + x[0].offsetHeight - q.scrollTop()) > q[0].clientHeight) {
					q.scrollTop(w + x[0].offsetHeight - q.innerHeight())
				} else {
					if (w < q.scrollTop()) {
						q.scrollTop(w)
					}
				}
			}
		}
		function g(v) {
			f += v;
			if (f < 0) {
				f = m.size() - 1
			} else {
				if (f >= m.size()) {
					f = 0
				}
			}
		}
		function b(v) {
			return e.max && e.max < v ? e.max: v
		}
		function d() {
			q.empty();
			var w = b(t.length);
			for (var x = 0; x < w; x++) {
				if (!t[x]) {
					continue
				}
				var y = e.formatItem(t[x].data, x + 1, w, t[x].value, o);
				if (y === false) {
					continue
				}
				var v = a("<li/>").html(e.highlight(y, o)).addClass(x % 2 == 0 ? "ac_even": "ac_odd").appendTo(q)[0];
				a.data(v, "ac_data", t[x])
			}
			m = q.find("li");
			if (e.selectFirst) {
				m.slice(0, 1).addClass(j.ACTIVE);
				f = 0
			}
			if (a.fn.bgiframe) {
				q.bgiframe()
			}
		}
		return {
			display: function(w, v) {
				p();
				t = w;
				o = v;
				d()
			},
			next: function() {
				h(1)
			},
			prev: function() {
				h( - 1)
			},
			pageUp: function() {
				if (f != 0 && f - 8 < 0) {
					h( - f)
				} else {
					h( - 8)
				}
			},
			pageDown: function() {
				if (f != m.size() - 1 && f + 8 > m.size()) {
					h(m.size() - 1 - f)
				} else {
					h(8)
				}
			},
			hide: function() {
				c && c.hide();
				m && m.removeClass(j.ACTIVE);
				f = -1
			},
			visible: function() {
				return c && c.is(":visible")
			},
			current: function() {
				return this.visible() && (m.filter("." + j.ACTIVE)[0] || e.selectFirst && m[0])
			},
			show: function() {
				var v = a(k).offset();
				c.css({
					width: typeof e.width == "string" || e.width > 0 ? e.width: (document.all ? a(k).outerWidth() : a(k).outerWidth() - 2),
					top: v.top + k.offsetHeight,
					left: v.left
				}).show();
				if (e.scroll) {
					q.scrollTop(0);
					q.css({
						maxHeight: e.scrollHeight,
						overflow: "auto"
					})
				}
			},
			selected: function() {
				var v = m && m.filter("." + j.ACTIVE).removeClass(j.ACTIVE);
				return v && v.length && a.data(v[0], "ac_data")
			},
			emptyList: function() {
				q && q.empty()
			},
			unbind: function() {
				c && c.remove()
			}
		}
	};
	a.fn.selection = function(j, b) {
		if (j !== undefined) {
			return this.each(function() {
				if (this.createTextRange) {
					var k = this.createTextRange();
					if (b === undefined || j == b) {
						k.move("character", j);
						k.select()
					} else {
						k.collapse(true);
						k.moveStart("character", j);
						k.moveEnd("character", b);
						k.select()
					}
				} else {
					if (this.setSelectionRange) {
						this.setSelectionRange(j, b)
					} else {
						if (this.selectionStart) {
							this.selectionStart = j;
							this.selectionEnd = b
						}
					}
				}
			})
		}
		var g = this[0];
		if (g.createTextRange) {
			var c = document.selection.createRange(),
			h = g.value,
			f = "<->",
			d = c.text.length;
			c.text = f;
			var e = g.value.indexOf(f);
			g.value = h;
			this.selection(e, e + d);
			return {
				start: e,
				end: e + d
			}
		} else {
			if (g.selectionStart !== undefined) {
				return {
					start: g.selectionStart,
					end: g.selectionEnd
				}
			}
		}
	}
})(jQuery); (function(c) {
	function a(n, e) {
		var m = c(n).data("sort_i");
		var h = c(n).data("tb").find("tr").toArray();
		var k = function(p, o) {
			var q = c.trim(c(p).find("td").eq(m).text().replace(/<[^<>]+>/g, "")).toLowerCase();
			var r = c.trim(c(o).find("td").eq(m).text().replace(/<[^<>]+>/g, "")).toLowerCase();
			if (q == r) {
				return 0
			}
			if (q < r) {
				return - 1
			}
			return 1
		};
		var f = function(p, o) {
			aa = c.trim(c(p).find("td").eq(m).text());
			bb = c.trim(c(p).find("td").eq(m).text());
			date1 = aa.substr(6, 4) + aa.substr(3, 2) + aa.substr(0, 2);
			date2 = bb.substr(6, 4) + bb.substr(3, 2) + bb.substr(0, 2);
			if (date1 == date2) {
				return 0
			}
			if (date1 < date2) {
				return - 1
			}
			return 1
		};
		var d = function(p, o) {
			aa = parseFloat(c(p).find("td").eq(m).text());
			if (isNaN(aa)) {
				aa = 0
			}
			bb = parseFloat(c(o).find("td").eq(m).text());
			if (isNaN(bb)) {
				bb = 0
			}
			return aa - bb
		};
		var g = c.trim(c(h[0]).find("td").eq(m).text().replace(/<[^<>]+>/g, ""));
		var j = k;
		if (g.match(/\d\d[-]+\d\d[-]+\d\d\d\d/)) {
			j = f
		}
		if (g.match(/^[\d\.]+$/)) {
			j = d
		}
		h.sort(j);
		if (!c(e).hasClass("sort_down")) {
			h.reverse()
		}
		for (i = 0; i < h.length; i++) {
			c(n).data("tb").append(h[i])
		}
	}
	function b(f) {
		var g = c(f).data("widget");
		for (var e = 0, d = g.length; e < d; e++) {
			c.fn.table.widgets[g[e]](f)
		}
	}
	c.fn.table = function(d) {
		var e = {
			by: "all",
			widgets: ["def"]
		};
		var d = c.extend(e, d);
		this.each(function() {
			var h = c(this);
			var g = c(this).find("thead:eq(0)");
			var k = c(this).find("tbody:eq(0)");
			h.data("tb", k);
			h.data("th", g);
			h.data("widget", d.widgets);
			if (!g && !k && !g[0].rows.length && !k[0].rows.length) {
				return false
			}
			var f = c.trim(d.by).split(",");
			if (f.length > 0 && c.trim(f[0]) != "all" && c.trim(f[0]) != "") {
				g.find("th").addClass("freeze");
				c.each(f,
				function(m, o) {
					g.find("th").eq(o).removeClass("freeze")
				})
			}
			if (f.length = 1 && c.trim(f[0]) == "") {
				g.find("th").addClass("freeze")
			}
			g.find("th").each(function() {
				if (c(this).find("input").length > 0) {
					c(this).addClass("freeze")
				}
			});
			var j = g.find("th").not(".freeze");
			j.click(function(e) {
				if(UI.E(e).target!=null&&!UI.hasClass(UI.E(e).target,'control_bt'))
				{
					j.not(this).removeClass("sort_up sort_down");
					c(this).addClass("sort_up").toggleClass("sort_down");
					h.data("sort_i", this.cellIndex);
					a(h[0], this);
					b(h[0])
				}
			}).hover(function() {
				c(this).addClass("light")
			},
			function() {
				c(this).removeClass("light")
			});
			j.eq(0).trigger("click");
			b(h[0]);
			h.check_box()
		})
	};
	c.fn.table.widgets = {
		def: function(d) {
			c("tr:visible", c(d).data("tb")[0]).filter(":even").removeClass("odd").addClass("even").end().filter(":odd").removeClass("even").addClass("odd")
		}
	};
	c.check_box = c.fn.check_box = function(d) {
		var f = {
			all: "check_all",
			single: "check_i"
		},
		e;
		var d = c.extend(f, d);
		if (this == c) {
			e = c("body")[0]
		} else {
			e = this
		}
		c(e).each(function() {
			var g = c("." + d.single, e);
			var h = c("#" + d.all, e);
			if (!g[0] || !h[0]) {
				return false
			}
			if (h[0].type == "checkbox") {
				h.click(function() {
					g = c("." + d.single, c(this).parents('table').first());
					if (this.checked) {
						g.attr("checked", true)
					} else {
						g.attr("checked", false)
					}
				});
				g.click(function() {
					h.attr("checked", false)
				})
			} else {
				h.click(function() {
					g.attr("checked", true);
					return false
				})
			}
		})
	}
})(jQuery); (function(win, $) {
	if (win.slide === undefined) {
		win.slide = function(o) {
			return (this instanceof slide) ? this.init.apply(this, arguments) : new slide(o)
		}
	}
	var slide = win.slide;
	var defaults = {
		id: ".slide",
		init: 5,
		min: 0,
		max: 100,
		width: 200,
		fixed: 0
	};
	slide.prototype = {
		init: function(o) {
			this.options = $.extend({},
			defaults, o || {});
			var options = this.options,
			self = this,
			con = $(options.id);
			con.each(function(i) {
				var _this = $(this),
				line = $('<span class="slide_line"></span>').appendTo(_this),
				cursor = $('<input type="button" class="slide_cursor" />').appendTo(_this),
				__x;
				_this.width(_this.attr("width") || options.width + 10);
				_this.data("data", {
					min: _this.attr("min") || options.min,
					max: _this.attr("max") || options.max,
					init: _this.attr("init") || options.init,
					width: _this.width() - 10,
					fixed: _this.attr("fixed") || options.fixed
				});
				if (_this.data("data").init > _this.data("data").max) {
					_this.data("data").init = _this.data("data").max
				}
				_this.data("data").pro = (_this.data("data").max - _this.data("data").min) / _this.data("data").width;
				_this.data("data").cursor = cursor;
				var h = _this.attr("onChange") || _this.attr("onchange");
				if (!$.browser.msie) {
					_this[0].onChange || (h ? _this[0].onChange = function() {
						eval(h)
					}: (_this[0].onChange = function() {}))
				} else {
					if (typeof _this[0].onChange == "string") {
						_this[0].onChange = function() {
							eval(h)
						}
					}
					if (_this[0].onChange == undefined) {
						_this[0].onChange = function() {}
					}
				}
				self.setValue(this, _this.data("data").init);
				cursor.bind("mousedown.slide",
				function(e) {
					var ele = $(this),
					left = parseInt(ele.css("left"));
					__x = e.pageX;
					$(document).bind("mousemove.slide",
					function(e) {
						var __d = e.pageX - __x,
						__left = left + __d;
						if (__left >= 0 && __left <= _this.width() - 10) {
							ele.css("left", __left);
							self.changeValue(_this[0], __left * _this.data("data").pro)
						}
					}).bind("mouseup.slide",
					function(e) {
						$(document).unbind(".slide")
					})
				}).bind("focus",
				function() {
					this.blur()
				});
				_this.bind("click.slide",
				function(e) {
					var left = parseInt(cursor.css("left")) + (e.pageX - cursor.offset().left);
					if (left >= 0 && left <= _this.width() - 10) {
						cursor.css("left", left);
						self.changeValue(_this[0], left * _this.data("data").pro)
					}
					if (left < 0) {
						cursor.css("left", 0);
						self.changeValue(_this[0], 0 * _this.data("data").pro)
					}
					if (left > _this.width() - 10) {
						cursor.css("left", _this.width() - 10);
						self.changeValue(_this[0], (_this.width() - 10) * _this.data("data").pro)
					}
				})
			})
		},
		setValue: function(elm, val) {
			var _this = $(elm);
			this.changeValue(elm, val);
			_this.data("data").cursor.css("left", val / _this.data("data").pro)
		},
		changeValue: function(elm, val) {
			var _this = $(elm),
			val = Number(val).toFixed(_this.data("data").fixed);
			_this.data("data").value = val;
			_this[0].value = val;
			_this[0].onChange.call(_this[0])
		},
		getValue: function(elm, val) {
			var _this = $(elm);
			return _this.data("data").value
		}
	}
})(window, jQuery); (function(win, $) {
	if (window.jtree === undefined) {
		jtree = function(o) {
			return new jtree.init(o)
		}
	}
	jtree.defaults = {
		id: "tree",
		type: "html",
		check: false,
		checkLink: true,
		icon: true,
		extra: true,
		maxTextLength: 20,
		url: false,
		method:'post',
		data: false,
		rightClick: true,
		leftClick: false,
		onHover: false,
		offHover:false,
		cache: false,
		themes: "default",
		onCheckClick:function(o,t){},
		onClick: function(o, t) {
			if ($(t).attr("href") !== "#" && this.get_selected() != o) {
				$("#treeFrame").attr("src", $(t).attr("href"))
			}
		},
		onLoadSuccess: function(o) {
			$("#treeFrame").attr("src", "about:blank");
			var href = $(this.get_selected()).find("> span.node_title > a").attr("href");
			this.get_selected() && href != "#" && $("#treeFrame").attr("src", href)
		}
	};
	jtree.init = function(o) {
		var options = $.extend({},
		jtree.defaults, o);
		this.options = options;
		options.id = this.id = typeof(options.id) === "string" ? $("#" + options.id)[0] : options.id;
		$(this.id).hide();
		$(this.id).addClass("themes_" + options.themes);
		this.loding = $('<div style="text-align:center">loading...</div>').appendTo($(this.id).parent());
		switch (options.type) {
		case "html":
			this.toHtml(this.id);
			break;
		case "json":
			this.toJson(this.id);
			break;
		case "xml":
			this.toXml(this.id);
			break;
			defaults:
			return false
		}
		if (options.extra) {
			$(options.id).bind("mouseleave.tree",
			function() {
				$(options.id).find("div.node_extra").hide()
			}).bind("click.tree",
			function() {
				$(options.id).find("div.node_extra").hide()
			})
		}
	};
	var tree = {
		init: jtree.init,
		toHtml: function(o) {
			var self = this;
			if (!this.options.url) {
				this.ulTree(o);
				self.to_end()
			} else {
				var url = this.options.url + "?nocache=" + Math.random(),
				data = this.options.data || {};
				var method=this.options.method;
				if(method!='post'&&method!='get')
				{
					method='post';	
				}
				$(this.id).html("");
				$.ajax({
					type: method,
					url: url,
					data: data,
					dataType: "html",
					success: function(con) {
						$(self.id).html(con);
						self.ulTree(o);
						self.to_end()
					}
				})
			}
		},
		toJson: function(o) {
			var self = this;
			var url = this.options.url + "?nocache=" + Math.random(),
			data = this.options.data || {};
			var method=this.options.method;
				if(method!='post'&&method!='get')
				{
					method='post';	
				}
			$(this.id).html("");
			$.ajax({
				type: method,
				url: url,
				data: data,
				dataType: "json",
				success: function(con) {
					self.ulJson($(self.id), con);
					self.ulTree(o);
					self.to_end()
				}
			})
		},
		ulJson: function(o, con) {
			var self = this;
			$.each(con,
			function(i, n) {
				var _li = $("<li></li>").appendTo(o),
				_node = $("<div id='" + (n.id || "") + "' class='tree_node'> <span class='node_title'><a class='title' href='" + (n.linkTo || "javascript:void(0)") + "'>" + (n.text || "") + "</a></span></div>").appendTo(_li);
				_node.attr({
					state: "close",
					checked:n.checked,
					asyn_url:n.asyn_url||'',
					node_type: n.icon || n.node_type || ""
				});
				if(n.asyn_url){
					n.children=[{id:'asyn_node'}];
					//璁板綍鏄惁宸茬粡寮傛鍔犺浇瀹屾垚
					_node.attr({isAsyn:0});
					}
				if(n.id=='asyn_node'){
					var newid=self.get_parent(_node)+'_asyn_node';
					_node.attr({id:newid});
					$(_node).hide();
				}
				var extra = n.extra && $(n.extra).appendTo(_node);
				if (n.children) {
					var _ul = $("<ul></ul>").appendTo(_li);
					self.ulJson(_ul, n.children)
				}
			})
		},
		ulTree: function(o, n, rel, add_node) {
			var n = n || 0,
			rel = rel ? rel + ",": "",
			self = this;
			var li = $(o).children("li");
			if (!li.length) {
				return
			}
			var li_len = li.length - 1;
			li.each(function(i) {
				if (add_node && i != li_len) {
					return
				}
				if (i == 0) {
					$(this).addClass("fist_li")
				}
				if (i == li_len) {
					$(this).addClass("last_li")
				}
				var node = $(this).children("div.tree_node:eq(0)").attr("rel", rel + i);
				var checked_state='';
				node.attr('checked')=='checked'?checked_state='node_checked':(node.attr('checked')=='half'?checked_state='parentNode_check':null);
				var node_type = $("<span class='node_indent node_type'></span>").prependTo(node),
				node_check = self.options.check && $('<span class="node_indent node_check '+checked_state+' "></span>').prependTo(node),
				node_off = $("<span class='node_indent node_off'></span>").prependTo(node),
				state = (self.options.cache && $.cookie(node.attr("id") + "state")) || node.attr("state") || "close",
				node_extra = self.options.extra && node.children("div.node_extra"),
				node_title = node.find(">span.node_title > a.title"),
				node_text = $.trim(node_title.text()),
				ul = $(this).children("ul");
				if (self.options.themes != "line") {
					for (var k = n; k-->0;) {
						$("<span class='node_indent'></span>").prependTo(node)
					}
				}
				if (self.options.maxTextLength) {
					for (var len = l = 0, slen = node_text.length; l < slen; l++) {
						if (node_text.charCodeAt(l) > 255 || node_text.charCodeAt(l) < 0) {
							len += 2
						} else {
							len++
						}
						if (len >= self.options.maxTextLength) {
							break
						}
					}
					if (l != slen) {
						node_title.attr("title", node_text);
						node_title.html(node_text.substring(0, l) + "...")
					}
				}
				node_title.unbind("click").click(function(e) {
					e.stopPropagation();
					if (node_extra && self.options.leftClick) {
						$(self.id).find("div.node_extra").not(node_extra).hide();
						node_extra.show();
						var top = $(this).position().top + $(this).offsetParent().scrollTop() + node.outerHeight() - 8;
						if (top + node_extra.outerHeight() > $(this).offsetParent().outerHeight()) {
							top -= node_extra.outerHeight() + 18
						}
						node_extra.css("top", top);
						node_extra.css("left", $(this).position().left)
					}
					self.options.onClick.call(self, node[0], this);
					self.set_selected(node);
					return false
				});
				if (node_extra) {
					node_extra.unbind("click.tree").bind("click.tree",
					function(e) {
						var alink = e.target;
						var fun = function(o, a) {
							$(alink).attr("click") && eval($(alink).attr("click"))(o, a)
						};
						fun.call(window, node[0], alink);
						e.stopPropagation();
						return false
					})
				}
				if (node_extra && self.options.rightClick) {
					node_title.unbind("mousedown").mousedown(function(e) {
						e.stopPropagation();
						$(this).unbind("mouseup").mouseup(function(e) {
							e.stopPropagation();
							if (e.which == 3) {
								$(self.id).find("div.node_extra").not(node_extra).hide();
								node_extra.show();
								var top = $(this).position().top + $(this).offsetParent().scrollTop() + node.outerHeight() - 8;
								if (top + node_extra.outerHeight() > $(this).offsetParent().outerHeight()) {
									top -= node_extra.outerHeight() + 18
								}
								node_extra.css("top", top);
								node_extra.css("left", $(this).position().left);
								$(this).add(node_extra).bind("contextmenu",
								function() {
									return false
								})
							}
						})
					})
				}
				node.mouseenter(function() {
					$(this).addClass("node_hover");
					self.options.onHover && self.options.onHover.call(self, node[0])
				}).mouseleave(function() {
					$(this).removeClass("node_hover")
					self.options.offHover && self.options.offHover.call(self, node[0])
				});
				if (node_check) {
					node_check.click(function() {
						if (!$(this).hasClass("node_checked")) {
							$(this).addClass("node_checked");
							self.options.checkLink && ul.find("span.node_check:not(.node_checked)").addClass("node_checked")
						} else {
							$(this).removeClass("node_checked");
							self.options.checkLink && ul.find("span.node_check.node_checked").removeClass("node_checked")
						}
						self.options.onCheckClick.call(self, node[0], this);
					})
				}
				if (ul.length) {
					if (self.options.icon) {
						node.attr("node_type") ? node_type.addClass(node.attr("node_type")) : node_type.addClass("node_parent")
					} else {
						node_type.hide()
					}
					state == "close" ? (node_off.addClass("node_pull"), ul.hide()) : (node_off.addClass("node_push"), ul.show());
					node_off.unbind("click.tree").click(function() {
						$(this).toggleClass("node_push").toggleClass("node_pull");
						ul.toggle();
						if (self.options.cache) {
							ul[0].style.display == "none" ? $.cookie(node.attr("id") + "state", "close") : $.cookie(node.attr("id") + "state", "open")
						}
						//寮傛璇锋眰
						if(this.parentElement.attributes.isAsyn&&!parseInt(this.parentElement.attributes['isAsyn'].value)&&this.parentElement.attributes['asyn_url'].value)
						{
							this.parentElement.attributes['isAsyn'].value=1;
							self.asyn_load(this.parentElement,this.parentElement.attributes['asyn_url'].value);
						}
					});
					setTimeout(function() {
						self.ulTree(ul, n + 1, rel + i)
					},
					100)
				} else {
					if (self.options.icon) {
						node.attr("node_type") ? node_type.addClass(node.attr("node_type")) : node_type.addClass("node_leaf")
					} else {
						node_type.hide()
					}
				}
			})
		},
		get_selected: function() {
			return $(this.id).find("div.tree_node.node_selected")[0] || null
		},
		set_selected: function(o) {
			$(this.id).find("div.tree_node.node_selected").removeClass("node_selected");
			var o = typeof(o) == "string" ? $("#" + o)[0] : o;
			$(o).addClass("node_selected");
			try {
				this.options.cache && $.cookie("tree_selected", $(o).attr("id"))
			} catch(e) {}
		},
		show_nodeType: function(o) {
			var o = typeof(o) == "string" ? $("#" + o)[0] : o;
			var type_ele = $(o).children("span.node_type");
			type_ele.attr("class", "node_indent node_type");
			type_ele.show()
		},
		hide_nodeType: function(o) {
			var o = typeof(o) == "string" ? $("#" + o)[0] : o;
			var type_ele = $(o).children("span.node_type");
			type_ele.attr("class", "node_indent node_type");
			type_ele.hide()
		},
		change_nodeType: function(o, s) {
			var o = typeof(o) == "string" ? $("#" + o)[0] : o;
			var type_ele = $(o).children("span.node_type");
			type_ele.attr("class", "node_indent node_type " + s);
			return this
		},
		get_checked_parent:function(){
			if (!this.options.check) {
				return
			}
			var arr = [];
			$(this.id).find("div.tree_node > span.node_check.node_checked").each(function() {
				if($(this).parent()[0].nextSibling){
				arr.push($(this).parent().attr("id"))
				}
			});
			return arr
		},
		get_checked_children:function(){
			if (!this.options.check) {
				return
			}
			var arr = [];
			$(this.id).find("div.tree_node > span.node_check.node_checked").each(function() {
				if(!$(this).parent()[0].nextSibling){
					var id=$(this).parent().attr("id");
					if(id.split('_')[1]!='asyn'){
					arr.push(id)
					}
				}
			});
			return arr
		},
		get_checked: function() {
			if (!this.options.check) {
				return
			}
			var arr = [];
			$(this.id).find("div.tree_node > span.node_check.node_checked").each(function() {
				var id=$(this).parent().attr("id");
				if(id.split('_')[1]!='asyn'){
				arr.push(id)
				}
			});
			return arr
		},
		set_checked: function(n, b) {
			if (!this.options.check) {
				return
			}
			var b = String(b) === "undefined" ? true: b;
			if (typeof(n) == "string") {
				switch (n) {
				case "all":
					$(this.id).find("div.tree_node > span.node_check:not(.node_checked)").addClass("node_checked");
					break;
				case "zero":
					$(this.id).find("div.tree_node > span.node_check.node_checked").removeClass("node_checked");
					break;
				default:
					var o = $("#" + n)[0],
					ul = $(o).next("ul");
					$(o).find("span.node_check:not(.node_checked)").addClass("node_checked");
					if (ul.length > 0 && b) {
						ul.find("span.node_check:not(.node_checked)").addClass("node_checked")
					}
				}
			} else {
				var o = n,
				ul = $(o).next("ul");
				$(o).find("span.node_check:not(.node_checked)").addClass("node_checked");
				if (ul.length > 0 && b) {
					ul.find("span.node_check:not(.node_checked)").addClass("node_checked")
				}
			}
		},
		set_unchecked: function(n, b) {
			if (!this.options.check) {
				return
			}
			var b = String(b) === "undefined" ? true: b;
			if (typeof(n) == "string") {
				switch (n) {
				case "all":
					$(this.id).find("div.tree_node > span.node_check.node_checked").removeClass("node_checked");
					break;
				default:
					var o = $("#" + n)[0],
					ul = $(o).next("ul");
					$(o).find("span.node_check.node_checked").removeClass("node_checked");
					if (ul.length > 0 && b) {
						ul.find("span.node_check.node_checked").removeClass("node_checked")
					}
				}
			} else {
				var o = n,
				ul = $(o).next("ul");
				$(o).find("span.node_check.node_checked").removeClass("node_checked");
				if (ul.length > 0 && b) {
					ul.find("span.node_check.node_checked").removeClass("node_checked")
				}
			}
		},
		reload: function() {
			if (!this.options.url) {
				win.location.reload()
			}
			this.init(this.options)
		},
		get_parent: function(o) {
			return $(o).parent().parent().prev("div.tree_node").attr("id") || $(o).parent().parent().prev("div.tree_node")[0] || null
		},
		get_children: function(o) {
			var arr = [];
			if ($(o).next("ul").length) {
				$(o).next("ul").find(">li>div.tree_node").each(function() {
					arr.push($(this).attr("id"))
				});
				return arr
			}
			return null
		},
		change_themes: function(o) {
			$(this.id)[0].className = $(this.id)[0].className.replace(/\bthemes_\w+\b/g, "themes_" + o)
		},
		get_url: function(o) {
			var o = typeof(o) == "string" ? $("#" + o)[0] : o;
			return $(o).find("a.title").attr("href")
		},
		set_url: function(o, s) {
			var o = typeof(o) == "string" ? $("#" + o)[0] : o;
			$(o).find("a.title").attr("href", s)
		},
		open_node: function() {
			$(this.id).find("div.tree_node .node_pull").trigger("click")
		},
		close_node: function() {
			$(this.id).find("div.tree_node .node_push").trigger("click")
		},
		search_node: function(string) {
			var n_index = 0,
			arr = [];
			$(this.id).find("div.tree_node").each(function() {
				$(this).hasClass("height_light") && $(this).removeClass("height_light");
				var s_text = $(this).children(".node_title").text();
				if (s_text.indexOf(string) != -1) {
					$(this).addClass("height_light");
					arr.push($(this).attr("id"));
					$(this).parents("ul:hidden").prev("div.tree_node").find(".node_pull").trigger("click");
					if (!n_index) {
						n_index = $(this)[0]
					}
				}
			});
			if (n_index) {
				n_index.scrollIntoView(true)
			}
			if (arr.length) {
				return arr
			}
		},
		asyn_load : function(current_node,url){
			var self=this;
			var data = this.options.data || {};
			var method=this.options.method;
				if(method!='post'&&method!='get')
				{
					method='post';	
				}
			var type=this.options.type;
			$.ajax({
				type: method,
				url: url,
				data: data,
				dataType: type,
				success: function(con) {
				for(var i=0;i<con.length;i++){
				self.add_node(current_node,con[i]);
				}
				self.delete_node(current_node.id+'_asyn_node');
				
				var set_ul_checked=function(node){
					var li=self.get_children(node);
					for(var i=0;i<li.length;i++)
					{
						self.set_checked(li[i]);
						var o = $("#" + li[i])[0],
						ul = $(o).next("ul");
						if(ul.length)
						{
							window.setTimeout(function(){set_ul_checked(o)},500);	
						}	
					}
				}
				if($(current_node).find("span.node_check.node_checked").length>0)
				{
					set_ul_checked(current_node);
				}
				}
			})
		},
		add_node: function(parent_node, o) {
			var parent_node = typeof(parent_node) == "string" ? $("#" + parent_node)[0] : parent_node,
			node = $(parent_node);
			if (!node.length) {
				return
			}
			var rel = $.trim(node.attr("rel")),
			rel_le = rel.split(",").length,
			self = this,
			arr = [],
			ul = node.next();
			arr.push(o);
			if (ul.children("li").length == 0) {
				self.ulJson(ul, arr);
				self.ulTree(ul, rel_le, rel, true)
			} else {
				ul.children("li.last_li").removeClass("last_li");
				self.ulJson(ul, arr);
				self.ulTree(ul, rel_le, rel, true)
			}
			return this
		},
		delete_node: function(o) {
			var o = typeof(o) == "string" ? $("#" + o)[0] : o;
			var li = $(o).parent();
			if (li.hasClass("fist_li")) {
				li.next() && li.next().addClass("fist_li")
			}
			if (li.hasClass("last_li")) {
				li.prev() && li.prev().addClass("last_li")
			}
			li.remove();
			return this
		},
		change_nodeText: function(o, string) {
			var o = typeof(o) == "string" ? $("#" + o)[0] : o,
			self = this;
			if (!$(o).length) {
				return
			}
			if (self.options.maxTextLength) {
				for (var len = l = 0, slen = string.length; l < slen; l++) {
					if (string.charCodeAt(l) > 255 || string.charCodeAt(l) < 0) {
						len += 2
					} else {
						len++
					}
					if (len >= self.options.maxTextLength) {
						break
					}
				}
				if (l != slen) {

					$(o).find(">span.node_title > a.title").attr("title", string);
					$(o).find(">span.node_title > a.title").html(string.substring(0, l) + "...");
					return this
				}
			}
			$(o).find(">span.node_title > a.title").text(string);
			return this
		},
		go_iframe: function(o, iframe_id) {
			this.set_selected(o);
			var url = this.get_url(o);
			if (!iframe_id) {
				$("#treeFrame").attr("src", url)
			} else {
				$("#" + iframe_id).attr("src", url)
			}
			return this
		},
		to_end: function() {
			this.loding.remove();
			if (this.options.themes == "line" && $.browser.msie && $.browser.version < 9) {
				$(this.id).find("li.last_li>div.tree_node span.node_off:not(.node_push,.node_pull)").addClass("end_off")
			}
			$(this.id).show();
			try {
				if ($.cookie("tree_selected") != null && this.options.cache) {
					this.set_selected($.cookie("tree_selected"))
				}
			} catch(e) {}
			this.options.onLoadSuccess.call(this, this)
		}
	};
	jtree.init.prototype = tree
})(window, jQuery);
jQuery(function(a) {
	if (a(".table_sort").length) {
		a(".table_sort").table()
	}
	a.check_box();
	window.bar = slide()
});
