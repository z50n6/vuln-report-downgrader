/**
 Datetime : 2008-12-8
 Last Eidt: 2012-6-15
 Datetime : 2012-11-23
 Last Edit: 2010-12-10 loading
 Datetime : 2012-09-10
 Using:
	UI.animate();  <=> UI.animate(UI.G('news_bar'),'opacity',0);
	UI.tip();	//Create Title Tip, "tipico":ico style,"tip": content
	UI.tipBox();	//Create TipBox With 'tipBox' Class Name
	UI.resize();	//Create Resize With 'Resize' Class Name
	UI.select();	//Set Style For Select:<span class="cmn_select"><select/></span>
	UI.gotop(); <=> UI.gotop('id');	//Create Gotop Tool
	UI.ShowBar(); <=> oNews = new UI.ShowBar({name:'oNews',id:'news_bar',action:'marginTop',page:'mouseover',autoplay:false,pause:true,connect:true,speed:2000});
	UI.Select(); <=> oType = new UI.Select({name:'oType',id:'select_type'});	
	UI.Dialog(); <=> var dialog = new UI.Dialog({name:'dialog',title:'',url:'',width:200,height:200,call:function(){},close:true,move:true,resize:true});
	UI.pageTable();<=>var page=new UI.pageTable(50,'more_table');
	new UI.Warning;var tipWarn = new UI.Warning({html:"<a href='#' onclick='tipWarn.hide()'>更新信息</a>",width:"500",height:"300",fun:function(){alert("弹出已关闭")}});
*/
String.prototype.hasString = function(o) { //If Has String
	if (typeof o == 'object') {
		for (var i=0,n = o.length;i < n;i++) {
			if (!this.hasString(o[i])) return false;
		}
		return true;
	}
	else if (this.indexOf(o) != -1) return true;
}
String.prototype.breakWord = function(n,s) {
	if (!s) s = '<wbr/>';
	return this.replace(RegExp('(\\w{' + (n ? n : 0) + '})(\\w)','g'),function(all,str,char){
		return str + s + char;
	});
}
var UI = {
	tip : function() {
	UI.each(UI.GC("*"),function(o){
		if(UI.A(o,"tip"))UI.Tip.build(o)
		else return;
		});
	},
	tipBox : function(o,n,w,h) {
		if (UI.isString(o)) {
			n = o;
			o = document.documentElement;
		}
		if(!o) o = document.documentElement;
		var n = '.' + (n ? n : 'tipBox');
		var width = w ? w : '';
		var height =  h ? h : '';
		var name = '__tipBox';
		var tag = 'tipbox';
		var tip_w = 'w_tip';
		var tip_h = 'h_tip';
		var delay;

		UI.each(UI.GC(o,n),function(o){
			o.style.cursor="pointer"
			UI.A(o,tag) == null ? UI.A(o,tag,o.title) : '';
			UI.A(o,tip_w,width);
			UI.A(o,tip_h,height);
			o.title = '';
			if(UI.parent(o).className=="tools"||UI.parent(UI.parent(o)).className=="tools"){
				if(!top.UI["tools"]){
					top.UI["tools"]= top.UI.TipBox.init({name:'UI.tools'});
				}
			}
			var open = function(e){
				var t = UI.E(e).target,html = UI.A(t,tag),w_tip = UI.A(t,tip_w),h_tip = UI.A(t,tip_h);
				if (!html) {
					var parents = UI.parents(t,n.slice(1));
					if (parents.length > 0) {
						t = parents[0];
						html = UI.A(t,tag);
					}
					else return false;
				}
				delay = setTimeout(function(){
					var p = {html:html,target:t,width:w_tip,height:h_tip};//.breakWord(5)
					if (html.length > 700){p.large = true;}
					else {p.large=false;}
					if(UI.parent(o).className=="tools"||UI.parent(UI.parent(o)).className=="tools"){
						p.resize=true;

						if(top.UI["tools"]){
							top.UI["tools"].show(p);
						}
							
					}
					else if(top.UI[name]){
						top.UI[name].show(p);
					}
				},200);
				//alert(delay + 'add');//连续被触发？
				//if(UI.parent(o).className=="tools"){UI[name] = new UI.TipBox({name:'UI.' + name});}
			}
			UI.EA(o,'mouseover',open);
			UI.EA(o,'focus',open);
			UI.EA(o,'mouseout',function(e){
				clearTimeout(delay);
				//alert(delay);
			});
		});
		
		if(!top.UI[name]){
			top.UI[name]= top.UI.TipBox.init({name:'UI.' + name});
		}
	},
	select : function(n) {
		this.Select.build(n);
	},
	selectMulti : function(o,n) {
		if (UI.isString(o)) {
			n = o;
			o = document.documentElement;
		}
		if(!o) o = document.documentElement;

		var n = '.' + (n ? n : 'selectMulti');
		
		UI.each(UI.GC(o,n),function(o,i){
			var name = 'selectMulti_' + new Date().getTime() + i;
			o.name = name;
			window[name] = new UI.SelectMulti(o);
		});
	},
	resize : function(n,config) {
		var arr = UI.isObject(n) ? [n] : UI.GC(n);
		UI.each(arr,function(o){
			//if(!UI.Browser.ie && 'TEXTAREA'.hasString(o.nodeName)) return;
			if('TEXTAREA,SELECT,INPUT,BUTTON,IMG'.hasString(o.nodeName)) {
				var tipBox = '',title = ''; //Hack tipBox
				if (UI.hasClass(o,'tipBox')) {
					UI.removeClass(o,'tipBox');
					tipBox = ' tipBox';
					title = ' title="' + o.title + '"';
					o.title = '';
					UI.EA(o,'click',function(e){
						UI.E(e).stop();
					})
				}
				UI.wrap('<span class="resize_box' + tipBox + '"' + title + '><b class="ico"></b><span></span></span>',o);
			}
			else {
				var B = UI.html('<b class="ico"></b>')[0];
				o.appendChild(B);
			}
			new UI.Resize(o,config);
		});
	},
	gotop : function(n) {
		this.Gotop.build(n);
	},
	ajax : function(o) { // UI.ajax({type:'',url:'json.html',data:'',success:''})
	},
	get : function(url,o,f) { // UI.get('json.html',{name:''},function(data){ alert(data); })
		if (window.ActiveXObject){
			var xmlHttp = new ActiveXObject('Microsoft.XMLHTTP');
		}else if (window.XMLHttpRequest){
			var xmlHttp = new XMLHttpRequest();
		}
		xmlHttp.onreadystatechange = function(){
			if (xmlHttp.readyState == 4){// && xmlHttp.status == 200
				f(xmlHttp.responseText);
			}else{
				return false;
			}
		}
		if (o != undefined) {
			url += '?' + o;
		}
		xmlHttp.open('GET',url,true)
		xmlHttp.send(null);
	},
	getScript : function(s,call){ //Cache?
		var el = UI.DC('script');
		if (call) {
			el.onload =el.onreadystatechange=call;//
		}
		UI.A(el,'type','text/javascript');
		UI.A(el,'src',s);
		UI.GT(document,'head')[0].appendChild(el);
	},
	getCss : function(s,call){
		var el = UI.DC('link');
		if (call) {
			el.onload = call;
		}
		UI.A(el,'rel','stylesheet');
		UI.A(el,'type','text/css');
		UI.A(el,'href',s);
		UI.GT(document,'head')[0].appendChild(el);
	},
	evalScript : function(s){
		var r = this.regExp.script;
		var s = s.match(new RegExp(r,'img'));
		UI.each(s,function(e){
			eval(e.match(new RegExp(r,'im'))[1]);
		})
	},
	regExp : {
		script : '<script[^>]*>([\\S\\s]*?)<\/script>'
	},
	url : {
		encode : function (s) {
			return escape(this._utf8_encode(s));
		},
		decode : function (s) {
			return this._utf8_decode(unescape(s));
		},
		_utf8_encode : function (s) {
			s = s.replace(/\r\n/g,'\n');
			var utftext = '';
			for (var n = 0; n < s.length; n++) {
				var c = s.charCodeAt(n);
				if (c < 128) {
					utftext += String.fromCharCode(c);
				}
				else if((c > 127) && (c < 2048)) {
					utftext += String.fromCharCode((c >> 6) | 192);
					utftext += String.fromCharCode((c & 63) | 128);
				}
				else {
					utftext += String.fromCharCode((c >> 12) | 224);
					utftext += String.fromCharCode(((c >> 6) & 63) | 128);
					utftext += String.fromCharCode((c & 63) | 128);
				}
	 
			}
			return utftext;
		},
		_utf8_decode : function (utftext) {
			var string = '';
			var i = 0;
			var c = c1 = c2 = 0;
			while ( i < utftext.length ) {
				c = utftext.charCodeAt(i);
				if (c < 128) {
					string += String.fromCharCode(c);
					i++;
				}
				else if((c > 191) && (c < 224)) {
					c2 = utftext.charCodeAt(i+1);
					string += String.fromCharCode(((c & 31) << 6) | (c2 & 63));
					i += 2;
				}
				else {
					c2 = utftext.charCodeAt(i+1);
					c3 = utftext.charCodeAt(i+2);
					string += String.fromCharCode(((c & 15) << 12) | ((c2 & 63) << 6) | (c3 & 63));
					i += 3;
				}
			}
			return string;
		}
	},
	parseUrl : function() {
		var url = document.location.href,v = {};
		if (!url.hasString('?')) return v;
		var str = url.split('?')[1].split('&');
		for (var i=0;i<str.length;i++) {
			var value = str[i].split('=');
			v[value[0]] = UI.Browser.ie ? value[1] : UI.url.decode(value[1]);
		}
		return v;
	},
	cookie : function(n,v,d) { //Cookie
		if (v == undefined) {
			var N = n + '=',C = document.cookie.split(';');
			for(var i=0;i<C.length;i++) {
				var c = C[i];
				while (c.charAt(0)==' ') c = c.substring(1,c.length);
				if (c.indexOf(N) == 0) return decodeURIComponent(c.substring(N.length,c.length));
			}
			return null;
		}
		else {
			var k = '';
			if (d) {
				var D = new Date();
				D.setTime(D.getTime() + d * 24 * 60 * 60 * 1000);
				k = '; expires=' + D.toGMTString();
			}
			document.cookie = n + '=' + v + k + '; path=/';
		}
	},
	drag : function(o,f,captrue,drag_pos) {
		var D = document,captrue = captrue != undefined ? captrue : true;
		if(drag_pos) 
		{
			D = window.top.document;
			var arr =  new Array();
			var frames_in = function(arr,on)
			{
				arr.push(on);
				for(var i=0;i<on.frames.length;i++)
				{
					frames_in(arr,on.frames[i]);
				}
			}
			
			frames_in(arr,top);
		}
		UI.EA(o,'mousedown',function(e){
			if (f.start) f.start(e);//start

			if (captrue) {
				if(o.setCapture) o.setCapture();
				else if(window.captureEvents) window.captureEvents(Event.MOUSEMOVE|Event.MOUSEUP);
			}
			if (f.drag) D.onmousemove = f.drag; //drag
			if(drag_pos)
			{
				
				//document.onmouseup = D.onmouseup =
				UI.each(arr,function(nn){
 					UI.EA(nn.document.body,'mouseup',function(){
					if (captrue) {
						if(o.releaseCapture) o.releaseCapture();
						else if(window.captureEvents) window.captureEvents(Event.MOUSEMOVE|Event.MOUSEUP);
					}
	
					if (f.stop) f.stop(e); //stop
					D.onmousemove = null;
					nn.onmouseup = null;
					if (f.call) f.call(e); //call
					})
				})
			}
			else
			{
				 D.onmouseup = function(){
					if (captrue) {
						if(o.releaseCapture) o.releaseCapture();
						else if(window.captureEvents) window.captureEvents(Event.MOUSEMOVE|Event.MOUSEUP);
					}
	
					if (f.stop) f.stop(e); //stop
					D.onmousemove = null;
					D.onmouseup = null;
					if (f.call) f.call(e); //call
				}
			}
		})
	},
	animate : function(o,name,num,call) { // UI.animate(UI.G('news_bar'),'width',100)
		var delay = setInterval(function(){
			var cur = UI.C(o,name);
			if (name == 'opacity') {
				cur = cur*100;
				num *= 100;
			}
			else cur = ( cur=='auto' ? 0 : Number(cur.slice(0,-2)) );
			if (Math.abs(num - cur) < 3) {
				cur = num;
				clearInterval(delay);
				eval(call);
			}
			UI.C(o,name,(name != 'opacity' ? (cur + (num-cur)*0.4 ) + 'px' : (cur + (num-cur)*0.4 )/100 + ''));
		},40);
		return delay;
	},
	getX : function(o) {
		return o.offsetParent ? o.offsetLeft + UI.getX(o.offsetParent) : o.offsetLeft;
	},
	getY : function(o) {
		return o.offsetParent ? o.offsetTop + UI.getY(o.offsetParent) : o.offsetTop;
	},
	frameX : function(o) {
		return o.frameElement ? UI.getX(o.frameElement) + UI.frameX(o.parent) : 0;
	},
	frameY : function(o) {
		return o.frameElement ? UI.getY(o.frameElement) + UI.frameY(o.parent) : 0;
	},
	width : function(o) {
		return parseInt(o.offsetWidth);
	},
	height : function(o) {
		return parseInt(o.offsetHeight);
	},
	offset : function(o){
		var docElem, win,
		box = { top: 0, left: 0 },
		elem = o,
		doc = elem && elem.ownerDocument;

		if ( !doc ) {
			return;
		}

		docElem = doc.documentElement;

		// Make sure it's not a disconnected DOM node
		if ( !jQuery.contains( docElem, elem ) ) {
			return box;
		}

		// If we don't have gBCR, just use 0,0 rather than error
		// BlackBerry 5, iOS 3 (original iPhone)
		if ( typeof elem.getBoundingClientRect !== typeof undefined ) {
			box = elem.getBoundingClientRect();
		}
		
		win = UI.isWindow( doc ) ?
		doc :
		doc.nodeType === 9 ?
			doc.defaultView || doc.parentWindow :
			false;

		return {
			top: box.top  + ( win.pageYOffset || docElem.scrollTop )  - ( docElem.clientTop  || 0 ),
			left: box.left + ( win.pageXOffset || docElem.scrollLeft ) - ( docElem.clientLeft || 0 )
		};
	},
	pageWidth : function() {
		return document.body.scrollWidth || document.documentElement.scrollWidth;
	},
	pageHeight : function() {
		return document.body.scrollHeight || document.documentElement.scrollHeight;
	},
	windowWidth : function() {
		var E = document.documentElement;
		return self.innerWidth || (E && E.clientWidth) || document.body.clientWidth;
	},
	windowHeight : function() {
		var E = document.documentElement;
		return self.innerHeight || (E && E.clientHeight) || document.body.clientHeight;
	},
	scrollX : function(o) {
		var E = document.documentElement;
		if (o) {
			var P = o.parentNode,X = o.scrollLeft || 0;
			if (o == E) X = UI.scrollX();
			return P ? X + UI.scrollX(P) : X;
		}
		return self.pageXOffset || (E && E.scrollLeft) || document.body.scrollLeft;
	},
	scrollY : function(o) {
		var E = document.documentElement;
		if (o) {
			var P = o.parentNode,Y = o.scrollTop || 0;
			if (o == E) Y = UI.scrollY();
			return P ? Y + UI.scrollY(P) : Y;
		}
		return self.pageYOffset || (E && E.scrollTop) || document.body.scrollTop;
	},
	scrollTo : function(o,x,y) {
		if (o == document.documentElement || o == document.body) {
			return window.scrollTo(x,y);
		}

	},
	hide : function(o) {
		if (UI.isString(o)) o = this.G(o);
		var curDisplay = this.C(o,'display');
		if (curDisplay != 'none') {
			o.__curDisplay = curDisplay;
		}
		o.style.display = 'none';
	},
	show : function(o) {
		if (UI.isString(o)) o = this.G(o);
		o.style.display = o.__curDisplay || '';
	},
	toggle : function(o) {
		if (UI.isString(o)) o = this.G(o);
		if (this.C(o,'display') == 'none') {
			this.show(o);
		}
		else this.hide(o);
	},
	hasClass : function(o,n){
		return o.className != o.className.replace(new RegExp('\\b' + n + '\\b'),'');
	},
	addClass : function(o,n){
		if (!o.className) {
			o.className = n;
		}
		else if (this.hasClass(o,n)) {
			return false;
		}
		else o.className += ' ' + n;
	},
	removeClass : function(o,n){
		o.className = o.className.replace(new RegExp('\\b' + n + '\\b'),'');
	},
	toggleClass : function(o,n){
		if (this.hasClass(o,n)) this.removeClass(o,n);
		else this.addClass(o,n);
	},
	node : {
		ELEMENT : 1,
		ATTRIBUTE : 2,
		TEXT : 3,
		CDATA_SECTION : 4,
		ENTITY : 6,
		COMMENT : 8,
		DOCUMENT : 9,
		DOCUMENT_TYPE : 10
	},
	next : function(o) {
		var n = o.nextSibling;
		if (n == null) return false;
		return UI.isElement(n) ? n : this.next(n);
	},
	prev : function(o) {
		var n = o.previousSibling;
		if (n == null) return false;
		return UI.isElement(n) ? n : this.prev(n);
	},
	append : function(o,t) {
		t.appendChild(o);
	},
	prepend : function(o,t) {
		var first = t.firstChild;
		if (first) UI.before(o,first);
		else UI.append(o,t);
	},
	after : function(o,t) {
		var P = t.parentNode;
		if(P.lastChild == o) P.appendChild(o);
		else P.insertBefore(o,t.nextSibling);
	},
	before : function(o,t) {
		t.parentNode.insertBefore(o,t);
	},
	replace : function(o,t) {
		var P = t.parentNode;
		/*UI.before(o,t);
		P.removeChild(t);*/
		P.replaceChild(o,t);
	},
	swap : function(o,t) {
		
	},
	wrap : function(o,t) {
		if (UI.isString(o)) {
			var reg = o.match(/(<[^\/][^<]*>)/g),name = 'wrapObject___';
			var last = RegExp.lastMatch;
			o = o.replace(last,last + '<pre class="' + name + '"></pre>');
			var tmp = UI.html(o)[0];
			UI.before(tmp,t);
			UI.replace(t,UI.GC(tmp,'pre.' + name)[0]);
		}
		else {
			UI.before(o,t);
			t.appendChild(t);
		}
	},
	html : function(s) {
		var wrap = UI.DC('div'),tmp = [];
		wrap.innerHTML = s;
		UI.each(wrap.childNodes,function(o){
			tmp.push(o);
		});
		return tmp;
	},
	text : function text(el) {//待完善
		var str = [],e = el.childNodes;
		for (var i = 0,num = e.length;i < num;i++) {
			str.push(e[i].nodeType != 1 ? e[i].nodeValue : text(e[i]));
		}
		return str.join('');
	},
	parent : function(o,n) {
		if (UI.isArray(o)) {
			var tmp = [];
			UI.each(o,function(o){
				if ((n && UI.hasClass(o.parentNode,n)) || !n) tmp.push(o.parentNode);
			});
			return tmp;
		}
		return o.parentNode;
	},
	parents : function(o,n) {
		if (n) {
			var tmp = [],arr = UI.parents(o);
			UI.each(arr,function(o){
				if (UI.hasClass(o,n)) {
					tmp.push(o);
				}
			});
			return tmp;
		}
		var P = o.parentNode;
		return P.nodeName == 'HTML' ? [P] : [P].concat(UI.parents(P));
	},
	children : function(o,n) {
		var tmp = [];
		UI.each(o.childNodes,function(o){
			if (UI.isElement(o) && (!n || UI.hasClass(o,n))) tmp.push(o);
		});
		return tmp;
	},
	A : function(o,n,v) {
		if (v==undefined) {
			return o.getAttribute(n);
		}
		else o.setAttribute(n,v);
	},
	C : function(o,n,v) { //CSS
		if (v==undefined) { //Get Style
			if (o.currentStyle) {
				if (n=='opacity') {
					return o.style.filter.indexOf('opacity=') >= 0 ? (parseFloat( o.style.filter.match(/opacity=([^)]*)/)[1] )/100):'1';
				}
				return o.currentStyle[n];
			}
			else if (window.getComputedStyle) {
				n = n.replace (/([A-Z])/g, '-$1');
				n = n.toLowerCase ();
				return window.getComputedStyle (o, null).getPropertyValue(n);
			}
		}
		else {
			if (n=='opacity' && UI.Browser.ie) {
				o.style.filter = (o.filter || '').replace( /alpha\([^)]*\)/, '') + 'alpha(opacity=' + v * 100 + ')';
			}
			else o.style[n] = v;
		}
	},
	DC : function(n) { //Dom Create Element
		return document.createElement(n);
	},
	E : function(e) {
		if (e && e.clone) return e;
		e = window.event || e;
		return {
			clone : true,
			stop : function() {
				if (e && e.stopPropagation) e.stopPropagation();
				else e.cancelBubble = true;
			},
			prevent : function(){
				if (e && e.preventDefault) e.preventDefault();
				else e.returnValue = false;
			},
			target : e.target || e.srcElement,
			x : e.clientX || e.pageX,
			y : e.clientY || e.pageY,
			button : e.button,
			key : e.keyCode,
			shift : e.shiftKey,
			alt : e.altKey,
			ctrl : e.ctrlKey,
			type : e.type
		};
	},
	EA : function (o,n,f,capture) {
		if (UI.isString(o)) {
			var tmp = f;
			f = function(e) {
				eval(tmp);
			}
		}
		if(o.addEventListener) {
			o.addEventListener(n,f,capture);
			return true;
		}
		else if(o.attachEvent) {
			var r = o.attachEvent('on'+n,f);
			//UI.EventCache.add(o,evType,fn);
			return r;
		}
		else return false;
	},
	ER : function (o,n,f) {
		if(o.removeEventListener) {
			o.removeEventListener(n,f,false);
			return true;
		}
		else if(o.detachEvent) {
			var r=o.detachEvent('on'+n,f);
			return r;
		}
		else return false;
	},
	ET : function(e) { //Event Target
		return e.target||e.srcElement;
	},
	G : function(n) {
		return document.getElementById(n);
	},
	GT : function(o,n) {
		return o.getElementsByTagName(n);
	},
	GC : function (o,n) { //getElementByClassName -> UI.GC('a.hide.red')
		var arr,t,l,el = [];
		if (arguments.length == 1) {
			arr = o.split('.');
			o = document;
		}
		else arr = n.split('.');
		t = arr[0] == '' ? '*' : arr[0];
		arr.shift();
		l = this.GT(o,t);
		for (var i=0 in arr) {
			arr[i] = '&' + arr[i] + '&';
		}
		for(var i = 0,n = l.length;i < n;i++) {
			if(UI.isString(l[i].className))
			{
			  var c = '&' + l[i].className.replace(/ /g,'& &') + '&';
			  if(c.hasString(arr)) el.push(l[i]);
			}
		}
		/* //Another Method (Spend More Time)
		for(var i = 0,n = l.length;i < n;i++) {
			var m = l[i].className.match(new RegExp('\\b' + arr.join('\\b|\\b') + '\\b','g'));
			if(m && m.length == arr.length) el.push(l[i]);
		}
		*/
		return el.length > 0 ? el : false;
	},
	isDate : function(o) {
		if (!o) return o;
		if (o.getTime && o.getFullYear && o.getTimezoneOffset && o != 'NaN' && o != 'Invalid Date') return true;
	},
	cloneDate : function(v) {
		if (!v) return v;
		d = new Date();
		d.setTime(v.getTime());
		return d;
	},
	formatDate : function(v,f) {
		var F = f.replace(/\W/g,',').split(','),format = ['yyyy','MM','dd','hh','mm','ss','ww'];
		var date = {
			y : v.getFullYear(),
			M : v.getMonth() + 1,
			d : v.getDate(),
			h : v.getHours(),
			m : v.getMinutes(),
			s : v.getSeconds(),
			w : v.getDay()
		};
		for (var i = 0,num = F.length;i < num;i++) {
			var o = F[i];
			for (var j = 0;j < 7;j++) {
				var S = format[j].slice(-1);
				if (o.hasString(S)) {
					if (S == 'w' && date[S] == 0) date[S] = 7; //Sunday
					if (o.hasString(format[j])) {
						f = f.replace(RegExp(format[j],'g'),this.addZero(date[S]));
					}
					else f = f.replace(RegExp(format[j].slice(format[j].length/2),'g'),date[S]);
				}
			}
		}
		return f;
	},
	parseDate : function(v,f) {
		if (!f) f = 'yyyy-MM-dd';
		f = f.replace(/\W/g,',').split(',');
		v = v.replace(/\D/g,',').split(',');
		var y = 2000,M = 0,d = 1,h = 0,m = 0,s = 0,D = true;
		UI.each(f,function(o,i){
			if (v[i] == '' || isNaN(v[i])) D = false;
			if (o.hasString('y')) y = Number(v[i]);
			if (o.hasString('M')) M = Number(v[i]) - 1;
			if (o.hasString('d')) d = Number(v[i]);
			if (o.hasString('h')) h = Number(v[i]);
			if (o.hasString('m')) m = Number(v[i]);
			if (o.hasString('s')) s = Number(v[i]);
			if (o.hasString('w')) s = Number(v[i]);
		});
		if (!D) return false;
		return new Date(y,M,d,h,m,s);
	},
	isArray : function(o) {
		return o !== null && UI.isObject(o) && 'splice' in o && 'join' in o;
	},
	isElement : function(o) {
		return o && o.nodeType == 1;
	},
	isFunction : function(o) {
		return typeof o == 'function';
	},
	isNumber : function(o) {
		return typeof o == 'number';
	},
	isObject : function(o) {
		return typeof o == 'object';
	},
	isString : function(o) {
		return typeof o == 'string';
	},
	isUndefined : function(o) {
		return typeof o == 'undefined';
	},
	addZero : function(o,n) {
		var tmp = [],l = String(o).length;
		if (!n) n = 2;
		if (l < n) {
			for (var i = 0;i < n - l;i++) {
				tmp.push(0);
			}
		}
		tmp.push(o);
		return tmp.join('');
	},
	trim : function(o) {
		return o.replace(/^\s+|\s+$/g,'');
	},
	random : function(a,b) {
		if (a == undefined) a = 0;
		if (b == undefined) b = 9;
		return Math.floor(Math.random() * (b - a + 1) + a);
	},
	has : function(o,v) {
		for (var i = 0,n = o.length;i < n;i++) {
			if (o[i] == v) return true;
		}
		return false;
	},
	each : function(o,f) {
		if(UI.isUndefined(o[0])){
			for (var key in o){
				if(!UI.isFunction(o[key])) f(key,o[key]);
			}
		}
		else{
			for(var i = 0,n = o.length;i < n;i++){
				if(!UI.isFunction(o[i])) f(o[i],i);
			}
		}
	},
	map : function(o,f) {
		if (UI.isString(f)) f = eval('(function(a,i) { return ' + f + '})');
		var tmp = [];
		UI.each(o,function(o,i){
			var v = f(o,i);
			if (UI.isArray(v)) {
				tmp = tmp.concat(v);
			}
			else tmp.push(v);
		});
		return tmp;
	},
	grep : function(o,f) {
		if (UI.isString(f)) f = eval('(function(a,i) { return ' + f + '})');
		var tmp = [];
		UI.each(o,function(o,i){
			if (f(o,i)) tmp.push(o);
		});
		return tmp;
	},
	merge : function(A,B) {
		var tmp = [];
		if (B) { //Merge A + B
			UI.each(B,function(o,i){
				if (!UI.has(A,o)) tmp.push(o);
			});
			return A.concat(tmp);
		}
		else { //Merge Same Value For A
			UI.each(A,function(o,i){
				if (!UI.has(tmp,o)) tmp.push(o);
			});
			return tmp;
		}
	},
	apart : function(A,B) {
		var tmp = [];
		UI.each(A,function(o,i){
			if (!UI.has(B,o)) tmp.push(o);
		});
		return tmp;
	},
	sort : {
		number : function(a,b) {
			return a - b;
		},
		numberDesc : function(a,b) {
			return b - a;
		},
		string : function(a,b) {
			return a.localeCompare(b);
		},
		stringDesc : function(a,b) {
			return b.localeCompare(a);
		}
	},
	ready : function(f) {
		if (UI.ready.done) return f();
		if (UI.ready.timer) {
			UI.ready.ready.push(f);
		}
		else {
			//UI.EA(window,'load',UI.isReady);
			UI.ready.ready = [f];
			UI.ready.timer = setInterval(UI.isReady,13);
		}
	},
	isReady : function() {
		if (UI.ready.done) return false;
		if (document && document.getElementsByTagName && document.getElementById && document.body) {
			clearInterval(UI.ready.timer);
			UI.ready.timer = null;
			for (var i = 0;i < UI.ready.ready.length;i++)
				UI.ready.ready[i]();
			UI.ready.ready = null;
			UI.ready.done = true;
		}
	},
	Browser : (function(){
		var b = {},i = navigator.userAgent;
		b.ie6 = i.hasString('MSIE 6') && !i.hasString('MSIE 7') && !i.hasString('MSIE 8');
		b.ie8 = !i.hasString('MSIE 6') && !i.hasString('MSIE 7') && i.hasString('MSIE 8');
		b.ie7 = !i.hasString('MSIE 6') && i.hasString('MSIE 7') && !i.hasString('MSIE 8');
		b.ie = i.hasString('MSIE');
		b.tt = i.hasString('TencentTraveler');
		b.opera = i.hasString('Opera');
		b.safari = i.hasString('WebKit');
		return b;
	})()
};
UI.Flash = function(o,src,width,height) {
	o.innerHTML = '<object classid="clsid:D27CDB6E-AE6D-11cf-96B8-444553540000" width="'+width+'" height="'+height+'" codebase="http://download.macromedia.com/pub/shockwave/cabs/flash/swflash.cab#version=9,0,28,0"><param name="allowScriptAccess" value="sameDomain" /><param name="movie" value="'+src+'" /><param name="quality" value="high" /><param name="wmode" value="transparent" /><embed src="'+src+'" width="'+width+'" height="'+height+'" quality="high" wmode="transparent" pluginspage="http://www.adobe.com/shockwave/download/download.cgi?P1_Prod_Version=ShockwaveFlash" allowScriptAccess="sameDomain" type="application/x-shockwave-flash"/></object>';
}
UI.DropMenu = function(o) { //UI.DropMenu({id:'menu',menu:'menu_list',multi:true,max:15,type:['click','mouseover']});
	o.open = false; //Menu Open Status To Reduce Memory
	if (UI.isString(o.id)) o.id = UI.G(o.id);
	if (o.max == undefined) o.max = 10; //Max Height
	if (o.type == undefined) o.type = ['click','click']; //o.type = [open,close]
	else if (o.type.length == 1) o.type = [o.type,o.type];
	if (o.menu != undefined) {
		if (UI.isString(o.menu)) o.menu = UI.G(o.menu);
		if (!o.id || !o.menu) return false;
		if (o.multi) { //Multi Select
			o.parent = o.id.parentNode;
			var li = UI.GT(o.menu,'li');
			if (li.length > o.max) {
				var height = UI.C(li[0],'height');
				height = height == 'auto' ? 20 : height.slice(0,-2);
				o.menu.style.height = o.max * height + 'px';
				o.menu.style.overflow = 'auto';
			}
		}
		UI.EA(document,o.type[1],function(e){ //Document
		
			if (o.open) {
				if (UI.E(e).target != o.id) {
					if(o.type[1] == 'mouseover')
					{
						if(UI.E(e).target != o.id.parentNode){
							setTimeout(function(){
								UI.hide(o.menu);
								if (o.multi) UI.removeClass(o.parent,'on');
									o.open = false;
									
								UI.parent(o.id).style.zIndex=1000;
							},300);
						}
					}
					else
					{
						UI.hide(o.menu);
						if (o.multi) UI.removeClass(o.parent,'on');
					    o.open = false;
						
						UI.parent(o.id).style.zIndex=1000;
					}
				}
			}
		});
		UI.EA(o.id,o.type[0],function(e){ //Menu
			//z-index
			if(o.open){
				UI.parent(o.id).style.zIndex=1000;
			}
			else{
				UI.parent(o.id).style.zIndex=1001;
			}
			
			if (o.type == 'mouseover') {
				UI.E(e).stop();
				UI.show(o.menu);
			}
			else UI.toggle(o.menu);
			if (o.multi) UI.toggleClass(o.parent,'on');
			o.open = o.menu.style.display == 'block'||o.menu.style.display == '' ? true : false;
			
			
		});
		if(o.id.children.length>0)
		{
			UI.EA(o.id.children[0],o.type[0],function(e){ //span
				if(o.open){
					UI.parent(o.id).style.zIndex=1000;
				}
				else{
					UI.parent(o.id).style.zIndex=1001;
				}
				
				if (o.type == 'mouseover') {
					UI.E(e).stop();
					UI.show(o.menu);
				}
				else UI.toggle(o.menu);
				if (o.multi) UI.toggleClass(o.parent,'on');
				o.open = o.menu.style.display == 'block'||o.menu.style.display == '' ? true : false;
			
				  if (e.stopPropagation) e.stopPropagation();
 				  else e.cancelBubble = true;
			});
		}
		if (o.hover) {
			UI.EA(o.id,'mouseover',function(e){
				UI.addClass(this,o.hover);
			});
			UI.EA(o.id,'mouseout',function(e){
				UI.removeClass(this,o.hover);
			});
			
		}
		UI.EA(o.menu,o.type[1],function(e){ //Menu list
			UI.E(e).stop();
		});
	}
	else {
		
	}
}
UI.ShowBar = function(o) {
	//Element
	this._body = UI.G(o.id);
	if (!this._body) return false;
	this._cont = UI.GC(this._body,'.cont')[0];
	this._li = UI.GT(this._cont,'li');
	this._first = this._li[0];
	this._next = UI.GC(this._body,'.next')[0];
	this._prev = UI.GC(this._body,'.prev')[0];
	
	//Option
	o.speed = o.speed||1500;
	this.cur = 1;
	this.num = this._li.length;
	this.animate = o.animate != undefined ? o.animate : true;
	this.autoplay = o.autoplay != undefined ? o.autoplay : true;
	this.pause = o.pause; //Stop Play When Mouseover Cont
	this.connect = o.connect; //No Disconnected
	this.step = Number(UI.C(this._first,o.action == 'marginTop' ? 'height' : 'width').slice(0,-2));
	this.delay = setInterval('if (' + o.name + '.autoplay) ' + o.name + '.next()',o.speed);
	this.delay2 = null; //Animate
	this.page = o.page;
	this.tmp_cur = 0;
	
	//Connect
	if (this.connect) this._li[0].parentNode.appendChild(this._li[0].cloneNode(true));
	//Page
	if (this.page) {
		if (UI.GC(this._body,'.page').length>0) {
			this._page = UI.GC(this._body,'.page')[0];
			this._li2 = UI.GT(this._page,'li');
			for (var i=0;i<this.num;i++) {
				UI.EA(this._li2[i],this.page,o.name + '.play(' + (i + 1) + ')');
			}
		}
		else {
			this._page = UI.DC('ul'),html=[];
			this._page.className = 'page';
			for (var i=0;i<this.num;i++) {
				html[i] = '<li '+ (!i ? 'class="on" ': '') +'on' + this.page + '="' + o.name + '.play(' + (i + 1) + ')">' + (i + 1) + '</li>';
			}
			this._page.innerHTML = html.join('');
			this._body.appendChild(this._page);
			this._li2 = UI.GT(this._page,'li');
		}
	}
	//Opacity
	if (o.action == 'opacity') {
		for (var i=0;i<this.num;i++) {
			UI.C(this._li[i],'opacity',0);
		}
		UI.C(this._li[0],'opacity',1);
	}
	
	//Event
	this._next.onclick = function(){ eval(o.name + '.next()'); }
	this._prev.onclick = function(){ eval(o.name + '.prev()'); }
	this._first.parentNode.onmouseover = function(){ eval('if(' + o.name + '.pause) clearInterval(' + o.name + '.delay)'); }
	this._first.parentNode.onmouseout = function(){ eval('if(' + o.name + '.pause) ' + o.name + '.delay = setInterval(\'' + o.name + '.next()\',' + o.speed + ')'); }
	this._next.onmouseover = this._prev.onmouseover = this._first.parentNode.onmouseover;
	this._next.onmouseout = this._prev.onmouseout = this._first.parentNode.onmouseout;

	//Function
	this.show = function(){
		if (this.page) {
			if (this.tmp_cur != null) {
				this._li2[this.tmp_cur].className = '';
			}
			var cur_page = this.cur>this.num ? 0 : this.cur-1;
			this._li2[cur_page].className = 'on';
			this.tmp_cur = cur_page;
		}
		if (this.animate) {
			clearInterval(this.delay2);
			if (o.action == 'opacity') {
				this.delay2 = UI.animate(this._li[this.cur-1],o.action,1,'clearInterval(' + o.name + '.delay2);');
				//UI.animate(this._li[this.tmp_cur],o.action,0);
				this.tmp_cur = this.cur>this.num ? 0 : this.cur-1;
			}
			else this.delay2 = UI.animate(this._first,o.action,-this.step * (this.cur-1),'clearInterval(' + o.name + '.delay2);');
		}
		else {
			if (o.action == 'opacity') {
				//this._li[this.cur-1].style.display = 'none';
			}
			else this._first.style[o.action] = -this.step * (this.cur-1) + 'px';
		}
	}
	this.next = function(){
		this.cur++;
		if (this.connect) {
			if (this.cur > this.num+1) {
				this._first.style.marginTop = '';
				this.cur = 2;
			}
		}
		else if (this.cur > this.num) this.cur = 1;
		this.show();
	}
	this.prev = function(){
		this.cur--;
		if (this.cur < 1) this.cur = this.num;
		this.show();
	}
	this.play = function(n){
		this.cur = n;
		this.show();
	}
}
UI.Tip = { //Title Tip
	wrap : UI.DC('div'),
	build : function(o) {
		this.wrap.className = 'title_tip';
		this.wrap.innerHTML = '<iframe src="javascript:false;" style="display:none;position:absolute;z-index:-1;"></iframe><div class="cont"></div><b class="cor_1"></b><b class="cor_2"></b><b class="cor_3"></b><b class="cor_4"></b>';
		this.cover = UI.GT(this.wrap,'iframe')[0];
		this.cont = UI.GT(this.wrap,'div')[0];
		this.wrap.appendChild(this.cont);
		document.body.appendChild(this.wrap);
		var et=UI.Browser.ie? "mousemove":"mouseover"
		UI.EA(o,et,function(e) {
			e = window.event || e;
			var css = UI.Tip.wrap.style,html=document.documentElement,body=document.body,W,H,T,L,cont=UI.Tip.cont;
			W = UI.windowWidth();
			H = UI.windowHeight();
			T = UI.scrollY();
			L = UI.scrollX();
			cont.innerHTML = UI.A(o,"tip");
			UI.Tip.wrap.className="title_tip i_"+UI.A(o,"tipico");
			UI.Tip.show();
			e.clientY < H/2 ? css.top = e.clientY + T + 'px': css.top = e.clientY + T-UI.Tip.wrap.offsetHeight-8+ 'px';
			e.clientX < W/2 ? css.left = e.clientX + L + 12 + 'px':css.right = W - e.clientX - L + 12 + 'px';
			if (UI.Browser.ie&&!cont.style.maxWidth) {
				if(cont.offsetWidth>250)
				{cont.style.width = 250+'px'};
			};
		});
		UI.EA(o,'mouseout',function(e) {
			var e = window.event || e;
			UI.Tip.hide();
			UI.Tip.cont.innerHTML = '';
			UI.Tip.wrap.className="title_tip";
		});
	},
	show : function(e) {
		this.wrap.style.display = 'block';
	},
	hide : function() {
		this.wrap.style.display = 'none';
		this.cont.style.width="auto";
	}
}
UI.Select = function(o) {
	this._body = UI.G(o.id);
	this._input = UI.GT(this._body,'input')[0];
	this._select = UI.GT(this._body,'select')[0];
	this._ul = UI.DC('ul');
	
	this._input.value = this._select.options[this._select.selectedIndex].innerHTML;
	this.cur = this._select.selectedIndex;

	var li = [];
	for (var i=0;i<this._select.options.length;i++) {
		var text = this._select.options[i].innerHTML;
		li[i] = '<li' + ( text==this._input.value ? ' class="on"' : '' ) + ' onmouseover="UI.addClass(this,\'hover\')" onmouseout="UI.removeClass(this,\'hover\')" onclick="' + o.name + '.select(this.innerHTML,' + i + ');UI.addClass(this,\'on\')" title="' + text + '">' + text + '</li>'
	}
	this._ul.innerHTML = li.join('');
	this._body.appendChild(this._ul);
	this._li = UI.GT(this._ul,'li');

	if (UI.Browser.ie6) {
		this._cover = UI.DC('div');
		this._cover.style.cssText = 'position:absolute;';
		this._cover.innerHTML = '<iframe src="javascript:false;" style="position:absolute;z-index:-1;"></iframe>';
		this._body.appendChild(this._cover);
		var iframe = UI.GT(this._cover,'iframe')[0];
	}

	UI.EA(this._body,'click','UI.toggleClass(' + o.name + '._body,"on");' + o.name + '.iframe();');
	UI.EA(document,'click','e=window.event||e;if(UI.ET(e)!=' + o.name + '._input) UI.removeClass(' + o.name + '._body,"on");');

	this.select = function(n,i) {
		this._input.value = n;
		UI.A(this._select.options[this.cur],'selected','');
		UI.removeClass(this._li[this.cur],'on');
		UI.A(this._select.options[i],'selected','selected');
		this._select.value = this._select.options[i].value;
		this.cur = i;
	}
	this.iframe = function() {
		if (UI.Browser.ie6) {
			iframe.style.width = this._ul.offsetWidth+'px';
			iframe.style.height = this._ul.offsetHeight+'px';
			this._cover.style.top = UI.C(this._ul,'top');
			this._cover.style.left = UI.C(this._ul,'left');
		}
	}
}
UI.SelectMulti = function(o) {
	this.name = o.name;
	this.body = o;
	this.cont = UI.GC(o,'.cont')[0];
	this.input=o.firstChild;
	//消除文本节点的Firefox bug
	while(this.input.nodeType==3){
	this.input = this.input.nextSibling
	}
	this.list=UI.GT(this.cont,'ul')[0];
	this.checkbox = UI.GT(this.list,'input');
	this.tools = UI.GC(o,'div.tools')[0];
	this.value = this.input.value;
	this.readyonly = UI.A(this.input,'readonly');
	this.fillin= UI.A(this.input,'fillin');
	this.display = false;
	this.click = false; //If Click The Menu
	this.key_up = false;

	var keyuped = this.key_up;
	var cont = this.cont,input = this.input,name = this.name,checkbox = this.checkbox,list=this.list;
	var all_select = UI.GC(this.tools,'input.all_select')[0],s_li=UI.GT(cont,'li'),s_text=UI.GC(this.tools,'input.s_text')[0],s_but=UI.GC(this.tools,'input.s_but')[0];
	new UI.resize(this.cont,{min:{x:100,y:30}});
	UI.EA(UI.GC(this.body,'b.ico')[0],'click',function(e){
		UI.E(e).stop();
	})
	if (UI.Browser.ie6) {
		var iframe = UI.html('<iframe src="javascript:false;" style="display:none;"></iframe>')[0];
		UI.before(iframe,this.cont);
		setInterval(function(){
			iframe.style.cssText = 'position:absolute;filter:alpha(opacity=0);z-index:-1;top:' + cont.offsetTop + ';left:' + cont.offsetLeft + ';width:' + cont.offsetWidth + 'px;height:' + cont.offsetHeight + 'px;';
		},200);
	}
	if (this.checkbox.length > 7) {
		this.cont.style.height = '161px';
	}
	else{
		s_text && s_but && (s_text.style.display=s_but.style.display="none");
	}
	if (!this.tools) {
		this.cont.style.padding = '0';
	}
	else {
		var button=UI.GT(this.tools,'input');
		UI.each(button,function(o){
			UI.EA(o,'click',function(e){
				var T = UI.E(e).target;
				if (UI.hasClass(T,'SelectAll')) {
						if(window[name].readyonly){
							UI.each(checkbox,function(o){
								o.checked = true;
							});				
						}
						else
						{
							UI.each(s_li,function(o){
							if (o.style.display!="none" && o.style.visibility !="hidden")
							{UI.GT(o,'input')[0].checked = true;}
						});
					}
				}
				if (UI.hasClass(T,'SelectReverse')) {
						if(window[name].readyonly){
							  UI.each(checkbox,function(o){
								  o.checked = o.checked ? false : true;
							  });
						}
						else{
									UI.each(s_li,function(o){
											if (o.style.display!="none" && o.style.visibility !="hidden")
											{UI.GT(o,'input')[0].checked = UI.GT(o,'input')[0].checked? false:true;	}
									});
							}
				}
			});
		});
		all_select && UI.EA(all_select,'click',function(e){
			var T = UI.E(e).target;
			if(T.checked){
				UI.each(checkbox,function(o){
						o.checked = true;
				});
			}
			else{
				UI.each(checkbox,function(o){
						o.checked = false;
				});
			}
		});
		s_but && UI.EA(s_but,'click',function(e){
			var str=UI.trim(s_text.value);
			if(!str) return;
			var re=new RegExp('('+str+')', 'gi'),r_text='<span style="color:#FF6600">'+str+'</span>';
			UI.each(s_li,function(o){
				var lab=UI.GT(o,"label")[0];
				if(lab.title){lab.innerHTML=lab.title}
				else{lab.title=lab.innerHTML};
				lab.innerHTML=lab.innerHTML.replace(re,r_text);
			});
			return false;
		});
	}
	if(checkbox.length==0&&!this.fillin){input.disabled="disabled";input.style.cssText="border:1px solid #ccc"}
	UI.EA(document,'click',function(e){
		var E = UI.E(e);
		if (E.target != input) {
			window[name].hide();
		}
	});
	UI.EA(this.input,'click',function(){
		if (window[name].display) window[name].hide();
		else window[name].show();
	});
	UI.EA(this.input,'keyup',function(e){
		if (!window[name].readyonly&&!window[name].fillin){
			if (window[name].display) 
				window[name].hide_x();

			else window[name].show();
			
			var inValue = UI.trim(input.value);
			var reg = new RegExp(inValue,"i");  //拼音正则表达式
			var cbox_length = checkbox.length;
			if(input){
				for(var i=0;i<cbox_length;i++){
					var li_value = s_li[i].innerText || s_li[i].textContent;
					if (!reg.test(li_value)){
						s_li[i].style.display = "none";
					}else{
						s_li[i].style.display = "block";
						}
					}
				}
			keyuped = true;
			window[name].show();	
		}
		//输入自动选中
		UI.each(checkbox,function(o){
			if (o.parentNode == null)
				return false;
			var text = o.parentNode.innerText || o.parentNode.textContent;
			var strs = input.value.split(',');
			for (var i=0; i<strs.length; i++) {
				if (UI.trim(text) == UI.trim(strs[i])){
					o.checked = true;
					break;
				}
				else
					o.checked = false;
			}
		});
	});
	UI.EA(this.input,'focus',function(){
		if(!window[name].readyonly){
			if(!window[name].fillin){input.value = "";}
			var cbox_length = checkbox.length;
			for(var i=0;i<cbox_length;i++){
				s_li[i].style.display = "block";
			}	
		}
	});	
	UI.EA(this.cont,'click',function(e){
		UI.E(e).stop();
		//当没有任何数据时,返回
		if(checkbox.length == 0){
			window[name].click = true;
			return;
		}
		window[name].input_show();
		window[name].click = true;
	});
	//Hide
	var delay;
	UI.EA(this.cont,'mouseout',function(e){
		delay = setTimeout(function(){
			if (window[name].click) window[name].hide();
		},500);
	});
	UI.EA(this.cont,'mouseover',function(e){
		clearTimeout(delay);
	});

	this.fillValue = function(){
		var arr_1 = this.input.value ? this.input.value.split(',') : [],arr_2 = [],arr_3 = [];
		for (var i = 0,n = checkbox.length;i < n;i++) {
			var text = checkbox[i].parentNode.innerText || checkbox[i].parentNode.textContent;
			text = UI.trim(text);
			if (checkbox[i].checked) arr_2.push(text);
			else arr_3.push(text);
		}
		this.input.value = UI.apart(UI.merge(UI.merge(arr_1),arr_2),arr_3).join(',');
	}
	this.input_show = function(){
		var num = 0,cur = 0;
		UI.each(checkbox,function(o,i){
			if (o.checked) {
				cur = i
				num++;
			}
			mark=false;
		});
		if(checkbox.length>0)
		{
			var P = checkbox[cur].parentNode;
			if (UI.A(this.input,'show')=="true"||this.fillin) {
				this.fillValue();
			}
			else {
				
				if (num == 0) {
					input.value = '';
				}
				else if (num == 1) {
					input.value = P.innerText || P.textContent;
				}
				else {
					input.value = UI.A(input,'rel') + ' x ' + num;
				}
			}
		}
	}
	this.input_show();
	var mark=false;
	this.hide_x = function(){
		UI.removeClass(this.body, 'on');
		this.cont.style.display = 'none';
		this.cont.style.visibility = 'hidden';
		UI.removeClass(this.body, 'top');
		this.display = false;
		this.click = false;
		keyuped = false;
	}
	this.hide = function(){
		UI.removeClass(this.body,'on');
		this.cont.style.display = 'none';
		this.cont.style.visibility= 'hidden';
		UI.removeClass(this.body,'top');
		this.display = false;
		this.click = false;
		keyuped = false;
		
		window[name].input_show();
		//将选中的选项置前
		this.sorted= UI.A(this.input,'sorted');
		if(this.sorted)
		{
		var e_checked;
		var t=(this);
		var te=t.checkbox;
		for(var j=0;j<te.length&&mark==false;j++)
		{
			if(te[j].checked)
			{
				e_checked=te[j].parentElement;
				UI.prepend(e_checked,t.list);
				}
			}
		mark=true;
		}

	}
	this.show = function(){
		UI.addClass(this.body,'on');
		this.cont.style.display = 'block';
		this.cont.style.visibility = 'visible';
		var h_cont = UI.height(this.cont),h_input = UI.height(this.input),h_window = UI.windowHeight(),h_page = UI.pageHeight(),y_input = UI.getY(this.input),y_scroll = UI.scrollY();
		var h_hack = (this.tools && !UI.Browser.ie && document.compatMode == 'BackCompat') ? UI.height(this.tools) : 0; //CSS Hack
		if (h_cont + h_input + y_input - y_scroll > h_window) {
			if (UI.height(this.cont) <= y_input - y_scroll) {
				UI.addClass(this.body,'top');
				var cont_height = (y_input - y_scroll - 20 - h_hack)>161?161:(y_input - y_scroll - 20 - h_hack);
				UI.C(this.cont,'height',cont_height + 'px');
			}
			else{
				UI.C(this.cont,'height',h_window - h_input - y_input - 75 + 'px');
			}
		}
		 if (UI.height(this.cont)<100&&UI.GT(this.cont,'li').length>=3) {
			UI.C(this.cont,'height',100 + 'px');
		}
		if (UI.height(this.cont)>161&&UI.GT(this.cont,'li').length>=7) {
			UI.C(this.cont,'height',161 + 'px');
		}
		this.display = true;
	}
}
UI.Menu = function(o) {
	this.name = o.name;
	this.id = o.id;
	this.sub_id = o.sub_id;
	this.location_id = o.location_id;
	this.main = UI.G(o.id);
	this.body = UI.G(o.sub_id);
	this.wrap = UI.GC(this.body,'.sub_menu_wrap')[0];
	this.bar = UI.GC(this.body,'a.bar')[0];
	this.target = o.target; //Target Iframe
	this.cache = (o.cache == undefined ? true : o.cache); //Cache Menu Status
	this.large = o.large; //Large Icon For Menu Title
	this.extend = []; //Extend Menu
	this.data = o.data;
	//Show Location Information
	this.location = {
		data : [],
		rel : null,
		build : function() {
			for (var n=0;n<this.data.length;n++) {
				var h = UI.G(this.id);
				if (!n) h.innerHTML = '';
				if (n!=this.data.length-1) h.innerHTML += (n ? '<b class="dot"></b>' : '') + '<a href="' + this.data[n].url + '" target="' + this.target + '" ' + (!n && this.cache ? 'class="unlink" onclick="this.blur();return false;' : 'onclick="') + this.name + (this.data[n].fake ? '.location.show(' + n +');' : '.show(\'' + this.rel.slice(0,n+1) + '\');') + '" title="' + this.data[n].name + '">' + this.data[n].name + '</a>';
				else h.innerHTML += (n ? '<b class="dot"></b>' : '') + this.data[n].name;
			}
		},
		rebuild : function(o) {
			var o = eval('[' + o + ']');
			this.rel = o;
			this.data = [];
			for (var i=0;i<o.length;i++) {
				if (!i) this.data.push({name:this.tmp[o[i]].name,url:this.tmp[o[i]].url});
				try{
					if (i==1) this.data.push({name:this.tmp[o[i-1]].data[o[i]].name,url:(this.tmp[o[i-1]].data[o[i]].url ? this.tmp[o[i-1]].data[o[i]].url : this.tmp[o[i-1]].data[o[i]].data[0][1])});
					if (i==2) this.data.push({name:this.tmp[o[i-2]].data[o[i-1]].data[o[i]][0],url:this.tmp[o[i-2]].data[o[i-1]].data[o[i]][1]});
				}catch(e){}
			}
			this.build();
		},
		edit : function(n,u) {
			this.data.pop();
			this.data.push({name:n,url:u,fake:true});
			this.build();
		},
		add : function(n,u) {
			if (n != this.data[this.data.length - 1].name) {
				this.data.push({name:n,url:u,fake:true});
				this.build();
			}
		},
		remove : function() {
			this.data.pop();
			this.build();
		},
		show : function(n) {
			this.data.splice(n +1,50);
			this.build();
		}
	}
	this.location.name = this.name;
	this.location.id = this.location_id;
	this.location.target = this.target;
	this.location.cache = this.cache;
	this.location.tmp = o.data;

	this.show = function(o,load) { //Show Menu
		var url;
		if (UI.isArray(o)) o = this.index(o); //Search By Menu Name
		else var o = o.split(',');
		if (o.length <= 2) {
			o.push(0);
			if (o.length == 2 && this.location.tmp[o[0]].data.length) o.push(0);
		}
		if (load) {
			url = this.data[o[0]].data[o[1]].url || this.data[o[0]].url;
			try {
				url = this.data[o[0]].data[o[1]].data[o[2]][1];
			}catch(e){};
		}

		//List & Main Menu
		this.menu_list[this.cur_list].className = 'wrap hide';
		this.menu_list[o[0]].className = 'wrap show';
		UI.removeClass(this.main_menu[this.cur_list],'on');
		UI.addClass(this.main_menu[o[0]],'on');
		if (this.cache) this.main_menu[o[0]].setAttribute('rel',o)
		this.cur_list = o[0];

		try{
			UI.removeClass(UI.GC(this.menu_list[o[0]],'.on')[0],'on');
		}catch(e){};
		for (var i=1;i<o.length;i++) {
			if (i==1 && !this.location.tmp[o[0]].data[o[1]].data.length) {
				UI.addClass(UI.GC(UI.GC(this.body,'.wrap.show')[0],'.title')[o[1]],'on');
				this.main_menu[o[0]].href = this.location.tmp[o[0]].data[o[1]].url;
			}
			if (i==2 && !this.location.tmp[o[0]].data[o[1]].extend) {
				var menu_title = this.menu_title[o[0]][o[1]],menu_content = menu_title.nextSibling;
				UI.removeClass(menu_title,'off');
				UI.removeClass(menu_content,'hide');
				if (this.location.tmp[o[0]].data[o[1]].data.length) {
					UI.addClass(menu_content.getElementsByTagName('a')[o[2]],'on');
					if (this.cache) this.main_menu[o[0]].href = this.location.tmp[o[0]].data[o[1]].data[o[2]][1];
				}
				else if (this.cache) this.main_menu[o[0]].href = this.location.tmp[o[0]].data[o[1]].url;
			}
		}
		this.location.rebuild(o);
		if (url) window[this.target].location.href = url;
	}
	this.go = function(o) {
		this.show(o,true);
	}
	this.index = function(o) { //Get Menu Index Number With Menu Name
		var tmp = [];
		for (var i=0;i<o.length;i++) {
			if (i == 0) {
				for (var j=0;j<this.data.length;j++) {
					if (o[i] == this.data[j].name) {
						tmp.push(j);
						break;
					}
				}
			}
			if (i == 1) {
				for (var j=0;j<this.data[tmp[0]].data.length;j++) {
					if (o[i] == this.data[tmp[0]].data[j].name) {
						tmp.push(j);
						break;
					}
				}
			}
			if (i == 2) {
				for (var j=0;j<this.data[tmp[0]].data[tmp[1]].data.length;j++) {
					if (o[i] == this.data[tmp[0]].data[tmp[1]].data[j][0]) {
						tmp.push(j);
						break;
					}
				}
			}
		}
		return tmp;
	}

	this.refresh = function(o) {
		if (UI.isArray(o)) { //Search By Menu Name
			o = this.index(o);
			if (o.length == 1) tmp.push(0); //Auto To Find Second Menu
		}
		else if (o.split(',').length == 1) { //Auto To Find Second Menu
			o += ',0';
		}

		for (var i=0;i<this.extend.length;i++) {
			if (this.extend[i].rel == o) {
				var o = eval('[' + o + ']');
				var _extend = this.menu_title[o[0]][o[1]].nextSibling,_call = this.extend[i].call;
				_extend.innerHTML = '<div class="extend"><span class="content">loading...</span></div>';
				UI.get(this.extend[i].url,{},function(data){
					setTimeout(function(){
						_extend.innerHTML = '<div class="extend">' + data + '</div>';//.replace( /(?:\r\n|\n|\r)/g, '' )
						eval(_call);
					},200);
				})
			}
		}
	}
	var name = this.name;
	this.tree = function(n,m) {
		var o = UI.isString(n) ? UI.G(n) : n;
		var a = UI.GT(o,'a');
		var b = UI.GC(o,'b.arrow');
		for (var i=0;i<a.length;i++) {
			UI.A(a[i],'target',window[name].target);
			a[i].onfocus = function(){
				this.blur();
			}
			a[i].onclick = function() {
				try{
					UI.each(UI.GC(window[name].menu_list[m],'.on'),function(on){UI.removeClass(on,'on');});
					//UI.removeClass(UI.GC(window[name].menu_list[m],'.on')[0],'on');
				}catch(e){};
				UI.addClass(this,'on');
				var href = UI.A(this,'href');
				if (UI.next(this) && (href.hasString('void(0)') || href == '#')) {
					UI.toggleClass(this,'unfold');
					UI.toggleClass(UI.next(this),'hide');
					if (UI.hasClass(this,'extend')) {
						var o = this,next = UI.next(o);
						next.innerHTML = '<div class="extend"><span class="content">loading...</span></div>';
						UI.get(this.getAttribute('rel'),'',function(data){
							setTimeout(function(){
								next.innerHTML = data;
								window[name].tree(next,m);
							},100);
							UI.removeClass(o,'extend');
						});
					}
				}
			}
		}
		UI.each(b,function(o,i){
			b[i].onclick = function(e) {
				var parent = this.parentNode.parentNode;
				var next = UI.next(parent);
				UI.toggleClass(parent,'unfold');
				UI.toggleClass(next,'hide');
				if (UI.hasClass(parent,'extend')) {
					next.innerHTML = '<div class="extend"><span class="content">loading...</span></div>';
					UI.get(parent.getAttribute('rel'),'',function(data){
						setTimeout(function(){
							next.innerHTML = data;
							window[name].tree(next,m);
						},100);
						UI.removeClass(parent,'extend');
					});
				}
				UI.E(e).stop();
				return false;
			}
		});
	}

	/* Sub Menu & Main Menu */
	var html = [],html_main = [],rel = [];
	for(var i=0;i < o.data.length;i++) {
		//Location
		if (!i) rel = 0;

		html.push('<div class="wrap' + (!i ? ' show' : ' hide') + '">');
		for(var j=0;j < o.data[i].data.length;j++) {
			var off = title_large = arrow_empty = title_on = hide = cont_hide = '',title_url = '#';
			if (o.data[i].data[j].close) {
				off = ' off';
				hide = ' hide';
			}
			if (!o.data[i].data[j].data.length && !o.data[i].data[j].extend) {
				cont_hide = ' style="display:none"';
				arrow_empty = ' empty';
				if (this.large) title_large = ' large';
				if (!j) title_on = ' on';
			}
			if (!o.data[i].data[j].extend) {
				title_url = o.data[i].data[j].url ? o.data[i].data[j].url : o.data[i].data[j].data[0][1];
			}
			html.push('<div class="title' + title_large  + off + title_on + ' " onmouseover="UI.addClass(this,\'hover\')" onmouseout="UI.removeClass(this,\'hover\')"><a href="javascript:void(0)" onfocus="this.blur()" class="arrow' + arrow_empty + '" onclick="UI.toggleClass(this.parentNode,\'off\');UI.toggleClass(this.parentNode.nextSibling,\'hide\')"></a><a href="' + title_url + '" target="' + this.target + '" onfocus="this.blur()" onclick="' + (o.data[i].data[j].extend ? this.name + '.refresh(this.getAttribute(\'rel\'));UI.removeClass(this.parentNode,\'off\');UI.removeClass(this.parentNode.nextSibling,\'hide\');return false;': '') + this.name + '.show(this.getAttribute(\'rel\'));UI.removeClass(this.parentNode,\'hover\');" rel="' + i + ',' + j + (o.data[i].data[j].data.length ? ',0' : '') +'" title="' + o.data[i].data[j].name + '"><span>' + (o.data[i].data[j].ico ? '<b class="ico ' + o.data[i].data[j].ico + '"></b>' : '') + '<em>' + o.data[i].data[j].name + '</em></span></a></div><div class="content' + hide + '"' + cont_hide + '><span>');
			if (o.data[i].data[j].extend) this.extend.push({rel:i + ',' + j,url:o.data[i].data[j].extend.url,call:o.data[i].data[j].extend.call});
			else {
				for (var m=0;m<o.data[i].data[j].data.length;m++) {
					html.push('<a href="' + o.data[i].data[j].data[m][1] + '" target="' + this.target + '" onfocus="this.blur()" onclick="' + this.name + '.show(this.getAttribute(\'rel\'));"' + ((!title_on && !j && !m) ? ' class="on"' : '') + ' rel="' + i + ',' + j + ',' + m + '" title="' + o.data[i].data[j].data[m][0] + '"><span><b class="icon dot"></b>' + o.data[i].data[j].data[m][0] + '</span></a>');
				}
			}
			html.push('</span></div>');

			//Location
			if (!i && !j) {
				rel = '0,0' + (o.data[0].data[0].data.length ? ',0' : '');
			}
		}
		html.push('</div>');

		html_main.push('<a href="' + o.data[i].url + '" target="' + this.target + '" class="' + (i == 0 ? 'first on' :'') + (i == o.data.length - 1 ? 'last' : '') + '" title="' + o.data[i].name + '" onfocus="this.blur()" onclick="' + this.name + '.show(this.getAttribute(\'rel\'));' + (o.data[i].call ? o.data[i].call : '') + '" rel="' + i + ',0' + (o.data[i].data[0].data.length ? ',0' : '') + '" title="' + o.data[i].name + '"><span>' + o.data[i].name + '</span></a>');
	}
	this.wrap.innerHTML = html.join('');
	this.main.innerHTML = html_main.join('');
	if (o.data.length == 1) { //Hide Main Menu
		UI.addClass(this.main,'hide');
	}
	else UI.addClass(document.body,'HasMainMenu');

	//Menu list
	this.main_menu = UI.GT(this.main,'a');
	this.menu_list = UI.GC(this.body,'.wrap');
	this.menu_title = [];
	for (var i=0;i<this.menu_list.length;i++) {
		this.menu_title.push(UI.GC(this.menu_list[i],'.title'));
	}
	this.cur_list = 0;
	if (this.extend.length) { //Load Extend Menu
		for (var i=0;i<this.extend.length;i++) {
			this.refresh(this.extend[i].rel);
		}
	}

	//Hide Bar
	this.bar.onclick = function() {
		UI.toggleClass(this.parentNode,'close');
		UI.removeClass(this.parentNode,'open');
	}
	this.bar.onfocus = function() {
		this.blur();
	}
	var _name = this.name,_delay;
	this.body.onmouseover = function() {
		clearTimeout(_delay);
		_delay = setTimeout(function() {
			if (UI.hasClass(window[_name].body,'close')) {
				UI.addClass(window[_name].body,'open');
			}
		},250);
	}
	this.body.onmouseout = function() {
		clearTimeout(_delay);
		_delay = setTimeout(function() {
			if (UI.hasClass(window[_name].body,'close')) {
				UI.removeClass(window[_name].body,'open');
			}
		},250);
	}
	if (UI.Browser.ie6) { //IE6 Hack
		this.bg_iframe = UI.html('<iframe src="javascript:false;" class="bg"></iframe>')[0];
		this.bg_div = UI.html('<div class="bg"></div>')[0];
		this.wrap.appendChild(this.bg_iframe);
		this.wrap.appendChild(this.bg_div);
	}

	//List Auto Height
	document.documentElement.style.overflow = 'hidden';
	var _menu_height = UI.GC('td.header')[0].scrollHeight + UI.GC('a.bar')[0].scrollHeight;
	var _footer = UI.GC('td.footer');
	if (_footer) _menu_height += _footer[0].scrollHeight;
	this.autoHeight = function() {
		this.wrap.style.height = (UI.Browser.ie ? document.documentElement.scrollHeight - _menu_height - 4 : window.innerHeight - _menu_height) + 'px';
	};
	this.autoHeight();
	(function(n){
		UI.EA(window,'resize',function(){
			window[n].autoHeight();
		});
	})(this.name);

	//Default Show
	this.show(rel);
	window[this.target].document.location.href = o.data[0].url;
}
UI.Dialog = function(o) {
	//Default Size
	size.call(this,o);
	//Dom
	this._body = UI.DC('div');
	this._body.className = 'dialog2';
	this._body.innerHTML = (UI.Browser.ie6 ? '<iframe src="javascript:false;" class="cover_select"></iframe>' : '') + '<div class="bg"></div><div style="margin:-' + o.height/2 + 'px 0 0 -' + o.width/2 + 'px;width:' + o.width + 'px;height:' + o.height + 'px;" class="wrap"><div class="title">' + o.title + '</div><a class="close ' + (o.close!=false ? '' : 'hide') + '" href="javascript:void ' + o.name + '.hide();" onfocus="this.blur();" title="Close" tabindex="-1"></a><a class="help tipBox ' + (o.help != undefined ? '' : 'hide') + '" href="javascript:void(0)" onfocus="this.blur();" title='+o.help+' tabindex="-1"></a><a class="maxwin ' + (o.maxoff==true ? '' : 'hide') + '" href="javascript:void(0)" onfocus="this.blur();" tabindex="-1"></a><div class="cont"><div class="loading"><span>loading...</span></div><iframe allowtransparency="true" src="' + (o.url != undefined ? o.url : '')+ '" style="height:' + o.height + 'px;display:none;" scrolling="auto" frameborder="no" onload="if (UI.A(this,\'src\') != \'\') { this.style.display=\'block\';this.previousSibling.style.display=\'none\';UI.EA(' + o.name + '._iframe.contentWindow.document,\'keyup\',top.' + o.name + '.key); };" class="iframe"></iframe><div class="data"></div></div><b class="cor_1"></b><b class="cor_2"></b><b class="cor_3"></b><b class="cor_4"></b><div class="resize"></div></div><div class="border"></div>';
	this._bg = UI.GC(this._body,'div.bg')[0];
	this._wrap = UI.GC(this._body,'div.wrap')[0];
	this._title = UI.GC(this._body,'div.title')[0];
	this._close = UI.GC(this._body,'a.close')[0];
	this._help = UI.GC(this._body,'a.help')[0];
	this._maxwin = UI.GC(this._body,'a.maxwin')[0];
	this._cont = UI.GC(this._body,'div.cont')[0];
	this._iframe = UI.GC(this._body,'iframe.iframe')[0];
	this._data = UI.GC(this._body,'div.data')[0];
	this._resize = UI.GC(this._body,'div.resize')[0];
	this._border = UI.GC(this._body,'div.border')[0];
	this._loading = UI.GC(this._body,'div.loading')[0];	
	//Status
	this.checkStaus = function(o) {
		this._bg.style.cssText += ';width:' + Number(top.UI.pageWidth()) + 'px;height:' + Math.max(Number(top.UI.windowHeight()),Number(top.UI.pageHeight()))+ 'px;';
		if (!this._titleHeight) {
			this._titleHeight = this._title.offsetHeight;
            /*
			if (UI.Browser.ie && document.compatMode == 'CSS1Compat') { //For Standards Mode
				var padding = parseInt(UI.C(this._title,'paddingTop')) + parseInt(UI.C(this._title,'paddingBottom'))
				this._titleHeight -= padding;
				this._title.style.height = this._titleHeight - padding + 'px';
			}
            */
		}
		try{
			var ch=o.height - this._titleHeight;
			this._cont.style.height = this._iframe.style.height =ch + 'px';
			if(UI.GC(this._data,'div.button') && UI.GC(this._data,'div.data_cont'))
			UI.GC(this._data,'div.data_cont')[0].style.height = ch - 40 + 'px';
			this._cont.style.height=this._data.style.height = ch + 'px';
			if(this._data.innerHTML=="")this._data.style.height="0px";
			
			if(UI.GC(this._iframe.contentWindow.document.body,'div.content') && UI.GC(this._iframe.contentWindow.document.body,'div.button'))
			UI.GC(this._iframe.contentWindow.document.body,'div.content')[0].style.height = ch - 35 + 'px';
		}catch(e){};
		if (o.move == false) {
			this.__move = false;
			this._title.style.cursor = 'default';
		}
		else if (this.__move == undefined || o.move) {
			this.__move = true;
			this._title.style.cursor = '';
		}
		if (o.resize == false) {
			this.__resize = false;
			this._resize.style.display = 'none';
		}
		else if (this.__resize == undefined || o.resize) {
			this.__resize = true;
			this._resize.style.display = '';
		}
		if (o.html) {
			UI.hide(this._loading);
		}
	};
	this.__name = o.name;
	this._cache = []; //Dialog Cache
	this._append = false;
	this.autoHeightMax = 420;
	this.__close = o.close == undefined ? true : o.close;
	this.__help = o.help;

	var Self = this;

	if (o.url) {
		UI.EA(window,'load',function(){
			document.body.appendChild(Self._body);
			Self._append = true;
			Self.__display = true;
			Self.checkStaus.call(Self,o);
			Self._cache.push(o);
		});
	};
	//Event
	var wrap = this._wrap,border = this._border,name = o.name;
	this.key = function(e) {
		switch(UI.E(e).key) {
			case 27:
				//if (window[name].__display) window[name].hide();
				break;
		}
	};
	this.resizeBg = function(){
		var body = document.body,
		html = document.documentElement;
		var height = Math.max( body.scrollHeight, body.offsetHeight, html.clientHeight, html.scrollHeight, html.offsetHeight );
		if (Self.__display) {
			Self._bg.style.cssText += ';width:' + Number(UI.pageWidth()-5) + 'px;height:' + Number(height-5)+ 'px;';
			Self._body.style.height = height + 'px';
		};
		if(Self.maxWin){
			wrap.style.cssText = 'margin:0;top:2px;left:2px;width:' + Number(UI.pageWidth()-5) + 'px;height:' + Number(UI.pageHeight()-5)+ 'px;';
			window[name].checkStaus({height:wrap.offsetHeight});
		};
	};
	UI.EA(document,'keyup',this.key);
	UI.EA(window,'resize',this.resizeBg);
	this._title.onmousedown = function(e) { //Move
		if (window[name].__move) {
			var event = window.event || e;
			var _x = event.clientX - parseInt(wrap.style.marginLeft);
			var _y = event.clientY - parseInt(wrap.style.marginTop);
			var w = UI.windowWidth(),h = UI.windowHeight(); //Kill Bug
			if(event.preventDefault){
				event.preventDefault();
			};
			UI.addClass(wrap,'move');
			document.onmousemove = function(e) {
				var event = window.event || e;
				var E = UI.E(e);
				if (!UI.Browser.ie && (E.x < 0 || E.y < 0 || E.x > w || E.y > h)) return false;
				wrap.style.marginTop = event.clientY - _y + 'px';
				wrap.style.marginLeft = event.clientX - _x + 'px';
				return false;
			};
			document.onmouseup = function() {
				this.onmousemove = null;
				document.onmouseup = null;
				UI.removeClass(wrap,'move');
			};
			return false;
		}
	};
	this._maxwin.onclick=function(e){
		if(!Self.maxWin){
			Self.maxWin=wrap.style.cssText;
			wrap.style.cssText = 'margin:0;top:2px;left:2px;width:' + Number(UI.pageWidth()-5) + 'px;height:' + Number(UI.pageHeight()-5)+ 'px;';
			window[name].checkStaus({height:wrap.offsetHeight});
			if(Self.__resize){
				Self._resize.style.display = 'none';
			};
			if(Self.__move){
				Self.__move=false;
			};
			UI.addClass(this,"midwin");
		}
		else{
			wrap.style.cssText=Self.maxWin;
			Self.maxWin="";
			if(Self.__resize){
				Self._resize.style.display = '';
			};
			UI.removeClass(this,"midwin");
			Self.__move=true;
		}
		window[name].checkStaus({height:wrap.offsetHeight});
	}
	this._title.ondblclick = function(e) { //Restore
		var o = window[name]._cache[window[name]._cache.length - 1];
		if(o.dblClick === false){return false;}
		window[name].reset(o);
	}
	this._resize.onmousedown = function(e) { //Resize
		if (window[name].__resize) {
			var width = parseInt(UI.C(wrap,'width')),height = parseInt(UI.C(wrap,'height')),top = parseInt(UI.getY(wrap)),left = parseInt(UI.getX(wrap));
			if (!UI.Browser.ie || document.compatMode == 'CSS1Compat') {
				width -= 2;
				height -= 2;
			}
			border.style.cssText = 'top:' + top + 'px;left:' + left + 'px;width:' + width + 'px;height:' + height + 'px;display:block;';
			window[name]._body.style.cursor = 'se-resize';
			var event = window.event || e;
			var _x = event.clientX;
			var _y = event.clientY;
			if(event.preventDefault){
				event.preventDefault();
			}
			UI.addClass(wrap,'move');
			document.onmousemove = function(e) {
				var event = window.event || e,_Y = event.clientY - _y,_X = event.clientX - _x;
				var min_X = (150 - width)/2,min_Y = (100 - height)/2;
				if (_Y < min_Y) _Y = min_Y;
				if (_X < min_X) _X = min_X;
				if((top-_Y)<5||(left-_X)<5)return;
				var css = 'height:' + (_Y*2 + height) + 'px;width:' + (_X*2 + width) + 'px;top:' + (top-_Y) + 'px;left:' + (left-_X) + 'px;display:block;';
				if (UI.Browser.ie6 && document.compatMode == 'BackCompat') { //Delay To Kill IE6 Bug
					setTimeout(function(){
						border.style.cssText = css;
					},10);
				}
				else border.style.cssText = css;
				return false;
			};
			document.onmouseup = function() {
				window[name]._wrap.style.cssText = 'margin:0;left:' + border.style.left + ';top:' + border.style.top + ';width:' + border.offsetWidth + 'px;height:' + border.offsetHeight + 'px;';
				window[name].checkStaus({height:border.offsetHeight});
				setTimeout(function(){ //Delay To Kill IE6 Bug
					border.style.display = 'none';
				},15);
				window[name]._body.style.cursor = '';
				this.onmousemove = null;
				document.onmouseup = null;
				UI.removeClass(wrap,'move');
			};
			return false;
		}
	};
	this._cont.onclick = function(e){ //Auto Height Mode
		if (Self.autoHeight) {
			clearTimeout(Self.delay);
			Self.delay = setTimeout(function(){
				if (!Self.__display) return false;
				Self.height();
			},100);
		}
	};
 	var newdailog;
	//Method
	this.hide = function() {
		var c=null;
		if(newdailog)
		{ 	newdailog.remove();
			if(document.getElementById('add_bg')) jQuery('#add_bg').remove();
			newdailog=null;
		}
		var cache = UI.Dialog.cache;
		if (!this.__close || (cache[cache.length - 1] != this.__name && cache.length > 0)) return false;
		var length = this._cache.length;
		if (length > 1) {
			this.reset(this._cache[length - 2]);
			if (this._cache[length - 1].call) c = this._cache[length - 1].call;
		}
		else if (length == 0) {
			UI.hide(this._body);
			this.__display = false;
			return false;
		}
		else {
			UI.hide(this._body);
			var html = this._cache[0].html;
			if (this._cache[0].call) c = this._cache[0].call;
			this.__display = false;
		}
		this.__title = this._cache[0].title; //Save Last Title
		this._cache.pop();

		//Dialogs Cache
		if (this._cache.length < 1 && cache[cache.length - 1] == this.__name) {
			cache.pop();
			if (cache.length > 0) {
				UI.show(window[cache[cache.length - 1]]._bg);
			}
		}

		this.title();
		eval(c);
	};
	
	
	//many dialog
	this.addDialog=function(op){
		if(newdailog) return false;
		if(!op.size) op.size='small';
		size(op);
		var parent=this._wrap;
		var top=parseInt(jQuery(this._wrap).css('marginTop'));//op.top||333;
		var left=parseInt(jQuery(this._wrap).css('marginLeft'))+parseInt(jQuery(this._wrap).css('width'));//op.left||1150;
		
		var dialogHtml='<div class="wrap"  style="';
		//若设置center为true，则在中间位置进行显示.默认情况在右侧
		!op.center? dialogHtml+=' margin:'+top+'px 0 0 '+left+'px;': dialogHtml+=' margin:'+(-op.height/2 + UI.scrollY())+'px 0 0 '+(-op.width/2 + UI.scrollX())+'px;';
		dialogHtml=dialogHtml+' width: '+op.width+'px; height: '+op.height+'px;  box-shadow: 0px 0px 10px #666666;"><div class="title"><span>'+ op.title +'</span></div><a tabindex="-1" title="Close" onfocus="this.blur();" href="javascript:void(0);" class="close"></a><a tabindex="-1" onfocus="this.blur();" href="javascript:void(0)" class="maxwin hide"></a><div class="cont" style="overflow: hidden; height: '+(op.height-30)+'px;"><div class="loading" style="display: none;"><span>loading...</span></div><iframe scrolling="auto" frameborder="no" class="iframe"  style="display: block; height: '+(op.height-30)+'px;" src="'+op.url+'" allowtransparency="true"></iframe><div class="data" style="height: 0px;"></div></div><b class="cor_1"></b><b class="cor_2"></b><b class="cor_3"></b><b class="cor_4"></b></div>'
		 newdailog=jQuery(dialogHtml);
		
		//this._body.innerHTML+=n;
		jQuery(jQuery('.dialog2')[0]).append(newdailog);
		
		//suit height of newdailog --2013-5-27

		var TimerFly=window.setInterval(function(){
		var iframe_dialog=jQuery(newdailog.find('.cont').find('.iframe')[0].contentWindow.document.body);
		if((iframe_dialog.children('.content').length>0)&&(iframe_dialog.children('.button').length>0))	
			{
				iframe_dialog.children('.content').height(op.height- newdailog.children('.title')[0].offsetHeight -35);
				window.clearInterval(TimerFly);
			}},1000);
			
			
		//if(op.editable) op.editable=false;
		if(!op.editable){
				jQuery(Self._cont).prepend("<div class='bg' id='add_bg' style='opacity:0; filter:alpha(opacity=0)'></div>");		
		}
		
		if(op.fadein)
		{
				var w=newdailog[0].style;
				var j=1;
				var _w=parseInt(op.width);
				var _h=parseInt(op.height);
				w.width='0px';
				t=setInterval(function(){
 				parseInt(w.width)<_w?w.width=(++j)*5+"px":clearInterval(t);
		 		},1);
		}
		  var mouse={x:0,y:0};
		  
      newdailog.find('.title').mousedown(function(e){
   
			var event = window.event || e;
			
			var _x = event.clientX - parseInt(jQuery(newdailog).css('marginLeft'));
			var _y = event.clientY - parseInt(jQuery(newdailog).css('marginTop'));
			var w = UI.windowWidth(),h = UI.windowHeight(); //Kill Bug
			if(event.preventDefault){
				event.preventDefault();
			};
			UI.addClass(newdailog,'move');
			document.onmousemove = function(e) {
				var event = window.event || e;
				var E = UI.E(e);
				if (!UI.Browser.ie && (E.x < 0 || E.y < 0 || E.x > w || E.y > h)) return false;
				newdailog[0].style.marginTop = event.clientY - _y + 'px';
				newdailog[0].style.marginLeft = event.clientX - _x + 'px';
				return false;
			};
			document.onmouseup = function() {
				this.onmousemove = null;
				document.onmouseup = null;
				UI.removeClass(newdailog,'move');
			};
			return false;
			
        });
	
		newdailog.find('.close').click(function(event){
			
			newdailog.remove();
			if(document.getElementById('add_bg')) jQuery('#add_bg').remove();
			newdailog=null;
			});
		
		}
		//end add
	this.addDialogClose=function(){
			newdailog.remove();
			if(document.getElementById('add_bg')) jQuery('#add_bg').remove();
			newdailog=null;
			
		}	
	
	this.show = function(o) {
	//消除对话框敲击enter键盘时造成的bug;
		try{
			var getEvent=function(){  
			if (window.event) return window.event;  
			var c = getEvent.caller;  
			while (c.caller) c = c.caller;  
			return c.arguments[0];  
			}
			var e=getEvent();
			var target=e.target||e.srcElement;
			target.blur();
	   }
	  catch(error){
		document.body.focus();
	  }
		if (!this._append) {
			document.body.appendChild(this._body);
			this._append = true;
		}
		if (!this.__display) {
			UI.show(this._body);
			this.__display = true;
		}   
		if (o) {
			//Auto Height Mode
			this.autoHeight = o.autoHeight || false;
			if (o.autoHeightMax) this.autoHeightMax = o.autoHeightMax;

			if (o.html == null) { //Cross Iframe Dom
				
			}
			if (o.url || o.html) {
				this._cache.push(o);

				//Dialogs Cache
				var cache = UI.Dialog.cache;
				if (cache[cache.length - 1] != this.__name) {
					cache.push(this.__name);
					for (var i = 0,n = cache.length - 1;i < n;i++) {
						UI.hide(window[cache[i]]._bg);
					}
				}

				if (o.url) this._cont.style.overflow = 'hidden';
				else {
					this._cont.style.overflow = 'hidden';
				}
			}
			else {
				if (o.title) this._cache[this._cache.length - 1].title = o.title;
			}
			this.reset(o);
		}
		else {
			this.reset({});
		}
	};
	this.reset = function(o) {
	if(o.top!=undefined)
		{
			var x=o.top;
		}
		else var x=0;
		if(o.left!=undefined)
		{
			var y=o.left;
		}
		else var y=0;
		if (o.title) this.title();
		if(!o.size&&!(o.width||o.height))o.size="medium";
		if (o.size) {
			size.call(this,o);
		}
		var autoHeight = !!(o.html && !UI.isString(o.html) && !o.height);

		//Check Postion
		this._wrap.style.top = '50%';
		this._wrap.style.left = '50%';
		this._wrap.style.margin = (x-parseInt(UI.C(this._wrap,'height')))/2 + UI.scrollY() + 'px 0 0 ' + (x-parseInt(UI.C(this._wrap,'width'))/2 + UI.scrollX()) + 'px';
		//this._bg.style.cssText = 'width:' + UI.pageWidth() + 'px;height:' + UI.pageHeight() + 'px;';
		this._body.style.height = UI.windowHeight();

		if (o.width) {
			o.width = o.width>=top.UI.windowWidth()?top.UI.windowWidth()-100:o.width;
			if (o.width%2) o.width += 1; //Kill IE Bug
			this._wrap.style.width = o.width + 'px';
			this._wrap.style.marginLeft =y -o.width/2 + UI.scrollX() + 'px';
		}
		if (o.height) {
			o.height = o.height>=top.UI.windowHeight()?top.UI.windowHeight()-100:o.height;
			if (o.height%2) o.height += 1; //Kill IE Bug
			this._wrap.style.height = o.height + 'px';
			this._wrap.style.marginTop = x-o.height/2 + UI.scrollY() + 'px';
		}
		if (!o.close) this._close.className = 'close' + (o.close != false ? '' : 'hide');
		this._help.className = 'help tipBox ' + (o.help !=undefined ? '' : 'hide');
		this._help.title = o.help !=undefined ? o.help : '';
		if (o.maxoff){
			this._maxwin.className = 'maxwin';
			this.maxWin="";
		}else{
			this._maxwin.className = 'maxwin hide';
		};
		if(this.__resize){
				this._resize.style.display = '';
		};
		if (o.url) {
			this._data.innerHTML="";
			UI.hide(this._iframe);
			UI.show(this._loading);
			this._iframe.setAttribute('src',o.url);
			UI.EA(this._iframe,'load',function(on){	
			if(UI.GC(UI.ET(on).contentWindow.document.body,'div.content') && UI.GC(UI.ET(on).contentWindow.document.body,'div.button'))
			UI.GC(UI.ET(on).contentWindow.document.body,'div.content')[0].style.height = UI.height(UI.ET(on)) - 35 + 'px';
            })
		}
		
			if(o.fadein)
			{
				var w=this._wrap.style;
				var j=1;
				var _w=parseInt(w.width);
				var _h=parseInt(w.height);
				w.width='0px';
				t=setInterval(function(){
 				parseInt(w.width)<_w?w.width=(++j)*15+"px":clearInterval(t);
		 		},1);
			}
			
		else if (o.html) {
			UI.hide(this._iframe);
			this._data.innerHTML="";//reset data
			UI.hide(this._loading);
			if(UI.isString(o.html)){
				this._data.innerHTML = o.html;
			}
			else{
				this._data.appendChild(o.html);
			}
			//this._data.innerHTML =UI.isString(o.html)? o.html : o.html.innerHTML;
		}
		this.checkStaus.call(this,o);
		if (autoHeight) { //Auto Heihgt For Dom
			this.height();
		}
		if(this._help.title!='') {setTimeout(function(){UI.tipBox('','',o.w_tip!=undefined?o.w_tip:'',o.h_tip!=undefined?o.h_tip:'');},2000)
		}

	};
	this.title = function() {
		var title=[];
		for (var i=0;i<this._cache.length;i++) {
			if (this._cache[i].title) {
				title.push(this._cache[i].title);
			}
		}
		if (title.length == 0) title.push(this.__title);
		this._title.innerHTML = '<span>' + title.join('<b class="dot"></b>') + '</span>';
	};
	this.height = function() {
		var H = UI.height(this._data) + this._titleHeight;
		this.show({autoHeight:this.autoHeight,height:H > this.autoHeightMax ? this.autoHeightMax : H});
	};
	function size(o){
		switch(o.size) {
			case 'small':
				if(!o.width) o.width = 380;
				if(!o.height) o.height = 220;
				break;
			case 'medium':
				if(!o.width) o.width = 530;
				if(!o.height) o.height = 420;
				break;
			case 'big':
				if(!o.width) o.width = 760;
				if(!o.height) o.height = 540;
				break;
		}
	};
};
UI.Dialog.cache = [];
UI.Dialog.location = null; //Window Location Cache To Refresh Page
UI.TipBox = function(o) {
	//Dom
    this._body = top.document.createElement('div');//top.UI.DC('div');
    this._body.className = 'tip_box';
    this._body.innerHTML = '<a class="fix" href="javascript:void(0)" title="Hold" onclick="UI.toggleClass(this,\'on\');" onfocus="this.blur()" tabindex="-1"></a><a class="close" href="javascript:void(0)" title="Close" tabindex="-1"></a><b class="tip_arrow"></b><b class="shadow"></b><div class="tip_wrap"><div class="tip_title"></div><div class="tip_cont"></div></div>' + (UI.Browser.ie6 ? '<iframe src="javascript:false;" class="cover"></iframe>' : '');
    this._close = UI.GC(this._body,'a.close')[0];
    this._fix = UI.GC(this._body,'a.fix')[0];
    this._arrow = UI.GC(this._body,'b.tip_arrow')[0];
    this._shadow = UI.GC(this._body,'b.shadow')[0];
    this._wrap = UI.GC(this._body,'div.tip_wrap')[0];
    this._title = UI.GC(this._body,'div.tip_title')[0];
    this._cont = UI.GC(this._body,'div.tip_cont')[0];
    this._cover = UI.GC(this._body,'iframe.cover')[0];

    //Status
    this.__display = false;
    this.__large = o.large;
    this.__fix = false;
    this._body.style.display = 'none';

    if (o.html) {
        this.show(o);
    }
    //Event
    var name = o.name,body = this._body,wrap = this._wrap,title = this._title,shadow = this._shadow,close = this._close,cover = this._cover,_Self = this;
    this.key = function(e) {
        switch(UI.E(e).key) {
            case 27:
                if (_Self.__display) _Self.hide();
                break;
        }
    }
    this.childframe_close = function(o) {
        UI.EA(o.document,'click',function(e){
            if (!_Self.__fix) {
                _Self.hide();
            }
			//hide tipbox when dialog closed
			if(jQuery && _Self._target && _Self._window){
				setTimeout(function(){
					var frameEle = _Self._window.frameElement;

					var dialogDiv;
					if(frameEle){
						dialogDiv = jQuery(frameEle).parents('.dialog2')[0];
					}
					if(!dialogDiv){
						dialogDiv = jQuery(_Self._target).parents('.dialog2')[0];
					}
					
					if(dialogDiv && jQuery(dialogDiv).is(":hidden")){
						_Self.hide();
					}
				},200); 
			}
        });
        
        for(var i=0;i<o.frames.length;i++)
        {
			if (!o.frames[i]) {
				break;
			}
            this.childframe_close(o.frames[i]);
        }
    }
    UI.EA(top.document,'keyup',this.key);
    UI.EA(this._close,'click',function(e){
            _Self.hide();
    });
    UI.EA(this._fix,'click',function(e){
            _Self.__fix = !_Self.__fix;
    });
    UI.EA(body,'click',function(e){
        UI.E(e).stop();
    });
    UI.EA(top,'resize',function(){
        //fix bug: ie7 allways trigger resize event before page loaded
        if(_Self._body.style.display===' '){
            _Self.hide();
        }
    });
    if (UI.Browser.ie6) { //Kill IE6 Select Scroll Bug
        setInterval(function(){
            cover.style.zoom = cover.style.zoom == '1' ? '0' : '1';
        },200);
    };
    
    (function(){
        var x,y,_x,_y,h_wrap,top,left,move;
        UI.drag(title,{
            start : function(e){
                var E = UI.E(e);
                E.prevent();
                x = E.x;
                y = E.y;
                UI.hide(_Self._arrow);
                top = parseInt(UI.C(body,'top'));
                left = parseInt(UI.C(body,'left'));
            },
            drag : function(e){
                e = e || (this.ownerDocument||this).parentWindow.event;
                var E = UI.E(e);
                E.prevent();
                body.style.left = left + E.x - x + 'px';
                body.style.top =  top + E.y - y + 'px';
            }
        },false,true);
    })();
    //this._body.onmouseover = this._cont.onmousedown = function(e) {
    //  UI.E(e).stop();
    //};

    //Method
    this.show = function(o) {
        var selfDoc=o.target.ownerDocument;
        var selfWindow='defaultView' in selfDoc? selfDoc.defaultView:selfDoc.parentWindow; 
		var _self = this;
		
		this._window = selfWindow;
		
        if (!this.__display){
            this.childframe_close(top);
        }   
        
        if (this.__display && this._target != o.target) {
            this.hide();
        }
        if (this.__display) return false;
		
		if(typeof this._arrow === 'unknown'){
			this._arrow = UI.GC(this._body,'b.tip_arrow')[0];
		}
		
		if(typeof this._fix === 'unknown'){
			this._fix = UI.GC(this._body,'a.fix')[0];
		}
		
		if(typeof this._cont === 'unknown'){
			this._cont = this._cont = UI.GC(this._body,'div.tip_cont')[0];
		}
		
        UI.show(this._arrow);
        this.__large = o.large;
        this._target = o.target;
        this.__html = this._cont.innerHTML = o.html;

        this._body.style.display = '';
        top.document.body.appendChild(this._body);
        
        if(o.width==""&&o.height=="")
        {
            if (o.large) {
            body.style.width = '400px';
            wrap.style.height = '200px';
            }
            else {
                wrap.style.cursor = '';
                body.style.width = '250px';
                wrap.style.height = '';
            }
        
        }
        else
        {
            wrap.style.cursor = '';
            body.style.width = o.width?parseInt(o.width)+'px':'250px';
            wrap.style.height = o.height?parseInt(o.height)+'px':'';
        }

        //Value
        var h_window = top.UI.windowHeight(),h_wrap = UI.height(this._wrap),h_target = UI.height(this._target),w_window = top.UI.windowWidth(),w_wrap = UI.width(this._wrap),w_target = UI.width(this._target),x_target = UI.getX(this._target),y_target = UI.getY(this._target),x_frame=UI.frameX(selfWindow),y_frame=UI.frameY(selfWindow),w_box=UI.width(this._body);
        var w_arrow = 7,h_arrow = 17;
        var _scrollY =0,_scrollX = 0;
		var now = selfWindow;
		var bodyClass= now.document.body.className;
		
		var scrollValue = getScrollHeight(o.target,this._body,o.target);
		_scrollY += scrollValue.scrolltop;
		_scrollX += scrollValue.scrollleft;

        if (parseInt(w_window) < parseInt(w_wrap + w_target + x_target + x_frame)  || w_window < w_wrap) { //Right Arrow
            UI.addClass(this._body,'right');
            this._body.style.top = (y_target + y_frame  - h_target/2  - _scrollY) + 'px';
            this._body.style.left = (x_target + x_frame - w_arrow - w_wrap  - _scrollX) + 'px';
            this.__right = true;
        }
        else {
            UI.removeClass(this._body,'right');
            this._body.style.top = (y_target + y_frame - h_target/2  - _scrollY)  + 'px';
            this._body.style.left = (x_target + w_target + x_frame + w_arrow  - _scrollX) + 'px';
            this.__right = false;
        }

        this._shadow.style.height = UI.height(this._wrap) + 'px';
        this.__display = true;
        if(o.resize&&o.large){//未启用，待完善
            var B = UI.html('<b class="ico"></b>')[0];
            this._body.appendChild(B);
            var ex,ey,w_b,h_b,padding_y = 0,padding_x = 0;
            var ow=this._body,oc=this._wrap,os=this._shadow;
            UI.drag(B,{
                start : function(e){
                var E = UI.E(e);
                ex = E.x;
                ey = E.y;
                w_b=UI.width(ow);
                h_b=UI.height(ow);
                if (!UI.Browser.ie && document.compatMode == 'BackCompat') {
                padding_x = parseInt(UI.C(oc,'paddingLeft')) + parseInt(UI.C(oc,'paddingRight'))+1;
                padding_y = parseInt(UI.C(oc,'paddingBottom')) + parseInt(UI.C(oc,'paddingTop'))+1;
                }
                UI.hide(Self._arrow);
                },
                drag : function(e){
                var E = UI.E(e),W,H;
                W=w_b+E.x-ex<120?120:w_b+E.x-ex;
                H=h_b+E.y-ey<100?100:h_b+E.y-ey;
                os.style.width=ow.style.width=W+"px";
                oc.style.width=W-padding_x+"px";
                ow.style.height=H+"px";
                oc.style.height=H-padding_y+1+"px";
                os.style.height=UI.height(oc) + 'px';
                }
            },true,true)
        }
		
		if(selfWindow.frameElement){
			UI.EA(selfWindow.frameElement,'load',function(){
				_self.hide();
				if(top.UI["tools"]){
					top.UI["tools"].hide();
				}
			})
		}

		bindScroll(o.target,this._body,o.target);
		
    }
    this.hide = function() {
		this.__fix=false;
		if(typeof this._fix === 'unknown'){
			this._fix = UI.GC(this._body,'a.fix')[0];
		}
		
		UI.removeClass(this._fix,'on');
        
		if(UI.parent(this._body)){
            UI.parent(this._body).removeChild(this._body);
        }
        
        this.__display = false;
    }
	
	function bindScroll(o,tipbody,target){
		var tipContainerParent = UI.parent(o);

		if(tipContainerParent && tipContainerParent.tagName!='HTML' && !UI.hasClass(tipContainerParent,'dialog')){
			var initScrollTop = UI.scrollY(tipContainerParent);
			var initTipBodyTop = tipbody.style.top;
			var initTargetOffsetTop = UI.offset(target).top;
			function scrollTip(){
				var targetOffsetTop = UI.offset(target).top;
				tipbody.style.top = (parseFloat(initTipBodyTop) -initTargetOffsetTop + targetOffsetTop) +'px';
				if(targetOffsetTop<=0 || targetOffsetTop > UI.height(this)){
					tipbody.style.display='none';
				}
				else{
					tipbody.style.display='';
				}
			}
			tipContainerParent.onscroll = scrollTip;
			
			bindScroll(tipContainerParent,tipbody,target)
		}
	}
	
	function getScrollHeight(o){
		var tipContainerParent = UI.parent(o);
		var initScrollTop = UI.scrollY(tipContainerParent);
		var initScrollLeft = UI.scrollX(tipContainerParent);
		return {scrolltop:initScrollTop, scrollleft:initScrollLeft};		
	}
}

