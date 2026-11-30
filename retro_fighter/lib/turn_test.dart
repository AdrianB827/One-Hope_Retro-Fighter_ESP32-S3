import 'dart:math';

class Fighter {
  const Fighter(
    this.name,
    this.hp,
    this.mp,
    this.atk,
    this.def,
    this.arc,
    this.spd,
    this.moves, {
    this.attackType = 'ATK',
  });
  final String name, attackType;
  final int hp, mp, atk, def, arc, spd;
  final List<String> moves;
  Map<String, int> get stats => {
    'ATK': atk,
    'DEF': def,
    'ARC': arc,
    'SPD': spd,
  };
}

const roster = [
  Fighter('Jayden Kamikage', 350, 150, 30, 30, 30, 30, [
    'Crescent Fang',
    'Radiant Light',
    "Mother's Rosaria",
    'Luminescent Shadow',
  ]),
  Fighter('Lysander Goldwyn', 400, 100, 30, 50, 20, 10, [
    'Tempest Slash',
    'Golden Vow',
    "Lion's Roar",
    'Stormbringer',
  ]),
  Fighter('Sophia Fuyuki', 270, 200, 10, 20, 50, 30, [
    'Glacier',
    "Celestia's Respite",
    'Frozen Tomb',
    'Shattered Dreams',
  ], attackType: 'ARC'),
  Fighter('Zora Dreamer', 250, 160, 40, 20, 10, 50, [
    "Devil's Kiss",
    'Bloodlust',
    'Backstab',
    'Vengeance',
  ]),
  Fighter('Damon Wolfbane', 230, 90, 50, 10, 40, 30, [
    'Revenge Counter',
    'Siphon',
    'Fenrir',
    'Twilight Moon',
  ]),
];

const demoPower = 20, demoCost = 5;

class Combatant {
  Combatant(this.fighter) : hp = fighter.hp, mp = fighter.mp;
  final Fighter fighter;
  int hp, mp;
  Map<String, dynamic> get snapshot => {
    'name': fighter.name,
    'hp': hp,
    'mp': mp,
    'attackType': fighter.attackType,
    'stats': fighter.stats,
    'moves': fighter.moves,
  };
}

class TurnTest {
  final players = <int, Combatant>{};
  bool joined = false;
  int turn = 1, revision = 0;
  int? winner;
  String lastMove = '';
  bool choose(int player, String name) {
    if (!joined || players.containsKey(player)) return false;
    for (final fighter in roster) {
      if (fighter.name == name) {
        players[player] = Combatant(fighter);
        revision++;
        return true;
      }
    }
    return false;
  }

  bool select(int player, String move, int expectedRevision) {
    final actor = players[player], target = players[3 - player];
    if (actor == null ||
        target == null ||
        winner != null ||
        turn != player ||
        revision != expectedRevision ||
        actor.fighter.moves.first != move ||
        actor.mp < demoCost) {
      return false;
    }
    actor.mp -= demoCost;
    target.hp = max(0, target.hp - demoPower);
    lastMove = '${actor.fighter.name.split(' ').first} used $move.';
    revision++;
    if (target.hp == 0) {
      winner = player;
    } else {
      turn = 3 - player;
    }
    return true;
  }

  String status(int player) {
    if (winner != null) return winner == player ? 'Victory!' : 'Defeat...';
    if (!joined) return 'Waiting for Player 2…';
    if (!players.containsKey(player)) return 'Choose your fighter';
    if (players.length < 2) return 'Waiting for the other fighter…';
    return turn == player ? 'Your turn.' : "Player $turn’s turn…";
  }

  Map<String, dynamic> view(int player) => {
    'revision': revision,
    'active': players.length == 2 && winner == null && turn == player,
    'finished': winner != null,
    'status': status(player),
    'lastMove': lastMove,
    'self': players[player]?.snapshot,
    'opponent': players[3 - player]?.snapshot,
  };
}
