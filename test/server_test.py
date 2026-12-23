"""python3 test/server_test.py     Starts the real server the way Render does and talks to it over HTTP."""
import json, os, socket, subprocess, sys, time, unittest, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))


def free_port():
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0))
        return s.getsockname()[1]


class Relay(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.port = free_port()
        cls.srv = subprocess.Popen([sys.executable, os.path.join(HERE, '..', 'kwirn_server.py')], stdout=subprocess.DEVNULL,
                                   env={**os.environ, 'PORT': str(cls.port), 'KEEPALIVE': '0'})
        for _ in range(100):
            try:
                socket.create_connection(('127.0.0.1', cls.port), 0.2).close()
                return
            except OSError:
                time.sleep(0.05)
        raise RuntimeError('server did not start')

    @classmethod
    def tearDownClass(cls):
        cls.srv.terminate()
        cls.srv.wait()

    def ask(self, path, body=None):
        req = urllib.request.Request(f'http://127.0.0.1:{self.port}{path}', None if body is None else json.dumps(body).encode())
        try:
            with urllib.request.urlopen(req, timeout=5) as r:
                return r.status, json.loads(r.read())
        except urllib.error.HTTPError as e:
            return e.code, json.loads(e.read())

    def game(self, rules=None):
        a = self.ask('/api/create', {'rules': rules or {}, 'seat': 0, 'name': 'Ann'})[1]
        b = self.ask('/api/join', {'code': a['code'], 'name': 'Bob'})[1]
        return a['code'], a['token'], b['token']

    def move(self, code, token, ply, x=0.5, y=0.5, pair=None):
        return self.ask('/api/move', {'code': code, 'token': token, 'ply': ply, 'mv': {'x': x, 'y': y, 'pair': pair}})[0]

    def test_a_normal_game_is_relayed_unchanged(self):
        code, a, b = self.game({'target': 20, 'pins': [[1, 2]] * 11})
        self.assertEqual(self.move(code, a, 0, 0.1234567890123456, 0), 200)
        self.assertEqual(self.move(code, b, 1, 1, 0.25), 200)
        self.assertEqual(self.move(code, a, 1), 409)  # out of sync
        self.assertEqual(self.move(code, a, 2, 0.5, 0.5, [0, 2]), 200)
        s = self.ask(f'/api/state?code={code}&token={b}')[1]
        self.assertEqual(s['moves'][0], {'x': 0.1234567890123456, 'y': 0, 'pair': None, 'p': 0})
        self.assertEqual((len(s['moves']), s['moves'][2]['pair'], s['seat'], s['ready'], s['rules']['target']), (3, [0, 2], 1, True, 20))
        self.assertEqual(self.ask(f'/api/room?code={code}')[1]['full'], True)
        self.assertEqual(self.ask('/api/rematch', {'code': code, 'token': a, 'game': 1})[0], 200)
        s = self.ask(f'/api/state?code={code}&token={a}')[1]
        self.assertEqual((s['moves'], s['game'], s['seat'], s['names']), ([], 2, 1, ['Bob', 'Ann']))

    def test_moves_that_could_break_the_other_page_are_refused(self):
        code, a, b = self.game()
        for x, y, pair in [(None, 0, None), ('x' * 9000, 0, None), (float('nan'), 0, None), (1.5, 0, None), (True, 0, None),
                           (0, 0, [0, 9]), (0, 0, [0, 0]), (0, 0, [0]), (0, 0, 'ab'), (0, 0, [0, 0.5])]:
            self.assertEqual(self.move(code, a, 0, x, y, pair), 400, (x, y, pair))
        self.assertEqual(self.move(code, a, 0), 200)

    def test_bad_requests_get_an_answer(self):
        self.assertEqual(self.ask('/api/create', [1])[0], 400)
        self.assertEqual(self.ask('/api/create', {'rules': {'k': 'x' * 9000}})[0], 400)
        self.assertEqual(self.ask('/api/nothing', {})[0], 404)

    def test_a_client_that_stops_reading_does_not_hold_up_other_games(self):
        code, a, b = self.game({'k': 'x' * 3900})
        for ply in range(400):
            self.move(code, (a, b)[ply % 2], ply, 0.1234567890123456, 0.1234567890123456)
        stuck = []
        for _ in range(4):
            s = socket.socket()
            s.setsockopt(socket.SOL_SOCKET, socket.SO_RCVBUF, 2048)
            s.connect(('127.0.0.1', self.port))
            s.sendall(f'GET /api/state?code={code}&token={a} HTTP/1.1\r\nHost: x\r\n\r\n'.encode() * 100)
            stuck.append(s)
        time.sleep(0.5)
        t = time.time()
        self.assertEqual(self.ask('/api/create', {'rules': {}})[0], 200)
        self.assertLess(time.time() - t, 1)
        for s in stuck:
            s.close()


if __name__ == '__main__':
    unittest.main()
