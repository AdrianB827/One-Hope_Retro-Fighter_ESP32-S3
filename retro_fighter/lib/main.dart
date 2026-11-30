import 'package:material_ui/material_ui.dart';

import 'test_host_stub.dart' if (dart.library.io) 'test_host_io.dart';
import 'turn_test.dart';

void main() {
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    const title = 'One Hope: Retro Fighter';
    return MaterialApp(
      title: title,
      theme: ThemeData(
        colorScheme: .fromSeed(
          seedColor: const Color(0xFF007FFF),
          primary: const Color(0xFF0066CC),
          onPrimary: Colors.white,
        ),
      ),
      home: const MyHomePage(title: title),
    );
  }
}

class MyHomePage extends StatefulWidget {
  const MyHomePage({super.key, required this.title});

  final String title;

  @override
  State<MyHomePage> createState() => _MyHomePageState();
}

class _MyHomePageState extends State<MyHomePage> {
  Combatant? _solo;
  String _message = '';
  TestHost? _host;
  bool _starting = false;
  String? _error;

  Future<void> _startTest() async {
    setState(() {
      _starting = true;
      _error = null;
    });
    try {
      final host = await TestHost.start(() {
        if (mounted) setState(() {});
      });
      if (!mounted) {
        await host.close();
        return;
      }
      setState(() => _host = host);
    } catch (error) {
      if (mounted) {
        setState(
          () => _error = 'Could not start the test. Check Wi-Fi. $error',
        );
      }
    } finally {
      if (mounted) setState(() => _starting = false);
    }
  }

  void _leave() {
    // A finished host stays available briefly so the guest can receive its result.
    if (_host?.game.winner == null) _host?.close();
    setState(() {
      _host = null;
      _solo = null;
      _message = '';
      _error = null;
    });
  }

  @override
  void dispose() {
    if (_host?.game.winner == null) _host?.close();
    super.dispose();
  }

  Widget _table(Map<String, int> values) => Table(
    border: TableBorder.all(
      color: Theme.of(context).colorScheme.outlineVariant,
    ),
    children: [
      for (final row in [values.keys, values.values])
        TableRow(
          children: [
            for (final cell in row)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 6),
                child: Text('$cell', textAlign: TextAlign.center),
              ),
          ],
        ),
    ],
  );

  @override
  Widget build(BuildContext context) {
    final host = _host, game = host?.game;
    final self = game?.players[1] ?? _solo, opponent = game?.players[2];
    final heading = Theme.of(context).textTheme.headlineSmall;
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.title),
        backgroundColor: Theme.of(context).colorScheme.inversePrimary,
      ),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(18),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 500),
              child: Column(
                children: [
                  if (self == null) ...[
                    Text(
                      host == null ? 'Start Demo' : 'Two-Phone Test',
                      style: heading,
                    ),
                    if (host != null && !host.game.joined) ...[
                      const SizedBox(height: 12),
                      const Text(
                        'On the same Wi-Fi, open this address on the second phone and join as Player 2.',
                        textAlign: TextAlign.center,
                      ),
                      for (final url in host.urls) SelectableText(url),
                      Text(host.game.status(1)),
                    ] else ...[
                      const SizedBox(height: 12),
                      const Text('Choose your fighter'),
                      for (final fighter in roster)
                        Padding(
                          padding: const EdgeInsets.only(top: 6),
                          child: SizedBox(
                            width: 260,
                            child: FilledButton(
                              onPressed: _starting
                                  ? null
                                  : () => setState(() {
                                      if (game == null) {
                                        _solo = Combatant(fighter);
                                      } else {
                                        game.choose(1, fighter.name);
                                      }
                                    }),
                              child: Text(fighter.name),
                            ),
                          ),
                        ),
                    ],
                    if (host == null && canHost)
                      TextButton(
                        onPressed: _starting ? null : _startTest,
                        child: const Text('Two-Phone Test'),
                      ),
                    if (_error != null) Text(_error!),
                  ] else ...[
                    Text(
                      self.fighter.name,
                      style: heading,
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 12),
                    _table({'HP': self.hp, 'MP': self.mp}),
                    const SizedBox(height: 8),
                    _table(self.fighter.stats),
                    if (opponent != null)
                      Text(
                        'Opponent · ${opponent.fighter.name} · HP ${opponent.hp}',
                      ),
                    const SizedBox(height: 16),
                    Text(
                      'First move · $demoPower ${self.fighter.attackType} · $demoCost MP',
                    ),
                    Wrap(
                      alignment: WrapAlignment.center,
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        for (final move in self.fighter.moves)
                          FilledButton(
                            onPressed:
                                move != self.fighter.moves.first ||
                                    self.mp < demoCost ||
                                    (game != null &&
                                        (opponent == null ||
                                            game.turn != 1 ||
                                            game.winner != null))
                                ? null
                                : () {
                                    if (game == null) {
                                      setState(() {
                                        self.mp -= demoCost;
                                        _message =
                                            "${self.fighter.name.split(' ').first} used $move.";
                                      });
                                    } else if (game.select(
                                      1,
                                      move,
                                      game.revision,
                                    )) {
                                      host!.changed();
                                    }
                                  },
                            child: Text(move),
                          ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Text(game?.lastMove ?? _message),
                    if (game != null) Text(game.status(1), style: heading),
                  ],
                  if (host != null || self != null)
                    TextButton(
                      onPressed: _leave,
                      child: Text(
                        host != null && game?.winner == null
                            ? 'End two-phone test'
                            : 'Back to fighter select',
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
