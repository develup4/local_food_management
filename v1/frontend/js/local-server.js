/*
 * 종료된 Node.js + MySQL 서버(backend/server.js)를 대신하는 브라우저 내장 서버.
 * 기존 화면 코드가 쓰던 socket.io 인터페이스(io.connect / on / emit)를 그대로 흉내 내고,
 * 데이터는 접속한 브라우저의 localStorage 에만 저장한다. 외부로 전송되는 데이터는 없다.
 */
(function () {
    var KEY = 'localfood-db-v1', USER_KEY = 'localfood-user';

    function seed() {
        var suppliers = [
            { id: 'farm01', name: '햇살농장', mobilephone: '', telephone: '', fax: '', address1: '예시 주소', address2: '' },
            { id: 'farm02', name: '푸른들농원', mobilephone: '', telephone: '', fax: '', address1: '예시 주소', address2: '' },
            { id: 'farm03', name: '새벽목장', mobilephone: '', telephone: '', fax: '', address1: '예시 주소', address2: '' }
        ];
        var categories = [
            ['01', '채소'], ['0101', '잎채소'], ['0102', '뿌리채소'], ['0103', '열매채소'],
            ['02', '과일'], ['0201', '국산과일'], ['0202', '베리류'],
            ['03', '축산'], ['0301', '계란'], ['0302', '유제품'],
            ['04', '곡물'], ['0401', '쌀'], ['0402', '잡곡']
        ].map(function (c) { return { code: c[0], name: c[1] }; });
        var items = [
            ['0101', '상추', 0], ['0101', '시금치', 0], ['0101', '깻잎', 1], ['0102', '감자', 1], ['0102', '당근', 0],
            ['0103', '토마토', 1], ['0103', '오이', 0], ['0201', '사과', 1], ['0201', '배', 1], ['0202', '딸기', 0],
            ['0301', '유정란', 2], ['0302', '우유', 2], ['0401', '백미', 1], ['0402', '검은콩', 0]
        ].map(function (r, i) {
            return { Item_Cd: r[0] + ('000' + (i + 1)).slice(-4), Item_Nm: r[1], Category_Cd: r[0],
                     Supplier_Nm: suppliers[r[2]].name, Safe_Stock: 40, Fit_Stock: 70, Alarm: i % 3 !== 0 };
        });
        var inputs = [
            ['2026-12-30', 0, 30, false], ['2026-12-30', 9, 20, false], ['2026-12-29', 10, 50, false],
            ['2026-12-28', 7, 40, true], ['2026-12-27', 3, 60, true], ['2026-12-26', 12, 25, true]
        ].map(function (r, i) {
            var it = items[r[1]];
            return { id: i + 1, Date_: r[0], Item_Nm: it.Item_Nm, Supplier_Nm: it.Supplier_Nm, Supply: r[2],
                     Fit_Stock: it.Fit_Stock, Safe_Stock: it.Safe_Stock, confirmed: r[3] };
        });
        return { users: [], suppliers: suppliers, categories: categories, items: items, inputs: inputs, tables: null };
    }

    var db = null;
    try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (!db) db = seed();
    // 공개 데모 계정(demo / 1234). 기존 방문자에게도 추가한다
    if (!db.users.some(function (u) { return u.id === 'demo'; })) {
        db.users.push({ id: 'demo', name: '데모 관리자', pw: '88bf6316a604b0e00e239641f1e554ac86271ec4be44757ac87edb4269e0c331' });
    }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} }

    // 비밀번호는 원문 대신 해시로만 저장
    function hash(id, pw) {
        return crypto.subtle.digest('SHA-256', new TextEncoder().encode(id + ':' + pw)).then(function (buf) {
            return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
        });
    }
    function find(list, key, value) {
        return list.filter(function (x) { return x[key] === value; })[0];
    }
    function sub(prefix, length) {
        return db.categories.filter(function (c) { return c.code.length === length && c.code.indexOf(prefix) === 0; });
    }

    var handlers = {
        LoginAttempt: function (data, reply) {
            var info = JSON.parse(data), user = find(db.users, 'id', info.id);
            if (!user) return reply('LoginResult', 'id_fail');
            hash(info.id, info.pw).then(function (h) {
                if (h !== user.pw) return reply('LoginResult', 'pw_fail');
                try { localStorage.setItem(USER_KEY, JSON.stringify({ id: user.id, name: user.name })); } catch (e) {}
                reply('LoginResult', 'success');
            });
        },
        RegistAttempt: function (data, reply) {
            var info = JSON.parse(data);
            if (find(db.users, 'id', info.id)) return reply('RegistResult', 'duplicate');
            hash(info.id, info.pw).then(function (h) {
                db.users.push({ id: info.id, name: info.name, pw: h });
                save();
                reply('RegistResult', 'success');
            });
        },
        RequestBigCategory: function (data, reply) {
            reply('ResponseBigCategory', JSON.stringify({ category: sub('', 2) }));
        },
        RequestMiddleCategory: function (code, reply) {
            reply('ResponseMiddleCategory', JSON.stringify({ category: sub(code.substring(0, 2), 4) }));
        },
        RequestItemsInfo: function (code, reply) {
            reply('ResponseItemsInfo', JSON.stringify({
                items: db.items.filter(function (i) { return i.Category_Cd === code.substring(0, 4); }).map(function (i) {
                    return { code: i.Item_Cd, name: i.Item_Nm, supplier: i.Supplier_Nm, safeStock: i.Safe_Stock, fitStock: i.Fit_Stock };
                })
            }));
        },
        RequestItemsList: function (data, reply) {
            reply('ResponseItemsList', JSON.stringify({
                list: db.items.map(function (i) {
                    var c = find(db.categories, 'code', i.Category_Cd);
                    return { Item_Cd: i.Item_Cd, Item_Nm: i.Item_Nm, Supplier_Nm: i.Supplier_Nm, Category_Nm: c ? c.name : '',
                             Safe_Stock: i.Safe_Stock, Fit_Stock: i.Fit_Stock, Alarm: i.Alarm };
                })
            }));
        },
        RequestProductRegist: function (d, reply) {
            var supplier = find(db.suppliers, 'id', d.supplier);
            if (!supplier) return reply('ProductRegistResult', 'supplier_fail');
            var max = db.items.reduce(function (m, i) { return Math.max(m, +i.Item_Cd.slice(-4)); }, 0);
            db.items.push({ Item_Cd: d.middleCategoryCode + ('000' + (max + 1)).slice(-4), Item_Nm: d.itemName,
                            Category_Cd: d.middleCategoryCode, Supplier_Nm: supplier.name, Safe_Stock: 40, Fit_Stock: 70, Alarm: true });
            save();
            reply('ProductRegistResult', 'success');
        },
        RequestSupplierRegist: function (d, reply) {
            if (find(db.suppliers, 'id', d.id)) return reply('SupplierRegistResult', 'duplicate');
            db.suppliers.push(d);
            save();
            reply('SupplierRegistResult', 'success');
        },
        RequestSuppliersList: function (data, reply) { reply('ResponseSuppliersList', db.suppliers); },
        RequestAlarm: function (data, reply) {
            reply('ResponseAlarms', db.inputs.filter(function (i) { return !i.confirmed; }));
        },
        RequestInputsList: function (data, reply) { reply('ResponseInputsList', db.inputs); },
        ConfirmInput: function (id, reply) {
            var input = find(db.inputs, 'id', id);
            if (input) { input.confirmed = true; save(); }
            handlers.RequestAlarm(null, reply);
            handlers.RequestInputsList(null, reply);
        },
        RequestTablesInfo: function (data, reply) { reply('ResponseTablesInfo', db.tables || [{}, {}, {}]); },
        SaveTables: function (tables) { db.tables = tables; save(); }
    };

    window.io = {
        connect: function () {
            var listeners = {};
            function reply(name, data) {
                // 실제 소켓처럼 비동기로, 값은 복사해서 전달
                var copy = JSON.parse(JSON.stringify(data));
                setTimeout(function () { if (listeners[name]) listeners[name](copy); }, 0);
            }
            return {
                // 기존 화면 코드가 같은 이벤트를 반복 등록하므로 마지막 핸들러만 유지
                on: function (name, fn) { listeners[name] = fn; },
                emit: function (name, data) { if (handlers[name]) handlers[name](data, reply); }
            };
        }
    };

    // 모든 화면 공통 헤더(입고알림, 내 정보, 로그아웃)
    window.setupHeader = function ($scope, socket) {
        var user = null;
        try { user = JSON.parse(localStorage.getItem(USER_KEY)); } catch (e) {}
        $scope.user = user || { id: '-', name: '둘러보기' };
        $scope.alarms = [];
        socket.on('ResponseAlarms', function (data) { $scope.alarms = data; });
        socket.emit('RequestAlarm');
        $scope.ConfirmInput = function (id) { socket.emit('ConfirmInput', id); };
        $scope.Logout = function () {
            try { localStorage.removeItem(USER_KEY); } catch (e) {}
            window.location.href = 'login.html';
        };
    };
})();
