import 'package:flutter_test/flutter_test.dart';
import 'package:retro_fighter/main.dart';
import 'package:retro_fighter/turn_test.dart';

void main() {
  testWidgets('all five fighters open with their stats and one playable move', (
    tester,
  ) async {
    await tester.pumpWidget(const MyApp());
    for (final fighter in roster) {
      expect(find.text('Start Demo'), findsOneWidget);
      await tester.tap(find.text(fighter.name));
      await tester.pump();
      expect(find.text('${fighter.hp}'), findsOneWidget);
      for (final move in fighter.moves) {
        expect(find.text(move), findsOneWidget);
      }
      await tester.tap(find.text(fighter.moves.last));
      await tester.pump();
      expect(find.text('${fighter.mp}'), findsOneWidget);
      await tester.tap(find.text(fighter.moves.first));
      await tester.pump();
      expect(
        find.text(
          "${fighter.name.split(' ').first} used ${fighter.moves.first}.",
        ),
        findsOneWidget,
      );
      expect(find.text('${fighter.mp - demoCost}'), findsOneWidget);
      await tester.tap(find.text('Back to fighter select'));
      await tester.pump();
    }
  });
}
