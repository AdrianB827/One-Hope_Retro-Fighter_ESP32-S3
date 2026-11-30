import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:retro_fighter/test_host_io.dart';

void main() {
  test(
    'two players alternate; duplicate, stale and third-player requests fail',
    () async {
      final host = await TestHost.start(() {});
      addTearDown(host.close);
      final base = Uri.parse(host.urls.first).replace(host: '127.0.0.1');
      final client = HttpClient();
      addTearDown(() => client.close(force: true));
      Cookie? player;
      Future<HttpClientResponse> request(
        String method,
        String path, {
        bool guest = true,
      }) async {
        final req = await client.openUrl(method, base.resolve(path));
        req.headers.set('X-Turn-Test', '1');
        if (guest && player != null) req.cookies.add(player);
        return req.close();
      }

      Future<int> post(String path, {bool guest = true}) async {
        final res = await request('POST', path, guest: guest);
        await res.drain<void>();
        return res.statusCode;
      }

      final game = host.game;
      expect(game.choose(1, 'Damon Wolfbane'), isFalse);
      final join = await request('POST', '/join');
      player = join.cookies.single;
      await join.drain<void>();
      expect(await post('/join', guest: false), 409);
      expect(await post('/choose?fighter=Sophia%20Fuyuki'), 200);
      expect(await post('/choose?fighter=Jayden%20Kamikage'), 409);
      expect(game.choose(1, 'Damon Wolfbane'), isTrue);
      expect(await post('/move?move=Glacier&revision=2'), 409);
      expect(game.select(1, 'Siphon', 2), isFalse);
      while (game.winner == null) {
        expect(game.select(1, 'Revenge Counter', game.revision), isTrue);
        expect(await post('/move?move=Glacier&revision=0'), 409);
        expect(await post('/move?move=Glacier&revision=${game.revision}'), 200);
      }
      final state = await request('GET', '/state');
      final data = jsonDecode(await utf8.decoder.bind(state).join());
      expect(data['status'], 'Victory!');
      expect(data['opponent']['hp'], 0);
      expect(data['self']['mp'], 140);
      expect(game.status(1), 'Defeat...');
      expect(await post('/move?move=Glacier&revision=${game.revision}'), 409);
      expect(await post('/finish'), 200);

      await expectLater(
        request('GET', '/state'),
        throwsA(anyOf(isA<SocketException>(), isA<HttpException>())),
      );
    },
  );
}