UI.TipBox.init=function(name){
	return new top.UI.TipBox({name:'top.UI.'+name});
}
UI.Resize = function(o,option) {
	var P = o.parentNode.parentNode;
	var ico = UI.GC(P,'.ico')[0];
	var w,h,x,y,action,padding_y = 0,padding_x = 0;

	if (!option) option = {
		min : {
			x : 20,
			y : 15
		},
		max : {
			x : Infinity,
			y : Infinity
		}
	}
	else {
		if (!option.min) option.min = {
			x : 20,
			y : 15
		}
		if (!option.max) option.max = {
			x : Infinity,
			y : Infinity
		}
	}

	UI.drag(ico,{
		start : function(e) {
			var E = UI.E(e);
			x = E.x;
			y = E.y;
			w = UI.width(o);
			h = UI.height(o);
			action = UI.C(ico,'cursor');
			if (!UI.Browser.ie && document.compatMode == 'BackCompat') {
				var Self = ico.parentNode;
				padding_x = parseInt(UI.C(Self,'paddingLeft')) + parseInt(UI.C(Self,'paddingRight'));
				padding_y = parseInt(UI.C(Self,'paddingBottom')) + parseInt(UI.C(Self,'paddingTop'));
			}
		},
		drag : function(e) {
			var E = UI.E(e),W,H;
			switch (action) {
				case 'ne-resize':
					W = w + E.x - x - padding_x;
					H = h - E.y + y - padding_y;
					break;
				case 'se-resize':
					W = w + E.x - x - padding_x;
					H = h + E.y - y - padding_y;
					break;
				case 'nw-resize':
					W = w - E.x + x - padding_x;
					H = h - E.y + y - padding_y;
					break;
				case 'sw-resize':
					W = w - E.x + x - padding_x;
					H = h + E.y - y - padding_y;
					break;
				case 'e-resize':
					W = w - E.x + x - padding_x;
					break;
				case 's-resize':
					H = h + E.y - y - padding_y;
					break;
			}
			if (W < option.min.x) W = option.min.x;
			if (W > option.max.x) W = option.max.x;
			if (H < option.min.y) H = option.min.y;
			if (H > option.max.y) H = option.max.y;
			try{
				if (UI.hasClass(o,'adaptive'))
				{
					UI.C(o,'height',H + 'px');
				}
				else
				{
				    UI.C(o,'width',W + 'px');
				    UI.C(o,'height',H + 'px');
				}
			}catch(e){};
		}
	},UI.isUndefined(option.capture) ? true : option.capture);
}
UI.Topology = function(o){
	var Self = this;
	if (!o.line) o.line = {};
	this.lineStyle = {
		color : o.line.color || 'black',
		width : o.line.width || 1,
		alpha : o.line.alpha || 1
	};

	//Canvas Object
	this.canvas = UI.G(o.id);
	this.canvas.width = o.width;
	this.canvas.height = o.height;
	this.ctx = this.canvas.getContext('2d');
	this.ctx.strokeStyle = this.lineStyle.color;
	this.ctx.lineWidth = this.lineStyle.width;
	this.ctx.globalAlpha = this.lineStyle.alpha;
	this.ctx.save();

	//Dom
	this.body = UI.html('<div class="' + this.canvas.className + '"><div class="tmpBox"></div><div class="contBox"></div></div>')[0];
	this.body.style.cssText = 'top:' + UI.getY(this.canvas) + 'px;left:' + UI.getX(this.canvas) + 'px;width:' + UI.width(this.canvas) + 'px;height:' + UI.height(this.canvas) + 'px;';
	this.tmpBox = UI.GC(this.body,'.tmpBox')[0];
	this.contBox = UI.GC(this.body,'.contBox')[0];
	this.tmp = null; //Tmp Dom
	this.current = null; //Current Icon
	this.currentId = null; //Current Icon's Index ID
	this.data = o.data;
	this.dataTmp = this.cloneData(o.data);
	this.boolDrag = o.boolDrag||false;
	this.draw();
	UI.before(this.body,this.canvas);
	this.x = UI.getX(this.body);
	this.y = UI.getY(this.body);

	//PopupMenu
	this.popupMenuData = o.popupMenu || {};
	if (o.popupMenu) {
		this.popupMenu = new UI.PopupMenu(this.body);
		this.popupMenu.setActions(this.popupMenuData.main);
		UI.EA(this.body,'mousedown',function(e){
			var E = UI.E(e);
			if (E.button == 2 || (UI.Browser.ie && E.button == 0)) {
				Self.popupMenu.popup(Self.popupMenuData.main);
			}
		});
	}

	//Kill Select Font And Picture
	this.body.onselectstart = function(e){
		return false;
	};
}
UI.Topology.prototype = {
	draw : function(){
		this.currentId = null;
		this.parseData(this.data);
		this.drawLine(this.data);
	},
	drawIco : function(ico,wrap){
		var Self = this;
		if (ico.complete) {
			wrap.style.cssText += ';display:block;margin:0 0 0 -99999px;'; //Kill Icon's Sparkle
			setTimeout(function(){
				wrap.style.cssText += ';margin:-' + ico.width/2 + 'px 0 0 -' + ico.height/2 + 'px;';
			},0);
		}
		else setTimeout(function(){ //Kill Load Bug
			Self.drawIco(ico,wrap);
		},100);
	},
	drawLine : function(o,parent){
		if (!parent) {
			this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
		}
		for (var i = 0,num = o.length;i < num;i++) {
			if (parent) {
				if (o[i].line) {
					this.ctx.strokeStyle = o[i].line.color || this.lineStyle.color;
					this.ctx.lineWidth = o[i].line.width || this.lineStyle.width;
					this.ctx.globalAlpha = o[i].line.alpha || this.lineStyle.alpha;
				}
				this.line(parent.x,parent.y,o[i].x,o[i].y);
				this.ctx.restore();
				this.ctx.save();
			}
			if (o[i].son) {
				this.drawLine(o[i].son,{x:o[i].x,y:o[i].y});
			}
		}
	},
	line : function(x1,y1,x2,y2){
		this.ctx.beginPath();
		this.ctx.moveTo(x1,y1);
		this.ctx.lineTo(x2,y2);
		this.ctx.stroke();
	},
	reset : function(){
		this.clear();
		this.data = this.cloneData(this.dataTmp);
		this.draw();
	},
	clear : function(){
		this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
		this.contBox.innerHTML = '';
	},
	save : function(){
		this.dataTmp = this.cloneData(this.data);
	},
	add : function(o){
		if (this.currentId) {
			var target = this.findData(this.currentId,this.data),num = parseInt(Math.random() * 120);
			target.son = target.son || [];
			o.x = target.x + 40 + parseInt(Math.random() * 60);
			o.y = target.y + parseInt(Math.random() * 60);
			target.son.push(o);
		}
		else this.data.push(o);
		this.clear();
		this.draw();
	},
	edit : function(o){
		if (this.currentId) {
			var target = this.findData(this.currentId,this.data);
			target.name = o.name;
			target.ico = o.ico;
			this.clear();
			this.draw();
		}
	},
	remove : function(){
		if (this.currentId) {
			try{
				this.findData(this.currentId.slice(0,-1),this.data).son.splice(this.currentId.slice(-1),1);
			}catch(e){
				this.data.splice(this.currentId.slice(-1),1)
			};
		}
		this.clear();
		this.draw();
	},
	findData : function(arr,data){
		var obj = data[arr[0]];
		if (arr.length == 1) return obj;
		else {
			arr.splice(0,1);
			return this.findData(arr,obj.son);
		}
	},
	cloneData : function(o){
		var oTmp = []
		for (var i = 0,num = o.length;i < num;i++) {
			var obj = {};
			for (var j in o[i]) {
				obj[j] = o[i][j];
			}
			if (o[i].son) obj.son = this.cloneData(o[i].son);
			oTmp.push(obj);
		}
		return oTmp;
	},
	parseData : function(o,parent){
		var Self = this;
		for (var i = 0,num = o.length;i < num;i++) {
			var ico = UI.DC('img'),wrap = UI.DC('span');
			ico.ondragstart = wrap.onmousedown = this.prevent;
			wrap.onmouseover = function(){
				if(!Self.boolDrag) return;
				var ok = false;
				if (Self.tmpBox.innerHTML) {
					//Check Move (Father can't move to son)
					var targetRel = UI.A(this,'rel').toString().split(','),wrapRel = UI.A(Self.tmp,'rel').toString().split(',');
					if (targetRel.length <= wrapRel.length) ok = true;
					else {
						for (var i = 0,n = wrapRel.length;i < n;i++) {
							if (wrapRel[i] != targetRel[i]) {
								ok = true;
								break;
							}
						}
					}
				}
				//document.title = ok + ',' + !UI.hasClass(this,'onSelf');
				if (!UI.hasClass(this,'onSelf') && ok) UI.addClass(this,'on');
			};
			wrap.onmouseout = function(){
				UI.removeClass(this,'on');
			};
			UI.A(wrap,'rel',parent ? parent.rel + ',' + i : i); //Data Index
			wrap.className = 'icon';
			wrap.style.cssText = 'top:' + o[i].y + 'px;left:' + o[i].x + 'px;';

			//Drag Event
			UI.drag(wrap,{start:(function(wrap){
				return function(e){
					var E = UI.E(e);
					if (E.button == 2 || (UI.Browser.ie && E.button == 0)) {
						Self.currentId = UI.A(wrap,'rel').toString().split(',');
						Self.current = Self.findData(Self.currentId.concat([]),Self.data);
						Self.popupMenu.popup(Self.popupMenuData.son);
						Self.rightClick = true;
						E.stop();
						return false;
					}
					else Self.rightClick = false;
					UI.addClass(Self.body,'onMove');
					UI.addClass(wrap,'onSelf');
					UI.removeClass(wrap,'on');
					Self.tmp = wrap.cloneNode(wrap,true);
					Self.tmp.style.cssText = 'top:' + (E.y - Self.y) + 'px;left:' + (E.x - Self.x) + 'px;';
					Self.tmpBox.appendChild(Self.tmp);
				}
			})(wrap),drag:function(e){
				var E = UI.E(e);
				if (Self.rightClick) return false;
				Self.tmp.style.cssText = 'top:' + (E.y - Self.y) + 'px;left:' + (E.x - Self.x) + 'px;';
			},stop:(function(wrap,o){
				return function(e){
					if (Self.rightClick) return false;
					var on = UI.GC(Self.contBox,'.on');
					if (on) {
						var targetRel = UI.A(on[0],'rel').toString().split(','),wrapRel = UI.A(wrap,'rel').toString().split(',');
						var target = Self.findData(targetRel,Self.data);
						//Add
						if (!target.son) target.son = [o];
						else target.son.push(o);
						//Delete
						try{
							Self.findData(wrapRel.slice(0,-1),Self.data).son.splice(wrapRel.slice(-1),1);
						}catch(e){
							Self.data.splice(wrapRel.slice(-1),1)
						};
						Self.clear();
						Self.draw();
					}
					else {
						var x = parseInt(UI.C(Self.tmp,'left')),y = parseInt(UI.C(Self.tmp,'top'));
						if (x < 0) x = 0;
						else if (x > Self.canvas.width) x = Self.canvas.width;
						if (y < 0) y = 0;
						else if (y > Self.canvas.height) y = Self.canvas.height;
						o.x = x;
						o.y = y;
						wrap.style.cssText += ';left:' + o.x + 'px;top:' + o.y + 'px;';
						Self.drawLine(Self.data);
					}
					UI.removeClass(Self.body,'onMove');
					UI.removeClass(wrap,'onSelf');
					Self.tmpBox.innerHTML = '';
				}
			})(wrap,o[i])},false);

			UI.A(ico,'src',o[i].ico);
			if (ico.complete) {
				this.drawIco(ico,wrap);
			}
			else {
				ico.onload = (function(ico,wrap){
					return function(){
						Self.drawIco(ico,wrap);
					}
				})(ico,wrap);
			}
			wrap.innerHTML = '<b>' + o[i].name + '</b>';
			wrap.appendChild(ico);
			this.contBox.appendChild(wrap);
			if (o[i].son) {
				this.parseData(o[i].son,{x:o[i].x,y:o[i].y,rel:UI.A(wrap,'rel')});
			}
		}
	},
	prevent : function(e){
		UI.E(e).prevent();
	}
};
UI.Gotop = {
	title : '返回顶部',
	className : 'gotop',
	text : 'Top',
	body : UI.DC('a'),
	_delay : null,
	build : function(id) {
		this.body.className = this.className;
		this.body.title = this.title;
		this.body.innerHTML = this.text;
		this.body.href = '#' + (id||'');
		document.body.appendChild(this.body);
		this.body.onfocus = function(){
			this.blur();
		}
		UI.EA(window,'scroll',function(){
			clearTimeout(UI.Gotop._delay);
			UI.Gotop._delay = setTimeout(function(){
				( window.scrollY || document.documentElement.scrollTop ) < 52 ? UI.Gotop.body.style.display = 'none':UI.Gotop.body.style.display = 'block';
			},50);
		});
	}
}
if (UI.Browser.ie) {
	try{
		document.execCommand('BackgroundImageCache',false,true);
	}catch(e){}
}
if (!window['console']) {
	window['console'] = {
		log : function(){
			UI.each(arguments,function(o){
				alert(o);
			});
		},
		dir : function(){
			
		}
	};
}
UI.pageTable=function(iAbsolute,sTableId){
this.absolute = iAbsolute;
this.tableId = sTableId;
this.rowCount = 0;
this.newCount = this.absolute;
this.__oTable__ = null;
this.__oTBody__ = null;
this.__dataRows__ = 0;
this.__init__(); 
};
UI.pageTable.prototype.__init__ = function(){
this.__oTable__ = document.getElementById(this.tableId);
this.__oTBody__ = this.__oTable__.tBodies[0];
this.__dataRows__ = this.__oTBody__.rows;
this.rowCount = this.__dataRows__.length;
this.__updateTableRows__();
};
UI.pageTable.prototype.__updateTableRows__ = function(){
var tempRows = this.__cloneRows__();
this.newCount=this.newCount=="全部"?this.rowCount:this.newCount;
var removedTBody = this.__oTable__.removeChild(this.__oTBody__);
var newTBody = document.createElement("TBODY");
for(var i=0; i <this.newCount; i++){
newTBody.appendChild(tempRows[i]);
}
this.__oTable__.appendChild(newTBody);
this.__dataRows__ = tempRows;
this.__oTBody__ = newTBody;
};
UI.pageTable.prototype.__cloneRows__ = function(){
var tempRows = [];
for(var i=0; i<this.__dataRows__.length; i++){
tempRows[i] = this.__dataRows__[i].cloneNode(1);
}
return tempRows;
};
UI.Warning=function(o){
	var o=o||{};
	this.name=o.name||"";
	this.icon=o.icon?("i_"+o.icon):"";
	this.html=o.html||"";
	this.H=o.height||"auto";
	this.W=o.width||300;
	this.body=null;
	this.close=null;
	this.fun=o.fun||null;
	this._display=0;
	this.init();
};
UI.Warning.prototype.init=function(){
var h=this.H=="auto"?"auto":(parseInt(this.H)-30)+"px";
this.body=UI.DC('div');
this.body.id="body_warnning";
this.body.className="body_warnning"
this.body.style.cssText="display:none;right:-"+this.W+"px;width:"+this.W+"px;height:"+(this.H=='auto'?'':(this.H+'px1'));
this.body.innerHTML="<div class='warn_head'><a href='#' class='warn_close'></a></div><div class='warn_warpper'><div class='warn_content' style='height:"+h+"px'>"+this.html+"</div></div>";
this.close = UI.GC(this.body,'a.warn_close')[0];
this._icon=UI.GC(this.body,'div.warn_warpper')[0];
this._html=UI.GC(this.body,'div.warn_content')[0];
this._icon.className="warn_warpper";
UI.addClass(this._icon,this.icon);
var that=this;
this.close.onclick=function(){that.hide()}
document.body.appendChild(that.body);
};
UI.Warning.prototype.show=function(o){
	var o=o||{};
	var body=this.body;
	this.icon=o.icon?("i_"+o.icon):"";
	this.html=o.html||this.html;
	this.H=o.height||this.H;
	this.W=o.width||this.W;
	body.style.width=this.W+"px";
	body.style.height=this.H=="auto"?"":(this.H+'px');
	this._html.style.height=this.H=="auto"?"":(parseInt(this.H)-30)+"px";
	this._icon.className="warn_warpper";
	UI.addClass(this._icon,this.icon);
	body.style.display="block";
	this._html.innerHTML=this.html;
	if(!this._display)
	{
	var t=f=0;
	var s=-parseInt(this.W);
	this._display=1;
	var f=function(){
    s=s+parseInt((16-s))*0.4;
	body.style.right=s+"px";
	if(Math.abs(16-s)<3){body.style.right="16px";clearInterval(t);}
	}
	t=setInterval(f,50);
	}
};
UI.Warning.prototype.hide=function(){
this._display=0;var body=this.body;
var f,s=16,w=this.W;
var cf=function(){
    s=s-parseInt(parseInt(w)+s)*0.4;
	body.style.right=s+"px";
	if(parseInt(w)+s<3){body.style.right="-"+w+"px";body.style.display="none";clearInterval(ct);}
	}
ct=setInterval(cf,50);
if(this.fun){this.fun();}
return false;
};
UI.PopupMenu=function(el,leftClick){
	this.initialize(el,leftClick);
};
UI.PopupMenu.wrap=null;
UI.PopupMenu.prototype ={
	body : null,
	target : null,
	actions : null,
	actionsCache : null,
	actionsSet : null,
	popupTmp : false,
	leftClick : false,
	display : false,
	initialize : function(el,leftClick) {
		var Self = this,wrap=UI.PopupMenu.wrap;
		if (!wrap) {
			wrap = document.createElement('div');
			wrap.style.display = 'none';
			wrap.className = 'popup_menu';
			UI.PopupMenu.wrap = wrap;
			if(UI.Browser.ie)
			UI.EA(window,"load",function(){
			document.body.appendChild(wrap);
			})
			else document.body.appendChild(wrap)
		}
		this.body = document.createElement('div');
		UI.EA(this.body,'click',function(e) {
			UI.E(e).stop();
		});
		this.body.oncontextmenu = function(e){
			UI.E(e).stop();
		}
		this.target = el;
		if (!leftClick) {
			this.target.oncontextmenu = clickEvent;
			document.documentElement.oncontextmenu = closeEvent;
		}
		else {
			this.leftClick = true;
			UI.EA(this.target,'click',clickEvent);
		}
		UI.EA(document.documentElement,'click',closeEvent);

		//Function
		function closeEvent(e) {
			Self.hide();
		}
		function clickEvent(e) {
			Self.show(e);
			return false;
		}
	},
	setActions : function(actions){
		this.actionsSet = actions;
	},
	popup : function(actions){
		var delay = arguments.length > 1;
		if (delay) { //Show Menu After Event Stop
			var event = arguments[0];
			var actions = arguments[1];
		}
		if (!actions) actions = this.actionsSet; //For No Arguments
		if (!actions || !actions.length) return false;
		if (!this.actionsCache) this.actionsCache = this.actions;
		this.actions = actions;
		this.build();
		this.popupTmp = true;
		if (delay) this.show(event);
	},
	build : function(actions) {
		var Self = this;
		var html = [],call = [],iframe = [],iframeStr = '<iframe class="cover" src="javascript:false;"></iframe>';
		if (actions) this.actions = actions;
		parseMenu(this.actions);
		this.body.innerHTML = html.join('');
		if (UI.Browser.ie6) {
			UI.each(iframe,function(e){
				Self.body.appendChild(e);
			});
		}
		this.cover = iframe[0];
		//Menu List
		var list = this.body.getElementsByTagName('li'),w_son;
		UI.each(list,function(e){
			if (e.getAttribute('rel') == 'son') {
				e.son = true;
				UI.addClass(e,"son");
			}
			if (UI.hasClass(e,'Input')) e.input = true;
			UI.EA(e,'click',function(even) { //Menu Click
				if (e.getAttribute('call') != null) { //Call Function
					call[e.getAttribute('call')].call(e);
					//Firefox has "this" bug
				}
				if (e.input) {
					UI.E(even).stop();
					var input = e.lastChild.previousSibling;
					var son = e.firstChild;
					input.setAttribute('rel',input.getAttribute('rel') ? '' : 'checked');
					var rel = input.getAttribute('rel');
					if (input.className.match(/radio/g)) { //Radio
						UI.each(e.parentNode.getElementsByTagName('b'),function(e){
							if (e.getAttribute('name') == input.getAttribute('name')) {
								e.className = 'radio';
								e.setAttribute('rel','');
							}
						});
						input.setAttribute('rel','checked');
						input.className = input.className.split('_')[0] + '_checked';
						if (e.son) {
							son.style.display = 'block'; //Show Son Menu
							if (UI.Browser.ie6) iframe[son.getAttribute('iframe')].style.display = 'block';
						}
					}
					else { //Checkbox
						input.className = input.className.split('_')[0] + (rel ? '_' + rel : '');
						son.style.display = e.son && (rel == 'checked') ? 'block' : 'none'; //Check Son Menu Display
						if (UI.Browser.ie6) iframe[son.getAttribute('iframe')].style.display = son.style.display;
					}
					return false;
				}
				if (!e.son) Self.hide();
				else UI.E(even).stop();
			});
			e.onmouseover = function(e){ //Menu Hover
				UI.addClass(this,"hover");
				if (this.son) {
					if (this.input && this.lastChild.previousSibling.getAttribute('rel') != 'checked') return false;
					var son = this.firstChild;
					son.style.display = 'block';
					if (UI.E(e).target == this) {
						if (!w_son) w_son = son.offsetWidth;
						son.style.left = '';
						if (w_son + UI.getX(son) > UI.windowWidth() || son.parentNode.parentNode.style.left != '') {
							son.style.left = - w_son + 'px';
						}
					}
					if (UI.Browser.ie6) {
						iframe[son.getAttribute('iframe')].style.cssText = 'display:block;top:' + (UI.getY(son) - UI.getY(Self.body)) + 'px;left:' + (UI.getX(son) - UI.getX(Self.body)) + 'px;width:' + son.offsetWidth + 'px;height:' + son.offsetHeight + 'px;';
					}
				}
			}
			e.onmouseout = function(e){ //Menu Out
				UI.removeClass(this,"hover");
				if (this.son) {
					var son = this.firstChild;
					son.style.display = '';
					if (UI.Browser.ie6) iframe[son.getAttribute('iframe')].style.cssText = '';
				}
			}
		})

		//Function
		function parseMenu(actions) {
			var input,checked,name;
			html.push('<ul iframe="' + iframe.length + '">');
			if (UI.Browser.ie6) iframe.push(UI.html(iframeStr)[0]);
			for (var i = 0,num = actions.length;i < num;i++) {
				input = actions[i].extend && actions[i].extend.match(/\binput\b/gi) ? 'Input' : '';
				if (actions[i].name) {
					html.push('<li' + (actions[i].data ? ' rel="son"' : '') + (actions[i].call ? ' call="' + call.length + '"' : '') + ' class="' + input + '">');
					if (actions[i].call) {
						call.push(actions[i].call);
					}
					if (actions[i].data) {
						var tmp = actions[i].data;
						parseMenu(tmp);
					}
					if (actions[i].extend) {
						html.push(actions[i].extend);
						checked = actions[i].extend.match(/\bchecked\b/gi) ? 'checked' : '';
						name = actions[i].extend.replace(/'/g,'"').match(/\bname="(\w*)"/gi);
						if (input) html.push('<b ' + (name ? name : '') + ' rel="' + checked + '" class="' + (actions[i].extend.match(/\bradio\b/gi) ? 'radio' : 'checkbox') + (checked ? '_' + checked : '') + '"></b>');
					}
					html.push('<span>' + actions[i].name + '</span></li>');
				}
				else html.push('<li class="line"></li>');
			}
			html.push('</ul>');
		}
	},
	show : function(e) {
		var wrap=UI.PopupMenu.wrap;
		var E = UI.E(e);
		try {
			E.stop();
		}catch(e){};
		if (!this.popupTmp && (!this.actions || !this.actions.length)) {
			this.hide();
			return false;
		}
		if ((!this.popupTmp || this.body.innerHTML == '') && this.actionsCache) {
			this.build();
		}

		if (wrap.innerHTML != '') wrap.removeChild(wrap.firstChild);
		wrap.appendChild(this.body);
		wrap.style.display = 'block';
		this.display = true;
		var w_window = UI.windowWidth(),w_self = this.body.offsetWidth,h_window = UI.windowHeight(),h_self = this.body.offsetHeight,x_scroll = UI.scrollX(),y_scroll = UI.scrollY(),x = E.x,y = E.y;
		wrap.style.top = (y + y_scroll) + 'px';
		wrap.style.left = (x + x_scroll) + 'px';
		wrap.style.margin = '';
		if (w_self + E.x > w_window) wrap.style.marginLeft = - w_self + 'px';
		if (h_self + E.y > h_window) wrap.style.marginTop = - h_self + 'px';
		var x_wrap = UI.getX(wrap),y_wrap = UI.getY(wrap);
		if (x_wrap < 0) wrap.style.marginLeft = parseInt(wrap.style.marginLeft) - x_wrap + 'px';
		if (y_wrap < 0) wrap.style.marginTop = parseInt(wrap.style.marginTop) - y_wrap + 'px';
		if (this.cover) this.cover.style.cssText = 'display:block;width:' + (w_self + 2) + 'px;height:' + (h_self + 2) + 'px;';
		
		if (this.popupTmp) {
			this.actions = this.actionsCache;
			this.actionsCache = null;
		}
		this.popupTmp = false;
		return false;
	},
	hide : function() {
		var wrap=UI.PopupMenu.wrap;
		wrap.style.display = 'none';
		if (this.cover) this.cover.style.cssText = '';
		this.display = false;
	}
};
UI.loading=function(o,s,b){
	var dom=o.document,load=dom.getElementById('ui_loading');
	if(load)
	{UI.show(load);}
	else{
	load=dom.createElement("div");
	load.id="ui_loading";
	if(b==undefined)b=true;
	load.className="load"+(!b?' nobg': '');
	load.innerHTML="<div class='load_bg'></div><div class='load_con'><span>"+(s||'loading...')+"</span></div>";
	dom.body.appendChild(load);
	}
};
UI.loading.hide=function(o){
	var o=o||top,dom=o.document,load=dom.getElementById('ui_loading');
	if(load)
	{UI.parent(load).removeChild(load)}
};
UI.loading.text=function(s,o){
	var o=o||top,dom=o.document,load=dom.getElementById('ui_loading');
	if(load)
	{load.innerHTML="<div class='load_bg'></div><div class='load_con'><span>"+(s||'loading...')+"</span></div>";}
};
UI.colorSel=function(id,sel,text){
	var _obj = document.getElementById(id)||null;
	if(!_obj)return;
	UI.addClass(_obj,'color_sel');
	if(UI.trim(_obj.innerHTML)==""){
	_obj.innerHTML='<input type="'+(text?'text':'hidden')+'" class="text" value="255,121,121"/> '+(sel?'<a href="##" class="color_focus"></a> ':'')+'<div class="color_cont"><a href="##" class="input_color" rel="255,121,121"></a><a href="##" class="input_color" rel="165,215,112"></a><a href="##" class="input_color" rel="61,170,237"></a><a href="##" class="input_color" rel="255,159,63"></a><a href="##" class="input_color" rel="75,202,126"></a<a href="##" class="input_color" rel="80,137,231"></a><a href="##" class="input_color" rel="255,206,58"></a><a href="##" class="input_color" rel="116,208,240"></a><a href="##" class="input_color" rel="174,136,202"></a><a href="##" class="input_color" rel="167,84,208"></a></div>';		
	};
	var _cont=UI.GC(_obj,"div.color_cont")[0],_input=_obj.firstChild,_color=UI.GC(_cont,'a.input_color'),_focus=UI.GC(_obj,".color_focus")[0];
	while(_input.nodeType==3){
	_input = _input.nextSibling
	};
	var _val=_input.value;
	if(_focus){
		var __sp=UI.DC("span");
		__sp.style.cssText="background-color:rgb("+_val+")";
		UI.append(__sp,_focus);
		_focus.sp=__sp;
		_focus.onclick=function(e){
			UI.E(e).stop(e);
			if(_cont.style.display=="none"){_cont.style.display="block"}
			else{_cont.style.display="none"}
		};
		_focus.onfocus=function(){
			this.blur();
		};
		UI.addClass(_cont,"color_toggle");
		_cont.style.display="none";
		if(UI.Browser.ie6){
			var ifram=document.createElement("Iframe");
			ifram.style.cssText="width:100%;height:100%;position:absolute;z-index:-1;left:0;top:0;filter:alpha(opacity=0);";
			_cont.appendChild(ifram);
		}
	};
	if(_input.type=="text"){
		_cont.style.left="83px";
		if(_focus){
			if(UI.Browser.ie)
			_input.onpropertychange=function(){
				var _vl=this.value;
				_focus.sp_focus.sp.style.cssText="background-color:rgb("+_vl+")";
			}
			else
			UI.EA(_input,'input',function(e){
				var _vl=this.value;
				_focus.sp.style.cssText="background-color:rgb("+_vl+")";
			});
		}
	};
	UI.each(_color,function(o){
		var _cl=UI.A(o,"rel"),_sp=UI.DC("span");
		_sp.style.cssText="background-color:rgb("+_cl+")";
		UI.append(_sp,o);
		if(_val && _cl==UI.trim(_val)){UI.addClass(o,"selected");_obj.cur=o;};
		UI.EA(o,'click',function(e){
		UI.E(e).stop(e);
		if(_obj.cur==o) return;
		var clv=UI.A(o,"rel");
		_input.value=clv;
		if(_obj.cur) UI.removeClass(_obj.cur,"selected");
		UI.addClass(o,"selected");_obj.cur=o;
		if(_focus && _focus.sp){_focus.sp.style.cssText="background-color:rgb("+clv+")";_cont.style.display="none";};
		return false;	
		});
		o.onfocus=function(){
			this.blur();
		};
	});
};
//top-frame menu use
UI.Menu2 = function(o) {
	this.name = o.name;
	this.id = o.id;
	this.main = UI.G(o.id);
	this.target = o.target;
	this.data = o.data;
	this.topmenu_index=0;
	this.menu_click = function(obj) {
		var path = [];
		if(UI.hasClass(obj,'h-menu-one-a')){
		    path[0] = obj.text?obj.text:obj.innerText;
			for(var i = 0;i < UI.GC('.h-menu-one-a').length;i++)
			{
				if(UI.GC('.h-menu-one-a')[i] == obj)
				{
					this.topmenu_index = i;
					break;
				}
			}
			if(UI.GC('.h-menu-two')[this.topmenu_index]){
			    path[1] = UI.children(UI.children(UI.GC('.h-menu-two')[this.topmenu_index])[0])[0].text?UI.children(UI.children(UI.GC('.h-menu-two')[this.topmenu_index])[0])[0].text:UI.children(UI.children(UI.GC('.h-menu-two')[this.topmenu_index])[0])[0].innerText;
				if(UI.next(UI.children(UI.children(UI.GC('.h-menu-two')[this.topmenu_index])[0])[0])){
					 path[2] = UI.children(UI.children(UI.next(UI.children(UI.children(UI.GC('.h-menu-two')[this.topmenu_index])[0])[0]))[0])[0].text?UI.children(UI.children(UI.next(UI.children(UI.children(UI.GC('.h-menu-two')[this.topmenu_index])[0])[0]))[0])[0].text:UI.children(UI.children(UI.next(UI.children(UI.children(UI.GC('.h-menu-two')[this.topmenu_index])[0])[0]))[0])[0].innerText;
				}
			}
		}
		if(UI.hasClass(obj,'h-menu-two-a')){
			path[0] = UI.GC('.h-menu-one-a')[this.topmenu_index].text?UI.GC('.h-menu-one-a')[this.topmenu_index].text:UI.GC('.h-menu-one-a')[this.topmenu_index].innerText;
			path[1] = obj.text?obj.text:obj.innerText;
			if(UI.next(obj)){
			    path[2] = UI.children(UI.children(UI.next(obj))[0])[0].text?UI.children(UI.children(UI.next(obj))[0])[0].text:UI.children(UI.children(UI.next(obj))[0])[0].innerText;
			}
		}
		if(UI.hasClass(obj,'h-menu-three-a')){
			path[0] = UI.GC('.h-menu-one-a')[this.topmenu_index].text?UI.GC('.h-menu-one-a')[this.topmenu_index].text:UI.GC('.h-menu-one-a')[this.topmenu_index].innerText;
			path[1] = UI.prev(UI.parent(UI.parent(obj))).text?UI.prev(UI.parent(UI.parent(obj))).text:UI.prev(UI.parent(UI.parent(obj))).innerText;
			path[2] = obj.text?obj.text:obj.innerText;
		}
		this.select_by_path(path);					
	}
	/**
	* 根据路径直接设置选中项
	* @param path 路径 例如['My Portal','报表','攻击事件报表']
	* @returns
	*/
	this.select_by_path = function(path)
	{
		var self = this;
		var one_index=0;
		var h_menu_one;
		var h_menu_two;
		var h_menu_three;
		var h_menu_a;
		var twos;
		
		//设置一级菜单的选中
		if(path[0]){
			var ones = UI.GC('.h-menu-one-a');
			UI.each(ones,function(on){//循环所有一级菜单
				one_index++;
				if(UI.trim(on.text?on.text:on.innerText) == UI.trim(path[0])){//找到目标菜单
					h_menu_one = on;
					self._remove_select('all');
					self._add_select(on);//设置选中
					//得到对应的二级菜单
					one_index = one_index > 0 ? one_index - 1:one_index;
					self.topmenu_index = one_index;
					twos = UI.GC('.h-menu-two')[one_index];
					UI.removeClass(UI.parent(twos),'hide');UI.addClass(UI.parent(twos),'show');
					if(on.href!="javascipt:void()"){h_menu_a = on.href;}

				}
			});
		}
		
		//设置二级菜单的选中
		if(path[1]){
			UI.each(UI.children(twos),function(on){//循环二级菜单
				if(UI.trim(UI.children(on)[0].text?UI.children(on)[0].text:UI.children(on)[0].innerText) == UI.trim(path[1])){//找到目标菜单
				    h_menu_two = UI.children(on)[0];
					self._add_select(h_menu_two);
					if(UI.children(on)[0].href!="javascipt:void()"){h_menu_a = UI.children(on)[0].href;}
				}
			});
		}
		//设置三级菜单的选中
		if(path[2]){
			var threes = UI.next(h_menu_two);
			UI.each(UI.children(threes),function(on){//循环二级菜单
				if(UI.trim(UI.children(on)[0].text?UI.children(on)[0].text:UI.children(on)[0].innerText) == UI.trim(path[2])){//找到目标菜单
					h_menu_three = UI.children(on)[0];
				    self._add_select(h_menu_three);
					if(UI.children(on)[0].href!="javascript:void(0)"){h_menu_a = UI.children(on)[0].href;}
				}
			})

		}
		if (h_menu_a){
			window[self.target].document.location.href = h_menu_a;
		}

	}
	/**
	* 内部调用方法
	* 移除菜单的选中样式
	* @param index 可以取 1 2 3 'all' 
	* 1代表移除一级菜单,以此类推
	* 'all'代表移除所有
	* @returns
	*/
	this._remove_select = function(index){
		  switch (index) {
			  case 1:
			      UI.each(UI.GC('.h-menu-one-a'),function(on){
				  UI.removeClass(on,'h-menu-one-a-selected');})
				  break;
			  case 2:
				  UI.each(UI.GC('.h-menu-two-a'),function(on){
				  UI.removeClass(on,'h-menu-two-selected');})
				  break;
			  case 3:
				  UI.each(UI.GC('.h-menu-three-a'),function(on){
				  UI.removeClass(on,'h-menu-three-a-selected');})
				  break;
			  case 4:
				  UI.each(UI.GC('.h-menu-two'),function(on){
				  UI.removeClass(UI.parent(on),'show');UI.addClass(UI.parent(on),'hide');})
				  UI.each(UI.GC('.h-menu-three'),function(on){
				  UI.C(on,'display','none');})
				  break;
			  case 'all':
				  UI.each(UI.GC('.h-menu-one-a'),function(on){
				  UI.removeClass(on,'h-menu-one-a-selected');})
				  UI.each(UI.GC('.h-menu-two-a'),function(on){
				  UI.removeClass(on,'h-menu-two-selected');})
				  UI.each(UI.GC('.h-menu-three-a'),function(on){
				  UI.removeClass(on,'h-menu-three-a-selected');})
				  UI.each(UI.GC('.h-menu-two'),function(on){
				  UI.removeClass(UI.parent(on),'show');UI.addClass(UI.parent(on),'hide');})
				  UI.each(UI.GC('.h-menu-three'),function(on){
				  UI.C(on,'display','none');})
				  break;
			  default:
				  break;
		  }
	  }
	/**
	 * 内部调用方法
	 * 为object对象添加 对应的选中样式
	 * @param obj
	 * @returns
	 */
	this._add_select = function(obj){
		if(UI.hasClass(obj,'h-menu-one-a')){
			UI.addClass(obj,'h-menu-one-a-selected');
			return;
		}
		if(UI.hasClass(obj,'h-menu-two-a')){
			UI.addClass(obj,'h-menu-two-selected');
			return;
		}
		if(UI.hasClass(obj,'h-menu-three-a')){
			UI.addClass(obj,'h-menu-three-a-selected');
			return;
		}
		if(UI.hasClass(obj,'h-menu-two')){
			UI.C(obj,'display','block');
			return;
		}
		
	}
	
	var html = [],
	html_main = [];
	var len = o.data.length;
	html_main.push('<div class="h-menu-one">');
	for (var i = 0; i < o.data.length; i++) {
		if (len < o.data[i].data.length) {
			len = o.data[i].data.length;
		}
		var firstlevel_url = "javascript:void(0)";
		if (o.data[i].url) {
			firstlevel_url = o.data[i].url;
		}
		html_main.push('<a id="' + o.data[i].id + '" href="'
		 + firstlevel_url
		 + '" target="'
		 + this.target
		 + '" class="'
		 + (i == 0 ? 'h-menu-one-a h-menu-one-a-selected': 'h-menu-one-a') + '" title="' + o.data[i].name
		 + '" onfocus="this.blur()" onclick="' + this.name
		 + '.menu_click(this);'
		 + (o.data[i].call ? o.data[i].call: '') 
		 + '"  title="' + o.data[i].name + '">' + o.data[i].name
		 + '</a>');
		html.push('<div class=" ' + (!i ? 'show': 'hide') + '">');
		html.push('<ul class="h-menu-two" >');
		for (var j = 0; j < o.data[i].data.length; j++) {
			var title_url = '#';
			title_url = (o.data[i].data[j].url && o.data[i].data[j].url != '')? o.data[i].data[j].url: o.data[i].data[j].data[0].url;
			var secondMenu = o.data[i].data[j];
			secondMenu.url = title_url;
			html.push('<li class="h-menu-two-li">');
			if (secondMenu.data.length == 0) {
				html.push('<a id="' + secondMenu.id + '" onclick="if('
				 + this.name
				 + ')' + this.name + '.menu_click(this); " href="'
				 + title_url
				 + '" class="h-menu-two-a" target="'
				 + this.target
				 + '" onfocus="this.blur()" >'
				 + secondMenu.name + '</a>');
			} else {
				html.push('<a id="' + secondMenu.id + '" onclick="'
				 + this.name
				 + '.menu_click(this); " href="'
				 + title_url
				 + '" class=" '
				 + (!j ? 'h-menu-two-a h-menu-two-selected': 'h-menu-two-a')
				 + '" target="'
				 + this.target
				 + '" onfocus="this.blur()" >'
				 + secondMenu.name
				 + '<img class="h-menu-two-v2" src="/media/stylesheet/nsfocus_2012/images/top/icon/V2.png"/></a>');
				html.push('<ul class="h-menu-three" style="display:none">');
				for (var m = 0; m < secondMenu.data.length; m++) {
					html.push('<li class="h-menu-three-li">');
					html.push('<a id="' + secondMenu.data[m].id + '" class="h-menu-three-a" onclick="'
				     + this.name
				     + '.menu_click(this); " target="'
					 + this.target + '" href="' + secondMenu.data[m].url
					 + '" >');
					html.push('<img src="/media/stylesheet/nsfocus_2012/images/top/icon/V3.png"/>');
					html.push(secondMenu.data[m].name);
					html.push('</a>');
					html.push('</li>');
				}
				html.push('</ul>');
			}
			html.push('</li>');
		}
		html.push('</ul> ');
		html.push('</div>')
	}
	html_main.push('</div>');
	var menu_content = html_main.join('') + html.join('');
	this.main.innerHTML = menu_content;
	this.main.style.width = UI.pageWidth();
	if (o.data.length == 1) {
		UI.addClass(this.main, 'hide');
	} else
	 UI.addClass(document.body, 'HasMainMenu');
	document.documentElement.style.overflow = 'hidden';
	var _menu_height = UI.GC('div.header')[0].scrollHeight;
	var _footer = UI.GC('div.footer');
	if (_footer)
	 _menu_height += _footer[0].scrollHeight;
	this.autoHeight = function() {
		UI.GC('div.main')[0].style.height = (UI.Browser.ie ? document.documentElement.scrollHeight
		 - _menu_height - 4: window.innerHeight - _menu_height)
		 + 'px';
	};
	this.autoHeight(); (function(n) {
		UI.EA(window, 'resize',
		function() {
			window[n].autoHeight();
		});
	})(this.name);
	if (o.data.length > 0) {
		this.menu_click(UI.GC('.h-menu-two-a')[0]);
	}
};

//left-frame menu use
//left-frame menu use
UI.Menu_left = function(o) {
	this.name = o.name;
	this.id = o.id;
	this.target = o.target; //Target Iframe
	this.data = o.data;
	this._cookie = "left_menustatue_"+UI.GT(document,'title')[0].innerHTML.replace(/\W/g,"");
	var html=[];
//html渲染
	html.push('<div class="leftmenu_body">');
		for(var i=0;i < o.data.length;i++) {
				if(i==0&&o.data[0].name!=''){html.push('<div style=height:6px;></div>');}
				html.push('<div class="' + (o.data[i].name!='' ? ' menutitle': 'menutitle hide') + '" id="menutitle' + i + '" onclick="'+this.name+'.selectmenu(this)"> <img  class="ico_right" src="/media/stylesheet/nsfocus_2012/images/blank.gif"><span>' + o.data[i].name + '</span></div>'); 	
			 html.push('<div class="' + (o.data[i].name!='' ? ' submenu': 'submenu nochild') + '" style="' + (o.data[i].name!='' ? '': 'display:block') + '" id="sub' + i + '"> ');
			  if(o.data[i].data.length>0)
			  {
				html.push('<img id="topimg" class="topimg" src="/media/stylesheet/nsfocus_2012/images/blank.gif">'); 
				for(var j=0;j<o.data[i].data.length;j++)
				{
					
					html.push('<a id="two'+i+j+'" class="aline" target="'+o.target+'" href="'+o.data[i].data[j][1]+'" onclick="'+(o.data[i].name!='' ? '': ''+this.name+'.closeall(\'all\');')+''+this.name+'.selectmenu(this);">'+o.data[i].data[j][0]+'</a>'); 
								
				}
				html.push('<img id="endimg" class="endimg" src="/media/stylesheet/nsfocus_2012/images/blank.gif">'); 
			  }
			html.push('</div>'); 
			if(o.data[i].name==''&&(i+1)<o.data.length&&o.data[i+1].name==''){}
			else{html.push('<div class="menuline" ></div>');}
			 }
			html.push('</div><a class="bar"></a>');
			html=html.join('');
			document.getElementById(o.id).innerHTML = html;
	//关闭所有菜单的选中
	//1 正常二级菜单点击使用
	//all正常一级菜单点击使用
	//nochange_all nochange菜单点击使用
	this.closeall = function(index)
	{
		switch (index) {
			  case 1:
				  UI.each(UI.GC('.menuselect'),
				  function(on) {
					  UI.removeClass(on, "menuselect");
				  })
				   UI.each(UI.GC('.topimg'),
				  function(on) {
					  UI.removeClass(on,'active_top');
				  })
				   UI.each(UI.GC('.endimg'),
				  function(on) {
					  UI.removeClass(on,'active_end');
				  })
				   break;
			  case 'all':
				  UI.each(UI.GC('.menutitle'),
				  function(on) {
					  UI.removeClass(UI.GT(on,'img')[0],'ico_down');
					  UI.addClass(UI.GT(on,'img')[0],'ico_right');
				  })
				   UI.each(UI.GC('.menuselect'),
				  function(on) {
					  UI.removeClass(on, "menuselect");
				  })
				   UI.each(UI.GC(UI.G(this.id),'.submenu'),
				  function(on) {
					  if(!UI.hasClass(on,'nochild'))
					  on.style.display = "none";
				  })
				   UI.each(UI.GC('.topimg'),
				  function(on) {
					  UI.removeClass(on,'active_top');
				  })
				   UI.each(UI.GC('.endimg'),
				  function(on) {
					  UI.removeClass(on,'active_end');
				  })
				   break;
			  default:
				  break;
		}
		
	},
	this.selectmenu = function(obj)
	{
		  var menu_cookie="";
		  if(UI.hasClass(obj,'menutitle'))
		  { 
			  if(UI.next(obj).style.display == "block")
			  {this.closeall("all");}
			  else{
				  this.closeall("all");
				  UI.removeClass(UI.GT(obj,'img')[0],'ico_right');
				  UI.addClass(UI.GT(obj,'img')[0],'ico_down');
				  UI.next(obj).style.display = "block";
				  UI.addClass(UI.children(UI.next(obj))[0],'active');
				  UI.addClass(UI.children(UI.next(obj))[1],'menuselect');
				  this.selectmenu(UI.children(UI.next(obj))[1]);
				  UI.G(this.target).src = UI.children(UI.next(obj))[1].href;
			  }
		  }
		  else
		  {
			  this.closeall(1);
			  UI.addClass(obj,"menuselect");
			  if(UI.next(obj).tagName=="IMG")
			  {
				  UI.addClass(UI.next(obj),'active_end');
			  }
			   if(UI.prev(obj).tagName=="IMG")
			  {
				   UI.addClass(UI.prev(obj),'active_top');
			  }
			  //cookie
			  var first= 0, second=0,i=0;
			  UI.each(UI.GC('.menutitle'),
				  function(on) {
					  if(on==UI.prev(UI.parent(obj)))
						{
							first = i;
						}
						i++;
				  })
				  i=0;
			   UI.each(UI.GC(UI.parent(obj),'.aline'),
				  function(on) {
					  if(on==obj)
						{
							second = i;
						}
						i++;
				  })
			  menu_cookie = first + "|" + second + "|" + obj.href;
		  }
		  if(menu_cookie)
		  {
			 UI.cookie(this._cookie,menu_cookie,1);

		  }
	},
       	/**
	* 根据路径直接设置选中项
	* @param path 路径,最后一个为url 例如['My Portal','报表','url']
	* @returns
	*/
	this.select_by_path = function(path)
	{
		var self = this;
		var h_menu_one;
		var h_menu_two;
		
		if(path.length==3)
		{
			this.closeall("all");
			var ones = UI.GC('.menutitle');
			for(var i=0;i<ones.length;i++)//循环一级菜单
			{
				if((UI.Browser.msie?UI.children(ones[i])[1].innerText:UI.children(ones[i])[1].innerHTML)== path[0])
				{
					h_menu_one = ones[i];
					self.selectmenu(h_menu_one);
					var twos = UI.GC(UI.next(h_menu_one),'.aline');
					UI.each(twos,function(on){//循环二级菜单
						if(UI.trim(on.text?on.text:on.innerText) == UI.trim(path[1])){//找到目标菜单
							h_menu_two = on;
							self.selectmenu(h_menu_two);
							UI.G(self.target).src=path[2];
						}
					});
					if(h_menu_two!=undefined)
					{break;}
				}
			}
		}
				
	},
	 	/**
	* 根据菜单排序index直接设置选中项
	* @param f一级菜单选中index,s二级菜单选中index，最后一个为url 例如menu.show(1,2,'http://www.baidu.com');
	* @returns
	*/
	this.show = function(f,s,url)
	{
		var self = this;
		var h_menu_one;
		var h_menu_two;
		var _url="";
		//设置一级菜单的选中
		try{
		if(f!=undefined){
			self.selectmenu(UI.GC('.menutitle')[f]);
		}
		//设置二级菜单的选中
		if(s!=undefined){
			self.selectmenu(UI.GC(UI.next(UI.GC('.menutitle')[f]),'.aline')[s]);
			_url = UI.GC(UI.next(UI.GC('.menutitle')[f]),'.aline')[s].href;
		}
		if(url!=undefined){
			if(UI.G(this.target).src!=url){UI.G(this.target).src=url;}
		}
		else{
			if(UI.G(this.target).src!=_url){UI.G(this.target).src=_url;}
		}
		}catch(e){this.show(0,0)}
	},
	//cookie设置菜单选中项
	this.reload_menu_statue = function()
	{
		
		var c = UI.cookie(this._cookie);
		if(c==null){this.show(0,0)}
		else{
			var S = c.split('|');
			if(S.length==3)
			{
			   this.show(S[0],S[1],S[2]);	
			}
		}
	},
	this.menu_reset = function()
	{
		 UI.cookie(this._cookie,"",10);
		 this.show(0,0);
	},
	//收缩
	this._leftmenu = UI.GC('div.leftmenu')[0];
	if(UI.Browser.safari)
	{
		UI.EA(this._leftmenu,'mouseover',function(e){
			if(UI.hasClass(UI.GC('a.bar')[0],'on')&&UI.ET(e)!=UI.GC('a.bar')[0]&&!this.contains(e.relatedTarget))
			{setTimeout(function(){UI.removeClass(UI.GC('div.menuleft')[0],'on');UI.show(UI.GC('div.leftmenu_body')[0]);UI.addClass(UI.GC('div.menuleft')[0],'pos');},200)}
			});
		UI.EA(this._leftmenu,'mouseout',function(e){
			if(UI.hasClass(UI.GC('a.bar')[0],'on')&&!this.contains(e.relatedTarget))
			{
				UI.addClass(UI.GC('div.menuleft')[0],'on');
				UI.hide(UI.GC('div.leftmenu_body')[0]);
				UI.removeClass(UI.GC('div.menuleft')[0],'pos');}
			});	
	}
	else
	{
		UI.EA(this._leftmenu,'mouseenter',function(e){
			if(UI.hasClass(UI.GC('a.bar')[0],'on')&&UI.ET(e)!=UI.GC('a.bar')[0])
			{setTimeout(function(){UI.removeClass(UI.GC('div.menuleft')[0],'on');UI.show(UI.GC('div.leftmenu_body')[0]);UI.addClass(UI.GC('div.menuleft')[0],'pos');},200)}
			});
		UI.EA(this._leftmenu,'mouseleave',function(e){
			if(UI.hasClass(UI.GC('a.bar')[0],'on'))
			{
				UI.addClass(UI.GC('div.menuleft')[0],'on');
				UI.hide(UI.GC('div.leftmenu_body')[0]);
				UI.removeClass(UI.GC('div.menuleft')[0],'pos');
				UI.addClass(UI.GC('div.main')[0],'on');}
			});
	}

	this._bar = UI.GC('a.bar')[0];
	var _self = this;
	UI.EA(this._bar,'click',function(){
		_bar = UI.GC('a.bar')[0];
		if(UI.hasClass(_bar,'on'))
		{
			UI.removeClass(_bar,'on');
			UI.removeClass(UI.GC('div.menuleft')[0],'on');
			UI.removeClass(UI.GC('div.menuleft')[0],'pos');
			UI.show(UI.GC('div.leftmenu_body')[0]);
			UI.removeClass(UI.GC('div.main')[0],'on');
		}
		else
		{
			UI.addClass(_bar,'on');
			UI.addClass(UI.GC('div.menuleft')[0],'on');
			UI.hide(UI.GC('div.leftmenu_body')[0]);
			UI.addClass(UI.GC('div.main')[0],'on');
		}
		UI.G(_self.target).style.width = UI.windowWidth() -  UI.width(UI.G(_self.id))+ 'px';
		})
	this._menuleft = UI.GC('div.leftmenu')[0];
	UI.EA(this._menuleft,'scroll',function(e){
		UI.GC('a.bar')[0].style.bottom = - UI.scrollY(UI.GC('div.leftmenu')[0]) +'px';
	})
	//List Auto Height
	this.reload_menu_statue();
	var menuid = this.id;var targetid = this.target;
	this.autoHeight = function() {
		document.documentElement.style.overflow = 'hidden';
		var _menu_height = 38;
		var _footer = UI.GC('.footer');
		if (_footer) _menu_height += 23;
			UI.G(menuid).style.height = UI.windowHeight() - _menu_height + 'px';
			UI.G(targetid).style.height = UI.windowHeight() - _menu_height + 'px';
			UI.G(targetid).style.width = UI.windowWidth() -  UI.width(UI.G(menuid))+ 'px';
			UI.GC('div.leftmenu')[0].scrollTop = 0;
	};
	this.autoHeight();
	(function(n){
		UI.EA(window,'resize',function(){
			window[n].autoHeight();
		});
	})(this.name);
};


//top_left框架menu
UI.Menu_topleft = function(o) {
	this.name = o.name;
	this.id = o.id;
	this.sub_id = o.sub_id;
	this.contant = UI.G(o.contant_id);
	this.main = UI.G(o.id);
	this.body = UI.G(o.sub_id);
	this.target = o.target; //Target Iframe
	this.cache = (o.cache == undefined ? true : o.cache); //Cache Menu Status
	this.data = o.data;
	this._cookie = "topleft_menustatue_"+UI.GT(document,'title')[0].innerHTML.replace(/\W/g,"");
	
	//Show Location Information
	this.location = {
		data : [],
		rel : null,
		rebuild : function(o) {
			var o = eval('[' + o + ']');
			this.rel = o;
			this.data = [];
			for (var i=0;i<o.length;i++) {
				if (!i) this.data.push({name:this.tmp[o[i]].name,url:this.tmp[o[i]].url});
				try{
					if (i==1) this.data.push({name:this.tmp[o[i-1]].data[o[i]].name,url:(this.tmp[o[i-1]].data[o[i]].url ? this.tmp[o[i-1]].data[o[i]].url : this.tmp[o[i-1]].data[o[i]].data[0][1])});
					if (i==2) this.data.push({name:this.tmp[o[i-2]].data[o[i-1]].data[o[i]][0],url:this.tmp[o[i-2]].data[o[i-1]].data[o[i]][1]});
				}catch(e){}
			}
		},
		edit : function(n,u) {
			this.data.pop();
			this.data.push({name:n,url:u,fake:true});
		},
		add : function(n,u) {
			if (n != this.data[this.data.length - 1].name) {
				this.data.push({name:n,url:u,fake:true});
			}
		},
		remove : function() {
			this.data.pop();
		},
		show : function(n) {
			this.data.splice(n +1,50);
		}
	}
	this.location.cache = this.cache;
	this.location.tmp = o.data;

	this.show = function(o,load) { //Show Menu
	try{
		var url;
		load = load!=undefined?load:true;
		if (UI.isArray(o)) o = this.index(o); //Search By Menu Name
		else var o = o.split(',');
		if (o.length <= 2) {
			o.push(0);
			if (o.length == 2 && this.location.tmp[o[0]].data.length) o.push(0);
		}
		var _delay,self=this.body,contant=this.contant,main=this.main;
		if(this.location.tmp[o[0]].data.length==1 && this.location.tmp[o[0]].data[0].data.length==0 )
		{	
			clearTimeout(_delay);
			_delay = setTimeout(function() {
			UI.addClass(self,'hide');
			UI.addClass(contant,'main_auto');
			UI.addClass(UI.GC(main,'.bar')[0],'hide');
			},250);
		}
		else{
			clearTimeout(_delay);
			_delay = setTimeout(function() {
			UI.removeClass(self,'hide');
			UI.removeClass(contant,'main_auto');
			UI.removeClass(UI.GC(main,'.bar')[0],'hide');
			UI.addClass(UI.GC(main,'.bar')[0],'on');
			UI.removeClass(UI.GC(main,'.bar')[0],'hover');
			},250);
		}
		if (load) {
			url = this.data[o[0]].data[o[1]].url || this.data[o[0]].url;
			try {
				url = this.data[o[0]].data[o[1]].data[o[2]][1];
			}catch(e){};
		}
         //cookie menu statue
		 UI.cookie(this._cookie,"",10);
		 UI.cookie(this._cookie,o,1);
		//List & Main Menu
		this.menu_list[this.cur_list].className = 'left_menu hide';
		this.menu_list[o[0]].className = 'left_menu show';
		UI.removeClass(this.main_menu[this.cur_list],'selected');
		UI.addClass(this.main_menu[o[0]],'selected');
		if (this.cache) {var new_rel =o[0]+','+o[1]+','+o[2]; this.main_menu[o[0]].setAttribute('rel',new_rel);UI.children(this.main_menu[o[0]])[0].setAttribute('href',url);}
		this.cur_list = o[0];

		try{
			UI.removeClass(UI.GC(this.menu_list[o[0]],'.selected')[0],'selected');
		}catch(e){};
		for (var i=1;i<o.length;i++) {
			if (i==1 && this.location.tmp[o[0]].data.length) {
				UI.each(UI.GC(UI.GC(this.body,'.left_menu.show')[0],'li.selected'),function(on){
					UI.removeClass(on,'selected');
				});
				UI.addClass(UI.GC(UI.GC(this.body,'.left_menu.show')[0],'li.second_menu')[o[1]],'selected');
				UI.each(UI.GT(UI.GC(this.body,'.left_menu.show')[0],'ul'),function(on){
					if(typeof(on)!="string")
					{UI.removeClass(on,'show');UI.addClass(on,'hide');}
				});
			}
			if (i==2 && this.location.tmp[o[0]].data[o[1]].data.length) {//设置三级菜单选中
				var menu_title = this.menu_title[o[0]][o[1]][0];
				UI.removeClass(menu_title,'hide');
				if (this.location.tmp[o[0]].data[o[1]].data.length) {
					UI.addClass(menu_title.getElementsByTagName('li')[o[2]],'selected');
				}
			}
		}
		this.location.rebuild(o);
		if (url) window[this.target].location.href = url;
		}catch(e){this.show('0,0,0')}
	}
	this.go = function(o) {
		this.show(o,true);
	}
	this.index = function(o) { //Get Menu Index Number With Menu Name
		var tmp = [];
		for (var i=0;i<o.length;i++) {
			if (i == 0) {
				for (var j=0;j<this.data.length;j++) {
					if (o[i] == this.data[j].name) {
						tmp.push(j);
						break;
					}
				}
			}
			if (i == 1&&tmp[0] != undefined) {
				for (var j=0;j<this.data[tmp[0]].data.length;j++) {
					if (o[i] == this.data[tmp[0]].data[j].name) {
						tmp.push(j);
						break;
					}
				}
			}
			if (i == 2&&tmp[1] != undefined) {
				for (var j=0;j<this.data[tmp[0]].data[tmp[1]].data.length;j++) {
					if (o[i] == this.data[tmp[0]].data[tmp[1]].data[j][0]) {
						tmp.push(j);
						break;
					}
				}
			}
		}
		return tmp;
	}

	/* Sub Menu & Main Menu */
	var html = [],html_main = [];
	html_main.push('<ul class="top_menu">');
	for (var i = 0; i < o.data.length; i++) {
		if (!i) {html_main.push('<a class="' + (!o.data[i].data.length ? ' bar': 'bar on') + '" href="javascript:void(0)"/></a>');}
		if(o.data[i].data.length >0)
		{
		html.push('<ul class="left_menu' + (!i ? ' show': ' hide') + '">');
		for (var j = 0; j < o.data[i].data.length; j++) {
			html.push('<li class="' + (!j ? ' selected': '') + (!o.data[i].data[j].data.length ? ' nochild': '') +' second_menu" ><a id="two'+i + j +'" href="javascript:void(0)"  onfocus="this.blur()" onclick="' + this.name + '.show(this.getAttribute(\'rel\'));" rel="' + i + ',' + j  + (o.data[i].data[0].data.length ? ',0': '') + '">' + o.data[i].data[j].name +'</a>');
			if(o.data[i].data[j].data.length >0){
			html.push('<ul  class="' + (!j ? ' show left_submenu': 'hide left_submenu') + '">');
			for (var m = 0; m < o.data[i].data[j].data.length; m++) {
				html.push('<li  class="' + (m == 0 ? 'selected': '') + ' third_menu"><a id="three'+i + j + m +'" href="javascript:void(0)"  onfocus="this.blur()" onclick="' + this.name + '.show(this.getAttribute(\'rel\'));"' + ' rel="' + i + ',' + j + ',' + m + '" title="' + o.data[i].data[j].data[m][0] + '">' + o.data[i].data[j].data[m][0] + '</a></li>');
			}
			html.push('</ul>');
			}
			html.push('</li>');
		}
		html.push('</ul>');
		}
		html_main.push('<li  class="' + (i == 0 ? 'selected': '') + '" onclick="' + this.name + '.show(this.getAttribute(\'rel\'));' + (o.data[i].call ? o.data[i].call: '') + '" rel="' + i + ',0' + (o.data[i].data[0].data.length ? ',0': '') + '"><a id="one'+i +'" href="javascript:void(0)" target="' + this.target + '" title="' + o.data[i].name + '" onfocus="this.blur()"  title="' + o.data[i].name + '">' + o.data[i].name + '</a></li>');
	}
	html_main.push('</ul>');
	this.body.innerHTML = html.join('');
	this.main.innerHTML = html_main.join('');

    //Menu list
	this.main_menu = UI.GT(this.main,'li');
	this.menu_list = UI.GC(this.body,'ul.left_menu');
	this.menu_title = [];
	var menu_title_left = [];
	for (var i=0;i<this.menu_list.length;i++) {
		menu_title_left = [];
		UI.each(UI.GC(this.menu_list[i],'.second_menu'),function(on){
			menu_title_left.push(UI.GT(on,'ul'));
		});
		this.menu_title.push(menu_title_left);
	}
	this.cur_list = 0;

	//Hide Bar
	this.bar = UI.GC(this.main,'.bar')[0];
	var _contant = this.contant,_body = this.body,_delay,_bar = UI.GC(this.main,'.bar')[0];
	this.bar.onclick = function() {
		if(!UI.hasClass(this,'on')){
			UI.removeClass(this,'hover');
			UI.removeClass(_body,'hide');
			UI.removeClass(_contant,'main_auto');
			UI.addClass(this,'on');
		}
	    else {
			UI.addClass(this,'hover');
			UI.addClass(_body,'hide');
			UI.addClass(_contant,'main_auto');
			UI.removeClass(this,'on');
			}
	}
	this.bar.onmouseover = this.body.onmouseover = function() {
		clearTimeout(_delay);
		_delay = setTimeout(function() {
			if (UI.hasClass(_bar,'hover')) {
				UI.removeClass(_body,'hide');
		        UI.removeClass(_contant,'main_auto');
			}
		},250);
	}
	this.body.onmouseout = this.bar.onmouseout = function() {
		clearTimeout(_delay);
		_delay = setTimeout(function() {
			if (UI.hasClass(_bar,'hover')) {
				UI.addClass(_body,'hide');
		        UI.addClass(_contant,'main_auto');
			}
		},250);
	}
	//cookie设置菜单选中项
	this.reload_menu_statue = function()
	{
		//var c = getCookie("left_menustatue");
		var c = UI.cookie(this._cookie);
		if(c==null||c==''){this.show('0,0,0')}
		else{
			
				var S = c.split(',');
				if(S.length==3)
				{
				   this.show(S[0]+','+S[1]+','+S[2]);	
				}
			
		}
	}
	//List Auto Height
	this.reload_menu_statue();
	//List Auto Height
	document.documentElement.style.overflow = 'hidden';
	var _menu_height = UI.GC('.header')[0].scrollHeight + UI.GC('.top_menu_div')[0].scrollHeight;
	this.autoHeight = function() {
		this.body.style.height = (UI.Browser.ie ? document.documentElement.scrollHeight - _menu_height - 4 : window.innerHeight - _menu_height) + 'px';
		if(UI.Browser.ie){this.contant.style.height = document.documentElement.scrollHeight - 85 +'px';}
	    //else{this.contant.style.height = document.body.scrollHeight - 85 +'px';}
	};
	this.autoHeight();
	(function(n){
		UI.EA(window,'resize',function(){
			window[n].autoHeight();
		});
	})(this.name);
	
};
//top框架menu
UI.Menu_top = function(o) {
	this.name = o.name;
	this.id = o.id;
	this.sub_id = o.sub_id;
	this.contant = UI.G(o.contant_id);
	this.main = UI.G(o.id);
	this.body = UI.G(o.sub_id);
	this.target = o.target; //Target Iframe
	this.cache = (o.cache == undefined ? true : o.cache); //Cache Menu Status
	this.data = o.data;
	this._cookie = "top_menustatue_"+UI.GT(document,'title')[0].innerHTML.replace(/\W/g,"");
	this.breadcrumb = [];
	this.callback = o.callback;
	
	//Show Location Information
	this.location = {
		data : [],
		rel : null,
		rebuild : function(o) {
			var o = eval('[' + o + ']');
			this.rel = o;
			this.data = [];
			for (var i=0;i<o.length;i++) {
				if (!i) this.data.push({name:this.tmp[o[i]].name,url:this.tmp[o[i]].url});
				try{
					if (i==1) this.data.push({name:this.tmp[o[i-1]].data[o[i]].name,url:(this.tmp[o[i-1]].data[o[i]].url ? this.tmp[o[i-1]].data[o[i]].url : this.tmp[o[i-1]].data[o[i]].data[0][1])});
					if (i==2) this.data.push({name:this.tmp[o[i-2]].data[o[i-1]].data[o[i]][0],url:this.tmp[o[i-2]].data[o[i-1]].data[o[i]][1]});
				}catch(e){}
			}
		},
		edit : function(n,u) {
			this.data.pop();
			this.data.push({name:n,url:u,fake:true});
		},
		add : function(n,u) {
			if (n != this.data[this.data.length - 1].name) {
				this.data.push({name:n,url:u,fake:true});
			}
		},
		remove : function() {
			this.data.pop();
		},
		show : function(n) {
			this.data.splice(n +1,50);
		}
	}
	this.location.cache = this.cache;
	this.location.tmp = o.data;
	this.show = function(o,load) { //Show Menu
	try{
		var url;
		if (UI.isArray(o)) o = this.index(o); //Search By Menu Name
		else var o = o.split(',');
		if (o.length <= 2) {
			o.push(0);
			if (o.length == 2 && this.location.tmp[o[0]].data.length) o.push(0);
		}
		var _delay,self=this.body,contant=this.contant,main=this.main;
		if(this.location.tmp[o[0]].data.length==1 && this.location.tmp[o[0]].data[0].data.length==0 )
		{	
			clearTimeout(_delay);
			_delay = setTimeout(function() {
			UI.addClass(self,'hide');
			},250);
		}
		else{
			clearTimeout(_delay);
			_delay = setTimeout(function() {
			UI.removeClass(self,'hide');
			},250);
		}
		if (true) {
			url = this.data[o[0]].data[o[1]].url || this.data[o[0]].url;
			try {
				url = this.data[o[0]].data[o[1]].data[o[2]][1];
			}catch(e){};
		}
         //cookie menu statue
		 UI.cookie(this._cookie,"",10);
		 UI.cookie(this._cookie,o,1);
		//List & Main Menu
		this.menu_list[this.cur_list].className = 'second_menu hide';
		this.menu_list[o[0]].className = 'second_menu show';
		UI.removeClass(this.main_menu[this.cur_list],'selected');
		UI.addClass(this.main_menu[o[0]],'selected');
		if (this.cache) 
		{var new_rel =o[0]+','+o[1]+','+o[2];
		 this.main_menu[o[0]].setAttribute('rel',new_rel);
		 UI.children(this.main_menu[o[0]])[0].setAttribute('href',url);
		 UI.children(UI.GC(this.menu_list[o[0]],'.second_menu_li')[o[1]])[0].setAttribute('rel',new_rel);
		 UI.children(UI.GC(this.menu_list[o[0]],'.second_menu_li')[o[1]])[0].setAttribute('href',url);
		 }
		this.cur_list = o[0];

		try{
			UI.removeClass(UI.GC(this.menu_list[o[0]],'.selected')[0],'selected');
			UI.each(UI.GC(this.menu_list[this.cur_list],'.third_menu'),function(on){UI.addClass(on,'hide');})
			
		}catch(e){};
		for (var i=1;i<o.length;i++) {
			if (i==1 && this.location.tmp[o[0]].data.length) {
				UI.each(UI.GC(UI.GC(this.body,'.second_menu.show')[0],'li.selected'),function(on){
					UI.removeClass(on,'selected');
				});
				UI.addClass(UI.GC(UI.GC(this.body,'.second_menu.show')[0],'li.second_menu_li')[o[1]],'selected');
				//this.main_menu[o[0]].href = this.location.tmp[o[0]].data[o[1]].url;
				//UI.each(UI.GT(UI.GC(this.body,'.second_menu.show')[0],'ul'),function(on){
				//	if(typeof(on)!="string")
				//	{UI.removeClass(on,'show');UI.addClass(on,'hide');}
				//});
			}
			if (i==2 && this.location.tmp[o[0]].data[o[1]].data.length) {
				var menu_title = this.menu_title[o[0]][o[1]][0];
				//UI.removeClass(menu_title,'hide');
				if (this.location.tmp[o[0]].data[o[1]].data.length) {
					UI.addClass(menu_title.getElementsByTagName('li')[o[2]],'selected');
					//if (this.cache) this.main_menu[o[0]].href = this.location.tmp[o[0]].data[o[1]].data[o[2]].url;
				}

			    //else if (this.cache) this.main_menu[o[0]].href = this.location.tmp[o[0]].data[o[1]].url;
			}
		}
		this.location.rebuild(o);
		if (url) window[this.target].location.href = url;
		this.breadcrumb = [];
		if(this.data.length>=parseInt(o[0])+1){this.breadcrumb.push([this.data[o[0]].name,this.data[o[0]].url]);}
		if(this.data[o[0]].data.length>=parseInt(o[1])+1)
		{
			this.breadcrumb.push([this.data[o[0]].data[o[1]].name,this.data[o[0]].data[o[1]].url]);
			if(this.data[o[0]].data[o[1]].data.length>=parseInt(o[2])+1)
			{
				
				this.breadcrumb.push([this.data[o[0]].data[o[1]].data[o[2]][0],this.data[o[0]].data[o[1]].data[o[2]][1]]);
			}
		}
		this.callback?this.callback(this.breadcrumb):'';
	}catch(e){this.show('0,0,0');}
	}
	this.go = function(o) {
		this.show(o,true);
	}
	this.index = function(o) { //Get Menu Index Number With Menu Name
		var tmp = [];
		for (var i=0;i<o.length;i++) {
			if (i == 0) {
				for (var j=0;j<this.data.length;j++) {
					if (o[i] == this.data[j].name) {
						tmp.push(j);
						break;
					}
				}
			}
			if (i == 1&&tmp[0] != undefined) {
				for (var j=0;j<this.data[tmp[0]].data.length;j++) {
					if (o[i] == this.data[tmp[0]].data[j].name) {
						tmp.push(j);
						break;
					}
				}
			}
			if (i == 2&&tmp[1] != undefined) {
				for (var j=0;j<this.data[tmp[0]].data[tmp[1]].data.length;j++) {
					if (o[i] == this.data[tmp[0]].data[tmp[1]].data[j][0]) {
						tmp.push(j);
						break;
					}
				}
			}
		}
		return tmp;
	}

	/* Sub Menu & Main Menu */
	var html = [],html_main = [];
	html_main.push('<ul class="first_menu">');
	for (var i = 0; i < o.data.length; i++) {
		if(o.data[i].data.length >0)
		{
		html.push('<ul class="second_menu' + (!i ? ' show': ' hide') + '">');
		for (var j = 0; j < o.data[i].data.length; j++) {
			html.push('<li class="' + (!j ? ' selected': '') +' second_menu_li" ><a  id="two'+i + j +'" href="' + o.data[i].data[j].url + '" target="' + this.target + '" onfocus="this.blur()" onclick="' + this.name + '.show(this.getAttribute(\'rel\'));'+ (o.data[i].data[j].data.length ? ' UI.toggleClass(UI.next(this),'+"'hide'"+')': '')+'" rel="' + i + ',' + j  + (o.data[i].data[0].data.length ? ',0': '') +'">' + o.data[i].data[j].name +(o.data[i].data[j].data.length ? ' <span class="more"></span>': '')+'</a>');
			if(o.data[i].data[j].data.length >0){
			html.push('<ul  class="' +  'third_menu hide'+ '" onmouseout=UI.addClass(this,"hide") onmouseover=UI.removeClass(this,"hide")>');
			for (var m = 0; m < o.data[i].data[j].data.length; m++) {
				html.push('<li  class="' + (m == 0 ? 'selected': '') + '"><a id="three'+i + j + m +'" href="' + o.data[i].data[j].data[m][1] + '" target="' + this.target + '" onfocus="this.blur()" onclick="' + this.name + '.show(this.getAttribute(\'rel\'));"' + ' rel="' + i + ',' + j + ',' + m + '" title="' + o.data[i].data[j].data[m][0] + '">' + o.data[i].data[j].data[m][0] + '</a></li>');
			}
			html.push('</ul>');
			}
			html.push('</li>');
		}
		html.push('</ul>');
		}
		html_main.push('<li  class="' + (i == 0 ? 'selected': '') + '" onclick="' + this.name + '.show(this.getAttribute(\'rel\'));' + (o.data[i].call ? o.data[i].call: '') + '" rel="' + i + ',0' + (o.data[i].data[0].data.length ? ',0': '') + '"><a id="one'+i+'" href="' + o.data[i].url + '" target="' + this.target + '" title="' + o.data[i].name + '" onfocus="this.blur()"  title="' + o.data[i].name + '">' + o.data[i].name + '</a></li>');
	}
	html_main.push('</ul>');
	this.body.innerHTML = html.join('');
	this.main.innerHTML = html_main.join('');
	this.main.style.left = UI.width(UI.GC(document,'.logo')[0])+50+'px'
    //Menu list
	this.main_menu = UI.GT(this.main,'li');
	this.menu_list = UI.GC(this.body,'ul.second_menu');
	this.menu_title = [];
	var menu_title_left = [];
	for (var i=0;i<this.menu_list.length;i++) {
		menu_title_left = [];
		UI.each(UI.GC(this.menu_list[i],'.second_menu_li'),function(on){
			menu_title_left.push(UI.GT(on,'ul'));
		});
		this.menu_title.push(menu_title_left);
	}
	this.cur_list = 0;

	//cookie设置菜单选中项
	this.reload_menu_statue = function()
	{
		//var c = getCookie("left_menustatue");
		var c = UI.cookie(this._cookie);
		if(c==null||c==''){this.show('0,0,0')}
		else{
			var S = c.split(',');
			if(S.length==3)
			{
			   this.show(S[0]+','+S[1]+','+S[2]);	
			}
		}
	}
	//List Auto Height
	this.reload_menu_statue();
	//List Auto Height
	document.body.style.overflow = 'hidden';
	var _menu_height = UI.GC('.header')[0].scrollHeight + UI.GC('.second_menu_div')[0].scrollHeight ;
	if(UI.GC('.footer').lenght>0){_menu_height+= UI.GC('.footer')[0].scrollHeight;}
	this.autoHeight = function() {
		this.contant.style.height = (UI.Browser.ie ? document.documentElement.scrollHeight - _menu_height - 4 : window.innerHeight - _menu_height) + 'px';
	};
	this.autoHeight();
	this.autoTools= function() {
		var tool_list = UI.children(UI.children(UI.G('tool'))[0]);
		if(tool_list.length==9)
		{
			if(document.documentElement.scrollWidth>1024)
			{
				for(var i=2;i<8;i++)
				{tool_list[i].style.display = "block";}
				 tool_list[8].style.display = "none";
			}
			else
			{
				for(var i=2;i<8;i++)
				{tool_list[i].style.display = "none";}
				 tool_list[8].style.display = "block";
			}
		}
	};
	this.autoTools();
	(function(n){
		UI.EA(window,'resize',function(){
			window[n].autoHeight();
			window[n].autoTools();
		});
	})(this.name);

};
//表格按钮交互事件
UI.button_hover = function()
{
	var buttons = UI.GC('.cmn_btn');
	UI.each(buttons,function(on){
		UI.EA(on,'mouseover',function(){UI.addClass(on,'hover');})
		UI.EA(on,'mouseout',function(){UI.removeClass(on,'hover');})
		UI.EA(on,'mousedown',function(){UI.addClass(on,'click_down');})
		UI.EA(on,'mouseup',function(){UI.removeClass(on,'click_down');})
		})
	var buttons1 = UI.GC('.cmn_btn_focus');
	UI.each(buttons1,function(on){
		UI.EA(on,'mouseover',function(){UI.addClass(on,'focus_hover');})
		UI.EA(on,'mouseout',function(){UI.removeClass(on,'focus_hover');})
		UI.EA(on,'mousedown',function(){UI.addClass(on,'focus_click_down');})
		UI.EA(on,'mouseup',function(){UI.removeClass(on,'focus_click_down');})
		})	
};
//输入框交互事件
UI.input_hover = function()
{
	var inputs = UI.GC('.text');
	UI.each(inputs,function(on){
		if(UI.parent(on).className!='selectMulti')
		{
			UI.EA(on,'mouseover',function(){UI.addClass(on,'input_hover');})
			UI.EA(on,'mouseout',function(){UI.removeClass(on,'input_hover');})
			UI.EA(on,'focus',function(){UI.addClass(on,'input_click_down');})
			UI.EA(on,'blur',function(){UI.removeClass(on,'input_click_down');})
		}
		})
};


//表格添加滑过事件
UI.table_hover = function()
{
	UI.each(UI.GC('table.cmn_table'),function(on){
		if(UI.GT(on,'tr').length>0)
		{
			UI.each(UI.GT(on,'tr'),function(e){
				if(!UI.hasClass(e,'first_title')&&!UI.hasClass(e,'second_title')&&!UI.hasClass(e,'more'))
				{
					e.onmouseover = function() {
						  UI.addClass(this,'hover');
					  }
					  e.onmouseout = function() {
						  UI.removeClass(this,'hover');
					  }	
				}
			});
		}
	});
};
//表格列数可控寻找class为table_control的表格
UI.table_control = function()
{
	var tabs = UI.GC('.table_control');
	UI.each(tabs,function(e){                   //遍历页面所有可控表格
		this.body=UI.DC('div');
		var html = [];
		html.push('<ul>');
		var trs = UI.GT(e,'tr');
		var ths = UI.GT(UI.GT(e,'tr')[0],'th');
		if(ths.length==0){ths = UI.GT(UI.GT(e,'tr')[0],'td');}
		var uncontrol = UI.A(e,'uncontrol')?UI.A(e,'uncontrol').split(','):'';
		var setdefault = UI.A(e,'setdefault')?UI.A(e,'setdefault').split(','):'';
		var nolist = UI.A(e,'nolist')?UI.A(e,'nolist').split(','):'';
		var index = 0;
		//重构html结构
		if(ths.length&&uncontrol.length<ths.length)
		{
		  index = 0;
		UI.each(ths,function(on){
			if(!UI.has(uncontrol,index))
			{
				html.push('<li class="Input " call="'+index+'"><b class="' + (UI.has(setdefault,index) ? 'checkbox': 'checkbox_checked') + '" rel=""></b><span>'+ on.innerHTML +'</span></li>');
				
			}
			if(!UI.has(nolist,index))
			{
				on.innerHTML = "<div class='control_div'>" + on.innerHTML +"<a class='control_bt' href='javascript:void(0)'></a></div>";
			}
			index++;
		})
		html.push('<li class="Input SelectAll"><b class="checkbox" rel=""></b><span>全选</span></li></ul>');
		html = html.join('');
		this.body.className = "popup_menu";
		this.body.innerHTML = html;
		document.body.appendChild(this.body);
		var self = this;
		//设置默认显示项
		UI.each(trs,function(on){
			index = 0;
			UI.each(on.children,function(o){
					if(UI.has(setdefault,index))
					{
						o.style.display = "none";
					}
					else
					{
						o.style.display = "";
					}
					index++;
			})
		})
		//添加事件
		UI.each(UI.GT(self.body,'li'),function(on){
			  UI.EA(on,'mouseover',function(){
				  UI.addClass(on,"hover");
			  });
			  UI.EA(on,'mouseout',function(){
				  UI.removeClass(on,"hover");
			  });
		  if(UI.hasClass(on,'SelectAll'))
			{
				 UI.EA(on,'click',function(){
					  var ischecked = UI.hasClass(on.childNodes[0],'checkbox');
					  if(ischecked) 
					  {
						  UI.each(UI.GT(self.body,'li'),function(o){
							  UI.addClass(o.childNodes[0],'checkbox_checked');
							  UI.removeClass(o.childNodes[0],'checkbox');
							  var index_click =parseInt(UI.A(o,'call'));
							  UI.each(trs,function(n){
								  var body_td = n.children;
								  body_td[index_click].style.display = "";								  
							  })
						  })
					  }
					  else
					  {
						  UI.each(UI.GT(self.body,'li'),function(o){
							  UI.addClass(o.childNodes[0],'checkbox');
							  UI.removeClass(o.childNodes[0],'checkbox_checked');
							  var index_click =parseInt(UI.A(o,'call'));
							  UI.each(trs,function(n){
								  var body_td = n.children;
								  body_td[index_click].style.display = "none";								  
							  })
						  })
					  }
				  })
			}
			else
			{
				  UI.EA(on,'click',function(){
					  var index_click =parseInt(UI.A(on,'call'));
					  var ischecked = UI.hasClass(on.childNodes[0],'checkbox');
					  if(ischecked) 
					  {
						  UI.addClass(on.childNodes[0],'checkbox_checked');
						  UI.removeClass(on.childNodes[0],'checkbox');
					  }
					  else
					  {
						  UI.addClass(on.childNodes[0],'checkbox');
						  UI.removeClass(on.childNodes[0],'checkbox_checked');
					  }
					  UI.each(trs,function(on){
						  var body_td = on.children;
						  if(ischecked)
						  {
							  body_td[index_click].style.display = "";
						  }
						  else
						  {
							  body_td[index_click].style.display = "none";
						  }
						  })
					  })
			  }
		});
		index=0;
		UI.each(ths,function(on){
			if(UI.has(nolist,index)){index++;}
			else
			{
				index++;
				UI.EA(on,'mouseover',function(){
					UI.addClass(on,"light");
				});
				UI.EA(on,'mouseout',function(){
					UI.removeClass(on,"light");
				});
				
				UI.EA(UI.GC(on,'.control_bt')[0],'click',function(e)
				{
					var obj = UI.ET(e);
					UI.each(ths,function(on){UI.removeClass(on,'active')});
					UI.addClass(UI.parent(UI.parent(obj)),'active');
					self.body.style.display = 'block';
					self.body.style.top = UI.getY(obj) + UI.height(obj)  +'px';
					if(UI.pageWidth() - UI.getX(obj) < UI.width(self.body))
					{
						self.body.style.left = UI.getX(obj) - UI.width(self.body) + UI.width(obj)+'px';
					}
					else
					{
						self.body.style.left = UI.getX(obj)  +'px';

					}
					if(UI.Browser.ie)
					{
						self.body.style.top = UI.getY(obj) + UI.height(obj)  + 8 +'px';
						if(UI.pageWidth() - UI.getX(obj) < UI.width(self.body))
						{
							self.body.style.left = UI.getX(obj) - UI.width(self.body) + UI.width(obj) - 8 +'px';
						}
						else
						{
							self.body.style.left = UI.getX(obj) - 8 +'px';
						}
						
					}
					
				});
			}
		});
		self.body.onmouseover = function(e){
			self.body.style.display = 'block';
		}
		self.body.onmouseout = function(e){ 
			self.body.style.display = 'none';
			UI.each(ths,function(on){UI.removeClass(on,'active')});
		}
		//UI.EA(document,'click',function(e){
//		if (UI.hasClass(UI.E(e).target,'control_bt')||(UI.parent(UI.E(e).target)!=null&&UI.parent(UI.parent(UI.E(e).target))!=null&&UI.parent(UI.parent(UI.E(e).target)).className== 'popup_menu')||(UI.parent(UI.E(e).target)!=null&&UI.parent(UI.parent(UI.E(e).target))!=null&&UI.parent(UI.parent(UI.parent(UI.E(e).target)))!=null&&UI.parent(UI.parent(UI.parent(UI.E(e).target))).className== 'popup_menu')){}
//		else{
//			UI.each(ths,function(on){UI.removeClass(on,'active')});
//			self.body.style.display = 'none';
//		}
//		})
		}
	})
};

UI.QuickMenu=function(){
	var isOpen=false;
	document.getElementById('quick').onclick=function(){
	if(!isOpen){
		document.getElementById('quickMenu').style.display='block';
		var s=document.getElementById('quickMenu');
		this.style.right=parseInt(document.getElementById('quickMenu').offsetWidth)+'px';
		isOpen=true;
	}
	else{
		document.getElementById('quickMenu').style.display='none';
		this.style.right='0';
		isOpen=false;
		}
	}
};

UI.Top_tips=function(o){
	this.text = o.text;
	this.type = o.type;
	var _top_tips = UI.DC('div');
	
	if(this.type == "error")
	{_top_tips.className = 'top_tips tips_error';}
	else if(this.type == "success")
	{_top_tips.className = 'top_tips tips_success';}
	else{_top_tips.className = 'top_tips';}
	
	_top_tips.innerHTML = this.text;
	document.body.appendChild(_top_tips);

	_top_tips.style.top =  - 30+'px';
	_top_tips.style.left = (UI.windowWidth() - UI.width(_top_tips))/2 +'px';

	top.jQuery(_top_tips).animate({top:0},"slow");
	setTimeout(function(){jQuery(_top_tips).animate({top: - 30+'px'},"slow");}, 2000);
	setTimeout(function(){jQuery(_top_tips).remove()},4000);
	
};
document.onreadystatechange = Something;//当页面加载状态改变的时候执行这个方法.

function Something()
{
	if(document.readyState == "complete") //当页面加载状态
	{
		UI.table_hover();UI.table_control();UI.button_hover();UI.input_hover();
	}

}

//处理键盘事件 禁止后退键（Backspace）密码或单行、多行文本框除外
function forbidBackSpace(e) {
var ev = e || window.event; //获取event对象 
var obj = ev.target || ev.srcElement; //获取事件源 
var t = obj.type || obj.getAttribute('type'); //获取事件源类型 
//获取作为判断条件的事件类型 
var vReadOnly = obj.readOnly;
var vDisabled = obj.disabled;
//处理undefined值情况 
vReadOnly = (vReadOnly == undefined) ? false : vReadOnly;
vDisabled = (vDisabled == undefined) ? true : vDisabled;
//当敲Backspace键时，事件源类型为密码或单行、多行文本的， 
//并且readOnly属性为true或disabled属性为true的，则退格键失效 
var flag1 = ev.keyCode == 8 && (t == "password" || t == "text" || t == "textarea") && (vReadOnly == true || vDisabled == true);
//当敲Backspace键时，事件源类型非密码或单行、多行文本的，则退格键失效 
var flag2 = ev.keyCode == 8 && t != "password" && t != "text" && t != "textarea";
//判断 
if (flag2 || flag1) return false;
}
//禁止后退键 作用于Firefox、Opera
document.onkeypress = forbidBackSpace;
//禁止后退键  作用于IE、Chrome
document.onkeydown = forbidBackSpace;