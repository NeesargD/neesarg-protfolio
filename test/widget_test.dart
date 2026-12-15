// Smoke test for the portfolio shell.
//
// The app runs several infinite animations (grain, aurora, marquee), so we
// pump a few fixed frames rather than pumpAndSettle, and assert the always-on
// navigation branding and the way into the 3D world are present.

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:neesarg_portfolio/main.dart';

void main() {
  testWidgets('Portfolio boots with branding and a way into 3D',
      (tester) async {
    // A laptop window. Widget tests use a placeholder font with very wide
    // letters, so the default 800x600 overflows where real type does not.
    tester.view.physicalSize = const Size(1600, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(const PortfolioApp());
    // Advance a few frames past the first paint without settling animations.
    await tester.pump(const Duration(milliseconds: 100));
    await tester.pump(const Duration(milliseconds: 100));

    expect(find.text('Neesarg Darji'), findsWidgets);
    expect(find.text('Walk through it in 3D'), findsOneWidget);

    // Unmount, then let the entrance animations' delay timers run out.
    await tester.pumpWidget(const SizedBox());
    await tester.pump(const Duration(seconds: 5));
  });
}
